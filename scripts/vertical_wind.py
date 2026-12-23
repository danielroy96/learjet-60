"""Check radar near the climb high point for signs of a strong downdraft.

Fits radial velocity in the Fort Lauderdale terminal radar scans above and below
the aircraft. A deep downdraft needs air to converge above it. Read-only apart
from two cached radar files. See docs/pitch-model.md.
"""

import json
import os
from pathlib import Path
from urllib.request import urlopen

import numpy as np
from metpy.io import Level2File
from pyproj import Geod

CACHE = Path(os.getenv("LJ_CACHE", ".cache"))
SOURCE = "https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/TFLL/"
FILES = ("TFLL20261101_174229_V08", "TFLL20261101_174829_V08")
ELEVATIONS = (8.26, 11.29)
EARTH = 6371000 * 4 / 3
CREST, TOP, LEVEL, SCALE = 64094.95, 14700.0, 11400.0, 7500.0


def positions(times):
    trace = json.loads(Path("public/data/a9ab17.json").read_text())["trace"]
    rows = np.array([r[:3] for r in trace if r[3] != "ground"], float)
    return [np.interp(times, rows[:, 0], rows[:, i]) for i in (1, 2)]


def volume(name):
    path = CACHE / name
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(urlopen(SOURCE + name, timeout=60).read())
    return Level2File(str(path))


def gradient(sweep, lat, lon, radius):
    """Velocity gradient along the beam in 1/s, its error, and median spectrum width."""
    site = next(r[1] for r in sweep if r[1] is not None)
    azimuth, _, ground = Geod(ellps="WGS84").inv(site.lon, site.lat, lon, lat)
    points = []
    for ray in sweep:
        if b"VEL" not in ray[4]:
            continue
        head, speed = ray[4][b"VEL"]
        width = np.asarray(ray[4][b"SW"][1], float)
        slant = 1000 * (head.first_gate + head.gate_width * np.arange(len(speed)))
        tilt = np.radians(ray[0].el_angle)
        height = np.sqrt(slant**2 + EARTH**2 + 2 * slant * EARTH * np.sin(tilt)) - EARTH
        distance = EARTH * np.arcsin(slant * np.cos(tilt) / (EARTH + height))
        turn = np.radians((ray[0].az_angle - azimuth + 180) % 360 - 180)
        x, y = distance * np.cos(turn) - ground, distance * np.sin(turn)
        near = np.hypot(x, y) < radius
        points += zip(x[near], y[near], np.asarray(speed, float)[near], width[near], height[near] + site.site_amsl)
    p = np.array(points)
    keep = np.isfinite(p[:, 2])
    keep &= np.abs(p[:, 2] - np.median(p[keep, 2])) < 20
    a = np.c_[np.ones(keep.sum()), p[keep, 0], p[keep, 1]]
    fit = np.linalg.lstsq(a, p[keep, 2], rcond=None)[0]
    # Neighboring gates overlap, so count about one independent value in four.
    spread = np.linalg.inv(a.T @ a) * (p[keep, 2] - a @ fit).var() * 4
    return fit[1], np.sqrt(spread[1, 1]), np.nanmedian(p[:, 3]), p[:, 4].mean()


def main():
    z = np.linspace(LEVEL, TOP, 50)
    depth = np.trapezoid(np.exp(-(z - LEVEL) / SCALE), z)
    print(f"Gradient needed above the aircraft for 40 m/s down: {-40 / depth / 2 * 1e3:.1f} x 10^-3 /s")
    times = np.arange(64080, 64117, 6)
    lat, lon = positions(times)
    for name in FILES:
        for sweep in volume(name).sweeps:
            angle = np.median([r[0].el_angle for r in sweep])
            clock = np.median([r[0].time_ms for r in sweep]) / 1000
            if min(abs(angle - e) for e in ELEVATIONS) > 0.08 or not any(b"VEL" in r[4] for r in sweep):
                continue
            fits = [gradient(sweep, *at, 3000) for at in zip(lat, lon)]
            print(f"{clock - CREST:+5.0f} s from the high point, {fits[2][3] / 1000:.1f} km:",
                  "  ".join(f"{1e3 * f[0]:+.1f}±{1e3 * f[1]:.1f} (width {f[2]:.1f})" for f in fits))


if __name__ == "__main__":
    main()
