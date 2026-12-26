"""Glides whose drag changes along with their lift. Could they hide an early elevator release? See docs/stall-drag.md.

Uses the caches of shared_release.py and shared_glide.py, and the made-up sets of release_spread.py.
  python scripts/stall_drag.py --check      the solver against a separate integration
  python scripts/stall_drag.py              made-up early glides, fitted with steady glides
  python scripts/stall_drag.py --case centered   the later sets again with another drag rule, or --case steep
  python scripts/stall_drag.py --allowed    fits that let the glides change drag too, for half the sets
"""
import argparse
import ctypes as ct
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import shared_release as S  # first, because it limits numpy to one thread per worker
import numpy as np
import release_spread as X
import shared_glide as G
from scipy.optimize import brentq

OUT = Path("public/data/stall-drag.json")
NODES = G.NODES
X.VARIED["stall"] = "shared-stall"  # lets release_spread.gliding() load these glides, in the workers too

# Everything here was fixed before any made-up set was drawn.
# One plate polar links lift and drag: Li and others (2022), equations 5.1 and 5.2, as in plate_glide.py.
# Broadside it has a drag coefficient of 1.9. Drop tests of steadily tumbling 2:1 plates give 1.8 to 2.1.
# The drawn beta belongs to a piece with no lift, like the wreckage values behind its range.
# A lifting part has the lower drag that goes with its L/D. Two angles give each L/D, one shallow and one
# steep, and each part takes either with equal chance. Beta never passes the 300 used throughout the study.
BROADSIDE, STEEP = 1.9, 0.5
# Added after the main result, to see what drives it. Each uses the same sets, and was fixed before it ran.
#   centered: every beta, before and after the glide too, is scaled down so that its typical value is the drawn one
#   steep: lifting parts always take the steep angle
#   steady: the first L/D and the drawn beta throughout, as in the first test of long glides
CASES = ("main", "centered", "steep", "steady")
SETS = {64095: (20000, 24), 64109: (20100, 24), 64124: (21000, 40), 64129: (22000, 40), 64134: (23000, 40)}  # time: first seed, sets


def polar(angle):
    a = np.radians(angle)
    f = (1 - np.tanh((angle - 14) / 6)) / 2
    return f * 5.2 * np.sin(a) + (1 - f) * 0.95 * np.sin(2 * a), f * (0.1 + 5 * np.sin(a) ** 2) + (1 - f) * BROADSIDE * np.sin(a) ** 2


def table():
    """Drag coefficient at the shallow and the steep angle for each L/D from 0.1 to 2."""
    ratio = np.linspace(*G.GLIDE["ratio"], 96)
    fine = np.linspace(0, 90, 9001)
    top = fine[np.argmax(polar(fine)[0] / polar(fine)[1])]
    gap = lambda a, r: polar(a)[0] - r * polar(a)[1]  # noqa: E731
    low, high = (np.array([polar(brentq(gap, a, b, args=(r,)))[1] for r in ratio]) for a, b in ((0, top), (top, 90)))
    return ratio, low, high


POLAR = table()
# Typical (geometric mean) rise in beta over the parts of a glide, before the cap of 300.
RISE = float(np.exp((1 - G.STALLED) * np.mean([np.log(BROADSIDE / POLAR[k]) * w for k, w in ((1, 1 - STEEP), (2, STEEP))], axis=1).sum()))


def betas(beta, lifts, steep, constant=False):
    """Beta of every part. With no lift it is the drawn one."""
    beta = np.asarray(beta, float)[:, None]
    if constant:
        return np.broadcast_to(beta, lifts.shape).copy()
    ratio, low, high = POLAR
    drag = np.where(steep, np.interp(lifts, ratio, high), np.interp(lifts, ratio, low))
    return np.where(lifts == 0, beta, np.maximum(beta, np.minimum(S.MAIN["cap"], beta * BROADSIDE / drag)))


def solver():
    lib = S.CACHE / "lj-stall-drag.so"
    subprocess.run(["c++", "-std=c++17", "-shared", "-fPIC", "-O3", "scripts/stall_drag.cpp", "-o", str(lib)], check=True)
    native, p = ct.CDLL(str(lib.resolve())).stall_response, ct.c_void_p
    native.argtypes = [p, p, p, p, p, p, ct.c_int, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p]
    native.restype = None

    def run(launch, tests, ends, lifts, beta, volume, up=0.0, scale=1.0):
        launch, tests, ends, lifts, beta = (np.ascontiguousarray(a, float) for a in (launch, tests, ends, lifts, beta))
        volume = np.ascontiguousarray(volume, "<f4")
        out = np.empty((len(launch), 4 + len(NODES)))

        def part(sl):
            native(volume.ctypes.data, *(a[sl].ctypes.data for a in (launch, tests, ends, lifts, beta)), ends.shape[1], len(out[sl]), up,
                   NODES.ctypes.data, len(NODES), scale, out[sl].ctypes.data)
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(part, [slice(i, i + 512) for i in range(0, len(out), 512)]))
        return out
    return run


class Maker:
    """Stands in for the solver in release_spread.long_glides, which draws the lifts. This adds the drag of each part."""

    def __init__(self, case="main"):
        self.run, self.case = solver(), case

    def change(self, launch, row, ends, lifts, volume, up):
        # A generator tied to the schedule keeps the other draws of the set as they were.
        steep = np.random.default_rng([int(ends[0, 0] * 1e6), 3]).random(lifts.shape) < (1 if self.case == "steep" else STEEP)
        if self.case == "centered":
            row = [[max(1.0, row[0][0] / RISE), *row[0][1:]]]
        if self.case == "steady":
            lifts = np.repeat(lifts[:, :1], lifts.shape[1], 1)
        beta = betas([row[0][0]], lifts, steep, self.case == "steady")
        z = self.run(launch, row, ends, lifts, beta, volume, up, 0.5)
        share = np.diff(np.minimum(np.r_[0, ends[0, :-1], np.inf], z[0, 3])) if np.isfinite(z[0, 3]) else np.zeros(lifts.shape[1])
        self.last = [round(float(row[0][0]), 1), round(float(share @ beta[0] / max(share.sum(), 1e-9)), 1)]
        return z


def made(when, seed):
    """One set: landing points, seconds of glide, [first L/D, mean L/D, share with no lift, beta, mean beta] per group."""
    X.RUN, keep = MAKER, []
    change = MAKER.change

    def watch(*a):
        z = change(*a)
        keep.append((float(z[0, 3]), MAKER.last))
        return z
    MAKER.change = watch
    try:
        goals, held, lift = X.long_glides(when, seed, "changing")
    finally:
        MAKER.change = change
    used = [v for s, v in keep if s >= 120]
    return goals, held, [a + b for a, b in zip(lift, used)]


def gain(v, mode):
    return np.mean([q["gain"] for q in v["longer"]]) if "longer" in v else v[mode]["gain"]


def refit(pool, sets, steps, mode):
    """Every set once, then two longer runs of each one near the limit."""
    drawn = [(w, s, *made(w, s)) for w, s in sets]
    rows = []
    for v in pool.imap(X.hidden, [(w, s, goals, held, steps, (mode,)) for w, s, goals, held, _ in drawn], 1):
        rows.append(v)
        if len(rows) % 20 == 0:
            print(len(rows), flush=True)
    for v, m in zip(rows, drawn):
        v |= {"seed": m[1], "glide": m[4]}
    near = [k for k, v in enumerate(rows) if v[mode]["gain"] is not None and v[mode]["gain"] < 1.5]
    # 360 steps, as in the earlier tests.
    runs = pool.map(X.hidden, [(drawn[k][0], 7000 * n + drawn[k][1], *drawn[k][2:4], 360, (mode,)) for k in near for n in (1, 2)], 1)
    for n, k in enumerate(near):
        rows[k]["longer"] = [r[mode] for r in runs[2 * n:2 * n + 2]]
        print(rows[k], flush=True)
    for w in sorted({v["when"] for v in rows}):
        r = [v for v in rows if v["when"] == w]
        g = [99 if v[mode]["gain"] is None else gain(v, mode) for v in r]
        inside = [sum(bool(v[mode][k]) and v[mode][k][0] <= w + 3 and v[mode][k][2] >= w for v in r) for k in ("one", "apart")]
        print(X.clock([w]), len(r), "look like the real sites", sum(x <= X.LOOKS for x in g), "range held it", inside,
              "gains", np.round(np.sort(g), 2).tolist(), flush=True)
    return rows


def prepare(*, velocity_lead=0.):
    """The glides of shared_glide.py with lift and drag that change, and how good the wind shortcut is for them."""
    from local_air import releases
    run, tests, rng, n = solver(), G.draws(), np.random.default_rng(15), G.SAMPLES
    times = len(G.GTIMES)
    starts = releases(G.GTIMES, velocity_lead=velocity_lead)
    launch, every = np.repeat(starts, n, axis=0), np.tile(tests, (times, 1))
    ends, lifts = G.changes(tests[:, 2], rng)
    beta = betas(tests[:, 0], lifts, rng.random(lifts.shape) < STEEP)
    ends, lifts, beta = (np.tile(v, (times, 1)) for v in (ends, lifts, beta))
    true, offset = G.bearings(tests, starts)
    every[:, 1] = true.ravel()
    base, shape = G.weather(), (times, n, -1)
    mid = run(launch, every, ends, lifts, beta, base)
    up = (run(launch, every, ends, lifts, beta, base, 1.0)[:, :2] - run(launch, every, ends, lifts, beta, base, -1.0)[:, :2]) / 2
    np.savez(S.CACHE / "shared-stall.npz", land=mid[:, :2].reshape(shape).astype("f4"), held=mid[:, 3].reshape(shape)[..., 0].astype("f4"),
             nodes=mid[:, 4:].reshape(shape).astype("f4"), up=up.reshape(shape).astype("f4"), tests=tests, height=releases(G.GTIMES)[:, 3], offset=offset.astype("f4"))
    print("did not land", round(float(np.isnan(mid[:, 0]).mean()), 5), flush=True)


def shortcut(run, count=4000):
    """How far the quick wind response is from flying each glide again in the changed wind, m, 50/90/99%."""
    from local_air import releases
    rng, tests = np.random.default_rng(16), G.draws()
    pick, t = rng.choice(G.SAMPLES, count, replace=False), rng.integers(len(G.GTIMES), size=count)
    launch, rows = releases(G.GTIMES)[t], tests[pick].copy()
    rows[:, 1] = G.bearings(tests, releases(G.GTIMES))[0][t, pick]
    ends, lifts = G.changes(rows[:, 2], rng)
    steep, base = rng.random(lifts.shape) < STEEP, G.weather()
    cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / 2500) ** 2) * 9 + 1e-6 * np.eye(len(NODES))
    winds = [rng.multivariate_normal(np.zeros(len(NODES)), cov, 2) for _ in range(3)]
    out = {}
    for name, constant in (("changing drag", False), ("steady drag", True)):
        beta = betas(rows[:, 0], lifts, steep, constant)
        mid, miss = run(launch, rows, ends, lifts, beta, base), []
        for e, n in winds:
            full = run(launch, rows, ends, lifts, beta, G.weather(e, n))
            miss.append(np.linalg.norm(full[:, :2] - mid[:, :2] - np.column_stack([mid[:, 4:] @ e, mid[:, 4:] @ n]), axis=1))
        out[name] = np.round(np.nanpercentile(np.concatenate(miss), [50, 90, 99])).tolist()
    return out


def path(start, row, ends, lifts, beta, rho=1.0):
    """Landing point in still air of constant density, integrated separately for each part with DOP853."""
    from scipy.integrate import solve_ivp
    ahead = np.array([np.sin(np.radians(row[1])), np.cos(np.radians(row[1])), 0])
    stop, cuts = row[3] + row[4], [(row[3], 0.0, row[0])]
    for k, e in enumerate(ends):
        end = min(row[3] + e, stop) if k < len(ends) - 1 else stop
        if end > cuts[-1][0]:
            cuts.append((end, lifts[k], beta[k]))
    ground = lambda t, y: y[2]  # noqa: E731
    ground.terminal, ground.direction = True, -1
    t, y = 0.0, np.array(start[1:])
    for end, ratio, b in [*cuts, (1e5, 0.0, row[0])]:
        if end <= t:
            continue

        def rate(_, y):
            u = y[3:]
            speed, along = np.linalg.norm(u), u @ ahead
            normal = np.array([*(-u[2] * ahead[:2]), along]) / max(np.hypot(u[2], along), 1e-12)
            return np.r_[u, [0, 0, -9.80665] + rho * speed / (2 * b) * (normal * ratio * speed - u)]
        r = solve_ivp(rate, (t, end), y, method="DOP853", rtol=1e-9, atol=1e-6, events=ground)
        t, y = r.t[-1], r.y[:, -1]
        if r.t_events[0].size:
            return y[:2]


def check():
    from local_air import releases
    run, rng, n = solver(), np.random.default_rng(1), 60
    ratio, low, high = POLAR
    assert np.abs(np.interp([1.0], ratio, high) - 1.9 / 2).max() < 0.02 and low.max() < 0.13 and (high > low).all()
    still = np.zeros_like(G.weather())
    still[..., 3] = 1.0
    rows = np.column_stack([300 ** rng.random(n), rng.uniform(0, 360, n), rng.uniform(0.1, 2, n), rng.uniform(0, 30, n), np.exp(rng.uniform(np.log(60), np.log(1800), n))])
    ends, lifts = G.changes(rows[:, 2], rng)
    beta = betas(rows[:, 0], lifts, rng.random(lifts.shape) < STEEP)
    start = np.column_stack([np.full(n, 64000.0), np.zeros((n, 2)), np.full(n, 6000.0), rng.uniform(-150, 150, (n, 2)), rng.uniform(-80, 0, n)])
    want = np.array([path(*v) for v in zip(start, rows, ends, lifts, beta)])
    miss = np.linalg.norm(run(start, rows, ends, lifts, beta, still, 0.0, 0.5)[:, :2] - want, axis=1)
    launch = releases(rng.choice([64095.0, 64109, 64129], n))
    a, b = (run(launch, rows, ends, lifts, beta, G.weather(), 0.0, s)[:, :2] for s in (0.5, 0.125))
    step = np.linalg.norm(a - b, axis=1)
    out = {"separate_m": np.round(np.percentile(miss, [50, 90, 100]), 2).tolist(), "steps_m": np.round(np.percentile(step, [50, 90, 100]), 2).tolist(),
           "wind_shortcut_m": shortcut(run)}
    # The published changing-lift solver, from the library already built. It is not rebuilt here.
    lib = ct.CDLL(str((S.CACHE / "lj-shared-glide.so").resolve())).changing_response
    p = ct.c_void_p
    lib.argtypes, lib.restype = [p, p, p, p, p, ct.c_int, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p], None
    k = 3000
    rows = np.column_stack([300 ** rng.random(k), 360 * rng.random(k), rng.uniform(0.1, 2, k), rng.uniform(0, 30, k), np.exp(rng.uniform(np.log(10), np.log(1800), k))])
    launch, (ends, lifts), wind, old = releases(np.sort(rng.choice(G.GTIMES, k))), G.changes(rows[:, 2], rng), np.ascontiguousarray(G.weather(), "<f4"), np.empty((k, 4 + len(NODES)))
    lib(wind.ctypes.data, launch.ctypes.data, rows.ctypes.data, ends.ctypes.data, lifts.ctypes.data, G.PARTS, k, 0.3, NODES.ctypes.data, len(NODES), 1.0, old.ctypes.data)
    new = run(launch, rows, ends, lifts, betas(rows[:, 0], lifts, None, True), wind, 0.3)
    out["same_as_changing_lift"] = bool(np.array_equal(old, new, equal_nan=True))
    print(out)
    assert out["same_as_changing_lift"] and out["separate_m"][2] < 10
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--allowed", action="store_true")
    parser.add_argument("--case", choices=CASES, default="main")
    parser.add_argument("--steps", type=int, default=60)
    parser.add_argument("--workers", type=int, default=9)
    args = parser.parse_args()
    began = perf_counter()
    if args.check:
        new = {"check": check()}
    else:
        MAKER = Maker(args.case)
        if args.allowed and not (S.CACHE / "shared-stall.npz").exists():
            prepare()
        with Pool(args.workers) as pool:
            if args.allowed:
                new = X.earlier(pool, 200, ("stall",))
                new["real"] = [v["stall"] for v in pool.map(X.hidden, [(None, s, S.targets(), None, 360, ("stall",)) for s in (21, 31)], 1)]
                print("real sites", new["real"], flush=True)
                new["sets"] = refit(pool, [(w, s0 + s) for w, (s0, n) in SETS.items() for s in range(n // 2)], 2 * args.steps, "stall")
                new = {"allowed": new}
            elif args.case != "main":
                # The two earliest times hid nothing in the main case.
                new = {args.case: {"sets": refit(pool, [(w, s0 + s) for w, (s0, n) in SETS.items() if w > 64110 for s in range(n)], args.steps, "ahead")}}
            else:
                ratio, low, high = POLAR
                new = {"polar": {"ratio": [0.5, 1, 2], "shallow": np.interp([0.5, 1, 2], ratio, low).round(3).tolist(), "steep": np.interp([0.5, 1, 2], ratio, high).round(3).tolist(), "none": BROADSIDE},
                       "main": {"sets": refit(pool, [(w, s0 + s) for w, (s0, n) in SETS.items() for s in range(n)], args.steps, "ahead")}}
    file = json.loads(OUT.read_text()) if OUT.exists() else {}
    OUT.write_text(json.dumps(file | new, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
