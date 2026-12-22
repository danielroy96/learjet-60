"""Compare two climbs by N722BD on 2026-11-01. Run from the project root.

Data from adsb.lol under ODbL and NOAA HRRR hourly analyses via AWS.
No FR24 or other third-party receiver records enter this export.
"""
import json
import math
from pathlib import Path

import eccodes as ec
from pyproj import Proj

from fetch import get
from hrdata import sources

DATA = Path("public/data")
LEVELS = (200, 225, 250)
KNOT = 1852 / 3600
GRID = Proj(proj="lcc", lat_0=38.5, lat_1=38.5, lat_2=38.5, lon_0=-97.5, R=6371229)
X0, Y0 = GRID(237.280472, 21.138123)


def fixes(rows):
    # readsb field 7 would be geometric if bit 2 were set.
    assert all(not r[6] & 4 and r[11] is not None for r in rows)
    return [[r[0], r[3], r[10], r[11], r[7]] for r in rows]


def crossing(rows, ft):
    a, b = next((a, b) for a, b in zip(rows, rows[1:]) if a[3] < ft < b[3])
    fraction = (ft - a[3]) / (b[3] - a[3])
    point = [a[i] + fraction * (b[i] - a[i]) for i in range(6)]
    return {"pressureFt": ft, "utcSeconds": round(point[0], 2), "bracket": [a[0], b[0]]}, point


def standard(ft):
    # Dry standard atmosphere, geopotential altitude. Return pressure in hPa and T in K.
    h = ft * .3048
    assert 0 <= h <= 20000
    t = 288.15 - .0065 * min(h, 11000)
    p = 1013.25 * (t / 288.15) ** 5.25588
    if h > 11000:
        p *= math.exp(-9.80665 * (h - 11000) / (287.05 * t))
    return p, t


def neighbours(lat, lon):
    x, y = GRID(lon, lat)
    i, j = (x - X0) / 3000, (y - Y0) / 3000
    cells = {}
    for ix in (int(i), int(i) + 1):
        for iy in (int(j), int(j) + 1):
            lng, _ = GRID(X0 + ix * 3000, Y0 + iy * 3000, inverse=True)
            angle = math.sin(math.radians(38.5)) * math.radians(lng + 97.5)
            cells[ix + iy * 1799] = ((1 - abs(ix - i)) * (1 - abs(iy - j)), angle)
    return cells


def atmosphere(points):
    """Interpolate 3 km HRRR model air horizontally, in pressure, and in time."""
    hour = int(points[0][0] // 3600)
    assert all(int(p[0] // 3600) == hour for p in points)
    cells = [neighbours(p[1], p[2]) for p in points]
    nodes = sorted(set().union(*cells))
    values = {}
    for hh in (hour, hour + 1):
        names = {f"wx{p}" if hh == 18 else f"local{hh}p{p}" for p in LEVELS}
        for job in sources(hh):
            if job[0] not in names:
                continue
            with get(*job).open("rb") as stream:
                while (g := ec.codes_grib_new_from_file(stream)) is not None:
                    try:
                        key = ec.codes_get(g, "shortName")
                        if key not in ("t", "u", "v"):
                            continue
                        assert ec.codes_get(g, "dataDate") == 20261101
                        assert ec.codes_get(g, "validityTime") == hh * 100
                        assert ec.codes_get(g, "Nx") == 1799 and ec.codes_get(g, "Ny") == 1059
                        if key != "t":
                            assert ec.codes_get(g, "uvRelativeToGrid") == 1
                        idx = (hh, ec.codes_get(g, "level"), key)
                        values[idx] = dict(zip(nodes, ec.codes_get_elements(g, "values", nodes)))
                    finally:
                        ec.codes_release(g)

    result = []
    for point, stencil in zip(points, cells):
        seconds, lat, lon, ft, gs, track = point
        pressure, isa = standard(ft)
        assert min(LEVELS) <= pressure <= max(LEVELS)
        t = east = north = 0.
        for hh in (hour, hour + 1):
            for p in LEVELS:
                frac = (1 - abs(hh - seconds / 3600)) * max(0., 1 - abs(p - pressure) / 25)
                for node, (weight, angle) in stencil.items():
                    u, v = values[hh, p, "u"][node], values[hh, p, "v"][node]
                    t += weight * frac * values[hh, p, "t"][node]
                    east += weight * frac * (u * math.cos(angle) + v * math.sin(angle))
                    north += weight * frac * (v * math.cos(angle) - u * math.sin(angle))
        assert 180 < t < 260
        dx, dy = math.sin(math.radians(track)), math.cos(math.radians(track))
        vxy = math.hypot(gs * KNOT * dx - east, gs * KNOT * dy - north)
        result.append({
            "utcSeconds": round(seconds, 2), "pressureFt": round(ft), "pressureHpa": round(pressure, 2),
            "temperatureC": round(float(t) - 273.15, 1), "isaDeltaC": round(float(t) - isa, 1),
            "groundKt": round(gs, 1), "tailwindKt": round(float(east * dx + north * dy) / KNOT, 1),
            "horizontalAirKt": round(vxy / KNOT, 1), "horizontalMach": round(vxy / math.sqrt(1.4 * 287.05 * t), 3)
        })
    return result


def main():
    trace = json.loads((DATA / "a9ab17.json").read_text())
    assert trace["r"] == "N722BD" and trace["timestamp"] == 1793491200
    tx = [r for r in trace["trace"] if 57310 <= r[0] < 57430]
    fl = [r for r in trace["trace"] if 64047 <= r[0] < 64102]
    assert all(b[3] > a[3] for a, b in zip(tx, tx[1:]))
    crossings, samples = zip(*(crossing(tx, ft) for ft in (35000, 35450, 37000)))
    duration = samples[-1][0] - samples[0][0]
    high = max(fl, key=lambda r: r[10])
    last = max(fl, key=lambda r: (r[3], r[0]))
    assert high[0] == 64094.95 and last[3] == high[3] == 35450
    result = {
        "date": "2026-11-01", "source": "adsb.lol (ODbL) + NOAA HRRR",
        "fields": ["utcSeconds", "pressureFt", "geometricFt", "geometricRateFpm", "baroRateFpm"],
        "texas": {
            "fixes": fixes(tx), "crossings": crossings,
            "elapsedSeconds": round(duration, 2), "meanPressureFpm": round(2000 * 60 / duration),
            "air": atmosphere(samples),
        },
        "florida": {
            "fixes": fixes(fl), "requestUtc": 64080, "highUtc": high[0],
            "lastPressureHighUtc": last[0], "shortfallFt": 37000 - high[3],
            "air": atmosphere([high[:6]])[0],
        },
    }
    (DATA / "climb-performance.json").write_text(json.dumps(result, separators=(",", ":"), allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
