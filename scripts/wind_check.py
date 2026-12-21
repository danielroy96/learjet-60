"""Compare archived TDJT radar wind profiles to the flight model's HRRR volume.

Run from the project root after local_air.py. Requires the same LJ_CACHE.
See docs/wind-check.md for limits on interpreting radar and fragment tests.
"""
import hashlib
import json
import math
import sys

import numpy as np
from metpy.io import Level3File
from pyproj import Geod
from scipy.interpolate import RegularGridInterpolator

from drift import air, beta, invoke, targets, times
from fetch import get, path
from local_air import BASE, EAST, GROUND, HEIGHT, LAT, LON, NORTH, TIMES, releases


SOURCES = {
    '17_43_18': 'e2f2e4430e10147f140ea2dc2b59cb76b1ffc797c86d9c8c64eb027fdfd44684',
    '17_49_18': 'f39ff533006d8aec1670ab7c52aa7b497ec57c2ed5b45a5642466e359264944f',
    '17_55_18': 'd354b4ae6b9ae8d9f9031e80fe4257e396cbef5f3c8ac99df64b24181e190298',
    '18_01_18': '2940e0248a289c23fbdc2ffcd600cdbae52ae01b7d1177d99e5b02610f01596d',
    '18_07_18': '4505fbb7fe2ed6561c94cd34f826f6edf009e0f59e115d0853c881df880a0be4',
}
ROOT = 'https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_'
LEVELS = [*range(1000, 21000, 1000), 22000, 24000, 25000, 26000, 28000, 30000, 35000, 40000]
SITE = (-80.273, 26.688)  # longitude, latitude in the product header
GEO = Geod(ellps='WGS84')
ANGLE = math.radians(130)
TOWARD = np.array([math.sin(ANGLE), math.cos(ANGLE)])
VOLUME = air.reshape(len(TIMES), len(NORTH), len(EAST), len(HEIGHT), 4)
WIND = RegularGridInterpolator((TIMES, NORTH, EAST, HEIGHT), VOLUME)
CREST = 64094.95


def seconds(dt):
    return dt.hour * 3600 + dt.minute * 60 + dt.second


def read_profile(key):
    url = ROOT + key
    f = get('wind-' + key, url)
    assert hashlib.sha256(f.read_bytes()).hexdigest() == SOURCES[key]
    radar = Level3File(f)
    assert radar.prod_desc.prod_code == 48 and (radar.lon, radar.lat) == SITE
    start = radar.metadata['vol_time']
    assert start.strftime('%Y_%m_%d_%H_%M_%S') == '2026_11_01_' + key
    rows = []
    for page in radar.tab_pages:
        for line in page.splitlines():
            a = line.split()
            if len(a) != 10 or not a[0].isdigit():
                continue
            # Exclude supplemental levels and repeated fixed-slant-range rows.
            h = int(a[0]) * 100
            if h in LEVELS and a[3] == 'NA' and a[7] == 'NA':
                u, v = map(float, a[1:3])
                assert abs(math.hypot(u, v) * 3600 / 1852 - float(a[5])) < 1
                rows.append((h, u, v, float(a[6]), float(a[8]), float(a[9])))
    assert [r[0] for r in rows] == LEVELS
    return dict(t=seconds(start), generated=seconds(radar.metadata['prod_time']),
                url=url, rows=np.asarray(rows))


def model_profile(profile, mode='harmonic', phase=.5):
    """Uniform azimuth coverage is a proxy for the radar's unknown valid gates."""
    t = profile['t'] + phase * (profile['generated'] - profile['t'])
    obs = profile['rows']
    z = obs[:, 0] * .3048 - GROUND
    if mode == 'centre':
        return WIND((t, (SITE[1] - LAT) * 110798, (SITE[0] - LON) * 99584, z))[:, :2]

    angles = np.arange(0., 360., 2.)
    az, radius = np.meshgrid(angles, obs[:, 4] * 1852 * np.cos(np.deg2rad(obs[:, 5])))
    lon, lat, _ = GEO.fwd(np.full_like(az, SITE[0]), np.full_like(az, SITE[1]), az, radius)
    uv = WIND((t, (lat - LAT) * 110798, (lon - LON) * 99584, z[:, None]))[:, :, :2]
    if mode == 'mean':
        return uv.mean(axis=1)
    # First sinusoidal harmonic of the projected horizontal velocities.
    unit = np.column_stack([np.sin(np.deg2rad(angles)), np.cos(np.deg2rad(angles))])
    radial = np.sum(unit * uv, axis=2)
    return (2 / len(angles)) * (radial @ unit)


def rerun(volume):
    """Same two targets, release grid, drag grid and precision as elevator_limits.py."""
    ts = np.unique(np.r_[times, CREST, 64096.99])
    bs = np.r_[beta, np.geomspace(300, 10000, 49)[1:]]
    q = np.repeat(releases(ts), len(bs), axis=0)
    cases = np.zeros((len(q), 7))
    cases[:, 0] = np.tile(bs, len(ts))
    output = invoke(q, cases, precision=.5, volume=volume).reshape(len(ts), len(bs), 3)
    assert np.isfinite(output).all()
    distances = np.linalg.norm(output[:, :, None, :2] - targets[None, None, [0, 4]], axis=-1)
    results = []
    for cap in (100, 300, 1000, 10000):
        errs = distances[:, bs <= cap]
        best = errs.min(axis=1)
        worst = best.max(axis=1)
        i = worst.argmin()
        valid = ts[worst <= 500]
        results.append(dict(maxBeta=cap, crest=best[ts == CREST][0].round(1).tolist(),
                            t=float(ts[i]), miss=best[i].round(1).tolist(),
                            beta=bs[errs[i].argmin(axis=0)].round(3).tolist(),
                            first=float(valid[0]) if len(valid) else None,
                            last=float(valid[-1]) if len(valid) else None))
    return results


def context():
    """Check surface reports and one local line of sight. No extra downloads."""
    from metpy.io import Level2File

    reports = json.loads((BASE / 'observations.json').read_text())['observations']
    for obs in reports:
        if not 63300 <= obs['t'] <= 64500:
            continue
        # METAR reports where wind comes from. Convert that to a velocity.
        a = math.radians(obs['windDeg'])
        uv = -np.array([math.sin(a), math.cos(a)]) * obs['windKt'] * 1852 / 3600
        uv_model = WIND((obs['t'], (obs['lat'] - LAT) * 110798,
                         (obs['lon'] - LON) * 99584, 0))[:2]
        print(obs['station'], obs['t'], 'component', round(float((uv - uv_model) @ TOWARD), 2))

    # Beam centres within 2 km horizontally of the geometric crest's coordinates.
    # Positive radial velocity is away from the radar. Compare only the projected
    # horizontal wind. There is no measurement here of hydrometeor fall speeds.
    radar = Level2File(path('radar'))
    site = radar.sweeps[0][0][1]
    _, x, y = releases(np.array([CREST]))[0, :3]
    centre_az, _, centre_range = GEO.inv(site.lon, site.lat, LON + x / 99584, LAT + y / 110798)
    earth = 6371000 * 4 / 3
    print('sweep, gates, medians of UTC second, height MSL (m), radar and model radial (m/s)')
    for i, sweep in enumerate(radar.sweeps):
        gates = []
        for ray in sweep:
            if b'VEL' not in ray[4] or abs(ray[0].az_angle - centre_az) > 2:
                continue
            head, radial = ray[4][b'VEL']
            el = math.radians(ray[0].el_angle)
            if el > math.radians(5.5):
                continue
            slant = 1000 * (head.first_gate + head.gate_width * np.arange(head.num_gates))
            arc = np.arctan2(slant * math.cos(el), earth + slant * math.sin(el))
            da = math.radians(ray[0].az_angle - centre_az)
            dist = np.hypot(earth * arc * math.cos(da) - centre_range, earth * arc * math.sin(da))
            for j in np.flatnonzero((dist <= 2000) & np.isfinite(radial)):
                lon, lat, back = GEO.fwd(site.lon, site.lat, ray[0].az_angle, earth * arc[j])
                h = (math.hypot(earth + slant[j]*math.sin(el), slant[j]*math.cos(el))
                     - earth + site.site_amsl + site.feedhorn_agl)
                t = ray[0].time_ms / 1000
                u, v = WIND((t, (lat - LAT) * 110798, (lon - LON) * 99584, h - GROUND))[:2]
                a = math.radians(back + 180)
                vr = (u * math.sin(a) + v * math.cos(a)) * math.cos(el + arc[j])
                gates.append((t, h, radial[j], vr))
        if gates:
            print(i, len(gates), np.median(gates, axis=0).round(2))


def main():
    profiles = [read_profile(key) for key in SOURCES]
    observed = np.stack([p['rows'][:, 1:3] for p in profiles])
    model = np.stack([model_profile(p) for p in profiles])
    diff = observed - model
    # The 40,000 ft observations bracket the crest but lie above the flight.
    compare = diff[:, :-1]
    projection = compare @ TOWARD
    rmse = {}
    for bias in (0, 11, 15, 18):
        error = compare - bias * TOWARD
        rmse[str(bias)] = round(float(np.sqrt(np.mean(np.sum(error ** 2, axis=2)))), 2)
    checks = {}
    for name, mode, phase in [('start', 'harmonic', 0), ('end', 'harmonic', 1),
                              ('ringMean', 'mean', .5), ('centre', 'centre', .5)]:
        estimate = np.stack([model_profile(p, mode, phase) for p in profiles])
        checks[name] = round(float(((observed - estimate)[:, :-1] @ TOWARD).mean()), 2)
    summary = dict(samples=projection.size, opposed=int((projection < 0).sum()),
                   min=round(float(projection.min()), 2), mean=round(float(projection.mean()), 2),
                   max=round(float(projection.max()), 2), rmse=rmse, alternatives=checks)
    for i, profile in enumerate(profiles):
        rows = profile['rows']
        profile['rows'] = np.column_stack([rows[:, :3], model[i], diff[i] @ TOWARD,
                                           rows[:, 3:]]).round(3).tolist()

    # A stress test only. Apply each height's average difference uniformly
    # across the area and all times. Leave ground, density and vertical wind alone.
    modified = VOLUME.copy()
    levels = np.r_[0, np.array(LEVELS) * .3048 - GROUND]
    for i in (0, 1):
        modified[..., i] += np.interp(HEIGHT, levels, np.r_[0, diff.mean(axis=0)[:, i]])
    tests = dict(base=rerun(VOLUME), adjusted=rerun(modified))
    result = dict(date='2026-11-01', radar='TDJT', lat=SITE[1], lon=SITE[0],
                  columns=['heightFt', 'uRadar', 'vRadar', 'uModel', 'vModel',
                           'delta130', 'rmsKt', 'slantNm', 'elevationDeg'],
                  profiles=profiles, summary=summary, tests=tests)
    print(summary)
    print(tests)
    (BASE / 'wind-check.json').write_text(json.dumps(result, separators=(',', ':'), allow_nan=False))


if __name__ == '__main__':
    if sys.argv[1:] == ['--context']:
        context()
    elif len(sys.argv) == 1:
        main()
    else:
        raise SystemExit("Usage: python scripts/wind_check.py [--context]")
