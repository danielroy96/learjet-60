"""Pitch response of a point-mass Learjet with one rotational freedom.

Asks which nose-down disturbance reproduces the first 23 s of the upset.
Run from the project root with NumPy and SciPy. See docs/pitch-model.md.
"""
import os

# ruff: noqa: E402
for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import argparse
import json
import math
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.optimize import differential_evolution
import lift_history as lift

G, DATA = lift.G, lift.DATA
T0, T1, STEP = 64090.0, 64113.0, 0.05
SIGMA = lift.SIGMA
AREA = 24.57  # m2
# Ranges searched for the airframe. Sources and gaps are in the document.
AIRFRAME = {
    "mass": (8000, 9500),          # kg
    "chord": (2.02, 2.05),         # m, mean aerodynamic chord
    "gyration": (2.8, 3.2),        # m, pitch radius of gyration
    "lift_slope": (5.0, 6.5),      # per rad
    "stability": (-2.6, -0.4),     # Cm per rad of angle of attack
    "damping": (-30.0, -12.0),     # Cm_q + Cm_alphadot per rad
    "thrust": (0.03, 0.13),        # thrust / weight
    "glide": (11.0, 16.0),         # lift / drag in level flight
}
STATE = [(-3, 3), (-15, 15), (-3, 3)]  # errors in the starting speed, height and climb
ONSET = (64086.0, 64105.0)
# Bombardier's estimate of the pull force (lb) for level flight in a Learjet 55, for each trim
# setting (deg) and speed (kt). NTSB docket ERA25MA106, operations attachment 26.
LEARJET_55 = {
    "speeds": [174, 180, 182, 185, 187, 192, 194, 198, 204, 209, 218, 238, 242],
    "weight": 20830 * 0.45359, "cg": 0.1685,
    "pull": {5.5: [9.7, 5.3, 3.8, 1.4, -0.1, -4.1, -5.8, -9.3, -14.6, -19.3, -28, -49.1, -53.5],
             5.0: [17.1, 13.1, 11.7, 9.6, 8.2, 4.6, 3.1, 0, -4.9, -9.1, -17, -36.1, -40.1],
             4.5: [24.5, 20.9, 19.7, 17.8, 16.6, 13.4, 12, 9.2, 4.8, 1.1, -6, -23.1, -26.7],
             3.97: [32.4, 29.2, 28.1, 26.5, 25.4, 22.6, 21.4, 19, 15.2, 11.9, 5.7, -9.3, -12.5]},
}
TRIM = (0.09, 0.22)  # change in balanced lift coefficient per degree of stabilizer. See trim_data
CASES = {
    # Disturbances are a change in trimmed angle of attack (deg) or in vertical wind (m/s).
    "step": [ONSET, (-15, 0)],
    "ramp": [ONSET, (-2.0, 0), (1, 25)],               # deg/s, duration
    "gust": [ONSET, (-60, 0), (0.5, 25)],              # change, time to grow
    "gust-20": [ONSET, (-20, 0), (0.5, 25)],
    "gust-10": [ONSET, (-10, 0), (0.5, 25)],
    "step+gust-10": [ONSET, (-15, 0), (-10, 0), (0.5, 15)],
    "step+gust-20": [ONSET, (-15, 0), (-20, 0), (0.5, 15)],
    # Stability also changes at the event. The best answers leave almost none, and wider limits made the search miss them.
    "step-loose": [ONSET, (-2, 0), (-0.3, 0.3)],
    "two steps": [ONSET, (-8, 0), (0.5, 15), (-8, 0)],
    "gust+ramp": [ONSET, (-2.0, 0), (1, 25), (-20, 20), (0.5, 15)],
    # Steady stabilizer movement in deg/s, then a stop. 0.11 and 0.44 are the slow and fast
    # Learjet 35A rates, 0.15 covers the longer Model 60 travel in the same time, and 0.027
    # is the Learjet 23 autopilot rate.
    "trim-0.027": [ONSET, (0, 27), TRIM],
    "trim-0.11": [ONSET, (0, 27), TRIM],
    "trim-0.15": [ONSET, (0, 27), TRIM],
    "trim-0.44": [ONSET, (0, 10), TRIM],
    "none": [],
}


def simulate(p, kind, state, profile, end=T1):
    """Longitudinal motion with controls fixed. One column of p per trial."""
    height, density, temperature = profile
    mass, chord, gyration, slope, stability, damping, thrust, glide, dv, dh, dz = p[:11]
    x = p[11:]
    track = lift.TRACK
    def tail(t):
        w = lift.wind(t)
        return w[0] * math.sin(track) + w[1] * math.cos(track)
    ground, h0, climb = state
    ux, uz, h = ground - tail(T0) + dv, climb + dz, h0 + dh
    rho0 = np.interp(h, height, density)
    q0 = 0.5 * rho0 * (ux**2 + uz**2)
    trim = mass * G / (q0 * AREA)  # lift coefficient that balances weight
    theta = np.arctan2(uz, ux)     # measured from the trimmed attitude
    rate, inertia = 0 * ux, mass * gyration**2
    times = np.arange(T0, end + STEP / 2, STEP)
    out = np.empty((len(times), 4, p.shape[1]))
    for k, t in enumerate(times):
        dtrim = w = 0 * ux
        if kind == "step" or kind.startswith("step+"):
            dtrim = (t >= x[0]) * x[1]
        firm = stability
        if kind == "step-loose":
            dtrim = (t >= x[0]) * x[1]
            firm = np.where(t >= x[0], x[2], stability)
        if kind == "two steps":
            dtrim = (t >= x[0]) * x[1] + (t >= x[0] + x[2]) * x[3]
        if kind in ("ramp", "gust+ramp"):
            dtrim = x[1] * np.clip(t - x[0], 0, x[2])
        if kind.startswith("trim-"):
            dtrim = -float(kind[5:]) * x[2] * np.degrees(1 / slope) * np.clip(t - x[0], 0, x[1])
        if "gust" in kind:
            size, grow = {"step": (2, 3), "gust+": (3, 4)}.get("step" if kind.startswith("step+") else kind[:5], (1, 2))
            size, grow = x[size], x[grow]
            w = size * np.clip((t - x[0]) / grow, 0, 1)
        az = uz - w
        v = np.hypot(ux, az)
        flight = np.arctan2(az, ux)
        alpha = theta - flight     # change from trim, rad
        rho = np.interp(h, height, density)
        q = 0.5 * rho * v * v
        mach = v / np.sqrt(1.4 * 287.05 * np.interp(h, height, temperature))
        cl = trim + slope * alpha
        ratio = cl / trim
        # The same drag law as lift_history.py, plus a drag rise above Mach 0.8.
        cd = trim / glide * (0.6 + 0.4 * ratio**2) * (1 + 8 * np.maximum(mach - 0.8, 0))
        lx, lz = -np.sin(flight), np.cos(flight)
        dx, dz_ = -np.cos(flight), -np.sin(flight)
        force = q * AREA / mass
        ax = force * (cl * lx + cd * dx) + thrust * G * np.cos(theta)
        az_ = force * (cl * lz + cd * dz_) + thrust * G * np.sin(theta) - G
        out[k] = h, ux + tail(t), uz, ratio
        moment = firm * alpha - stability * np.radians(dtrim) + damping * chord / (2 * v) * rate
        rate = rate + STEP * q * AREA * chord * moment / inertia
        theta = theta + STEP * rate
        # ux is the speed through the air, so a change of wind alters it. Left out until December 25, 2026.
        ux, uz = ux + STEP * ax - (tail(t + STEP) - tail(t)), uz + STEP * az_
        h = h + STEP * uz
    return times, out


def fit(job):
    name, kind, bounds, d, state, profile, seed = job
    use = (d["t"] >= T0) & (d["t"] <= T1)
    t, seen = d["t"][use], np.stack([d["geo"][use], d["gs"][use], d["rate"][use]], 1)
    place = (t - T0) / STEP
    i = np.minimum(place.astype(int), int((T1 - T0) / STEP) - 1)
    f = (place - i)[:, None, None]

    def residual(p):
        _, out = simulate(p, kind, state, profile)
        return out[i, :3] * (1 - f) + out[i + 1, :3] * f - seen[..., None]

    def score(p):
        return np.nan_to_num(((residual(p) / np.array(SIGMA)[:, None]) ** 2).sum((0, 1)), nan=1e9)

    every = list(AIRFRAME.values()) + STATE + bounds
    best = differential_evolution(score, every, vectorized=True, updating="deferred", popsize=8, maxiter=260,
                                  tol=1e-6, seed=seed, polish=False)
    p = best.x[:, None]
    _, out = simulate(p, kind, state, profile)
    return {"name": name, "score": round(float(best.fun), 1), "reports": int(3 * len(t)),
            "rms": np.round(np.sqrt((residual(p)[..., 0] ** 2).mean(0)), 2).tolist(),
            "airframe": {k: round(float(v), 3) for k, v in zip(AIRFRAME, best.x)},
            "fit": np.round(best.x[11:], 3).tolist(),
            "lift": np.round(out[::20, 3, 0], 3).tolist()}


def setup(path, noise):
    d = lift.load(path)
    smooth = lift.trajectory(d, noise)
    k = int(np.argmin(np.abs(lift.GRID - T0)))
    state = (math.hypot(smooth["x"][0][k][1], smooth["y"][0][k][1]), smooth["h"][0][k][0], smooth["h"][0][k][1])
    height = np.interp(lift.AIR[:, 0], d["t"], d["geo"])
    order = np.argsort(height)
    return d, state, (height[order], lift.AIR[order, 4], lift.AIR[order, 5])


def attitude(noise, draws=1200, *, path=None):
    """Pitch change and the trimmed angle of attack that would hold the measured lift."""
    if path is None:
        d = lift.load(DATA / "a9ab17.json")
        path = lift.trajectory(d, noise)
    rows, base = lift.forces(path, draws=draws)
    rng = np.random.default_rng(4)
    a = {k: rng.uniform(*v, draws) for k, v in AIRFRAME.items()}
    level = (lift.GRID >= lift.LEVEL[0]) & (lift.GRID <= lift.LEVEL[1])
    trim = a["mass"] * G / (np.median(rows[level, 4]) * 1000 * AREA)
    alpha = np.degrees(trim * (rows[:, 6] / base - 1) / a["lift_slope"])
    velocity = np.stack([path[k][0][:, 1] for k in "xyh"], 1) - np.array([lift.wind(t) for t in lift.GRID])
    speed = np.linalg.norm(velocity, axis=1)
    pitch = np.degrees(np.arcsin(velocity[:, 2] / speed))[:, None] + alpha
    rate = np.gradient(pitch, lift.GRID, axis=0)
    needed = alpha + a["damping"] / a["stability"] * a["chord"] / (2 * speed[:, None]) * rate
    use = (lift.GRID >= 64070) & (lift.GRID <= 64143)
    q = lambda x: np.percentile(x[use], [50, 5, 95], axis=1).T  # noqa: E731
    series = np.round(np.column_stack([lift.GRID[use], q(alpha), q(pitch), q(needed)]), 2).tolist()
    at = np.argmin(np.where(use, np.median(needed, axis=1), 9))
    return series, np.radians(needed[at]) * a["lift_slope"], 1000 * np.median(rows[at, 4])


def trim_data(rng, draws):
    """Stabilizer effect and cruise setting for a Learjet 60, scaled from the Learjet 55 forces."""
    v = np.array(LEARJET_55["speeds"]) * lift.KNOT
    q = 0.5 * 1.225 * v**2
    lifts = LEARJET_55["weight"] * G / (q * AREA)
    rows = [(1, i, c, f / p) for i, pull in LEARJET_55["pull"].items() for c, f, p in zip(lifts, pull, q)]
    rows = np.array(rows)
    fit = np.linalg.lstsq(rows[:, :3], rows[:, 3], rcond=None)[0]
    error = np.sqrt(np.mean((rows[:, 3] - rows[:, :3] @ fit) ** 2)) / np.ptp(rows[:, 3])
    known = -fit[1] / fit[2]   # balanced lift coefficient per degree, at the Learjet 55 cg
    # Balanced lift per degree is tail moment over static margin. The margin follows from an
    # assumed tail moment, then shifts with the cg and with the longer Model 60 fuselage.
    margin = rng.uniform(1.8, 3.2, draws) / np.degrees(known)
    moved = margin + LEARJET_55["cg"] - rng.uniform(0.05, 0.25, draws) + rng.uniform(-0.05, 0.05, draws)
    effect = np.where(moved > 0.1, known * margin / moved * rng.uniform(0.95, 1.15, draws), np.nan)
    return {"known": known, "zero": -fit[0] / fit[1], "force": -fit[1], "error": error, "effect": effect}


def before(noise, draws=2000):
    """Speed before the climb, and energy gained during it, from the open archive."""
    trace = json.loads((DATA / "a9ab17.json").read_text())["trace"]
    speeds = []
    for at in (63955, 64055, 64095):
        r = min((r for r in trace if r[4] is not None and r[5] is not None), key=lambda r: abs(r[0] - at))
        a = np.radians(r[5])
        u = np.hypot(*(r[4] * lift.KNOT * np.array([np.sin(a), np.cos(a)]) - lift.wind(r[0])[:2]))
        sound = np.sqrt(1.4 * 287.05 * np.interp(r[0], lift.AIR[:, 0], lift.AIR[:, 5]))
        speeds.append([r[0], round(u / lift.KNOT, 1), round(u / sound, 3)])
    path = lift.trajectory(lift.load(DATA / "a9ab17.json"), noise)
    rng, ends = np.random.default_rng(6), []
    for at in (64080.0, 64095.0):
        k = int(np.argmin(np.abs(lift.GRID - at)))
        s = [rng.multivariate_normal(path[a][0][k], path[a][1][k], draws) for a in "xyh"]
        ends.append(s[2][:, 0] + sum(q[:, 1] ** 2 for q in s) / (2 * G))
    gain = np.percentile((ends[1] - ends[0]) / 15, [50, 5, 95])
    # The same aircraft climbed from FL350 to FL370 earlier. See docs/climb-performance.md.
    return {"speeds": speeds, "energy_gain_m_s": np.round(gain, 1).tolist(), "earlier_climb_m_s": round(1252 * lift.FT / 60, 1)}


def equivalents(series, change_lift, dynamic, draws=20000):
    """Control movement that would give the largest needed change in trim."""
    rng = np.random.default_rng(5)
    low = min(series, key=lambda r: r[7])
    early = next(r for r in series if r[0] == 64094)
    draw = lambda a, b: rng.uniform(a, b, draws)  # noqa: E731
    stability = draw(*AIRFRAME["stability"])
    tail = draw(-0.10, -0.02)  # assumed tail lift coefficient in level flight. Download
    limits = lambda a: np.round(np.nanpercentile(a, [50, 5, 95]), 2).tolist()  # noqa: E731
    learjet = trim_data(rng, draws)
    stabilizer = -rng.choice(change_lift, draws) / learjet["effect"]
    # The marked takeoff range of the Model 60 sits 0.9 to 1.2 deg above the Learjet 55 table.
    cruise = learjet["zero"] + draw(0.9, 1.2) + draw(*AIRFRAME["mass"]) * G / (0.5 * 0.35 * 218**2 * AREA) / learjet["effect"]
    return {"utc_s": low[0], "trim_change_deg": low[7], "seconds": low[0] - early[0],
            "rate_deg_s": round((low[7] - early[7]) / (low[0] - early[0]), 3),
            "stabilizer_deg": limits(stabilizer),
            "lift_per_stabilizer_deg": limits(learjet["effect"]),
            "learjet_55": {"lift_per_deg": round(learjet["known"], 3), "fit_error": round(learjet["error"], 4)},
            "cruise_setting_deg": limits(cruise), "travel_left_deg": limits(cruise - draw(1.1, 1.35)),
            "pull_lb_per_deg": round(learjet["force"] * dynamic),
            "both_elevators_deg": limits(stabilizer * draw(1.8, 3.2) / draw(0.85, 1.35)),
            "left_elevator_lost_deg": limits(np.degrees(0.16 * 0.73 * -tail / stability))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path, help="second trace. Only its scores are stored")
    parser.add_argument("--keep-cases", action="store_true", help="reuse the stored fits")
    parser.add_argument("--only", default="", help="refit cases whose names start with this")
    parser.add_argument("--output", type=Path, default=DATA / "pitch-model.json")
    args = parser.parse_args()
    began = perf_counter()
    noise = json.loads((DATA / "lift-history.json").read_text())["noise"]
    kept = json.loads(args.output.read_text())["cases"] if args.output.exists() else []
    if args.keep_cases:
        cases = kept
    else:
        traces = [("open", DATA / "a9ab17.json", (3, 11))] + ([("second", args.compare, (3,))] if args.compare else [])
        jobs = []
        chosen = [k for k in CASES if k.startswith(args.only)]
        for label, path, seeds in traces:
            ready = setup(path, noise)
            jobs += [(label, (k, k, CASES[k], *ready, seed)) for seed in seeds for k in chosen]
        found = {}
        with Pool(4) as pool:
            for (label, _), r in zip(jobs, pool.imap(fit, [j for _, j in jobs])):
                found.setdefault((label, r["name"]), []).append(r)
                print(f"{perf_counter() - began:5.1f} s {label:6s} {r['name']:14s} {r['score']:8.1f} {r['rms']} {r['fit']}", flush=True)
        cases = [r for r in kept if args.only and not r["name"].startswith(args.only)]
        for k in chosen:
            runs = sorted(found["open", k], key=lambda r: r["score"])
            cases.append({**runs[0], "score_spread": round(runs[-1]["score"] - runs[0]["score"], 1)})
            if args.compare:
                cases[-1]["second_score"] = found["second", k][0]["score"]
    series, *largest = attitude(noise)
    result = {"equivalents": equivalents(series, *largest), "before": before(noise), "interval": [T0, T1], "sigma": SIGMA, "airframe": AIRFRAME, "cases": cases,
              "fields": ["utc_s", *(f"{a}_{b}" for a in ("alpha", "pitch", "needed") for b in ("deg", "low_5", "high_95"))],
              "series": series}
    args.output.write_text(json.dumps(result, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
