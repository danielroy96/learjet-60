"""Recreate the N722BD window comparisons in docs/load-check.md.

Run from the project root. Read the archived FR24 file in LJ_CACHE and the
checked-in public data. No acceleration, attitude or load sensor is assumed.
"""
import csv
import json
import math
from datetime import datetime, timezone
from pathlib import Path

import numpy as np

from fetch import path

DATA = Path('public/data')
G = 9.80665
FT = 0.3048
# Closed intervals in UTC seconds since midnight. The gap before the crest
# avoids fitting a curve through a 12.44 s gap in the open position archive.
BINS = [
    ('before', 64050, 64080),
    ('initial', 64094.95, 64116),
    ('turn', 64118, 64128),
    ('faster', 64128, 64143),
    ('later', 64143, 64158),
]
# Every series is an array with UTC seconds first and SI values thereafter.
# Position and velocity messages need not share the same timestamps.
CHECKS = {
    'geometric': ('v', 'height'),
    'positions': ('xy', 'height'),
    'pressure': ('v', 'pressure'),
    'geomRate': ('v', 'geomRate'),
    'baroRate': ('v', 'baroRate'),
    'frPressure': ('frV', 'frPressure'),
    'frRate': ('frV', 'frRate'),
}


def read(name):
    return json.loads((DATA / (name + '.json')).read_text())


def velocity(course_deg, speed_kt):
    c = math.radians(float(course_deg))
    v = float(speed_kt) * 1852 / 3600
    return v * math.sin(c), v * math.cos(c)


def inputs():
    archive = read('a9ab17')
    shift = read('comparison')['final'][3]
    zero = datetime.fromtimestamp(archive['timestamp'], timezone.utc)
    assert zero.isoformat() == '2026-11-01T00:00:00+00:00'
    rows = [r for r in archive['trace'] if 64045 < r[0] < 64160]
    # Masks 4 and 8 would replace barometric rate or altitude with geometric data.
    assert all(not (r[6] & (4 | 8)) for r in rows)
    fields = {
        'xy': [(r[0], (r[2]+80.113077)*99584, (r[1]-26.632833)*110798) for r in rows],
        'v': [(r[0], *velocity(r[5], r[4])) for r in rows],
        'height': [(r[0], FT*r[10]) for r in rows],
        'pressure': [(r[0], FT*r[3]) for r in rows],
        'geomRate': [(r[0], FT*r[11]/60) for r in rows],
        'baroRate': [(r[0], FT*r[7]/60) for r in rows],
        'raw': [(r[0], r[1], r[2], r[5], r[10]) for r in rows],
        'frPosition': [], 'frV': [], 'frRate': [], 'frPressure': [],
    }
    with path('gr').open(newline='') as handle:
        for r in csv.DictReader(handle):
            t = (datetime.fromisoformat(r['Timestamp']) - zero).total_seconds() + shift
            if not 64045 < t < 64160:
                continue
            if r['latitude'] and r['longitude']:
                fields['frPosition'].append((t, float(r['latitude']), float(r['longitude'])))
            if r['ground_speed'] and r['track']:
                fields['frV'].append((t, *velocity(r['track'], r['ground_speed'])))
            if r['vertical_rate']:
                fields['frRate'].append((t, FT*float(r['vertical_rate'])/60))
            if r['altitude']:
                fields['frPressure'].append((t, FT*float(r['altitude'])))
    return {k: np.array(v) for k, v in fields.items()}, shift, np.array(read('air'))


def window(data, start, end):
    return {k: a[(a[:, 0] >= start) & (a[:, 0] <= end)] for k, a in data.items()}


def wind_at(air, t):
    return np.array([np.interp(t, air[:, 0], column) for column in air[:, 1:4].T])


def regress(series, center, is_position):
    """Unweighted quadratic position or linear velocity fit on native timestamps."""
    dt = series[:, 0] - center
    matrix = np.c_[np.ones_like(dt), dt]
    if is_position:
        matrix = np.c_[matrix, 0.5*dt**2]
    assert len(dt) >= 5 and np.all(np.diff(dt) > 0)
    inverse = np.linalg.pinv(matrix)
    coeff = inverse @ series[:, 1:]
    residual = series[:, 1:] - matrix @ coeff
    return coeff[-2], coeff[-1], residual, inverse[-1]


def project(v, a, wind):
    """Keep a ground-referenced. Use wind only to define the projection axes."""
    tangent = v - wind
    tangent /= np.linalg.norm(tangent)
    right = np.array([tangent[1], -tangent[0], 0.])
    right /= np.linalg.norm(right)
    up = np.cross(right, tangent)
    f = a/G + (0., 0., 1.)
    normal = math.hypot(f @ up, f @ right)
    along = f @ tangent
    total = np.linalg.norm(f)
    assert math.isclose(math.hypot(normal, along), total, abs_tol=1e-12)
    return dict(up=f @ up, right=f @ right, normal=normal, along=along, total=total)


def fit(data, center, wind, key='geometric'):
    xy, z = CHECKS[key]
    vh, ah, _, _ = regress(data[xy], center, xy == 'xy')
    vz, az, _, _ = regress(data[z], center, not z.endswith('Rate'))
    v, a = np.r_[vh, vz], np.r_[ah, az]
    return dict(velocity=v, accel=a, wind=wind, **project(v, a, wind))


def summarize(data, air, name, start, end):
    s = window(data, start, end)
    center = (start+end)/2
    wind = wind_at(air, center)
    primary = fit(s, center, wind)
    checks = {}
    for key, (_, z) in CHECKS.items():
        # The decoded rates repeat a limiting value during the later dive.
        if z.endswith('Rate') and np.any(abs(s[z][:, 1]) >= 32640*FT/60 - 1e-6):
            continue
        result = primary if key == 'geometric' else fit(s, center, wind, key)
        checks[key] = result['normal']
    ts, _, _, track, height = s['raw'].T
    return dict(id=name, start=start, end=end, n=len(ts), first=ts[0], last=ts[-1],
                gap=max(np.diff(ts)), track=track[[0, -1]], height=height[[0, -1]],
                trackRange=[min(track), max(track)], **primary, checks=checks,
                range=[min(checks.values()), max(checks.values())])


def climb_check(data, air, shift):
    """FR24-only fits within the archive gap. No infill of the replay trace."""
    start, end = 64080.90, 64093.34
    center = (start + end)/2
    s = window(data, start, end)
    assert len(s['height']) == 2
    assert np.allclose(s['height'][:, 0], [start, end], rtol=0, atol=1e-6)
    wind = wind_at(air, center)
    rate = fit(s, center, wind, 'frRate')
    pressure = fit(s, center, wind, 'frPressure')
    checks = dict(frRate=rate['normal'], frPressure=pressure['normal'])

    # Independently compare net rises. Interpolate only at the two boundaries.
    t = np.r_[start, s['frRate'][:, 0], end]
    w = np.interp(t, *data['frRate'].T)
    integrated = np.sum(np.diff(t) * (w[1:] + w[:-1]) / 2)
    p = np.interp([start, end], *data['frPressure'].T)
    rise = dict(rate=integrated/FT, pressure=(p[1]-p[0])/FT,
                geometric=np.diff(s['height'][:, 1]).item()/FT)

    # Re-select the messages inside the same fixed gap after clock shifts.
    offsets = []
    for offset in (shift-.5, 0., shift, shift+.5):
        moved = {k: v.copy() for k, v in data.items() if k in ('frV', 'frRate', 'frPressure')}
        for v in moved.values():
            v[:, 0] += offset-shift
        subset = window(moved, start, end)
        offsets.append(dict(offset=offset, **{
            k: fit(subset, center, wind, k)['normal'] for k in checks}))

    # The transition windows extend beyond the gap. A zero of a fitted slope
    # is a diagnostic for timing sensitivity, not a separation or control event.
    transition = []
    for width in (6, 8, 10, 12):
        line = dict(width=width)
        for source in checks:
            values = {}
            for sec in (13, 15, 19):
                mid = 64080 + sec
                around = window(data, mid-width/2, mid+width/2)
                f = fit(around, mid, wind_at(air, mid), source)
                values['normalAt' + str(sec)] = f['normal']
                if sec == 15:
                    root = mid - f['velocity'][2]/f['accel'][2]
                    assert f['accel'][2] < 0 and abs(root-mid) < width/2
                    values['zeroUtc'] = root
            line[source] = values
        transition.append(line)
    return dict(start=start, end=end, offset=shift, n=len(s['frRate']),
                source='https://www.flightradar24.com/blog/wp-content/uploads/2026/11/'
                       'Flightradar24_N722BD_Granular_Data.csv',
                counts={k: len(s[k]) for k in ('frV', 'frRate', 'frPressure')},
                fit='FR24 horizontal velocity and vertical rate. Pressure height as alternative.',
                **rate, checks=checks, range=[min(checks.values()), max(checks.values())],
                riseFt=rise, offsets=offsets, transition=transition)


def clock_test(data, shift, center, wind):
    # Keep the 18 adsb.lol states and use the times of matching FR24 coordinates.
    positions = data['frPosition']
    matched = []
    for t, lat, lon, *_ in data['raw']:
        same = (positions[:, 1] == lat) & (positions[:, 2] == lon)
        candidates = positions[same & (abs(positions[:, 0]-t) < 1), 0]
        assert len(candidates) == 1
        matched.append(candidates[0])
    offsets = data['raw'][:, 0] - matched + shift
    def refit(times):
        synthetic = {k: np.c_[times, data[k][:, 1:]] for k in ('height', 'v')}
        return fit(synthetic, center, wind)['normal']
    stretched = []
    for change in (-1, 1):
        times = data['raw'][:, 0]
        factor = 1 + change / (times[-1]-times[0])
        stretched.append(refit(center + (times-center)*factor))
    return dict(matches=len(matched), offsetRange=[min(offsets), max(offsets)],
                matched=refit(matched), durationMinusPlus1=stretched)


def sensitivity(data, air, shift):
    _, start, end = BINS[1]
    center = (start+end)/2
    s = window(data, start, end)
    wind = wind_at(air, center)
    primary = fit(s, center, wind)
    def subfit(a, b):
        m = (a+b)/2
        return fit(window(data, a, b), m, wind_at(air, m))['normal']
    durations = [12, 16, 18, 20, end-start, 24]
    widths = [[d, subfit(center-d/2, center+d/2)] for d in durations]
    shifted = [[dt, subfit(start+dt, end+dt)] for dt in (-2, -1, 0, 1, 2)]
    split = 64105.85
    halves = [summarize(data, air, 'first', start, split),
              summarize(data, air, 'second', split, end)]
    _, _, residual, weights = regress(s['height'], center, True)
    # Worst signed change to the fitted vertical coefficient for independent
    # bounded rounding, not a bound on accuracy or on all physical errors.
    assert np.all(s['raw'][:, -1] % 25 == 0)
    rounding = np.sum(abs(weights)) * 12.5 * FT
    omissions = [fit({k: np.delete(s[k], i, axis=0) for k in ('height', 'v')},
                     center, wind)['normal'] for i in range(len(s['height']))]
    first_scan = read('wind-check')['profiles'][0]
    radar = next(row for row in first_scan['rows'] if row[0] == 35000)
    winds = [np.zeros(3), np.r_[radar[1:3], 0.]]
    winds.extend(wind + sign*20*axis for axis in np.eye(3) for sign in (1, -1))
    varied = [project(primary['velocity'], primary['accel'], w) for w in winds]
    # Direct velocity increments give an alternative to the acceleration fit.
    endpoint = np.c_[s['v'][[0, -1], 1:], s['geomRate'][[0, -1], 1]]
    mean = project(endpoint.mean(axis=0), (endpoint[1]-endpoint[0])/(end-start), wind)
    return dict(widths=widths, shifts=shifted, halves=halves,
                heightRms=np.sqrt(np.mean(residual**2)), roundingAccel=rounding,
                omitOne=[min(omissions), max(omissions)], endpoints=mean['normal'],
                timing=clock_test(s, shift, center, wind),
                winds=[dict(wind=w, normal=f['normal'], right=f['right'])
                       for w, f in zip(winds, varied)])


def compact(value):
    if isinstance(value, dict):
        return {k: compact(v) for k, v in value.items()}
    if isinstance(value, (np.ndarray, list, tuple)):
        return [compact(v) for v in value]
    return round(float(value), 5) if isinstance(value, (float, np.floating)) else value


def validate():
    # Synthetic local motion with irregular timestamps. At constant velocity
    # and level flight the proxy is 1 g. The ballistic case has no support.
    t = np.array([-6., -4.1, -3., 0., 2., 5.8])
    v = np.c_[t, np.full_like(t, 225.), np.zeros_like(t)]
    for acceleration, expected in [(0., 1.), (-G, 0.)]:
        h = np.c_[t, 10000. + 0.5*acceleration*t**2]
        result = fit({'v': v, 'height': h}, 0., np.zeros(3))
        assert math.isclose(result['normal'], expected, abs_tol=1e-10)
    right = project(np.array([225., 0., 0.]), np.array([0., -G, 0.]), np.zeros(3))
    assert math.isclose(right['right'], 1.) and math.isclose(right['normal'], math.sqrt(2.))


def main():
    validate()
    data, shift, air = inputs()
    bins = [summarize(data, air, *args) for args in BINS]
    tests = sensitivity(data, air, shift)
    result = dict(method=dict(date='2026-11-01', time='seconds UTC', vectors='east north up',
                  velocity='m/s', wind='m/s', accel='m/s²', height='geometric ft',
                  track='degrees true', force='standard g', g=G, frShift=shift,
                  fit='Quadratic geometric height and linear ground velocity, uniform sample weights',
                  normal='Magnitude perpendicular to center air-relative velocity',
                  range='Min/max across available checks, no confidence limits',
                  sensitivity='Initial window. Widths and shifts pair seconds with normal g. '
                              'Height RMS in m. Rounding effect on vertical coefficient in m/s².',
                  caution='Fitted motion only. Unknown attitude, loads, control inputs and release times.'),
                  bins=bins, sensitivity=tests, climb=climb_check(data, air, shift))
    encoded = json.dumps(compact(result), ensure_ascii=False, allow_nan=False, separators=(',', ':'))
    (DATA / 'load-check.json').write_text(encoded + '\n')
    for row in bins:
        print(row['id'], row['n'], 'fixes, normal / right', round(row['normal'], 3),
              round(row['right'], 3), 'g')


if __name__ == '__main__':
    main()
