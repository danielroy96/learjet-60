"""Did the West Palm Beach airport weather radar see the falling pieces? See docs/debris-radar.md.

  python scripts/debris_radar.py --power   how often made-up pieces would show, using control scans only
  python scripts/debris_radar.py --real    the search itself
  python scripts/debris_radar.py --limits  the radar's own filter, and the hit rate without it or with steady echoes

--limits was added after the hit rate came out low, and before --real was run. It does not change the search.

Everything below was fixed before --real was first run. LJ_CACHE holds the prepared atmosphere and launches,
and LJ_RADAR the TDJT Level II files, TDJT20261101_170119_V08 to _182517_V08, from NOAA's public archive.
"""
import argparse
import json
import math
import os
import pickle
from hashlib import sha256
from multiprocessing import Pool
from pathlib import Path

import numpy as np

import shared_release as S

OUT = S.DATA / "debris-radar.json"
RAW = Path(os.getenv("LJ_RADAR", S.CACHE))
VOLUMES = "170119 170718 171318 171918 172518 173118 173718 174318 174918 175518 180118 180718 181317 181917 182517".split()
CYCLE, FIRST = 360.0, 8                     # s between volumes, and the volume that began at 17:49:18
RADAR = (26.688, -80.273, 133 * 0.3048)
SITE = (26.632833, -80.113077)
EARTH = 6371000 * 4 / 3
BEAM, WAVE, PULSE, GATE = 0.55, 0.0533, 165.0, 150.0  # degrees, m, m, m
CUT = ((1, 10.0), (2, 24.0))                # dB above both neighbors, one and two gates away, that the radar removes
RELEASE = (64095.0, 64168.0)                # s, high point to the last release in the main estimate
DRAG = (3.0, 60.0)                          # kg/m2, evenly by ratio
AREA = (0.3, 0.6)                           # m2, middle, and spread in natural logs, of one face
NEAR = 600.0                                # m, how close a fall must land before it is moved onto the site: 1.5 m/s for 400 s
TURNS = [a for a in range(-90, 91, 15)]
CLEAR = 2                                   # volumes either side of the accident with no unturned control
PASS = 0.99                                 # share of controls that a sighting must beat
STEP = 2.0
STEADY = 0.15                               # m2, an echo that never flickers, for --limits
BRIGHT = (1.0, 10.0, 100.0)               # made-up pieces as reflective as flat plates, and more so
LOW = -10.0                                 # dBZ given to gates with no return
EDGES = np.r_[-60, np.arange(-12, 34, 2.0), 90]
SIGNAL = np.arange(-25, 60, 5.0)


def sweeps(name):
    from metpy.io import Level2File
    from scipy.ndimage import median_filter
    out = []
    for s in Level2File(str(RAW / f"TDJT20261101_{name}_V08")).sweeps:
        head = [r[0] for r in s]
        if len(s) < 300 or b"REF" not in s[0][4] or s[0][4][b"REF"][0].gate_width > 0.2:
            continue
        az = np.array([h.az_angle for h in head])
        o = np.argsort(az)
        r = np.array([np.ma.filled(np.ma.asarray(x[4][b"REF"][1][:240], float), np.nan) for x in s])[o]
        r = np.where(np.isfinite(r), r, LOW)
        back = median_filter(np.pad(r, ((4, 4), (0, 0)), "wrap"), size=(9, 13), mode="nearest")[4:-4]
        out.append(dict(volume=name, az=az[o], t=np.array([h.time_ms / 1000 for h in head])[o], el=float(np.median([h.el_angle for h in head])),
                        first=s[0][4][b"REF"][0].first_gate * 1000, r=r.astype("f4"), back=back.astype("f4")))
    return out


def falls(n=40000, seed=5):
    """Fall paths from the flight path, each with its own release, drag and wind error, as positions every 2 s."""
    from scipy.interpolate import RegularGridInterpolator
    from local_air import releases
    rng = np.random.default_rng(seed)
    grid = np.fromfile(S.CACHE / "lj-atmosphere", dtype="<f4").reshape(3, 36, 44, 141, 4)
    air = RegularGridInterpolator((np.array([17, 18, 19]) * 3600.0, np.arange(-48000, 57001, 3000.0), np.arange(-90000, 39001, 3000.0), np.arange(0, 14001, 100.0)),
                                  grid, bounds_error=False, fill_value=None)
    grid_t = np.arange(RELEASE[0], RELEASE[1] + 0.1, 0.5)
    rows = releases(grid_t)
    pick = rng.integers(len(grid_t), size=n)
    t, x, v = rows[pick, 0].copy(), rows[pick, 1:4].copy(), rows[pick, 4:7].copy()
    beta = np.exp(rng.uniform(*np.log(DRAG), n))
    o = S.MAIN
    k = len(S.NODES)
    cov = np.exp(-0.5 * ((S.NODES[:, None] - S.NODES) / o["depth"]) ** 2) * o["spread"] ** 2 + 1e-6 * np.eye(k)
    error = rng.normal(size=(n, 2, k)) @ np.linalg.cholesky(cov).T + S.radar().T
    start, born = t.copy(), t.copy()
    times = np.arange(RELEASE[0], RELEASE[0] + 1300, STEP)
    path = np.full((n, len(times), 3), np.nan, "f4")
    down = np.full(n, np.nan)
    land = np.full((n, 2), np.nan)
    live = np.arange(n)
    now = RELEASE[0]
    dt = 0.25
    while len(live) and now < times[-1]:
        # Positions on the shared clock, then one step for every piece already released.
        if abs((now - RELEASE[0]) % STEP) < 1e-6:
            path[live, int(round((now - RELEASE[0]) / STEP))] = np.where((born[live] <= now)[:, None], x[live], np.nan)
        fast = now < RELEASE[1] + 25
        dt = 0.25 if fast else 1.0
        go = live[born[live] <= now + 1e-6]
        a = air(np.column_stack([np.full(len(go), now), x[go, 1], x[go, 0], np.clip(x[go, 2], 0, 13900)]))
        j = np.clip(np.searchsorted(S.NODES, x[go, 2]) - 1, 0, k - 2)
        f = np.clip((x[go, 2] - S.NODES[j]) / (S.NODES[j + 1] - S.NODES[j]), 0, 1)
        w = a[:, :3].copy()
        w[:, :2] += error[go, :, j] * (1 - f)[:, None] + error[go, :, j + 1] * f[:, None]
        rho = a[:, 3]
        if fast:  # implicit in drag, so it stays stable
            rel = v[go] - w
            c = 0.5 * rho * np.linalg.norm(rel, axis=1) / beta[go]
            v[go] = w + (rel - np.array([0, 0, 9.80665]) * dt) / (1 + c * dt)[:, None]
        else:     # a settled fall
            v[go] = w - np.array([0, 0, 1]) * np.sqrt(2 * beta[go] * 9.80665 / rho)[:, None]
        before = x[go].copy()
        x[go] += v[go] * dt
        hit = x[go, 2] <= 0
        g = go[hit]
        s = before[hit, 2] / (before[hit, 2] - x[g, 2])
        land[g] = before[hit, :2] + (x[g, :2] - before[hit, :2]) * s[:, None]
        down[g] = now + s * dt
        live = live[~np.isin(live, g)]
        now = round(now + dt, 6)
    return times, path, start, beta, down, land


def batch(k):
    """One set of falls, keeping those that land near any site."""
    times, *rows = falls(seed=[5, k])
    near = (np.linalg.norm(rows[4][:, None] - S.targets(), axis=2) < 3 * NEAR).any(1)
    return [times] + [v[near] for v in rows]


def library(pool, per=1500, seed=6):
    """For each piece, falls that land close to its site, moved onto it as a small steady extra wind would."""
    rng = np.random.default_rng(seed)
    kept = pool.map(batch, range(8), 1)
    times, goals = kept[0][0], S.targets()
    path, start, beta, down, land = (np.concatenate(v) for v in zip(*(k[1:] for k in kept)))
    out = []
    for goal in goals:
        gap = land - goal
        w = np.nan_to_num(np.exp(-0.5 * (gap**2).sum(1) / NEAR**2))
        ids = rng.choice(len(w), per, p=w / w.sum())
        shift = -gap[ids] + rng.normal(0, S.MAIN["place"], (per, 2))
        part = np.clip((times[None] - start[ids, None]) / (down[ids] - start[ids])[:, None], 0, 1)
        p = path[ids].copy()
        p[..., :2] += shift[:, None] * part[..., None]
        out.append(dict(path=p, size=round(float(w.sum() ** 2 / (w**2).sum())), start=start[ids], beta=beta[ids], down=down[ids]))
    return times, out


def polar(p):
    """Bearing in degrees, slant range in m and elevation in degrees, with the usual 4/3 earth."""
    e = p[..., 0] - (RADAR[1] - SITE[1]) * 99584
    n = p[..., 1] - (RADAR[0] - SITE[0]) * 110798
    s = np.hypot(e, n)
    z = p[..., 2] + S.GROUND - RADAR[2] - s * s / (2 * EARTH)
    return np.degrees(np.arctan2(e, n)) % 360, np.hypot(s, z), np.degrees(np.arctan2(z, s))


def beam_across(x):
    """Two-way gain, averaged while the radar turns through one degree."""
    q = np.linspace(-0.5, 0.5, 21)
    return np.exp(-8 * math.log(2) * ((np.asarray(x)[..., None] - q) / BEAM) ** 2).mean(-1)


def full(slant):
    """dBZ that a target of 1 m2 adds at the center of the beam."""
    volume = np.pi * (slant * math.radians(BEAM)) ** 2 * PULSE / (8 * math.log(2))
    return 10 * np.log10(WAVE**4 / (np.pi**5 * 0.93) / volume * 1e18)


def section(rng, n):
    """Radar cross section in m2 of flat tumbling pieces, averaged over one look."""
    area = AREA[0] * np.exp(AREA[1] * rng.normal(size=n))
    long = rng.uniform(1, 4, n)
    a, b = np.sqrt(area * long), np.sqrt(area / long)
    # A look lasts about 40 ms, in which a piece turning once or three times a second sweeps 15 to 45 degrees.
    axis, nose = rng.normal(size=(2, n, 3))
    axis /= np.linalg.norm(axis, axis=1, keepdims=True)
    nose /= np.linalg.norm(nose, axis=1, keepdims=True)
    angle = np.radians(rng.uniform(15, 45, n))[:, None] * np.linspace(-0.5, 0.5, 60)
    c, s = np.cos(angle)[..., None], np.sin(angle)[..., None]
    look = nose[:, None] * c + np.cross(axis, nose)[:, None] * s + axis[:, None] * (axis * nose).sum(1)[:, None, None] * (1 - c)
    k = 2 / WAVE
    peak = 4 * np.pi * (area[:, None] * look[..., 2]) ** 2 / WAVE**2
    return (peak * (np.sinc(k * a[:, None] * look[..., 0]) * np.sinc(k * b[:, None] * look[..., 1])) ** 2).mean(1) + 0.005


def crossing(q, times, seen, lag, turn):
    """The ray and gate that hold each fall in one sweep, and the expected gain."""
    bearing, slant, up = seen
    t = q["t"] - lag
    guess = np.full(len(bearing), np.median(t))
    for _ in range(3):
        j = np.clip(np.round((guess - times[0]) / STEP).astype(int), 0, len(times) - 1)
        i = np.arange(len(bearing))
        az = (bearing[i, j] + turn) % 360
        ray = np.searchsorted(q["az"], np.nan_to_num(az))
        n = len(q["az"])
        lo, hi = (ray - 1) % n, ray % n
        far = lambda r: np.abs((q["az"][r] - az + 180) % 360 - 180)  # noqa: E731,B023
        ray = np.where(far(lo) <= far(hi), lo, hi)
        guess = t[ray]
    return ray, slant[i, j], (az - q["az"][ray] + 180) % 360 - 180, up[i, j] - q["el"]


def place(q, ray, slant, across, off, area):
    """Add one point target to a sweep, then apply the radar's own filter. Returns the changed rows."""
    n, m = q["r"].shape
    rows = (ray + np.arange(-2, 3)) % n
    r = q["r"][rows].copy()
    g = (slant - q["first"]) / GATE
    gates = np.arange(max(int(g) - 4, 3), min(int(g) + 6, m - 3))
    shape = np.clip(1 - np.abs(gates - g) * GATE / PULSE, 0, None) ** 2
    gain = beam_across(((across + q["az"][ray] - q["az"][rows] + 180) % 360 - 180)) * np.exp(-8 * math.log(2) * (off / BEAM) ** 2)
    r[:, gates] = 10 * np.log10(10 ** (r[:, gates] / 10) + 10 ** (full(slant) / 10) * area * gain[:, None] * shape)
    bad = np.zeros(r.shape, bool)
    for k, limit in CUT:
        bad[:, gates] |= (r[:, gates] - np.maximum(r[:, gates - k], r[:, gates + k])) > limit
    for a, b in zip(*np.nonzero(bad)):
        good = np.flatnonzero(~bad[a])
        r[a, b] = np.interp(b, good, r[a, good])
    return rows, r


def expected(slant, across, off):
    return full(slant) + 10 * np.log10(beam_across(across) * np.exp(-8 * math.log(2) * (off / BEAM) ** 2) + 1e-9)


def table(every, n=60000, seed=3):
    """How the echo above its surroundings is spread with and without a piece, from control scans only."""
    rng = np.random.default_rng(seed)
    pool = [q for q in every if abs(VOLUMES.index(q["volume"]) - FIRST) > CLEAR]
    size = section(rng, n)
    none, some = np.ones((2, len(EDGES) - 1)), np.ones((2, len(SIGNAL) + 1, len(EDGES) - 1))
    for k in range(n):
        q = pool[rng.integers(len(pool))]
        low = int(q["el"] > 0.5)
        ray, slant = int(rng.integers(len(q["az"]))), rng.uniform(12000, 22000)
        across, off = rng.uniform(-0.5, 0.5), rng.uniform(-0.6, 0.6)
        g = int(round((slant - q["first"]) / GATE))
        b = q["back"][ray, g]
        none[low, np.searchsorted(EDGES, q["r"][ray, g] - b) - 1] += 1
        rows, r = place(q, ray, slant, across, off, size[k])
        s = np.searchsorted(SIGNAL, expected(slant, across, off) - b)
        some[low, s, np.searchsorted(EDGES, r[2, g] - b) - 1] += 1
    prior = none[:, None] / none.sum(1)[:, None, None]
    some = some - 1 + 20 * prior  # lean on the case without a piece where there are few samples
    return np.log(some / some.sum(2, keepdims=True)) - np.log(prior)


def score(every, tables, times, pieces, shift, turn, changed=None):
    """Log of the average likelihood ratio of each piece's falls, for one control or the accident itself."""
    lag = shift * CYCLE
    out, best = [], []
    for m, p in enumerate(pieces):
        total = np.zeros(len(p["path"]))
        for n, q in enumerate(every):
            if q["t"].min() - lag < RELEASE[0] or q["t"].max() - lag > times[-1] or np.nanmax(p["down"]) < q["t"].min() - lag:
                continue
            ray, slant, across, off = crossing(q, times, p["seen"], lag, turn)
            ok = np.isfinite(slant) & (np.abs(off) < 0.6) & (slant < 34000)
            if not ok.any():
                continue
            g = np.round((slant[ok] - q["first"]) / GATE).astype(int)
            r = q["r"][ray[ok], g]
            if changed is not None and n in changed:
                rows, new = changed[n]
                r = new[ray[ok], g]
            b = q["back"][ray[ok], g]
            s = np.searchsorted(SIGNAL, expected(slant[ok], across[ok], off[ok]) - b)
            total[ok] += tables[int(q["el"] > 0.5), s, np.searchsorted(EDGES, r - b) - 1]
        top = total.max()
        out.append(float(top + np.log(np.exp(total - top).mean())))
        best.append(int(total.argmax()))
    return out, best


def hide(every, times, pieces, shift, turn, rng, bright=1.0):
    """Put one made-up falling piece at each site into control scans."""
    lag, changed, marks = shift * CYCLE, {}, 0
    for p in pieces:
        j = rng.integers(len(p["path"]))
        one = [v[j : j + 1] for v in p["seen"]]
        for n, q in enumerate(every):
            if q["t"].min() - lag < RELEASE[0] or q["t"].max() - lag > times[-1]:
                continue
            ray, slant, across, off = (v[0] for v in crossing(q, times, one, lag, turn))
            if not np.isfinite(slant) or abs(off) > 0.8:
                continue
            base = q if n not in changed else q | {"r": changed[n][1]}
            rows, r = place(base, int(ray), slant, across, off, section(rng, 1)[0] * bright)
            new = base["r"].copy()
            new[rows] = r
            changed[n] = None, new
            marks += abs(off) < 0.3
    return changed, marks


def controls():
    last = len(VOLUMES) - 1 - FIRST - 2  # the falls can span three volumes
    shifts = range(-FIRST, last + 1)
    return [(k, a) for k in shifts for a in TURNS if not (abs(k) <= CLEAR and abs(a) < 15)]


def saved(name, words, make):
    """Keep a slow step in a file until the settings behind it change."""
    file, key = S.CACHE / f"lj-debris-{name}.pkl", sha256(repr(words).encode()).hexdigest()
    if file.exists():
        old, value = pickle.loads(file.read_bytes())
        if old == key:
            return value
    value = make()
    file.write_bytes(pickle.dumps((key, value)))
    return value


def setup(workers=4):
    """Prepare once and share through files, so that every worker uses the same falls."""
    with Pool(workers) as pool:
        scans = saved("scans", (VOLUMES, LOW), lambda: sum(pool.map(sweeps, VOLUMES, 1), []))
        lib = saved("falls", (RELEASE, DRAG, NEAR, STEP, S.MAIN), lambda: library(pool))
    return scans, lib, saved("table", (BEAM, WAVE, PULSE, CUT, AREA, CLEAR, LOW, EDGES.tolist(), SIGNAL.tolist()), lambda: table(scans))


def start():
    global ALL, LIB, TABLE
    ALL, LIB, TABLE = (pickle.loads((S.CACHE / f"lj-debris-{k}.pkl").read_bytes())[1] for k in ("scans", "falls", "table"))
    for p in LIB[1]:
        p["seen"] = [v.astype("f4") for v in polar(p["path"].astype(float))]


def one(job):
    kind, shift, turn, seed, bright = job
    rng = np.random.default_rng([seed, shift + 50, turn + 500])
    changed, marks = hide(ALL, *LIB, shift, turn, rng, bright) if kind == "hidden" else (None, 0)
    s, _ = score(ALL, TABLE, *LIB, shift, turn, changed)
    return kind, shift, turn, bright, s, int(marks)


def spikes():
    """How far single gates stand above or below both neighbors. A filter for small targets cuts off the spikes only."""
    bins = np.arange(0.25, 20.5, 1.0)
    up, down = np.zeros((2, len(bins) - 1), int)
    for q in setup()[0]:
        r = np.where(q["r"] > LOW, q["r"], np.nan)[:, 20:]
        a, b, c = r[:, :-2], r[:, 2:], r[:, 1:-1]
        ok = np.isfinite(a) & np.isfinite(b) & np.isfinite(c)
        up += np.histogram((c - np.maximum(a, b))[ok], bins)[0]
        down += np.histogram((np.minimum(a, b) - c)[ok], bins)[0]
    return {"from": bins[:-1].tolist(), "spikes": up.tolist(), "dips": down.tolist()}


def altered(cut, steady):
    global CUT, section, TABLE
    start()
    CUT = cut
    if steady:
        section = lambda rng, n: np.full(n, STEADY)  # noqa: E731
    TABLE = table(ALL, n=25000)


def limits(workers):
    out = {}
    for name, cut, steady in (("no filter", (), False), ("steady echo", CUT, True), ("no filter, steady echo", (), True)):
        jobs = [("none", k, r, 0, 1.0) for k, r in controls()] + [("hidden", k, r, s, 1.0) for s in range(1, 6) for k, r in controls()]
        with Pool(workers, initializer=altered, initargs=(cut, steady)) as pool:
            rows = pool.map(one, jobs, 4)
        total = {k: np.array([sum(r[4]) for r in rows if r[0] == k]) for k in ("none", "hidden")}
        out[name] = round(float((total["hidden"] > np.quantile(total["none"], PASS)).mean()), 3)
        print(name, out[name], flush=True)
    return out


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--power", action="store_true")
    a.add_argument("--real", action="store_true")
    a.add_argument("--limits", action="store_true")
    a.add_argument("--workers", type=int, default=3)
    a = a.parse_args()
    out = json.loads(OUT.read_text()) if OUT.exists() else {}
    sizes = [p["size"] for p in setup()[1][1]]
    if a.limits:
        out |= {"filter": spikes(), "without": limits(a.workers)}
    with Pool(a.workers, initializer=start) as pool:
        if a.power:
            jobs = [("none", k, r, 0, 1.0) for k, r in controls()] + [("hidden", k, r, s, b) for b in BRIGHT for s in range(1, 6) for k, r in controls()]
            rows = pool.map(one, jobs, 4)
            none = np.array([r[4] for r in rows if r[0] == "none"])
            limit = float(np.quantile(none.sum(1), PASS))
            each = np.quantile(none, PASS, axis=0)
            out |= {"controls": len(none), "limit": round(limit, 2), "each": np.round(each, 2).tolist(),
                    "spread": np.round(np.quantile(none.sum(1), [0.05, 0.5, 0.95]), 2).tolist(), "falls": sizes, "hidden": {}}
            for b in BRIGHT:
                h = np.array([r[4] for r in rows if r[0] == "hidden" and r[3] == b])
                out["hidden"][str(b)] = {"seen": round(float((h.sum(1) > limit).mean()), 3), "each": np.round((h > each).mean(0), 3).tolist(),
                                         "median": round(float(np.median(h.sum(1))), 2), "looks": float(np.median([r[5] for r in rows if r[0] == "hidden" and r[3] == b]))}
            out["none"] = [[r[1], r[2], round(sum(r[4]), 2)] for r in rows if r[0] == "none"]
            print({k: v for k, v in out.items() if k != "none"})
        if a.real:
            _, _, _, _, s, _ = pool.apply(one, (("real", 0, 0, 0, 1.0),))
            none = np.array([r[2] for r in out["none"]])
            out["real"] = {"total": round(sum(s), 2), "beats": round(float((none < sum(s)).mean()), 3), "each": np.round(s, 2).tolist()}
            print(out["real"])
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
