"""Rebuild the TDJT weather-radar grids and timing checks from the project root.

See docs/local-sweeps.md. Shared geometry with beam_check.py uses kilometres
for ground/slant range and feet MSL for height. Times here are seconds UTC.
"""

import hashlib
import json
from datetime import datetime, timedelta

import numpy as np
from metpy.io import Level2File, Level3File
from pyproj import Geod
from scipy.spatial import cKDTree

from beam_check import DATA, DAY, END, GEOID_FT, RADIUS, gate_distance, project
from fetch import get

VOL = ('174318', '174918', '175518')
PRODUCT = ('43_35', '44_36', '45_35', '46_43', '47_40', '48_40', '49_35',
           '50_36', '51_35', '52_43', '53_40', '54_40', '55_35')
LEVEL2 = 'https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/TDJT/'
LEVEL3 = 'https://unidata-nexrad-level3.s3.amazonaws.com/'
INPUT_HASH = '420b626a1f6b981fb7634ac076018afa63cf6c81fba1b552b8d242b7166a9a9d'
ZERO = datetime(2026, 11, 1)
RADAR = dict(id='TDJT', lat=26.688, lon=-80.273, heightFt=133)
SITE = dict(lat=26.632833, lon=-80.113077, groundFt=17)
GRID = dict(width=169, height=145, stepM=150, westM=-16800, northM=14400,
            eastMPerDegree=99584, northMPerDegree=110798)
BEAM_DEG = .55
ANTENNA_M = RADAR['heightFt'] * .3048
GEO = Geod(ellps='WGS84')
ACCURACY_S = 2


def inputs():
    keys = {f'TDJT20261101_{t}_V08': LEVEL2 for t in VOL}
    keys.update({f'DJT_{p}_2026_11_01_17_{t}': LEVEL3 for t in PRODUCT for p in ('TZ0', 'TV0')})
    paths = {k: get(k, base+k) for k, base in keys.items()}
    digest = hashlib.sha256()
    for k in sorted(paths):
        digest.update(paths[k].read_bytes())
    assert digest.hexdigest() == INPUT_HASH
    return paths


def polar(lon, lat):
    bearing, _, dist = GEO.inv(np.full_like(lon, RADAR['lon']), np.full_like(lat, RADAR['lat']),
                               lon, lat)
    return bearing % 360, dist / 1000


def grid():
    east = GRID['westM'] + np.arange(GRID['width']) * GRID['stepM']
    north = GRID['northM'] - np.arange(GRID['height']) * GRID['stepM']
    lon, lat = np.meshgrid(SITE['lon'] + east / GRID['eastMPerDegree'],
                           SITE['lat'] + north / GRID['northMPerDegree'])
    site = (int(np.where(north == 0)[0][0]), int(np.where(east == 0)[0][0]))
    bearing, dist = polar(lon, lat)
    return bearing, dist, site


def route():
    fixes = json.loads((DATA/'a9ab17.json').read_text())['trace']
    rows = np.array([[p[0], p[1], p[2], p[10]] for p in fixes if p[0] > 64080], dtype=float)
    assert np.isfinite(rows).all() and np.all(np.diff(rows[:, 0]) > 0) and rows[-1, 0] == END
    # Preserve each actual fix and interpolate only to test beam coverage between fixes.
    t = np.unique(np.r_[np.arange(6409500, int(END*100)+1) / 100, rows[rows[:, 0] >= 64095, 0]])
    lat, lon, alt = [np.interp(t, rows[:, 0], col) for col in rows[:, 1:].T]
    bearing, distance = polar(lon, lat)
    return t, np.isin(t, rows[:, 0]), lat, lon, alt + GEOID_FT, bearing, distance


def finite(x, places=1):
    return round(float(x), places) if np.isfinite(x) else None


def nearest(az, bearing):
    return cKDTree(az[:, None], boxsize=360).query(bearing[..., None])[1]


def timing_test(rays, az, times, elev, track, raw_url, checks):
    """Compare airspace sampled with the public track. Never classify a target."""
    t, exact, lat, lon, altitude, bearing, dist = track
    index = nearest(az, bearing)
    az_error = (az[index] - bearing + 180) % 360 - 180
    centres, slant = project(dist, elev, ANTENNA_M)
    bottom, _ = project(dist, elev - BEAM_DEG/2, ANTENNA_M)
    top, _ = project(dist, elev + BEAM_DEG/2, ANTENNA_M)
    meta = rays[0].moments[b'REF'][0]
    gate = np.rint((slant - meta.first_gate) / meta.gate_width).astype(int)
    assert np.all((gate >= 0) & (gate < meta.num_gates))
    offset = gate_distance(meta.first_gate + gate*meta.gate_width, elev, az_error, dist)
    dt = times[index] - t
    inside = (bottom <= altitude) & (altitude <= top)

    def sample(j):
        ray, k = rays[index[j]], gate[j]
        # Beam height at the track's range differs from gate-centre height.
        r, a = meta.first_gate + k*meta.gate_width, np.deg2rad(elev)
        gate_msl = (np.hypot(r*np.cos(a), RADIUS+r*np.sin(a))-RADIUS)*1000 + ANTENNA_M
        sep = np.hypot(offset[j]*1000, gate_msl-altitude[j]*.3048)
        return dict(t=round(float(t[j]), 2), exact=bool(exact[j]), lat=finite(lat[j], 6),
                    lon=finite(lon[j], 6), altFt=round(altitude[j]), rayTime=int(times[index[j]]),
                    dt=finite(dt[j], 2), angleDeg=finite(elev, 5), azDeg=finite(az[index[j]], 3),
                    azErrorDeg=finite(az_error[j], 3), gate=int(k), offsetM=round(offset[j]*1000),
                    gateFt=round(gate_msl/.3048), separationM=round(sep),
                    beamFt=round(centres[j]), lowFt=round(bottom[j]), highFt=round(top[j]),
                    gapFt=round(centres[j]-altitude[j]), dbz=finite(ray.moments[b'REF'][1][k]),
                    mps=finite(ray.moments[b'VEL'][1][k]) if b'VEL' in ray.moments else None,
                    rawUrl=raw_url)

    # All nearest-ray samples within the stated timing accuracy. Does even the
    # nominal *edge* of the beam reach the recorded height there?
    close_time = abs(dt) <= ACCURACY_S
    if close_time.any():
        outside = np.maximum(bottom-altitude, altitude-top)
        j = np.argmin(np.where(close_time, outside, np.inf))
        checks['within2s'].append(dict(**sample(j), edgeGapFt=round(outside[j])))
    if elev < .2:
        return
    # Keep the original observations whose reported heights intersect the
    # nearest radial's nominal vertical span within ten seconds.
    for j in np.where(inside & exact & (abs(dt) <= 10))[0]:
        checks['nearby'].append(sample(j))
    if np.any(inside & (abs(dt) <= 10)):
        checks['atRayTime'] = sample(np.argmin(abs(dt)))
        checks['minTimeGapS'] = finite(np.min(abs(dt[inside])), 2)


def decode_product(paths, rays, az, t, product):
    code, moment, subtract = {'TZ0': (180, b'REF', 66), 'TV0': (182, b'VEL', 129)}[product]
    when = ZERO + timedelta(seconds=int(t))
    key = f'DJT_{product}_{when:%Y_%m_%d_%H_%M_%S}'
    f = Level3File(paths[key])
    assert f.prod_desc.prod_code == code and f.prod_desc.vcp == 80
    assert (f.lon, f.lat, f.height) == (RADAR['lon'], RADAR['lat'], RADAR['heightFt'])
    assert f.metadata['vol_time'] == when and f.metadata['el_angle'] == .1
    packet = f.sym_block[0][0]
    values = np.array(packet['data'], dtype=np.uint8)
    assert values.shape == (360, 592) and packet['first'] == 0
    assert np.max(abs((az - np.asarray(packet['start_az']) - .5 + 180) % 360 - 180)) < .1
    for ray in rays:
        meta = ray.moments[moment][0]
        assert (meta.first_gate, meta.gate_width, meta.offset, meta.scale) == (0., .15, subtract, 2.)
    decoded = np.where(values < 2, np.nan, (values.astype(float) - subtract)/2)
    source = np.stack([ray.moments[moment][1] for ray in rays])
    assert np.array_equal(decoded, f.map_data(values), equal_nan=True)
    assert np.array_equal(decoded, source, equal_nan=True)
    return values, LEVEL3+key, int((f.metadata['prod_time']-ZERO).total_seconds())


def low_frame(paths, rays, az, times, elev, raw_url, polar_grid, buf):
    bearing, dist, site = polar_grid
    t = int(times[0])
    z, z_url, generated = decode_product(paths, rays, az, t, 'TZ0')
    v, v_url, v_generated = decode_product(paths, rays, az, t, 'TV0')
    assert generated == v_generated and generated >= times[-1]
    index = nearest(az, bearing)
    height, slant = project(dist, elev, ANTENNA_M)
    gate = np.rint(slant/.15).astype(int)
    assert gate.min() >= 0 and gate.max() < z.shape[1]
    assert 0 <= times.min()-t <= times.max()-t < 256
    offsets = {}
    for name, layer in [('z', z[index, gate]), ('v', v[index, gate]), ('time', times[index]-t)]:
        offsets[name+'Offset'] = len(buf)
        buf.extend(layer.astype('u1').tobytes())

    # Neighborhood statistics count native bins once, even if the display
    # samples a bin more than once or misses it between pixel centres.
    delta = gate_distance(np.arange(592)[None, :]*.15, elev,
                          az[:, None]-bearing[site], dist[site])
    region = (delta <= 1) & (z > 1)
    dbz = (z[region].astype(float)-66)/2
    assert dbz.size > 0
    i, k = index[site], gate[site]
    return dict(t=t, end=int(times[-1]), generated=generated, angleDeg=finite(elev, 6),
                siteTime=int(times[i]), siteAzDeg=finite(az[i], 3), siteGate=int(k),
                siteOffsetM=round(delta[i, k]*1000), siteBeamFt=round(height[site]),
                siteAglFt=round(height[site]-SITE['groundFt']),
                siteDbz=finite(rays[i].moments[b'REF'][1][k]),
                siteMps=finite(rays[i].moments[b'VEL'][1][k]),
                peakDbz1km=finite(dbz.max()), medianDbz1km=finite(np.median(dbz), 2),
                valid1km=int(dbz.size), total1km=int((delta <= 1).sum()),
                rawUrl=raw_url, zUrl=z_url, vUrl=v_url, **offsets)


def build():
    paths, polar_grid, track = inputs(), grid(), route()
    bearing, dist, site = polar_grid
    frames, buf = [], bytearray()
    checks = dict(nearby=[], within2s=[])
    for stamp in VOL:
        key = f'TDJT20261101_{stamp}_V08'
        archive = Level2File(paths[key])
        assert archive.vol_hdr.stid == b'TDJT' and archive.vol_hdr.date == DAY
        for rays in archive.sweeps:
            times = np.array([r.header.time_ms for r in rays])
            assert np.all(times % 1000 == 0) and np.all(np.diff(times) >= 0)
            times //= 1000
            if times[0] >= 64560:
                break
            elev = rays[0].header.el_angle
            az = np.array([r.header.az_angle for r in rays])
            assert len(rays) == 360 and all(r.header.date == DAY and r.header.el_angle == elev
                                             and r.header.az_spacing == 1 for r in rays)
            sta = rays[0].vol_consts
            assert np.allclose([sta.lat, sta.lon], [RADAR['lat'], RADAR['lon']], rtol=0, atol=5e-6)
            assert sta.vcp == 80 and sta.site_amsl == sta.feedhorn_agl == 40
            if times[-1] >= 64085 and times[0] <= END + 10:
                timing_test(rays, az, times, elev, track, LEVEL2+key, checks)
            if elev >= .2:
                continue
            if b'VEL' in rays[0].moments:
                frames.append(low_frame(paths, rays, az, times, elev, LEVEL2+key, polar_grid, buf))
            elif stamp == '174918':
                i = nearest(az, bearing[site])
                meta, z = rays[i].moments[b'REF']
                assert meta.gate_width == .30 and meta.first_gate == 0
                height, slant = project(dist[site], elev, ANTENNA_M)
                k = round(slant/meta.gate_width)
                checks['longRange'] = dict(t=int(times[0]), end=int(times[-1]), siteTime=int(times[i]),
                                           angleDeg=finite(elev, 6), siteBeamFt=round(height),
                                           siteGate=k, gateM=300, siteDbz=finite(z[k]), rawUrl=LEVEL2+key)

    assert len(frames) == len(PRODUCT) and len(buf) == 3*len(frames)*dist.size
    assert len(checks['nearby']) == 2 and checks['atRayTime']['dt'] == 0
    assert min(c['edgeGapFt'] for c in checks['within2s']) > 0
    el = frames[0]['angleDeg']
    low, high = [project(dist[site], el + d, ANTENNA_M)[0] for d in (-BEAM_DEG/2, BEAM_DEG/2)]
    doc = dict(date='2026-11-01', radar=RADAR,
               site=dict(**SITE, rangeM=finite(dist[site]*1000), bearingDeg=finite(bearing[site], 4),
                         lowFt=round(low), highFt=round(high), row=site[0], col=site[1]),
               grid=GRID, frames=frames, crossChecks=checks,
               sampling=dict(raySpacingDeg=1, beamWidthDeg=BEAM_DEG, gateM=150, firstGateM=0,
                             angleAccuracyDeg=.1, productAngleDeg=.1, clockAccuracyS=ACCURACY_S),
               encoding=dict(file='sweeps.bin', layout='uint8 row-major north to south, west to east',
                             z='(byte - 66) / 2 dBZ', v='(byte - 129) / 2 m/s, positive away',
                             missingZV=[0, 1], time='frame.t + byte seconds UTC'),
               sha256=hashlib.sha256(buf).hexdigest(), inputsSha256=INPUT_HASH)
    manifest = json.dumps(doc, separators=(',', ':'), allow_nan=False) + '\n'
    assert len(buf) + len(manifest) < 1000000
    (DATA/'sweeps.bin').write_bytes(buf)
    (DATA/'local-sweeps.json').write_text(manifest)
    print(len(frames), 'pairs,', len(buf) + len(manifest), 'bytes total, SHA256 of grids', doc['sha256'])


if __name__ == '__main__':
    build()
