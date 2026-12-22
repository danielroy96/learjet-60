"""Compare N722BD descent angles from measured velocities and height slopes.

Run from the project root with Python 3.11+ and the published granular CSV
in LJ_CACHE/lj-gr. Only interval summaries of the latter are distributed.
"""
import csv
import json
import os
from datetime import datetime, timezone
from math import atan2, cos, degrees, hypot, radians, sin
from pathlib import Path
from statistics import fmean


DATA = Path("public/data")
CENTERS = (64110, 64120, 64128, 64138)  # Seconds after 00:00 UTC, 1 November.
WIDTHS = (4, 6, 8)
SHIFTS = (-1, -.5, 0, .5, 1)
KT = 1852 / 3600
FPM = .3048 / 60
G = 9.80665


def read_open():
    data = json.loads((DATA / "a9ab17.json").read_text())
    assert data["icao"] == "a9ab17"
    zero = datetime.fromtimestamp(data["timestamp"], timezone.utc)
    assert zero.isoformat() == "2026-11-01T00:00:00+00:00"
    rows = []
    for r in data["trace"]:
        if not CENTERS[0] - 5 < r[0] <= CENTERS[-1] + 5:
            continue
        # No stale or substituted rate/altitude fields (readsb masks 1,4,8).
        assert r[6] == 0 and r[9] == "adsb_icao"
        assert all(r[i] is not None for i in (3, 4, 5, 7, 10, 11))
        assert max(abs(r[7]), abs(r[11])) < 32640
        rows.append(dict(t=r[0], gs=r[4], track=r[5], geo=r[11], baro=r[7],
                         height=r[10], pressure=r[3]))
    return rows, zero


def read_granular(zero, offset):
    rows = []
    with (Path(os.getenv("LJ_CACHE", ".cache")) / "lj-gr").open(newline="") as f:
        for r in csv.DictReader(f):
            if not all(r[k] for k in ("vertical_rate", "ground_speed", "track")):
                continue
            t = (datetime.fromisoformat(r["Timestamp"]) - zero).total_seconds() + offset
            if not CENTERS[0] - 5 < t <= CENTERS[-1] + 5:
                continue
            assert r["icao24"].lower() == "a9ab17" and abs(float(r["vertical_rate"])) < 32640
            rows.append(dict(t=t, gs=float(r["ground_speed"]), track=float(r["track"]),
                             fr24=float(r["vertical_rate"])))
    return rows


def window(rows, center, width, key):
    points = [p for p in rows if center - width/2 < p["t"] <= center + width/2]
    assert len(points) >= 2

    def mean(name):
        return fmean(p[name] for p in points)

    t = mean("t")
    if key in ("height", "pressure"):
        # A line through the fixes at their own times. Sign is positive up.
        h = mean(key)
        fpm = 60 * sum((p["t"]-t)*(p[key]-h) for p in points) / sum((p["t"]-t)**2 for p in points)
    else:
        fpm = mean(key)
    angle = degrees(atan2(fpm * FPM, mean("gs") * KT))
    assert all(90 < p["track"] < 180 for p in points)  # No angular wrap.
    return dict(n=len(points), fpm=fpm, kt=mean("gs"), track=mean("track"), angle=angle,
                t=t, east=KT*fmean(p["gs"]*sin(radians(p["track"])) for p in points),
                north=KT*fmean(p["gs"]*cos(radians(p["track"])) for p in points))


def components(a, b):
    # Differences of averaged *inertial* velocities, in a local flat-Earth
    # approximation. No aircraft orientation or atmospheric model is used.
    dt = b["t"] - a["t"]
    up = 1 + (b["fpm"] - a["fpm"]) * FPM / (G * dt)
    horizontal = hypot(b["east"] - a["east"], b["north"] - a["north"]) / (G * dt)
    return dict(dt=round(dt, 5), up=round(up, 5), horizontal=round(horizontal, 5))


def summarize(rows, key):
    # The two central windows do not overlap even at maximum width.
    # Shift them together. These repeated selections are not independent.
    widths = list(range(4 if key in ("height", "pressure") else 2, 9))
    angles, rates, exceptions, perturbed = [], [], [], []
    for w in widths:
        for shift in SHIFTS:
            a, b = (window(rows, t + shift, w, key) for t in CENTERS[1:3])
            angles.append(b["angle"] - a["angle"])
            rates.append(b["fpm"] - a["fpm"])
            if angles[-1] <= 0:
                exceptions.append(dict(width=w, shift=shift, angle=round(angles[-1], 5)))
            if key in ("geo", "fr24"):
                # One displayed rate step and one knot at opposite signs,
                # each reducing the apparent change. Not a sensor error bound.
                first = atan2((a["fpm"]+64)*FPM, (a["kt"]+1)*KT)
                second = atan2((b["fpm"]-64)*FPM, (b["kt"]-1)*KT)
                perturbed.append(degrees(second-first))
    sensitivity = dict(widths=widths, comparisons=len(angles),
                       lessSteep=sum(x > 0 for x in angles), slower=sum(x > 0 for x in rates),
                       angleRange=[round(x, 5) for x in (min(angles), max(angles))],
                       rateRange=[round(x, 5) for x in (min(rates), max(rates))],
                       exceptions=exceptions)
    series = {}
    result = dict(windows=series, sensitivity=sensitivity)
    for w in WIDTHS:
        points = [window(rows, t, w, key) for t in CENTERS]
        series[w] = [{k: round(p[k], 5) for k in ("n", "fpm", "kt", "track", "angle")}
                     for p in points]
        if w == 4 and perturbed:
            result["components4s"] = [components(a, b) for a, b in zip(points, points[1:])]
            sensitivity["perturbedMinimum"] = round(min(perturbed), 5)
    return result


def middle(rows, key, shift=0):
    a, b = (window(rows, t + shift, 4, key) for t in CENTERS[1:3])
    return dict(n=[a["n"], b["n"]], angle=round(b["angle"]-a["angle"], 5),
                rate=round(b["fpm"]-a["fpm"], 5))


def build():
    rows, zero = read_open()
    offset = json.loads((DATA / "comparison.json").read_text())["final"][3]
    other = read_granular(zero, offset)
    for reports in (rows, other):
        assert reports and all(a["t"] < b["t"] for a, b in zip(reports, reports[1:]))
    channels = {key: summarize(rows, key) for key in ("geo", "baro", "height", "pressure")}
    channels["fr24"] = summarize(other, "fr24")
    unique = [r for i, r in enumerate(rows)
              if not i or any(r[k] != rows[i-1][k] for k in ("geo", "gs", "track"))]
    # Move the selection window in the opposite direction to changing the
    # receiver offset. Its two centers are well inside the original data cut.
    offsets = (0, offset-.5, offset, offset+.5)
    checks = dict(noRepeats=middle(unique, "geo"),
                  frClock=[dict(offset=round(v, 3), **middle(other, "fr24", offset-v)) for v in offsets])
    return dict(centers=CENTERS, widths=WIDTHS, shifts=SHIFTS, frOffset=offset,
                units=dict(time="UTC s since midnight", fpm="ft/min up", kt="kt horizontal",
                           track="deg true", angle="deg above horizontal", components4s="standard g"),
                channels=channels, checks=checks)


if __name__ == "__main__":
    result = build()
    (DATA / "descent-profile.json").write_text(json.dumps(result, allow_nan=False, separators=(",", ":")) + "\n")
