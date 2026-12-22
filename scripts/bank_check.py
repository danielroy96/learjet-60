"""N722BD. Compare an assumed right bank with the direction of specific force.

Run from the repository root with Python 3.11+, NumPy and LJ_CACHE/lj-gr.
The output contains interval summaries only. See docs/bank-check.md.
"""
import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
from itertools import product
import json
from math import asinh, asin, atan2, cos, degrees, hypot, radians, sin, tan
import os
from pathlib import Path

import numpy as np

DATA = Path("public/data")
CALL = 64143.0  # 17:49:03 UTC, November 1, 2026
BANK = 60.0     # Test a right bank. The preliminary report does not give a sign.
G, KT, FT = 9.80665, 1852 / 3600, .3048
FPM = FT / 60
CODE, LIMIT, STEP = -32640, -32608, 64
# Columns in the private working arrays. Rates are signed positive up.
T, GS, TRACK, RATE, HEIGHT, LAT, LON, BARO_RATE, PRESSURE = range(9)


def read(name):
    return json.loads((DATA / (name + ".json")).read_text())


def reports():
    source = read("a9ab17")
    assert source["icao"] == "a9ab17"
    midnight = datetime.fromtimestamp(source["timestamp"], timezone.utc)
    assert midnight.isoformat() == "2026-11-01T00:00:00+00:00"
    rows = []
    for p in source["trace"]:
        if abs(p[0] - CALL) <= 13:
            assert p[6] == 0 and p[9] == "adsb_icao"
            rows.append([p[i] for i in (0, 4, 5, 11, 10, 1, 2, 7, 3)])
    archive = np.array(rows, float)
    assert np.isfinite(archive).all()

    offset = read("comparison")["final"][3]
    path = Path(os.getenv("LJ_CACHE", ".cache")) / "lj-gr"
    keys = ("ground_speed", "track", "vertical_rate", "altitude", "latitude", "longitude")
    rows = []
    with path.open(newline="") as f:
        for p in csv.DictReader(f):
            t = (datetime.fromisoformat(p["Timestamp"]) - midnight).total_seconds() + offset
            if abs(t - CALL) <= 13:
                assert p["icao24"].lower() == "a9ab17"
                rows.append([t, *[float(p[k]) if p[k] else np.nan for k in keys]])
    fr = np.array(rows)
    velocity = fr[np.isfinite(fr[:, [GS, TRACK, RATE]]).all(axis=1)]
    position = fr[np.isfinite(fr[:, [HEIGHT, LAT, LON]]).all(axis=1)]
    for r in (archive, velocity, position):
        assert np.all(np.diff(r[:, T]) > 0)
    return archive, velocity, position, offset, sha256(path.read_bytes()).hexdigest()


def horizontal(rows):
    theta = np.radians(rows[:, TRACK])
    return rows[:, GS, None] * KT * np.column_stack([np.sin(theta), np.cos(theta)])


def match(archive, velocity):
    # Match on time and horizontal fields alone. Then compare vertical sources.
    i = np.flatnonzero(velocity[:, RATE] == CODE)[0]
    points = velocity[i-8:i+1]
    matched = []
    for p in points:
        keep = (abs(archive[:, T] - p[T]) < 1) & (abs(archive[:, GS] - p[GS]) <= 1)
        hits = archive[keep & (abs(archive[:, TRACK] - p[TRACK]) <= .100001)]
        assert len(hits) == 1
        matched.append(hits[0])
    paired = np.array(matched)
    assert len(paired) == 9 and np.all(np.diff(paired[:, T]) > 0)
    lag = paired[:, T] - points[:, T]
    return dict(n=len(points), unsaturated=len(points)-1,
                geometric=int(sum(paired[:-1, RATE] == points[:-1, RATE])),
                barometric=int(sum(paired[:-1, BARO_RATE] == points[:-1, RATE])),
                lagMin=lag.min(), lagMedian=np.median(lag), lagMax=lag.max())


def project(v, a, wind):
    # Local east, north, up. Wind sets the reference axes only.
    x, y, z = v - wind
    h = hypot(x, y)
    gamma = atan2(z, h)
    along = (a[0]*x + a[1]*y) / h
    right = (a[0]*y - a[1]*x) / h
    up = (a[2]+G)*cos(gamma) - along*sin(gamma)
    tangent = (a[2]+G)*sin(gamma) + along*cos(gamma)
    mu = radians(BANK)
    return dict(tiltDeg=degrees(atan2(right, up)), slopeDeg=degrees(gamma),
                rightG=right/G, upG=up/G, tangentG=tangent/G,
                residualG=(right*cos(mu) - up*sin(mu))/G,
                normalG=(right*sin(mu) + up*cos(mu))/G,
                verticalAcceleration=a[2],
                verticalForZero=a[2] + (right/tan(mu) - up)/cos(gamma))


def quadratic(times, y, t, radius):
    u = (times - t)/radius
    # sqrt of tricube weight for weighted least squares.
    w = np.maximum(0, 1-abs(u)**3)**1.5
    basis = np.vander(u, 3, increasing=True)
    b, _, rank, _ = np.linalg.lstsq(basis*w[:, None], y*w[:, None], rcond=None)
    assert rank == 3
    return b[0], b[1]/radius, 2*b[2]/radius**2


def fitted(x, z, t=CALL, radius=4, height_radius=8, height=HEIGHT, position=False):
    if position:
        # Local east/north scale from src/data.js. Use no velocity messages.
        xy = (x[:, [LON, LAT]] - [-80.113077, 26.632833]) * [99584, 110798]
        _, v, a = quadratic(x[:, T], xy, t, radius)
    else:
        v, a, _ = quadratic(x[:, T], horizontal(x), t, radius)
    _, u, du = quadratic(z[:, T], z[:, [height]]*FT, t, height_radius)
    return np.r_[v, u], np.r_[a, du]


def before(rows, wind):
    results = []
    for width in range(1, 9):
        points = rows[(rows[:, T] > CALL-width) & (rows[:, T] <= CALL)]
        assert len(points) >= 2 and np.all(points[:, RATE] > CODE)
        mid = points[:, T].mean()
        basis = np.column_stack([np.ones(len(points)), points[:, T]-mid])
        y = np.column_stack([horizontal(points), points[:, RATE]*FPM])
        v, a = np.linalg.lstsq(basis, y, rcond=None)[0]
        results.append(dict(width=width, mid=mid, n=len(points), **project(v, a, wind(mid))))
    return results


def body_right(app, alpha, beta):
    # Hold body Euler roll at +60 degrees. Solve for rotation about the
    # air-relative velocity instead. Y_b and Z_up are body right and body up.
    a, b, g = map(radians, [alpha, beta, app["slopeDeg"]])

    def roll(mu):
        y = sin(b)*sin(g) - cos(b)*sin(mu)*cos(g)
        z_up = cos(a)*cos(mu)*cos(g) - sin(a)*(cos(b)*sin(g) + sin(b)*sin(mu)*cos(g))
        return degrees(atan2(-y, z_up))

    low, high = radians(15), radians(115)
    assert roll(low) < BANK < roll(high)
    for _ in range(44):
        mu = .5*(low+high)
        if roll(mu) < BANK:
            low = mu
        else:
            high = mu
    y_wind = app["rightG"]*cos(mu) - app["upG"]*sin(mu)
    return sin(b)*app["tangentG"] + cos(b)*y_wind


def span(x):
    return [min(x), max(x)]


def lateral(o, velocity, position, wind):
    v, a = fitted(o, o)
    w = wind(CALL)
    app = project(v, a, w)
    checks = dict(openPosition=project(*fitted(o, o, radius=8, position=True), w),
                  fr24Position=project(*fitted(position, o, radius=8, position=True), w),
                  fr24Velocity=project(*fitted(velocity, o), w),
                  pressure=project(*fitted(o, o, height=PRESSURE), w),
                  fr24Pressure=project(*fitted(velocity, position), w))
    grid = product(np.arange(CALL-2, CALL+2.01, .5), range(3, 6), range(6, 11))
    fits = [project(*fitted(o, o, t, r, h), wind(t)) for t, r, h in grid]
    angles = range(-10, 11, 2)
    body = [body_right(app, x, y) for x, y in product(angles, repeat=2)]
    return dict(velocity=v.tolist(), acceleration=a.tolist(), app=app, checks=checks,
                fitRange=dict(count=len(fits), tiltDeg=span([p["tiltDeg"] for p in fits]),
                              residualG=span([p["residualG"] for p in fits])),
                bodyRange=dict(count=len(body), bodyRightG=span(body), degrees=list(angles)),
                before=dict(fr24=before(velocity, wind), open=before(o, wind)))


def steady_interval(q, w, dt=0, ds=0, angle=0, step=STEP):
    # Bound the harmonic mean speed needed for a constant right tilt and
    # zero transverse force in a steady wind. Use endpoint changes only.
    assert np.all(np.diff(q[:, T]) > dt) and q[0, RATE] > CODE
    v = horizontal(q) - w[:2]
    h = np.linalg.norm(v, axis=1)
    chi = np.unwrap(np.arctan2(v[:, 0], v[:, 1]))
    # Enclose each perturbed horizontal vector in a disk of radius e (m/s).
    e = KT*(ds + 2*q[:, GS]*sin(radians(angle)/2))
    assert np.all(h > e)
    turn = chi[-1] - chi[0] - asin(e[0]/h[0]) - asin(e[-1]/h[-1])
    # Choose errors in the direction favorable to the hypothesis. A clipped
    # downward rate is strictly larger in magnitude than 32,608 ft/min.
    u_start = (q[0, RATE] - step)*FPM - w[2]
    u_max = np.where(q[:, RATE] == CODE, LIMIT, q[:, RATE]+step)*FPM - w[2]
    assert np.all(u_max < 0) and turn > 0
    dz = asinh(u_max[-1]/(h[-1]+e[-1])) - asinh(u_start/(h[0]-e[0]))
    denominator = turn/tan(radians(BANK)) - dz
    assert denominator > 0
    duration = q[-1, T] - q[0, T] + dt
    return dict(duration=duration, turnDeg=degrees(turn), zChangeMax=dz,
                harmonicMax=G*duration/denominator, sampleMin=np.hypot(h-e, u_max).min(),
                horizontalMin=(h-e).min(), maxGap=np.diff(q[:, T]).max()+dt)


def wind_cases(base):
    for z in (-20, 0, 20):
        yield base + [0, 0, z]
        for speed, angle in product((10, 20), range(0, 360, 5)):
            a = radians(angle)
            yield base + [speed*cos(a), speed*sin(a), z]


def stress(q, w):
    tests = [steady_interval(q, case, dt=.1, ds=1, angle=.1) for case in wind_cases(w)]
    return dict(count=len(tests), harmonicMax=max(p["harmonicMax"] for p in tests),
                sampleMin=min(p["sampleMin"] for p in tests),
                overlap=sum(int(p["harmonicMax"] >= p["sampleMin"]) for p in tests))


def steady(o, velocity, w):
    cases = []
    for source, rows in (("fr24", velocity), ("open", o)):
        limit = np.flatnonzero(rows[:, RATE] == CODE)[0]
        for saturated in (True, False):
            last = limit if saturated else limit-1
            q = rows[last-4:last+1]
            assert len(q) == 5
            cases.append(dict(source=source, saturated=saturated, start=q[0, T], end=q[-1, T],
                              n=len(q), **steady_interval(q, w), stress=stress(q, w),
                              singleGapStress=stress(q[-2:], w)))
    return dict(windows=cases, stepFpm=STEP, limitMagnitudeFpm=-LIMIT,
                stressInputs=dict(timeEach=.05, speedKt=1, trackDeg=.1,
                                  horizontal=[0, 10, 20], directionStepDeg=5, vertical=[-20, 0, 20]))


def verify():
    # Steady level turn in still air, with independent known force direction.
    mu = radians(BANK)
    p = project(np.array([0., 225., 0.]), [G*tan(mu), 0., 0.], np.zeros(3))
    assert abs(p["residualG"]) < 1e-10 and abs(p["tiltDeg"]-BANK) < 1e-10
    assert abs(body_right(p, 0, 0)) < 1e-10
    # Synthetic descending turn, varying airspeed V=230+20t, known bank and
    # unequal sample spacing. The harmonic mean follows by integrating 1/V.
    t = np.array([0., .45, .98, 1.34, 2.])
    speed = 230 + 20*t
    chi = 1.3 + .04*t + .0015*t**2
    integral = np.log(speed/speed[0])/20
    z = -.55 + (chi-chi[0])/tan(mu) - G*integral
    h = speed/np.cosh(z)
    w = np.array([11., 5., -4.])
    v = np.column_stack([h*np.sin(chi), h*np.cos(chi), speed*np.tanh(z)]) + w
    rows = np.column_stack([t, np.linalg.norm(v[:, :2], axis=1)/KT,
                            np.degrees(np.arctan2(v[:, 0], v[:, 1])), v[:, 2]/FPM])
    result = steady_interval(rows, w, step=0)
    assert abs(result["harmonicMax"] - t[-1]/integral[-1]) < 1e-8


def build():
    verify()
    o, velocity, position, offset, digest = reports()
    air = np.array(read("air"))

    def wind(t):
        return np.array([np.interp(t, air[:, 0], y) for y in air[:, 1:4].T])

    return dict(call=CALL, assumedBankDeg=BANK, wind=wind(CALL).tolist(),
                units=dict(time="UTC s since midnight", speed="m/s", acceleration="m/s²",
                           force="standard g", wind="east, north, up m/s"),
                frOffset=offset, frSha256=digest, messageMatch=match(o, velocity),
                lateral=lateral(o, velocity, position, wind), steady=steady(o, velocity, wind(CALL)))


def rounded(value):
    if isinstance(value, dict):
        return {k: rounded(x) for k, x in value.items()}
    if isinstance(value, list):
        return [rounded(x) for x in value]
    return round(float(value), 6) if isinstance(value, (float, np.floating)) else value


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=DATA / "bank-check.json")
    parser.add_argument("--check", action="store_true", help="Compare with the saved summaries.")
    args = parser.parse_args()
    results = rounded(build())
    if args.check:
        assert json.loads(args.output.read_text()) == results, "Bank comparison differs"
        print("Bank comparison matches", args.output)
    else:
        args.output.write_text(json.dumps(results, ensure_ascii=False, allow_nan=False,
                                          separators=(",", ":")) + "\n")
