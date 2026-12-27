"""How would the left elevator sections turn as they fell? See docs/section-fall.md.

  python scripts/section_fall.py --check    known results for plates
  python scripts/section_fall.py            falls of the estimated sections
  python scripts/section_fall.py --balance  how far forward the middle section would have to balance
"""
import argparse
import ctypes as ct
import json
import subprocess
from pathlib import Path
from tempfile import mkdtemp
from time import perf_counter

import numpy as np

import elevator_mass as E

OUT = Path("public/data/section-fall.json")
TUNED = Path("public/data/tumbling.json")  # from scripts/tumbling.py
FIELDS = "m A c b dx dy Ixx Iyy Ixy cd0 eps cm0 cl0 lag shift cp damp spin drive tip".split()
lib = Path(mkdtemp()) / "section.so"
subprocess.run(["c++", "-std=c++17", "-O3", "-shared", "-fPIC", "scripts/section_fall.cpp", "-o", str(lib)], check=True)
native = ct.CDLL(str(lib))
P, D = ct.c_void_p, ct.c_double
native.fall.argtypes = [P, P, ct.c_int, D, D, D, P]
native.plain.argtypes = [P, P, ct.c_int, P]
native.loads_at.argtypes = [P, P, P, D, P]


def pack(**k):
    n = max(np.size(v) for v in k.values())
    return np.ascontiguousarray(np.column_stack([np.broadcast_to(k[f], n) for f in FIELDS]).astype(float))


def plate(n, m, c, b, ahead=0.0, **k):
    """A uniform rectangle with its balance point moved ahead of the middle by a share of the chord."""
    base = dict(m=m, A=c * b, c=c, b=b, dx=ahead * c, dy=0.0, Ixx=m * b * b / 12, Iyy=m * c * c / 12, Ixy=0.0,
                cd0=0.03, eps=0.0, cm0=0.0, cl0=0.0, lag=1.0, shift=0.0, cp=1.0, damp=0.5, spin=0.0, drive=0.0, tip=0.7)
    return pack(**{**base, **k, "m": np.full(n, m)})


def quaternion(rng, n):
    q = rng.normal(size=(n, 4))
    return q / np.linalg.norm(q, axis=1)[:, None]


def fall(body, start, fine=1.0, limit=900.0, fixed=0.0):
    start = np.ascontiguousarray(start, dtype=float)
    out = np.empty((len(body), 10))
    native.fall(body.ctypes.data, start.ctypes.data, len(body), fine, limit, fixed, out.ctypes.data)
    return out


def drop(rng, n, speed=15.0, spin=20.0, high=1e6):
    return np.column_stack([np.zeros((n, 2)), np.full(n, high), rng.normal(0, 1, (n, 2)), np.full(n, -speed), quaternion(rng, n), rng.normal(0, spin, (n, 3))])


def check():
    rng, rows = np.random.default_rng(1), []
    print("normal force, square plate:", end=" ")
    for a in (5, 10, 20, 30, 35, 45, 60, 90):
        o = np.empty(7)
        r = np.radians(a)
        k, v, w = plate(1, 1, 1, 1), np.array([np.cos(r), 0, np.sin(r)]), np.zeros(3)
        native.loads_at(k.ctypes.data, v.ctypes.data, w.ctypes.data, 2.0, o.ctypes.data)
        print(a, round(-o[2], 2), end="; ")
    print()
    tuned = json.loads(TUNED.read_text())
    settings = [dict(damp=d, lag=g) for d in (0.3, 0.6, 1.0) for g in (0.0, 1.0, 2.0, 3.0, 4.0)]
    settings += [dict(zip(tuned["names"], v)) for v in tuned["kept"][::4]]
    for change in settings:
        for c, b in ((0.35, 0.35), (0.35, 0.8), (0.35, 1.4)):
            for ahead in (0.0, 0.15, 0.3):
                n = 40
                k = plate(n, 7.6 * c * b, c, b, ahead, **change)
                o = fall(k, drop(rng, n), limit=40, fixed=1.0)
                cd = 7.6 * 9.80665 / (0.5 * o[:, 3] ** 2)
                row = change | dict(ratio=round(b / c, 1), ahead=ahead, edge=round(float(np.mean(o[:, 6] > 0.8)), 2),
                           cd=np.round(np.percentile(cd, [10, 50, 90]), 2).tolist(), tip=round(float(np.median(o[:, 7] * c / 2 / o[:, 9])), 2),
                           spin=round(float(np.median(o[:, 8] * c / 2 / o[:, 9])), 2), glide=round(float(np.median(o[:, 5] / o[:, 3])), 2))
                rows.append(row)
                print(row, flush=True)
    return rows


BETA = np.geomspace(1, 1500, 32)


def launch(times):
    """Position and velocity on the flight path, from the prepared launch table."""
    import os
    rows = np.loadtxt(Path(os.getenv("LJ_CACHE", ".cache")) / "lj-launches")
    return np.column_stack([np.interp(times, rows[:, 0], rows[:, k]) for k in range(1, 7)])


def begin(rng, times, wild=False):
    """Leave edge-on, as the elevator flies, with a random roll, a small offset and a random spin."""
    n, at = len(times), launch(times)
    if wild:
        q = quaternion(rng, n)
    else:
        x = at[:, 3:] / np.linalg.norm(at[:, 3:], axis=1)[:, None]
        r = rng.normal(size=(n, 3))
        z = r - (r * x).sum(1)[:, None] * x
        z /= np.linalg.norm(z, axis=1)[:, None]
        from scipy.spatial.transform import Rotation as R
        q = (R.from_matrix(np.stack([x, np.cross(z, x), z], 2)) * R.from_rotvec(rng.normal(0, np.radians(10), (n, 3)))).as_quat()[:, [3, 0, 1, 2]]
    spin = rng.normal(size=(n, 3)) * np.exp(rng.uniform(np.log(3), np.log(60), (n, 1)))
    return np.column_stack([at, q, spin])


def sections(rng, n, bent=1.0, torn=0.0, tuned=True, assembly=False, **change):
    rough = dict(cd0=np.exp(rng.uniform(np.log(0.015), np.log(0.1), n)), eps=rng.normal(0, np.radians(2) * bent, n), cm0=rng.normal(0, 0.02 * bent, n),
                 cl0=rng.normal(0, 0.01 * bent, n), lag=rng.uniform(0.5, 2.5, n), shift=rng.uniform(-4, 4, n), cp=rng.uniform(0.85, 1.1, n),
                 damp=rng.uniform(0.3, 1.0, n), spin=0.0, drive=0.0, tip=0.7)
    if tuned:
        # Each fall takes one of the settings that match the published drops.
        t = json.loads(TUNED.read_text())
        rough |= dict(zip(t["names"], np.array(t["kept"])[rng.integers(len(t["kept"]), size=n)].T))
    rough |= change
    shapes=E.draw(rng,n,turn='assembly' if assembly else True,torn=torn)
    bodies={k: pack(**v, **rough) for k,v in shapes.items()}
    if assembly=='coordinates':
        return bodies,{k:np.column_stack([v['gx'],v['gy'],np.zeros(n)]) for k,v in shapes.items()}
    return bodies


def steady(rng, body):
    """Mass per drag area of a section that tumbles steadily end over end, from the published sinking speeds."""
    t = json.loads(TUNED.read_text())["sinking"]
    long = np.log(np.clip(np.maximum(body[:, 3] / body[:, 2], body[:, 2] / body[:, 3]), 1, 5))
    drag = np.exp(np.polyval(t["drag"], long) + rng.normal(0, t["scatter"], len(body)))
    return body[:, 0] / body[:, 1] / drag, np.exp(np.polyval(t["glide"], long))


def balance(n=300):
    """Share of middle sections that stay edge-on when their balance point is put at a set share of the chord."""
    out = {}
    for ahead in (0.1, 0.15, 0.2, 0.25, 0.3, 0.35):
        body = sections(np.random.default_rng(3), n)["middle"]
        body[:, 4] = ahead * body[:, 2]
        o = fall(body, begin(np.random.default_rng(4), np.full(n, 64149.0)))
        out[str(ahead)] = round(float((o[:, 6] > 0.8).mean()), 3)
        print("balance point", ahead, "of the chord ahead of centre, edge-on", out[str(ahead)], flush=True)
    return out


def save(**new):
    file = json.loads(OUT.read_text()) if OUT.exists() else {}
    OUT.write_text(json.dumps(file | new, separators=(",", ":")) + "\n")


CASES = {
    "half time step": dict(fine=0.5),
    "same sample": {},
    "released 17:48:55": dict(when=64135.0),
    "any starting attitude": dict(wild=True),
    "bent three times as much": dict(bent=3.0),
    "no lag": dict(lag=0.0),
    "lag 4": dict(lag=4.0),
    "full damping": dict(damp=1.0),
    "aft 30% torn off": dict(torn=0.3),
    "aft 60% torn off": dict(torn=0.6),
    "low edge-on drag": dict(cd0=0.012),
    "before tuning": dict(tuned=False),
}


def like(start, out):
    """Drag body with the same fall time, and how far the section landed from it."""
    many = np.ascontiguousarray(np.repeat(start, len(BETA), 0))
    got = np.empty((len(many), 3))
    grid = np.ascontiguousarray(np.tile(BETA, len(start)))
    native.plain(grid.ctypes.data, many.ctypes.data, len(many), got.ctypes.data)
    got = got.reshape(len(start), len(BETA), 3)
    beta, drift = np.empty(len(start)), np.empty(len(start))
    for j, g in enumerate(got):
        g, b = g[::-1], np.log(BETA[::-1])
        beta[j] = np.exp(np.interp(out[j, 0], g[:, 0], b))
        spot = [np.interp(out[j, 0], g[:, 0], g[:, k]) for k in (1, 2)]
        drift[j] = np.hypot(out[j, 1] - spot[0], out[j, 2] - spot[1])
    return beta, drift


def run(name, seed=7, n=800, when=64149.0, bent=1.0, wild=False, fine=1.0, torn=0.0, only=("middle", "outboard", "outboard_loaded"), **change):
    rows = {}
    for k, body in sections(np.random.default_rng(seed), n, bent, torn, **change).items():
        if k not in only:
            continue
        start = begin(np.random.default_rng(seed + 1), np.full(n, when), wild)
        o = fall(body, start, fine)
        beta, drift = like(start, o)
        ok = np.isfinite(o[:, 0]) & (o[:, 0] < 899)
        q = lambda v: np.round(np.percentile(v[ok], [5, 50, 95]), 2).tolist()  # noqa: E731
        edge = o[:, 6] > 0.8
        rows[k] = dict(kept=int(ok.sum()), edge=round(float(edge[ok].mean()), 3), some=round(float((o[:, 6] > 0.5)[ok].mean()), 3), beta=q(beta), high=round(float((beta > 50)[ok].mean()), 3),
                       time=q(o[:, 0]), drift=q(drift), glide=q(o[:, 5] / o[:, 3]), spin=q(o[:, 8]), ahead=q(body[:, 4] / body[:, 2]), raw=(beta, drift, o, body))
        print(f"{name:26s} {k:16s}", {a: b for a, b in rows[k].items() if a != "raw"}, flush=True)
    return rows


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--check", action="store_true")
    a.add_argument("--balance", action="store_true")
    a = a.parse_args()
    began = perf_counter()
    if a.check:
        check()
    elif a.balance:
        save(balance=balance())
    else:
        main = run("main")
        tests = {}
        for name, change in CASES.items():
            tests[name] = run(name, n=240, only=("middle", "outboard_loaded"), **change)
        keep = lambda rows: {k: {a: b for a, b in v.items() if a != "raw"} for k, v in rows.items()}  # noqa: E731
        # Counts of log10 mass per drag area in steps of 0.05, for the release model.
        shape = {k: np.histogram(np.log10(v["raw"][0]), np.linspace(0, 3.2, 65))[0].tolist() for k, v in main.items()}
        q = lambda v: np.round(np.percentile(v, [5, 50, 95]), 2).tolist()  # noqa: E731
        even = {k: steady(np.random.default_rng(11), v["raw"][3]) for k, v in main.items() if k != "outboard_loaded"}
        level = {k: dict(beta=q(b), glide=q(g), log10_steps=np.histogram(np.log10(b), np.linspace(0, 3.2, 65))[0].tolist()) for k, (b, g) in even.items()}
        print("steady tumbling", {k: (v["beta"], v["glide"]) for k, v in level.items()})
        far = {k: round(float((v["raw"][2][:, 5] / v["raw"][2][:, 3] > 0.5).mean()), 3) for k, v in main.items()}
        save(**dict(main=keep(main), tests={k: keep(v) for k, v in tests.items()}, log10_steps=shape, glide_over_half=far, steady=level))
    print(f"{perf_counter() - began:.0f} s")
