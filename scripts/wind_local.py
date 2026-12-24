"""Is the wind used for the release times right over the fall area? See docs/assumption-checks.md.

  python scripts/wind_local.py            measure the wind with two radars and nearby aircraft (needs metpy)
  python scripts/wind_local.py --release  refit the release times with it

LJ_CACHE holds the prepared atmosphere and responses. LJ_RAW holds the original radar files named as in
scripts/fetch.py and scripts/local_sweeps.py, and LJ_PEER_CACHE the aircraft reports of scripts/nearby_flights.py.
"""
import argparse
import gzip
import io
import json
import math
import os
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import numpy as np

import shared_release as S

OUT = Path("public/data/wind-local.json")
RAW = Path(os.getenv("LJ_RAW", S.CACHE))
PEERS = Path(os.getenv("LJ_PEER_CACHE", ".cache/ljpeers"))
LAT, LON = 26.632833, -80.113077
RADARS = {
    "TDJT": (26.688, -80.273, 133 * 0.3048, {f"TDJT20261101_{t}_V08": None for t in ("174318", "174918", "175518")}),
    "KAMX": (25.61111, -80.41278, 35.0, {"prior": 63632.0, "radar": 63948.0}),
}
BOX = (-6000, 4000, -1000, 9000)  # m, west, east, south, north: under the descent and around the pieces
LAYERS = np.arange(500, 11500, 1000)
FALLING = 7.0, 1.5  # m/s, rain below 4.5 km and snow above, taken out of the radar's view


def model():
    from scipy.interpolate import RegularGridInterpolator
    v = np.fromfile(S.CACHE / "lj-atmosphere", dtype="<f4").reshape(3, 36, 44, 141, 4)
    axes = (np.array([17, 18, 19]) * 3600.0, np.arange(-48000, 57001, 3000.0), np.arange(-90000, 39001, 3000.0), np.arange(0, 14001, 100.0))
    return RegularGridInterpolator(axes, v, bounds_error=False)


def gates(name):
    """Every velocity sample over the fall area: time, east, north, height, velocity, azimuth, elevation, file."""
    from metpy.io import Level2File
    lat, lon, tall, files = RADARS[name]
    earth, rows = 6371000 * 4 / 3, []
    for k, (file, when) in enumerate(files.items()):
        for sweep in Level2File(str(RAW / f"lj-{file}")).sweeps:
            rays = [r for r in sweep if b"VEL" in r[4]]
            if len(rays) < 200:
                continue
            h = rays[0][4][b"VEL"][0]
            n = min(len(r[4][b"VEL"][1]) for r in rays)
            v = np.array([r[4][b"VEL"][1][:n] for r in rays], float)
            az = np.radians([r[0].az_angle for r in rays])[:, None]
            e = math.radians(np.mean([r[0].el_angle for r in rays]))
            slant = (np.arange(n) * h.gate_width + h.first_gate) * 1000.0
            up = np.sqrt(slant**2 + earth**2 + 2 * slant * earth * math.sin(e)) - earth
            along = earth * np.arcsin(slant * math.cos(e) / (earth + up))
            x = (lon - LON) * 99584 + along * np.sin(az)
            y = (lat - LAT) * 110798 + along * np.cos(az)
            z = np.broadcast_to(up + tall - S.GROUND, v.shape)
            ok = np.isfinite(v) & (x > BOX[0]) & (x < BOX[1]) & (y > BOX[2]) & (y < BOX[3]) & (z > 0) & (z < 12000)
            t = when or rays[0][0].time_ms / 1000
            rows.append(np.column_stack([np.full(ok.sum(), t), x[ok], y[ok], z[ok], v[ok], np.broadcast_to(az, v.shape)[ok], np.full(ok.sum(), e), np.full(ok.sum(), k)]))
    return np.vstack(rows)


def layers():
    wind, centre = model(), S.radar()
    out, seen = {}, {}
    for name in RADARS:
        g = gates(name)
        w = wind(g[:, [0, 2, 1, 3]])
        # Take the fall of rain and snow out of the velocity along the beam.
        drop = np.where(g[:, 3] < 4500, *FALLING) * np.sin(g[:, 6])
        seen_v = (g[:, 4] + drop) / np.cos(g[:, 6])
        look = lambda u, v: u * np.sin(g[:, 5]) + v * np.cos(g[:, 5])  # noqa: B023,E731
        hrrr = look(w[:, 0], w[:, 1])
        used = hrrr + look(np.interp(g[:, 3], S.NODES, centre[:, 0]), np.interp(g[:, 3], S.NODES, centre[:, 1]))
        rows = []
        for z in LAYERS:
            s = np.abs(g[:, 3] - z) < 500
            if s.sum() < 100:
                continue
            m = lambda v: round(float(np.median(v[s])), 1)  # noqa: B023,E731
            # Spread between scans and between quarters of the area, as a guide to separate winds for each piece.
            cell = g[s, 7] * 4 + (g[s, 1] > -1000) * 2 + (g[s, 2] > 4000)
            part = [np.median((seen_v - hrrr)[s][cell == c]) for c in np.unique(cell) if (cell == c).sum() > 50]
            rows.append(dict(height=int(z), samples=int(s.sum()), azimuth=round(math.degrees(np.median(g[s, 5]))), raw=m(g[:, 4]), seen=m(seen_v), hrrr=m(hrrr), used=m(used),
                             parts=round(float(np.std(part)), 2) if len(part) > 2 else None))
        seen[name] = {r["height"]: r for r in rows}
        miss = lambda k: round(float(np.sqrt(np.mean([(r["seen"] - r[k]) ** 2 for r in rows]))), 1)  # noqa: B023,E731
        out[name] = dict(layers=rows, rms_hrrr=miss("hrrr"), rms_used=miss("used"))
        print(name, "rms against HRRR", out[name]["rms_hrrr"], "against the wind used", out[name]["rms_used"])
        for r in rows:
            print("  ", r)
    # Two directions of view about 84 degrees apart give both components of the correction to HRRR.
    fix = []
    for z in LAYERS:
        if z in seen["TDJT"] and z in seen["KAMX"]:
            a, b = seen["TDJT"][z], seen["KAMX"][z]
            m = [[math.sin(math.radians(q["azimuth"])), math.cos(math.radians(q["azimuth"]))] for q in (a, b)]
            fix.append([int(z), *np.round(np.linalg.solve(m, [a["seen"] - a["hrrr"], b["seen"] - b["hrrr"]]), 2).tolist()])
    out["correction"] = fix
    print("correction to HRRR", fix)
    return out


def depth():
    """How alike the radar-minus-HRRR differences are at two heights, against the 2.5 km assumed."""
    rows = np.array([p["rows"] for p in json.loads((S.DATA / "wind-check.json").read_text())["profiles"]])
    h, d = rows[0, :, 0] * 0.3048, (rows[:, :, 1:3] - rows[:, :, 3:5]).mean(0)
    d, gap, out = d - d.mean(0), np.abs(h[:, None] - h), []
    for lo, hi in ((500, 1000), (1000, 2000), (2000, 3000), (3000, 5000)):
        i, j = np.nonzero((gap >= lo) & (gap < hi))
        a, b = d[i].ravel(), d[j].ravel()
        mean = gap[i, j].mean()
        out.append(dict(apart=round(float(mean)), alike=round(float((a * b).sum() / np.sqrt((a**2).sum() * (b**2).sum())), 2), assumed=round(float(np.exp(-0.5 * (mean / S.MAIN["depth"]) ** 2)), 2)))
    print("depth", out)
    return out


def aircraft():
    """Winds reported by airliners within the model grid, one row per flight."""
    from scipy.io import netcdf_file
    wind, centre, rows = model(), S.radar(), []
    for hour in (17, 18):
        with netcdf_file(io.BytesIO(gzip.decompress((PEERS / f"acars-{hour}.gz").read_bytes())), mmap=False) as d:
            f = d.variables
            get = lambda k: f[k][:].astype(float)  # noqa: B023,E731
            speed, way, z = get("windSpeed"), np.radians(get("windDir")), get("altitude") - S.GROUND
            x, y, t = (get("longitude") - LON) * 99584, (get("latitude") - LAT) * 110798, f["timeObs"][:] - 1793491200.0
            tail = [b"".join(q) for q in f["en_tailNumber"][:]]
        w = wind(np.column_stack([np.clip(t, 61200, 68400), y, x, z]))
        for i in np.flatnonzero((speed < 200) & (way < 7) & np.isfinite(w[:, 0]) & (z > 2500)):
            fix = [np.interp(z[i], S.NODES, centre[:, k]) for k in (0, 1)]
            rows.append((tail[i], t[i], x[i], z[i], -speed[i] * math.sin(way[i]) - w[i, 0], -speed[i] * math.cos(way[i]) - w[i, 1], *fix))
    flights = {}
    for r in rows:
        flights.setdefault((r[0], r[1] // 3600), []).append(r[1:])
    m = np.array([np.mean(v, 0) for v in flights.values()])
    rms = lambda e: round(float(np.sqrt((e**2).mean())), 1)  # noqa: E731
    out = dict(flights=len(m), reports=len(rows), east_km=np.round(np.percentile(m[:, 1], [0, 50, 100]) / 1000).tolist(), height=np.round(np.percentile(m[:, 2], [0, 50, 100])).tolist(),
               minus_hrrr=np.round(m[:, 3:5].mean(0), 1).tolist(), rms_hrrr=rms(m[:, 3:5]), rms_used=rms(m[:, 3:5] - m[:, 5:7]))
    print("aircraft", out)
    return out


CASES = {
    "as published": {},
    "measured wind": {"measured": True},
    "measured wind, error 2": {"measured": True, "spread": 2.0},
    "measured wind, error 4": {"measured": True, "spread": 4.0},
    "measured wind, separate times": {"measured": True, "longest": "separate"},
    "vertical motion 3 m/s": {"rise": 3.0},
}


def fit(job):
    name, change, seed = job
    change = dict(change)
    if change.pop("measured", False):
        fix, published = np.array(json.loads(OUT.read_text())["correction"]), S.radar()
        # Keep the published profile where the two radars do not both see the fall area.
        inside = (S.NODES >= fix[0, 0]) & (S.NODES <= fix[-1, 0])
        new = np.column_stack([np.where(inside, np.interp(S.NODES, fix[:, 0], fix[:, k]), published[:, k - 1]) for k in (1, 2)])
        S.radar = lambda: new
    p = S.Problem(S.load(), S.targets(), **change)
    return name, S.chain(p, seed, 1200, 240), p.centre


def release():
    jobs = [(k, v, s) for k, v in CASES.items() for s in (1, 2, 3)]
    with Pool(6, maxtasksperchild=1) as pool:
        got = pool.map(fit, jobs, 1)
    out = {}
    for name, change in CASES.items():
        p = S.Problem(S.load(), S.targets(), **{k: v for k, v in change.items() if k != "measured"})
        p.centre = next(c for k, _, c in got if k == name)
        s = S.summary(p, [r for k, r, _ in got if k == name])
        out[name] = {k: s[k] for k in ("first", "last", "pieces", "best", "agree")}
        print(f"{name:32s} first", s["first"], "middle elevator", s["pieces"]["1"], "outboard", s["pieces"]["5"], "last", s["last"], "best", s["best"], "agree", s["agree"], flush=True)
    return {"release": out}


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--release", action="store_true")
    began = perf_counter()
    new = release() if a.parse_args().release else {**layers(), "aircraft": aircraft(), "depth": depth()}
    file = json.loads(OUT.read_text()) if OUT.exists() else {}
    OUT.write_text(json.dumps(file | new, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
