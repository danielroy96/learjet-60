"""Lift and drag per unit weight through the descent, with five kinds of upset model.

Run from the project root with NumPy and SciPy. See docs/lift-history.md.
The published values use the open archive only. --compare PATH reads a second
trace in the same readsb format and stores summary differences, never its rows.
"""
import os

# ruff: noqa: E402
# One thread per worker. Small matrices gain nothing from a threaded BLAS.
for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import argparse
import json
import math
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.optimize import differential_evolution, minimize

DATA = Path("public/data")
G = 9.80665
KNOT = 1852 / 3600
FT = 0.3048
LAT, LON, KX, KY = 26.632833, -80.113077, 99584.0, 110798.0
FIRST, LAST = 63930.0, 64173.0  # smoothing interval, UTC seconds
GRID = np.arange(63960.0, 64172.6, 0.5)
LEVEL = (63990.0, 64060.0)  # reference interval at FL350
WIND_SD, DENSITY_SD = 6.0, 0.01
AIR = np.array(json.loads((DATA / "air.json").read_text()))


def wind(t):
    return np.array([np.interp(t, AIR[:, 0], AIR[:, k]) for k in (1, 2, 3)])


# --- Trajectory -------------------------------------------------------------
def load(path):
    trace = json.loads(Path(path).read_text())["trace"]
    def column(i):
        return np.array([float(r[i]) if len(r) > i and isinstance(r[i], (int, float)) else np.nan for r in trace])
    t, lat, lon, gs, track, geo, rate = (column(i) for i in (0, 1, 2, 4, 5, 10, 11))
    _, keep = np.unique(t, return_index=True)
    keep = keep[(t[keep] >= FIRST) & (t[keep] <= LAST) & np.isfinite(geo[keep])]
    t, lat, lon, gs, track, geo, rate = (a[keep] for a in (t, lat, lon, gs, track, geo, rate))
    held = np.r_[False, (np.diff(gs) == 0) & (np.diff(track) == 0)]
    speed = np.where(held, np.nan, gs * KNOT)
    angle = np.radians(track)
    # A rate at the encoding limit is a bound. Leave it out.
    climb = np.where(np.abs(rate) >= 32500, np.nan, rate * FT / 60)
    return {"t": t, "x": ((lon - LON) * KX, speed * np.sin(angle)), "y": ((lat - LAT) * KY, speed * np.cos(angle)),
            "h": (geo * FT, climb), "gs": gs * KNOT, "geo": geo * FT, "rate": rate * FT / 60}


def smooth(t, z, v, grid, jerk, sp, sv, likelihood=False):
    """Kalman filter and RTS smoother. State: position, velocity, acceleration."""
    times = np.unique(np.r_[t, grid])
    at = np.searchsorted(times, t)
    pos, vel = np.full(len(times), np.nan), np.full(len(times), np.nan)
    pos[at], vel[at] = z, v
    known = v[np.isfinite(v)]
    m, p, score = np.array([z[0], known[0] if len(known) else 0.0, 0.0]), np.diag([1e4, 1e3, 1e2]), 0.0
    ms, ps, mp, pp, fs = [], [], [], [], []
    for k in range(len(times)):
        f = np.eye(3)
        if k:
            d = times[k] - times[k - 1]
            f = np.array([[1, d, d * d / 2], [0, 1, d], [0, 0, 1]])
            q = jerk * np.array([[d**5 / 20, d**4 / 8, d**3 / 6], [d**4 / 8, d**3 / 3, d * d / 2], [d**3 / 6, d * d / 2, d]])
            m, p = f @ m, f @ p @ f.T + q
        for kept, value in ((mp, m), (pp, p), (fs, f)):
            kept.append(value)
        for value, i, s in ((pos[k], 0, sp), (vel[k], 1, sv)):
            if np.isfinite(value):
                variance, error = p[i, i] + s * s, value - m[i]
                gain = p[:, i] / variance
                m, p = m + gain * error, p - np.outer(gain, p[i])
                score -= 0.5 * (math.log(2 * math.pi * variance) + error * error / variance)
        ms.append(m)
        ps.append(p)
    if likelihood:
        return score
    for k in range(len(times) - 2, -1, -1):
        c = ps[k] @ fs[k + 1].T @ np.linalg.inv(pp[k + 1])
        ms[k], ps[k] = ms[k] + c @ (ms[k + 1] - mp[k + 1]), ps[k] + c @ (ps[k + 1] - pp[k + 1]) @ c.T
    at = np.searchsorted(times, grid)
    return np.array(ms)[at], np.array(ps)[at]


def tune(job):
    """Choose jerk intensity and the two noise levels by maximum likelihood."""
    t, z, v = job
    start = np.array([0.0, 2.0, 0.5])
    simplex = np.vstack([start, start + 1.5 * np.eye(3)])
    r = minimize(lambda a: -smooth(t, z, v, [], *np.exp(a), likelihood=True), start, method="Nelder-Mead",
                 options=dict(xatol=0.02, fatol=0.02, maxiter=250, initial_simplex=simplex))
    return np.exp(r.x)


def trajectory(d, settings):
    return {k: smooth(d["t"], *d[k], GRID, *settings[k]) for k in "xyh"}


# --- Forces -----------------------------------------------------------------
def forces(path, draws=1500, seed=1):
    """Specific force along and normal to the air path at each grid time.

    Posterior draws carry the trajectory uncertainty. Wind and density errors
    are drawn separately. Aircraft weight never enters.
    """
    rng = np.random.default_rng(seed)
    rows = []
    for k, t in enumerate(GRID):
        s = [rng.multivariate_normal(path[a][0][k][1:], path[a][1][k][1:, 1:], draws) for a in "xyh"]
        v, a = np.stack([q[:, 0] for q in s], 1), np.stack([q[:, 1] for q in s], 1)
        u = v - wind(t) - rng.normal(0, 1, (draws, 3)) * [WIND_SD, WIND_SD, WIND_SD / 2]
        rho = np.interp(t, AIR[:, 0], AIR[:, 4]) * (1 + rng.normal(0, DENSITY_SD, draws))
        speed = np.linalg.norm(u, axis=1)
        e = u / speed[:, None]
        f = a / G + [0, 0, 1]
        right = np.stack([e[:, 1], -e[:, 0], 0 * speed], 1)
        right /= np.linalg.norm(right, axis=1)[:, None]
        fr, fu = (f * right).sum(1), (f * np.cross(right, e)).sum(1)
        q = rho * speed**2 / 2000
        mach = speed / np.sqrt(1.4 * 287.05 * np.interp(t, AIR[:, 0], AIR[:, 5]))
        n = np.hypot(fr, fu)
        rows.append([n, fr, fu, (f * e).sum(1), q, mach, n / q])
    rows = np.array(rows)  # time, quantity, draw
    level = (GRID >= LEVEL[0]) & (GRID <= LEVEL[1])
    return rows, float(np.mean(rows[level, 6]))


# --- Can the smoother tell a step from a ramp? ------------------------------
def synthetic(d, settings, ratio, seeds=6):
    """Fly a known lift history past the real report times, then recover it."""
    onset, dt = 64093.0, 0.02
    clock = np.arange(FIRST, 64140, dt)
    q0 = 9.0
    height = np.interp(AIR[:, 0], d["t"], d["geo"])
    order = np.argsort(height)
    def rho(h):
        return np.interp(h, height[order], AIR[order, 4])
    x, h, speed, slope, truth = 0.0, d["geo"][0], 226.0, 0.0, []
    for t in clock:
        truth.append((x, h, speed * math.cos(slope), speed * math.sin(slope)))
        n = ratio(t - onset) * rho(h) * speed**2 / 2000 / q0
        slope += (n - math.cos(slope)) * G / speed * dt
        speed -= G * math.sin(slope) * dt
        x, h = x + truth[-1][2] * dt, h + truth[-1][3] * dt
    truth = np.array(truth)
    use = d["t"] < 64139
    t, grid, out = d["t"][use], GRID[GRID < 64138], []
    def see(k, at):
        return np.interp(at, clock, truth[:, k])
    for seed in range(seeds):
        rng = np.random.default_rng(seed)
        def late():
            return t - rng.uniform(0, 0.45, len(t))  # unequal report ages
        zh = np.round(see(1, late()) / 7.62) * 7.62
        vh = np.round(see(3, late()) / (64 * FT / 60)) * 64 * FT / 60
        mx, _ = smooth(t, see(0, t) + rng.normal(0, 5, len(t)), see(2, late()), grid, *settings["x"])
        mh, _ = smooth(t, zh, vh, grid, *settings["h"])
        v, a = np.stack([mx[:, 1], mh[:, 1]], 1), np.stack([mx[:, 2], mh[:, 2]], 1) / G + [0, 1]
        s = np.linalg.norm(v, axis=1)
        n = np.abs(v[:, 0] * a[:, 1] - v[:, 1] * a[:, 0]) / s
        r = n / (rho(mh[:, 0]) * s**2)
        out.append(r / np.mean(r[(grid >= LEVEL[0]) & (grid <= LEVEL[1])]))
    return grid - onset, np.mean(out, axis=0)


def duration(t, r, high=0.9, low=0.4):
    """Time from the last value above high to the first later value below low."""
    end = t[np.argmax(r < low)] if np.any(r < low) else None
    if end is None:
        return None
    before = t[(t < end) & (r > high)]
    return float(end - before[-1])


# --- Forward models of the first 23 seconds ---------------------------------
T0, T1, STEP = 64090.0, 64113.0, 0.1
SIGMA = (12.0, 1.0, 2.5)  # m, m/s, m/s. Height, groundspeed, vertical speed
TRACK = math.radians(99.5)
COMMON = [(0.9, 1.1), (0.0, 0.13), (11, 16), (0, 15), (-3, 3), (-15, 15), (-3, 3)]
ONSET = (64088.0, 64105.0)
MODELS = {
    "progressive": [ONSET, (2, 25), (-0.2, 1)],
    "sudden": [ONSET, (0, 1)],
    "lagged": [ONSET, (0, 1), (0.3, 15)],  # sudden loss, free response time
    "stall": [ONSET, (0, 1), (0, 0)],     # last bound replaced by a fixed added drag
    "downdraft": [ONSET, (0, 0), (1, 25), (0.7, 4)],
}


def simulate(p, kind, state, profile):
    """Point mass in a vertical plane. p has one column per trial."""
    height, density, temperature = profile
    c, thrust, glide, rise, dv, dh, dz = p[:7]
    x = p[7:]
    def tail(t):
        return wind(t)[0] * math.sin(TRACK) + wind(t)[1] * math.cos(TRACK)
    ground, h0, climb = state
    v, gam, h = np.hypot(ground - tail(T0) + dv, climb + dz), np.arctan2(climb + dz, ground - tail(T0) + dv), h0 + dh
    w = gust = 0 * c
    times = np.arange(T0, T1 + STEP, STEP)
    out = np.empty((len(times), 3, p.shape[1]))
    for k, t in enumerate(times):
        q = 0.5 * np.interp(h, height, density) * v * v / 1000
        mach = v / np.sqrt(1.4 * 287.05 * np.interp(h, height, temperature))
        extra, dw = 0.0, 0.0
        if kind == "progressive":
            r = c + (x[2] - c) * np.clip((t - x[0]) / x[1], 0, 1)
        elif kind == "downdraft":
            new = -x[1] * np.clip((t - x[0]) / x[2], 0, 1)
            dw, w = (new - w) / STEP, new
            # Lift falls about 23% of trim per degree, then pitch stability restores it.
            gust = gust + STEP * (np.degrees(dw / v) * 0.23 - gust / x[3])
            r = c * (1 + gust)
        else:
            lag = x[2] if kind == "lagged" else 1.0
            f = (t >= x[0]) * (1 - np.exp(-np.maximum(t - x[0], 0) / lag))
            r = c + (x[1] - c) * f
            extra = x[2] * f if kind == "stall" else 0.0
        # Cruise drag is weight / glide at q = 9 kPa. 60% parasitic, 40% induced.
        drag = (0.6 + 0.4 * r * r + extra) * (1 + rise * np.maximum(mach - 0.8, 0)) / glide * q / 9
        n = r * q / 9
        out[k] = h, v * np.cos(gam) + tail(t), v * np.sin(gam) + w
        h = h + out[k, 2] * STEP
        # v is the speed through the air, so a change of tailwind alters it. Left out until December 25, 2026.
        along = (tail(t + STEP) - tail(t)) / STEP
        rate = (G * (n - np.cos(gam)) - dw * np.cos(gam) + along * np.sin(gam)) / v
        v = v + STEP * (G * (thrust - drag - np.sin(gam)) - dw * np.sin(gam) - along * np.cos(gam))
        gam = gam + STEP * rate
    return times, out


def fit(job):
    name, kind, bounds, d, state, profile = job
    use = (d["t"] >= T0) & (d["t"] <= T1)
    t, seen = d["t"][use], np.stack([d["geo"][use], d["gs"][use], d["rate"][use]], 1)
    place = (t - T0) / STEP
    i = place.astype(int)
    f = (place - i)[:, None, None]

    def residual(p):
        _, out = simulate(p, kind, state, profile)
        return out[i] * (1 - f) + out[np.minimum(i + 1, len(out) - 1)] * f - seen[..., None]

    def score(p):
        return ((residual(p) / np.array(SIGMA)[:, None]) ** 2).sum((0, 1))

    best = differential_evolution(score, bounds, vectorized=True, updating="deferred", popsize=12, maxiter=220,
                                  tol=1e-5, seed=3, polish=False)
    p = best.x[:, None]
    times, out = simulate(p, kind, state, profile)
    return {"name": name, "model": kind, "score": round(float(best.fun), 1), "reports": int(3 * len(t)),
            "rms": [round(float(a), 2) for a in np.sqrt((residual(p)[..., 0] ** 2).mean(0))],
            "fit": [round(float(a), 3) for a in best.x[7:]],
            "path": [[round(float(a), 2) for a in (times[k], *out[k, :, 0])] for k in range(0, len(times), 10)]}


def scenarios(d, path):
    k = int(np.argmin(np.abs(GRID - T0)))
    state = (math.hypot(path["x"][0][k][1], path["y"][0][k][1]), path["h"][0][k][0], path["h"][0][k][1])
    height = np.interp(AIR[:, 0], d["t"], d["geo"])
    order = np.argsort(height)
    profile = height[order], AIR[order, 4], AIR[order, 5]
    def fixed(a):
        return (a - 1e-6, a + 1e-6)
    jobs = [("progressive", "progressive", MODELS["progressive"]), ("sudden", "sudden", MODELS["sudden"]),
            ("lagged", "lagged", MODELS["lagged"])]
    jobs += [(f"stall-{a:g}", "stall", [*MODELS["stall"][:2], fixed(a)]) for a in (0.5, 1, 2, 4)]
    jobs += [(f"downdraft-{a}", "downdraft", [MODELS["downdraft"][0], (0, a), *MODELS["downdraft"][2:]]) for a in (10, 20, 30, 40)]
    return [(name, kind, COMMON + b, d, state, profile) for name, kind, b in jobs]


# --- Output -----------------------------------------------------------------
def crossing(t, y, level, a, b):
    k = np.flatnonzero((t[:-1] >= a) & (t[1:] <= b) & (y[:-1] >= level) & (y[1:] < level))
    k = k[0]
    return float(t[k] + (y[k] - level) / (y[k] - y[k + 1]) * 0.5)


def summarise(rows, base):
    ratio, drag = rows[:, 6] / base, -rows[:, 3] / rows[:, 4]
    mid = np.median(ratio, 1)
    def window(a, b):
        return (GRID >= a) & (GRID <= b)
    def extreme(a, b, pick):
        k = np.flatnonzero(window(a, b))
        k = k[pick(mid[k])]
        return [float(GRID[k]), round(float(mid[k]), 3), *np.round(np.percentile(ratio[k], [5, 95]), 3).tolist()]
    slopes = []
    for w in (2, 4, 6):
        c = GRID[window(64124, 64164)]
        s = [np.interp(a + w / 2, GRID, mid) - np.interp(a - w / 2, GRID, mid) for a in c]
        slopes.append([w, float(c[int(np.argmin(s))]), round(float(min(s) / w), 4)])
    first = rows[window(64094, 64112), 3].mean(0)
    def mean(a, b):
        return round(float(np.median(drag[window(a, b)].mean(0))), 4)
    peak = np.flatnonzero(window(64120, 64172))
    peak = peak[np.argmax(np.median(drag[peak], 1))]
    return {
        "minimum": extreme(64100, 64118, np.argmin), "recovered": extreme(64115, 64135, np.argmax),
        "second_minimum": extreme(64145, 64165, np.argmin), "steepest_second_loss": slopes,
        "below_90_percent": round(crossing(GRID, mid, 0.9, 64088, 64105), 1),
        "below_40_percent": round(crossing(GRID, mid, 0.4, 64095, 64115), 1),
        "sideways": round(crossing(GRID, np.median(rows[:, 2], 1), 0, 64135, 64155), 1),
        "axial_first_18s": np.round([first.mean(), *np.percentile(first, [5, 95])], 3).tolist(),
        "drag_per_q": {"17:48:44-17:49:02": mean(64124, 64142), "17:49:20-17:49:30": mean(64160, 64170),
                       "peak": [float(GRID[peak]), round(float(np.median(drag[peak])), 4)]},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path)
    parser.add_argument("--output", type=Path, default=DATA / "lift-history.json")
    args = parser.parse_args()
    began = perf_counter()
    def note(text):
        return print(f"{perf_counter() - began:5.1f} s  {text}", flush=True)
    traces = [load(DATA / "a9ab17.json")] + ([load(args.compare)] if args.compare else [])
    with Pool(6) as pool:
        tuned = pool.map(tune, [(d["t"], *d[k]) for d in traces for k in "xyh"])
        settings = [dict(zip("xyh", tuned[3 * i:3 * i + 3])) for i in range(len(traces))]
        note("noise levels")
        paths = [trajectory(d, s) for d, s in zip(traces, settings)]
        pending = pool.map_async(fit, scenarios(traces[0], paths[0]), chunksize=1)
        def ramp(s):
            return float(np.interp(s, [0, 18], [1, 0.27]))
        cases = {"step": lambda s: 1.0 if s < 0 else 0.27, "ramp": ramp}
        recovered = {k: synthetic(traces[0], settings[0], c) for k, c in cases.items()}
        note("step and ramp test")
        results = [forces(p) for p in paths]
        note("force history")
        fits = pending.get()
        note("upset models")
    rows, base = results[0]
    ratio = rows[:, 6] / base
    use = [k for k, t in enumerate(GRID) if t >= 63990]
    mid = np.median(rows, 2)
    series = [[float(GRID[k]), *np.round(mid[k, :4], 3).tolist(), round(float(mid[k, 4]), 2), round(float(mid[k, 5]), 3),
               *np.round(np.percentile(ratio[k], [50, 5, 95]), 3).tolist()] for k in use]
    chosen = GRID >= 64090
    result = {
        "fields": ["utc_s", "load_g", "right_g", "up_g", "along_g", "q_kpa", "mach", "lift_ratio", "low_5", "high_95"],
        "level": list(LEVEL), "series": series, "summary": summarise(rows, base),
        "noise": {k: np.round(v, 3).tolist() for k, v in settings[0].items()},
        "assumed": {"wind_sd_m_s": WIND_SD, "density_sd": DENSITY_SD},
        "resolution": {k: {"seconds_90_to_40": duration(*v)} for k, v in recovered.items()},
        "observed_seconds_90_to_40": duration(GRID[(GRID > 64085) & (GRID < 64120)], np.median(ratio, 1)[(GRID > 64085) & (GRID < 64120)]),
        "model_vertical_wind_m_s": [round(float(a), 2) for a in (AIR[(AIR[:, 0] > 64080) & (AIR[:, 0] < 64120), 3].min(), AIR[(AIR[:, 0] > 64080) & (AIR[:, 0] < 64120), 3].max())],
        "interval": [T0, T1], "sigma": SIGMA, "scenarios": fits,
    }
    if args.compare:
        other = np.median(results[1][0][:, 6] / results[1][1], 1)
        gap = np.abs(other - np.median(ratio, 1))[chosen]
        result["second_archive"] = {"median_difference": round(float(np.median(gap)), 3), "largest_difference": round(float(gap.max()), 3),
                                    "summary": summarise(*results[1])}
    else:
        result["second_archive"] = json.loads(args.output.read_text()).get("second_archive") if args.output.exists() else None
    # A straight, steady level path must return exactly 1 g and no axial force.
    t = np.arange(FIRST, FIRST + 60, 0.5)
    m, _ = smooth(t, 220 * t, np.full(len(t), 220.0), t[5:-5], *settings[0]["x"])
    assert np.abs(m[:, 2]).max() < 1e-3
    assert result["resolution"]["step"]["seconds_90_to_40"] < result["resolution"]["ramp"]["seconds_90_to_40"]
    args.output.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in result.items() if k not in ("series", "scenarios")}, indent=1))
    for r in fits:
        print(f"{r['name']:14s} score {r['score']:8.1f} rms {r['rms']} fit {r['fit']}")


if __name__ == "__main__":
    main()
