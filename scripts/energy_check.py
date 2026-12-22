"""N722BD. Reconstruct two intervals from complete FR24 velocity rows only.

No replay heights or HRRR values enter this check. See docs/energy.md.
Run from the project root with the granular CSV available as LJ_CACHE/lj-gr.
"""
from bisect import bisect_left, bisect_right
import csv
from datetime import datetime, timezone
import json
from math import cos, sin, radians, fsum
from pathlib import Path
import os


DATA = Path("public/data")
START = datetime(2026, 11, 1, tzinfo=timezone.utc)
KNOT = 1852 / 3600
G = 9.80665
LIMIT = 32608
CUTS = [64094.95, 64116.0, 64143.0]


def velocity_rows():
    times, vectors = [], []
    file = Path(os.getenv("LJ_CACHE", ".cache")) / "lj-gr"
    with file.open(newline="") as reader:
        for row in csv.DictReader(reader):
            if not all(row[key] for key in ("ground_speed", "track", "vertical_rate")):
                continue
            t = (datetime.fromisoformat(row["Timestamp"]) - START).total_seconds()
            if not CUTS[0]-4 < t < CUTS[-1]+4:
                continue
            assert row["icao24"].lower() == "a9ab17"
            speed, angle = float(row["ground_speed"]) * KNOT, radians(float(row["track"]))
            rate = float(row["vertical_rate"])
            if abs(rate) > LIMIT:
                # Do not interpolate toward the first clipped value.
                assert rate == -32640 and t > CUTS[-1]
                break
            times.append(t)
            vectors.append((speed*sin(angle), speed*cos(angle), rate*.3048/60))
        else:
            raise ValueError("Expected the vertical rate to reach its encoding limit")
    assert all(0 < b-a < 2 for a, b in zip(times, times[1:]))
    return times, vectors


def compare(times, vectors, a, b):
    if a < times[0] or b > times[-1]:
        return None
    assert b > a

    def at(t):
        j = bisect_left(times, t)
        if times[j] == t:
            return vectors[j]
        f = (t-times[j-1]) / (times[j]-times[j-1])
        return tuple(x+(y-x)*f for x, y in zip(vectors[j-1], vectors[j]))

    left, right = bisect_right(times, a), bisect_left(times, b)
    ts = [a, *times[left:right], b]
    series = [at(a), *vectors[left:right], at(b)]
    dz = fsum((t1-t0)*(v0[2]+v1[2])/2 for t0, t1, v0, v1 in
              zip(ts, ts[1:], series, series[1:]))
    dk = fsum((y*y-x*x)/(2*G) for x, y in zip(series[0], series[-1]))
    return {"interior": right-left, "height": round(dz, 2), "kinetic": round(dk, 2),
            "change": round(dz+dk, 2)}


def build():
    times, vectors = velocity_rows()
    shift = json.loads((DATA / "comparison.json").read_text())["final"][3]
    trials = []
    for correction in sorted({0, shift, shift-.5, shift+.5}):
        ts = [t+correction for t in times]
        trials.append({"shift": correction, "intervals": [
            compare(ts, vectors, a, b) for a, b in zip(CUTS, CUTS[1:])
        ]})
    return {"utc": CUTS, "nominal": shift, "units": "m, Earth frame, seconds since midnight UTC",
            "method": "Complete velocity reports. Trapezoidal height change. Null outside unclipped record.",
            "trials": trials}


if __name__ == "__main__":
    linear = [(100., 0., -a) for a in [0., 1., 2.]]
    example = compare([0., 1., 2.], linear, .25, 1.75)
    assert example == {"interior": 1, "height": -1.5, "kinetic": .15, "change": -1.35}
    assert compare([0., 1., 2.], linear, 0, 2.01) is None
    out = json.dumps(build(), separators=(",", ":"), allow_nan=False)
    (DATA / "energy-check.json").write_text(out+"\n")
    print(out)
