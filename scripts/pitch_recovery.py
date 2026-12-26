"""What could shrink the nose-down effect after 17:48:31?

Extends pitch_model.py to 17:48:46 with the bank inferred from the flight path.
Run from the project root with NumPy and SciPy. See docs/pitch-recovery.md.
  python scripts/pitch_recovery.py             measured change and fits
  python scripts/pitch_recovery.py --recover   can the reports tell the cases apart?
  python scripts/pitch_recovery.py --vary      other banks, end times and stabilizer strength
"""
import os

# ruff: noqa: E402
for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import argparse
import json
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.optimize import differential_evolution, least_squares
import lift_history as lift
import pitch_model as pm

G, DATA, AREA = lift.G, lift.DATA, pm.AREA
T0, T1, STEP = 64090.0, 64126.0, 0.1
SIGMA = np.array([12.0, 1.0, 2.5, 1.0])  # m, m/s, m/s, deg. Height, groundspeed, vertical speed, track
FIRST = [pm.ONSET, (-1.0, 0.0), (5, 27)]  # the nose-down change: start, deg/s, seconds
START = (64106.0, 64122.0)
# Drag is not modelled. The measured force along the path sets the speed, with a small offset.
AIRFRAME = {k: v for k, v in pm.AIRFRAME.items() if k not in ("thrust", "glide")} | {"axial": (-0.05, 0.05)}
BASE = len(AIRFRAME) + len(pm.STATE)
HEAD = BASE + len(FIRST)
CASES = {
    "nothing changes": [],
    "fixed force": [],                              # effect falls as 1 / dynamic pressure
    "follows Mach": [(0.76, 0.90), (0, 150)],       # onset, deg nose up per unit of Mach
    "Mach trim": [(0, 40)],                         # deg of stabilizer per unit of Mach, at 0.15 deg/s
    "sudden": [START, (0, 8)],
    "two sudden": [START, (0, 8), (0.5, 12), (0, 8)],
    "steady": [START, (0, 3.0), (0.5, 15)],         # deg/s, seconds
    "trim back 0.11": [START, (0, 20), pm.TRIM],
    "trim back 0.15": [START, (0, 20), pm.TRIM],
    "trim back 0.44": [START, (0, 20), pm.TRIM],
    "rising air": [START, (0, 40), (0.5, 12)],      # m/s, time to grow
}


def bank(series):
    """Clock, tilt of the inferred force from the vertical plane, and force along the path in g."""
    s = np.array([r[:5] for r in series])
    return s[:, 0], np.arctan2(s[:, 2], s[:, 3]), s[:, 4]


def after(t, start):
    """Zero before the start and one after it, smoothed over one step."""
    return np.clip((t - start) / STEP + 0.5, 0, 1)


def simulate(p, kind, state, profile, tilt):
    height, density, temperature = profile
    mass, chord, gyration, slope, stability, damping, axial, dv, dh, dz = p[:BASE]
    first, x = p[BASE:HEAD], p[HEAD:]
    ve, vn, h0, climb = state
    w0 = lift.wind(T0)
    k = 1 + dv / np.hypot(ve, vn)
    u = np.stack([ve * k - w0[0], vn * k - w0[1], climb + dz])  # through the air
    h, zero = h0 + dh, 0 * dv
    q0 = 0.5 * np.interp(h, height, density) * (u**2).sum(0)
    trim = mass * G / (q0 * AREA)
    alpha, rate, stab = zero.copy(), zero.copy(), zero.copy()
    inertia = mass * gyration**2
    mach0 = qhold = None
    times = np.arange(T0, T1 + STEP / 2, STEP)
    out, extra = np.empty((len(times), 4, p.shape[1])), np.empty((len(times), 3, p.shape[1]))
    phi, push = np.interp(times, tilt[0], tilt[1]), np.interp(times, tilt[0], tilt[2])
    for i, t in enumerate(times):
        w = lift.wind(t)
        gust = zero
        if kind == "rising air":
            gust = x[1] * np.clip((t - x[0]) / x[2], 0, 1)
        a = np.stack([u[0], u[1], u[2] - gust])
        v = np.sqrt((a**2).sum(0))
        e = a / v
        side = np.hypot(e[0], e[1])
        right = np.stack([e[1] / side, -e[0] / side, zero])
        up = np.stack([-e[2] * e[0] / side, -e[2] * e[1] / side, side])
        rho, temp = np.interp(h, height, density), np.interp(h, height, temperature)
        q, mach = 0.5 * rho * v * v, v / np.sqrt(1.4 * 287.05 * temp)
        mach0 = mach if mach0 is None else mach0
        offset = first[1] * np.clip(t - first[0], 0, first[2])
        per = np.degrees(1 / slope)
        if kind == "fixed force":
            qhold = q if qhold is None else np.where(t <= 64111.0, q, qhold)
            offset = offset * np.where(t > 64111.0, qhold / q, 1)
        elif kind == "follows Mach":
            offset = offset + x[1] * np.maximum(mach - x[0], 0)
        elif kind == "Mach trim":
            stab = stab + np.clip(x[0] * (mach - mach0) - stab, -0.15 * STEP, 0.15 * STEP)
            offset = offset + stab * 0.14 * per
        elif kind == "sudden":
            offset = offset + after(t, x[0]) * x[1]
        elif kind == "two sudden":
            offset = offset + after(t, x[0]) * x[1] + after(t, x[0] + x[2]) * x[3]
        elif kind == "steady":
            offset = offset + x[1] * np.clip(t - x[0], 0, x[2])
        elif kind.startswith("trim back"):
            offset = offset + float(kind[10:]) * x[2] * per * np.clip(t - x[0], 0, x[1])
        # A change in vertical wind reaches the angle of attack through the air path.
        gust_alpha = gust / v if kind == "rising air" else 0
        cl = trim + slope * (alpha + gust_alpha)
        ratio = cl / trim
        c, s = np.cos(phi[i]), np.sin(phi[i])
        n = q * AREA * cl / (mass * G)
        acc = G * (n * (c * up + s * right) + (push[i] + axial) * e)
        acc[2] -= G
        out[i] = h, np.hypot(u[0] + w[0], u[1] + w[1]), u[2], np.degrees(np.arctan2(u[0] + w[0], u[1] + w[1]))
        extra[i] = ratio, offset, mach
        moment = stability * (alpha + gust_alpha - np.radians(offset)) + damping * chord / (2 * v) * rate
        # The path turns towards the lift, which takes angle of attack away.
        turn = G * (n - side * c) / v
        alpha = alpha + STEP * (rate - turn)
        rate = rate + STEP * q * AREA * chord * moment / inertia
        # u is the velocity through the air, so a change of wind alters it. Left out until December 25, 2026.
        u = u + STEP * acc - np.array([*(lift.wind(t + STEP) - w)[:2], 0])[:, None]
        h = h + STEP * u[2]
    return times, out, extra


def seen(d):
    use = (d["t"] >= T0) & (d["t"] <= T1)
    track = np.degrees(np.arctan2(d["x"][1], d["y"][1]))
    return d["t"][use], np.stack([d["geo"][use], d["gs"][use], d["rate"][use], track[use]], 1)


def fit(job):
    name, t, want, state, profile, tilt, seed, rounds = job
    place = (t - T0) / STEP
    i = np.minimum(place.astype(int), int(round((T1 - T0) / STEP)) - 1)
    f = (place - i)[:, None, None]
    ok = np.isfinite(want)[..., None]

    def error(p):
        out = simulate(p, name, state, profile, tilt)[1]
        return np.where(ok, out[i] * (1 - f) + out[i + 1] * f - np.nan_to_num(want)[..., None], 0)

    def score(p):
        with np.errstate(all="ignore"):
            return np.nan_to_num(((error(p) / SIGMA[:, None]) ** 2).sum((0, 1)), nan=1e9, posinf=1e9)

    every = np.array(list(AIRFRAME.values()) + pm.STATE + FIRST + CASES[name], float)
    best = differential_evolution(score, every, vectorized=True, updating="deferred", popsize=7, maxiter=rounds,
                                  tol=1e-6, seed=seed, polish=False)
    low, wide = every[:, 0], np.ptp(every, axis=1)

    def standardized(p):
        # Missing observations were masked in error(). A nonfinite prediction at
        # a measured time is a failed trajectory, never a zero residual.
        with np.errstate(over="ignore", invalid="ignore", divide="ignore"):
            e = error(p) / SIGMA[:, None]
        e[..., ~np.isfinite(e).all(axis=(0, 1))] = 1e5
        return e.reshape(-1, p.shape[1])

    def flat(z):
        return standardized((low + wide * z)[:, None])[:, 0]

    def slope(z):
        d = np.where(z > 0.5, -1e-4, 1e-4)
        r = standardized((low + wide * np.vstack([z, z + np.diag(d)])).T)
        return (r[:, 1:] - r[:, :1]) / d

    z = least_squares(flat, np.clip((best.x - low) / wide, 1e-6, 1 - 1e-6), slope, (0, 1), x_scale=0.1, max_nfev=60)
    refined = low + wide * z.x
    check = score(refined[:, None])[0]
    if check < best.fun and np.isclose(check, 2 * z.cost, rtol=1e-8):
        best.x, best.fun = refined, check
    p = best.x[:, None]
    times, out, extra = simulate(p, name, state, profile, tilt)
    late = t > 64111
    parts = (error(p)[..., 0] / SIGMA) ** 2
    if not (np.isfinite(out).all() and np.isfinite(extra).all() and np.isclose(parts.sum(), best.fun, rtol=1e-8)):
        raise ArithmeticError(f"Invalid recovery fit for {name}, seed {seed}")
    return {"name": name, "score": round(float(best.fun), 1), "after_31": round(float(parts[late].sum()), 1), "by_kind": np.round(parts.sum(0), 1).tolist(), "values": int(np.isfinite(want).sum()),
            "first": np.round(best.x[BASE:HEAD], 3).tolist(), "fit": np.round(best.x[HEAD:], 3).tolist(),
            "airframe": {k: round(float(v), 3) for k, v in zip(AIRFRAME, best.x)},
            "lift": np.round(extra[::10, 0, 0], 3).tolist(), "balance_deg": np.round(extra[::10, 1, 0], 2).tolist(), "p": np.round(best.x, 6).tolist()}


def ready():
    noise = json.loads((DATA / "lift-history.json").read_text())["noise"]
    d, _, profile = pm.setup(DATA / "a9ab17.json", noise)
    path = lift.trajectory(d, noise)
    k = int(np.argmin(np.abs(lift.GRID - T0)))
    state = (path["x"][0][k][1], path["y"][0][k][1], path["h"][0][k][0], path["h"][0][k][1])
    return noise, d, path, profile, state, bank(json.loads((DATA / "lift-history.json").read_text())["series"])


def measured(path, tilt, draws=1500):
    """Balance angle with the bank term, and the timing of its return, for each draw."""
    rows, base = lift.forces(path, draws=draws)
    rng = np.random.default_rng(4)
    a = {k: rng.uniform(*v, draws) for k, v in pm.AIRFRAME.items()}
    level = (lift.GRID >= lift.LEVEL[0]) & (lift.GRID <= lift.LEVEL[1])
    trim = a["mass"] * G / (np.median(rows[level, 4]) * 1000 * AREA)
    alpha = np.degrees(trim * (rows[:, 6] / base - 1) / a["lift_slope"])
    vel = np.stack([path[k][0][:, 1] for k in "xyh"], 1) - np.array([lift.wind(t) for t in lift.GRID])
    speed = np.linalg.norm(vel, axis=1)[:, None]
    flat = np.sqrt(1 - (vel[:, 2:] / speed) ** 2)
    phi = np.interp(lift.GRID, *tilt[:2])[:, None]
    body = np.gradient(alpha, lift.GRID, axis=0) + np.degrees(G * (rows[:, 0] - flat * np.cos(phi)) / speed)
    need = alpha + a["damping"] / a["stability"] * a["chord"] / (2 * speed) * body
    g = (lift.GRID >= 64106) & (lift.GRID <= 64128)
    t, y = lift.GRID[g], need[g]
    low = y[t <= 64116].min(0)
    peak = y[(t >= 64118)].max(0)
    def cross(share):
        level_ = low + share * (peak - low)
        start = np.argmin(np.where((t <= 64116)[:, None], y, 99), 0)
        return np.array([t[s + np.argmax(y[s:, j] > level_[j])] for j, s in enumerate(start)])
    q = lambda v: np.round(np.percentile(v, [50, 5, 95]), 2).tolist()  # noqa: E731
    ten, half, ninety = (cross(s) for s in (0.1, 0.5, 0.9))
    rows_ = [[float(b), *q(y[k])] for k, b in enumerate(t)]
    return {"lowest_deg": q(low), "highest_deg": q(peak), "change_deg": q(peak - low), "ten_percent": q(ten), "half": q(half),
            "ninety_percent": q(ninety), "seconds_10_to_90": q(ninety - ten), "series": rows_}


def varied(job):
    """One fit with a changed assumption. Runs in its own process."""
    global T1
    label, name, change, rounds = job
    _, d, _, profile, state, tilt = ready()
    T1 = change.get("end", 64126.0)
    kept = CASES[name]
    if "effect" in change:
        CASES[name] = [*kept[:2], (change["effect"] - 0.001, change["effect"] + 0.001)]
    t, want = seen(d)
    r = fit((name, t, want, state, profile, (tilt[0], tilt[1] * change.get("bank", 1), tilt[2]), 3, rounds))
    CASES[name] = kept
    return {"change": label, **{k: r[k] for k in ("name", "score", "values", "fit")}}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--recover", action="store_true")
    parser.add_argument("--vary", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--rounds", type=int, default=220)
    parser.add_argument("--workers", type=int, default=5)
    parser.add_argument("--output", type=Path, default=DATA / "pitch-recovery.json")
    args = parser.parse_args()
    began = perf_counter()
    noise, d, path, profile, state, tilt = ready()
    t, want = seen(d)
    if args.vary:
        stored = json.loads(args.output.read_text())
        jobs = [("stabilizer 0.14", k, {"effect": 0.14}, args.rounds) for k in CASES if k.startswith("trim back")]
        for label, change in (("bank x0.7", {"bank": 0.7}), ("bank x1.3", {"bank": 1.3}),
                              ("end 17:48:42", {"end": 64122.0}), ("end 17:48:52", {"end": 64132.0})):
            jobs += [(label, k, change, args.rounds) for k in ("sudden", "steady", "trim back 0.15", "follows Mach", "fixed force", "nothing changes")]
        with Pool(args.workers) as pool:
            stored["varied"] = pool.map(varied, jobs, chunksize=1)
        for r in stored["varied"]:
            print(*r.values())
        args.output.write_text(json.dumps(stored, separators=(",", ":")) + "\n")
        return
    if args.recover:
        stored = json.loads(args.output.read_text())
        truth = ["sudden", "steady", "trim back 0.15", "follows Mach"]
        jobs, label = [], []
        for name in truth:
            p = np.array(next(r["p"] for r in stored["cases"] if r["name"] == name))[:, None]
            clock, out, _ = simulate(p, name, state, profile, tilt)
            for seed in range(3):
                rng = np.random.default_rng(seed)
                late = t - rng.uniform(0, 0.45, len(t))
                fake = np.stack([np.interp(late, clock, out[:, k, 0]) for k in range(4)], 1)
                fake[:, 0] = np.round(fake[:, 0] / 7.62) * 7.62
                fake[:, 2] = np.round(fake[:, 2] / 0.325) * 0.325
                fake = fake + rng.normal(0, 1, fake.shape) * [4, 0.4, 0.5, 0.2]
                fake[~np.isfinite(want)] = np.nan
                for other in truth:
                    label.append((name, seed, other))
                    jobs.append((other, t, fake, state, profile, tilt, 5, args.rounds))
        with Pool(args.workers) as pool:
            res = pool.map(fit, jobs, chunksize=1)
        table = {}
        for (name, seed, other), r in zip(label, res):
            table.setdefault(name, {}).setdefault(other, []).append(r["score"])
        for k, v in table.items():
            print(k, v)
        stored["recovered"] = table
        args.output.write_text(json.dumps(stored, separators=(",", ":")) + "\n")
        print(f"{perf_counter() - began:.0f} s")
        return
    m = measured(path, tilt)
    print({k: v for k, v in m.items() if k != "series"}, flush=True)
    names = [k for k in CASES if k.startswith(args.only)]
    jobs = [(k, t, want, state, profile, tilt, seed, args.rounds) for seed in (3, 11) for k in names]
    with Pool(args.workers) as pool:
        res = pool.map(fit, jobs, chunksize=1)
    cases = []
    for k in names:
        runs = sorted((r for r in res if r["name"] == k), key=lambda r: r["score"])
        cases.append({**runs[0], "score_spread": round(runs[-1]["score"] - runs[0]["score"], 1)})
    for r in sorted(cases, key=lambda r: r["score"]):
        print(f"{r['name']:16s} {r['score']:8.1f} spread {r['score_spread']:6.1f} after 31 s {r['after_31']:8.1f} of {r['values']} {r['by_kind']} first {r['first']} fit {r['fit']}")
    print(f"{perf_counter() - began:.0f} s")
    args.output.write_text(json.dumps({"interval": [T0, T1], "sigma": SIGMA.tolist(), "measured": m, "cases": cases}, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
