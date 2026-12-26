"""Independent archive checks and a comparison using velocity message times.

Read public/data/a9ab17.json, public/data/air.json, public/data/site-height.json
and the granular Flightradar24 file at $LJ_CACHE/lj-gr. Only summaries are
exported. See docs/research-review.md for the analysis plan.
"""
import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from pyproj import Geod

from fetch import path

DATA = Path("public/data")
EARTH = Geod(ellps="WGS84")
KT, FT = 1852 / 3600, 0.3048
ALIGN, BEGIN, SPLIT = 64080., 64116., 64143.
ORIGIN = (26.632833, -80.113077)
GRID = np.arange(-100, 101) / 100


def data(name):
    return json.loads((DATA / (name + ".json")).read_text())


def angle(a):
    return (a + 180) % 360 - 180


def vector(speed, track):
    a = np.deg2rad(track)
    return np.stack((speed * np.sin(a), speed * np.cos(a)), -1)


def fixes():
    raw = data("a9ab17")
    midnight = datetime.fromtimestamp(raw["timestamp"], timezone.utc)
    # Each row is seconds, latitude, longitude, GS (kt), track, GNSS (ft), pressure altitude (ft).
    archive = np.array([[row[j] for j in (0, 1, 2, 4, 5, 10, 3)]
                        for row in raw["trace"] if row[0] >= ALIGN], dtype=float)
    v, p = [], []
    with path("gr").open() as f:
        for row in csv.DictReader(f):
            t = (datetime.fromisoformat(row["Timestamp"]) - midnight).total_seconds()
            if t < ALIGN - 2:
                continue
            if row["ground_speed"] and row["track"]:
                v.append([t, float(row["ground_speed"]), float(row["track"])])
            if row["latitude"] and row["longitude"]:
                p.append([t, float(row["latitude"]), float(row["longitude"])])
    assert np.all(np.isfinite(archive)) and np.all(np.diff(archive[:, 0]) > 0)
    return archive, np.array(p), np.array(v)


def alignment(fix, positions):
    """Median time difference for the closest fix within 1 second and 2 metres."""
    dt = []
    for t, lat, lon in fix[:, :3]:
        p = positions[abs(positions[:, 0] - t) < 1]
        if len(p):
            d = EARTH.inv(p[:, 2], p[:, 1], np.full(len(p), lon), np.full(len(p), lat))[2]
            k = d.argmin()
            if d[k] <= 2:
                dt.append(t - p[k, 0])
    return {"count": len(dt), "seconds": np.round(np.percentile(dt, [5, 50, 95]), 6).tolist()}


def air_checks(fix):
    air = np.array(data("air"))
    t, _, _, speed, track, height, _ = fix.T
    high = np.argmax(height[t < SPLIT])
    early = fix[high:][fix[high:, 0] <= BEGIN]
    frozen = fix[np.flatnonzero(fix[:, 6] != fix[-1, 6])[-1] + 1:]
    # Only this part uses the site's archived, interpolated weather fields.
    def at(when, span=5.):
        lo, hi = max(when - span / 2, t[0]), min(when + span / 2, t[-1])
        w = np.array([np.interp(when, air[:, 0], col) for col in air.T[1:]])
        east, north = vector(np.interp(when, t, speed) * KT, np.interp(when, t, track))
        up = (np.interp(hi, t, height) - np.interp(lo, t, height)) * FT / (hi - lo)
        tas2 = np.sum((np.array([east, north, up]) - w[:3])**2)
        return {"utc": float(when), "mach": round(float(np.sqrt(tas2 / (1.4 * 287.05 * w[4]))), 5),
                "q_kpa": round(float(w[3] * tas2 / 2000), 4)}
    return {"early": {"count": len(early), "start": t[high], "seconds": round(BEGIN - t[high], 2),
                      "height_loss_ft": early[0, 5] - early[-1, 5],
                      "track_deg": [early[:, 4].min(), early[:, 4].max()]},
            "air": [at(u) for u in (t[high], 64097., 64119., 64143., 64149.5, 64162.)],
            "overspeed_mach_window": {str(i): at(64119., i)["mach"] for i in (3, 5, 8, 10, 15)},
            "plateau": {"start": frozen[0, 0], "pressure_ft": frozen[0, 6],
                        "gnss_drop_ft": frozen[0, 5] - frozen[-1, 5],
                        "mean_fpm": round((frozen[0, 5] - frozen[-1, 5]) * 60 / (t[-1] - frozen[0, 0]))},
            "last_height_m": round(height[-1] * FT - float(data("site-height")["result"]["t_z"]), 3)}


def primitive(t, u, x):
    """Integral of a piecewise linear vector from t[0] to x. Hold ends constant."""
    assert np.all(np.diff(t) > 0)
    slope = np.diff(u, axis=0) / np.diff(t)[:, None]
    increments = (u[:-1] + u[1:]) * (np.diff(t) / 2)[:, None]
    integral = np.vstack((np.zeros(u.shape[1]), np.cumsum(increments, axis=0)))
    ix = np.clip(np.searchsorted(t, x, side="right") - 1, 0, len(t) - 1)
    d = (x - t[ix])[..., None]
    acc = np.where(((x < t[0]) | (x >= t[-1]))[..., None], 0, slope[np.minimum(ix, len(t) - 2)])
    return integral[ix] + d * (u[ix] + d * acc / 2)


def displacement(p, q):
    az, _, dist = EARTH.inv(p[:, 2], p[:, 1], q[:, 2], q[:, 1])
    return vector(dist, az)


def comparison(fix, messages, span, guard=0):
    """End at the fix nearest the specified duration, within each time block."""
    result = {}
    for label, start, end in (("fit", BEGIN, SPLIT - guard), ("later", SPLIT + guard, fix[-1, 0])):
        a = fix[(fix[:, 0] >= start) & (fix[:, 0] <= end)]
        p = a[a[:, 0] <= end - span]
        q = a[np.argmin(abs(a[:, 0] - (p[:, 0, None] + span)), axis=1)]
        actual = displacement(p, q)
        def compare(series, key):
            t, speed, track = series.T
            vel = vector(speed * KT, track)
            at = lambda r: primitive(t, vel, r[:, 0] + GRID[:, None])
            diff = at(q) - at(p) - actual
            error = np.linalg.norm(diff, axis=-1)
            median = np.median(error, axis=1)
            best = int(np.argmin(median))
            used = best if label == "fit" else int(np.where(GRID == result["fit"][key]["used_s"])[0][0])
            baseline = int(np.where(GRID == 0)[0][0])
            return {"used_s": float(GRID[used]), "best_s": float(GRID[best]),
                    "median_zero_m": round(median[baseline], 3), "median_used_m": round(median[used], 3),
                    "rms_zero_m": round(np.sqrt(np.mean(error[baseline]**2)), 3),
                    "rms_used_m": round(np.sqrt(np.mean(error[used]**2)), 3),
                    "improved": int(np.sum(error[used] < error[baseline]))}
        result[label] = {"count": len(p), "trace": compare(fix[:, [0, 3, 4]], "trace"),
                         "granular": compare(messages, "granular")}
    return result


def durations(fix, messages, timing):
    f = fix[fix[:, 0] >= SPLIT]
    assert f[0, 0] == SPLIT
    length = np.linalg.norm(displacement(f[:-1], f[1:]), axis=1)
    series = {"trace": fix[:, [0, 3, 4]], "granular": messages}
    results = {"elapsed_s": round(f[-1, 0] - f[0, 0], 4), "distance_m": round(float(length.sum()), 3)}
    for name, samples in series.items():
        t, speed, _ = samples.T
        def travel(shift):
            dist = primitive(t, speed[:, None] * KT, f[:, 0] + shift)[:, 0]
            v = np.diff(dist) / np.diff(f[:, 0])
            return round(float((length / v).sum()), 4)
        results[name] = {"zero_s": travel(0.), "used_s": travel(timing["fit"][name]["used_s"])}
    return results


def projection(fix, messages, offset):
    """No contact point used to fit the clock. Only evaluate the replay geometry here."""
    end, lat, lon, speed, track = fix[-1, :5]
    vx, vn = vector(speed * KT, track)
    east = (lon - ORIGIN[1]) * 99584
    north = (lat - ORIGIN[0]) * 110798
    initial = np.array([east, north])
    contact = np.array([4.43, 2.566])
    v = np.array([vx, vn])
    dt = .4
    miss = contact - initial - dt * v
    mid = v + 1.5 * miss / dt
    result = {"start_en_m": initial.round(4).tolist(), "contact_en_m": contact.tolist(),
              "bias_en_m": miss.round(4).tolist(), "gap_m": round(np.linalg.norm(miss), 4),
              "cubic_peak_extra_g": round(6 * np.linalg.norm(miss) / dt**2 / 9.80665, 3),
              "cubic_mid_kt": round(np.linalg.norm(mid) / KT, 2),
              "cubic_mid_deg": round(np.rad2deg(np.arctan2(*mid)) % 360, 2),
              "broadcast_kt": speed, "broadcast_deg": track, "elapsed_s": dt}
    # Estimate the end velocity by extension of the observed Cartesian trend.
    # Sensitivity only. Held endpoints were used above to avoid extrapolation.
    t, speed, track = messages.T
    result["velocity_extension"] = []
    for span in (2, 3, 5):
        keep = t >= t[-1] - span
        x = t[keep] - t[-1]
        at = np.polyfit(x, vector(speed[keep] * KT, track[keep]), 1)
        for delay in (0., offset):
            vel = at[1] + at[0] * (end + delay - t[-1])
            diff = contact - initial - dt * (vel + dt / 2 * at[0])
            result["velocity_extension"].append({"seconds": span, "used_s": delay, "count": len(x),
                "kt_at_fix": round(np.linalg.norm(vel) / KT, 2),
                "track_at_fix": round(np.rad2deg(np.arctan2(*vel)) % 360, 2),
                "gap_m": round(np.linalg.norm(diff), 2)})
    return result


def refit(shift, vertical=0., retune=False):
    """Apply effective time shifts to velocity alone. Keep every position at its own time."""
    import lift_history as lift
    import pitch_model as pm
    d = lift.load(DATA / "a9ab17.json")
    noise = data("lift-history")["noise"]
    path = {}
    for axis in "xyh":
        pos, vel = d[axis]
        stamps = d["t"] - (vertical if axis == "h" else shift)
        t = np.union1d(d["t"], stamps)
        obs = np.full_like(t, np.nan)
        speed = np.full_like(t, np.nan)
        obs[np.searchsorted(t, d["t"])] = pos
        speed[np.searchsorted(t, stamps)] = vel
        # The smoother initializes at the first position. Omit velocities
        # shifted before that record, more than 150 s before the upset.
        start = np.searchsorted(t, d["t"][0])
        t, obs, speed = t[start:], obs[start:], speed[start:]
        if retune:
            noise[axis] = lift.tune((t, obs, speed))
        path[axis] = lift.smooth(t, obs, speed, lift.GRID, *noise[axis])
    f, norm = lift.forces(path)
    summary = lift.summarise(f, norm)
    series, delta, dynamic = pm.attitude(noise, path=path)
    eq = pm.equivalents(series, delta, dynamic)
    pitch = {r[0]: r[4] for r in series}
    keep = (lift.GRID > 64085) & (lift.GRID < 64120)
    sec = lift.duration(lift.GRID[keep], np.median(f[keep, 6] / norm, 1))
    return {"horizontal_s": shift, "vertical_s": vertical, "retuned": retune, "slope_seconds": sec,
            "first_min": summary["minimum"], "later_max": summary["recovered"],
            "fastest_second_loss": summary["steepest_second_loss"], "axial_g": summary["axial_first_18s"],
            "pitch_down_deg": round(pitch[64094] - pitch[64111], 2), "balance_deg": eq["trim_change_deg"],
            "stabilizer_deg": eq["stabilizer_deg"]}


def main():
    # Check both sides of the integral analytically including extrapolation.
    np.testing.assert_allclose(primitive(np.array([0., 2.]), np.array([[2.], [6.]]),
                                         np.array([-1., 0., .5, 2., 3.]))[:, 0], [-2., 0., 1.25, 8., 14.])
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", type=Path, help="Locally evaluate another readsb file without exporting its data")
    opts = parser.parse_args()
    fix, p, v = fixes()
    if opts.compare:
        other = json.loads(opts.compare.read_text())
        assert other["icao"] == "a9ab17" and other["timestamp"] == data("a9ab17")["timestamp"]
        rows = np.array([[r[i] for i in (0, 1, 2, 4, 5, 10, 3)] for r in other["trace"] if r[0] >= ALIGN], dtype=float)
        rows = rows[np.isfinite(rows).all(1)]
        v[:, 0] += alignment(rows, p)["seconds"][1]
        print(json.dumps(comparison(rows, v, 3), indent=1))
        return
    clock = alignment(fix, p)
    m = v.copy()
    m[:, 0] += clock["seconds"][1]
    checks = {str(i): comparison(fix, m, i) for i in (2, 3, 5)}
    velocity = {"last_s": round(v[-1, 0], 6), "aligned_s": round(m[-1, 0], 6),
                "gap_s": round(fix[-1, 0] - m[-1, 0], 6),
                "same_track": bool(abs(angle(fix[-1, 4] - v[-1, 2])) < 0.01),
                "within_one_knot": bool(abs(fix[-1, 3] - v[-1, 1]) < 1)}
    delay = checks["3"]["fit"]["trace"]["used_s"]
    report = {"sha256": {k.name: sha256(k.read_bytes()).hexdigest() for k in
                          (DATA / "a9ab17.json", path("gr"), DATA / "air.json")},
              "receiver": clock, "velocity": velocity, "archive": air_checks(fix), "windows": checks,
              "travel": durations(fix, m, checks["3"]),
              "guard_3s": comparison(fix, m, 3, guard=3.),
              "lift": [refit(0.), refit(delay), refit(delay, delay), refit(delay, retune=True)],
              "projection": projection(fix, m, checks["3"]["fit"]["granular"]["used_s"])}
    (DATA / "velocity-timing.json").write_text(json.dumps(report, separators=(",", ":"), allow_nan=False) + "\n")
    for name in ("receiver", "velocity", "travel"):
        print(name, json.dumps(report[name]))
    print("3 s windows", json.dumps(checks["3"]))
    for r in report["lift"]:
        print("pitch change (deg)", r["pitch_down_deg"], "lift ratio at minimum", r["first_min"][1])


if __name__ == "__main__":
    main()
