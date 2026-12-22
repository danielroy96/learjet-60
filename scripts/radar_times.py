"""Check candidate weather-radar sweep times at one fixed MRMS column.

Run from the project root with scripts/requirements.txt. Geometric brackets
are independent of MRMS interpolation, source weights and quality control.
"""
import gzip
from hashlib import sha256
import json

import eccodes as ec
import numpy as np
from pyproj import Geod

import beam_check as beam
from fetch import get
import mrms

GEOD = Geod(ellps='WGS84')
STAMPS = (63997, 64117)
LEVELS = (11, 12)
VOLUMES = {
    'KAMX': ('Miami', '174032', '174548'),
    'KMLB': ('Melbourne', '174131', '174835'),
    'KTBW': ('Tampa Bay', '174259', '174845'),
    'KBYX': ('Key West', '174345', '175020'),
}
RADAR_DIGEST = 'e69a84958d5b8c91b6a8e9bc61cba89fe746d395cd9c56c80dc810ba23ca5a5f'


def column():
    trace = json.loads((beam.DATA / 'a9ab17.json').read_text())['trace']
    fix = max((r for r in trace if r[0] >= trace[-1][0]-300), key=lambda r: r[10])
    crest = dict(t=fix[0], lat=fix[1], lon=fix[2], geometricFt=fix[10])
    grid = json.loads((beam.DATA / 'mrms.json').read_text())
    step = grid['step']
    i, j = int((grid['north']-fix[1])/step), int((fix[2]-grid['west'])/step)
    lat = round(grid['north']-(i+.5)*step, 3)
    lon = round(grid['west']+(j+.5)*step, 3)
    _, _, d = GEOD.inv(fix[2], fix[1], lon, lat)
    cell = dict(lat=lat, lon=lon, distanceM=round(d), row=i, col=j)
    assert (lat, lon, i, j) == (26.705, -80.205, 45, 114)
    sources = json.loads((mrms.OUT / 'sources.json').read_text())
    fields = []
    for n, frame in enumerate(grid['frames']):
        for level in LEVELS:
            z = grid['levels'].index(level)
            t = frame['times'][z]
            if t not in STAMPS:
                continue
            key, size, digest = sources['files'][n*len(frame['times'])+z]
            entry = (key.split('/')[-1], key, size)
            packed, stamp, sha = mrms.read_entry(entry, mrms.heightKeys[z])
            assert sha == digest and t == stamp
            # Inspect the time metadata independently of the filename.
            raw = gzip.decompress(mrms.download(*entry).read_bytes())
            m = ec.codes_new_from_message(raw)
            try:
                keys = ('significanceOfReferenceTime productDefinitionTemplateNumber '
                        'forecastTime stepType localUsePresent').split()
                assert [ec.codes_get(m, k) for k in keys] == [3, 0, 0, 'instant', 0]
            finally:
                ec.codes_release(m)
            fields.append(dict(t=t, levelKm=level, dbz=float(packed[i, j])/10,
                               url=mrms.BASE+key, sha256=sha))
    assert len(fields) == 4
    return crest, cell, fields


def crossing(rays, number, volume, ground, az, antenna):
    """Closest bearing and its nearest slant gate. Preserve nonnumeric returns."""
    assert len(rays) in (360, 720) and len(rays)*rays[0].header.az_spacing == 360
    assert all(r.header.date == beam.DAY and r.header.spot_blanking is None and
               r.header.el_num == number+1 for r in rays)
    error = (np.array([r.header.az_angle for r in rays])-az+180) % 360-180
    idx = int(np.argmin(abs(error)))
    ray = rays[idx]
    assert abs(error[idx]) <= .65*ray.header.az_spacing
    tilt = ray.header.el_angle
    meta, ref = ray.moments[b'REF']
    assert (meta.gate_width, meta.first_gate, meta.data_size, meta.scale, meta.offset) == (.25, 2.125, 8, 2, 66)
    center, slant = beam.project(ground, tilt, antenna)
    k = round((slant-meta.first_gate)/meta.gate_width)
    if not 0 <= k < meta.num_gates:
        return None
    gate = meta.first_gate+k*meta.gate_width
    offset = beam.gate_distance(gate, tilt, error[idx], ground)
    low, high = [beam.project(ground, tilt+a, antenna)[0]*.0003048 for a in (-beam.BEAM/2, beam.BEAM/2)]
    # Combined pointing error to each target, including finite azimuth sampling.
    angle = ground/beam.RADIUS
    radius = beam.RADIUS+np.array(LEVELS)-antenna/1000
    target = np.arctan2(radius*np.cos(angle)-beam.RADIUS, radius*np.sin(angle))
    axis = np.deg2rad(tilt)
    cosine = np.sin(axis)*np.sin(target)+np.cos(axis)*np.cos(target)*np.cos(np.deg2rad(error[idx]))
    errors = np.rad2deg(np.arccos(np.clip(cosine, -1, 1)))
    rho = ray.moments.get(b'RHO')
    rho_status = 'unavailable'
    if rho and k < rho[0].num_gates:
        assert (rho[0].gate_width, rho[0].first_gate) == (meta.gate_width, meta.first_gate)
        rho_status = beam.flag(rho[1][k])
    return dict(t=ray.header.time_ms/1000, start=rays[0].header.time_ms/1000,
                end=rays[-1].header.time_ms/1000, volumeIndex=volume, sweepIndex=number,
                radialIndex=idx, gateIndex=k, tiltDeg=round(tilt, 5), azErrorDeg=round(float(error[idx]), 5),
                slantKm=gate, offsetKm=round(float(offset), 3), centerKm=center*.0003048,
                lowKm=low, highKm=high, angularOffsetDeg=[round(float(v), 4) for v in errors],
                dbz=beam.finite(ref[k]), status=beam.flag(ref[k]), rhoStatus=rho_status, levelsKm=[])


def station(stid, cell, digest):
    name, *stamps = VOLUMES[stid]
    volumes, selected, between = [], [], []
    for index, stamp in enumerate(stamps):
        identifier = f'{stid}20261101_{stamp}_V06'
        url = f'{beam.S3}/{stid}/{identifier}'
        key = beam.REUSE[stamp] if stid == 'KAMX' else f'{stid}-{stamp}'
        path = get(key, url)
        raw = path.read_bytes()
        digest.update(raw)
        v = beam.WeatherVolume(path)
        assert v.vol_hdr.stid.decode() == stid and v.vol_hdr.date == beam.DAY
        a = v.sweeps[0][0].vol_consts
        coords = (a.lat, a.lon, a.site_amsl+a.feedhorn_agl)
        if index == 0:
            lat, lon, antenna = coords
            az, _, meters = GEOD.inv(lon, lat, cell['lon'], cell['lat'])
        assert coords == (lat, lon, antenna)
        # Both KTBW files terminate after the 16.7° cut, omitting the planned 19.5°.
        assert len(v.sweeps) == len(v.vcp_info.els)-int(stid == 'KTBW')
        start = v.sweeps[0][0].header.time_ms/1000
        end = v.sweeps[-1][-1].header.time_ms/1000
        assert int(start) == 17*3600+int(stamp[2:4])*60+int(stamp[-2:])
        volumes.append(dict(id=identifier, url=url, sha256=sha256(raw).hexdigest(), start=start,
                            end=end, vcp=a.vcp, sweeps=len(v.sweeps)))
        times = np.array([r.header.time_ms for rays in v.sweeps for r in rays])
        assert np.all(np.diff(times) > 0)
        samples = []
        for number, rays in enumerate(v.sweeps):
            assert rays[0].header.rad_status in (1, 5, 17)
            assert rays[-1].header.rad_status == (10 if number == len(v.sweeps)-1 else 2)
            cut = v.vcp_info.els[number]
            if cut.waveform == 'Contig. Doppler with Ambiguity Res.':
                # Omit the second half of a split cut. Verify that doing so
                # excludes no vertically overlapping ray between product stamps.
                if rays[0].header.time_ms/1000 < STAMPS[1] and rays[-1].header.time_ms/1000 > STAMPS[0]:
                    p = crossing(rays, number, index, meters/1000, az, antenna)
                    if p and STAMPS[0] < p['t'] < STAMPS[1]:
                        assert p['highKm'] < min(LEVELS)
                continue
            p = crossing(rays, number, index, meters/1000, az, antenna)
            if p:
                assert abs(p['tiltDeg']-cut.el_angle) < .2
                samples.append(p)
        for z in LEVELS:
            for direction in (-1, 1):
                options = [p for p in samples if direction*(p['centerKm']-z) > 0]
                closest = min(options, key=lambda p: abs(p['centerKm']-z))
                closest['levelsKm'].append(z)
        for p in samples:
            if p['levelsKm']:
                selected.append(p)
            if STAMPS[0] < p['t'] < STAMPS[1]:
                between.append(p)
            for key in ('centerKm', 'lowKm', 'highKm'):
                p[key] = round(float(p[key]), 3)
        del v
    return dict(id=stid, name=name, lat=lat, lon=lon, antennaM=antenna,
                rangeKm=round(meters/1000, 3), azimuthDeg=round(az % 360, 5),
                volumes=volumes, rays=selected, between=between)


def main():
    crest, cell, product_fields = column()
    digest = sha256()
    stations = [station(k, cell, digest) for k in VOLUMES]
    assert digest.hexdigest() == RADAR_DIGEST
    out = dict(date='2026-11-01', crest=crest, cell=cell, levelsKm=LEVELS, stamps=STAMPS,
               beamDeg=beam.BEAM, productFields=product_fields, stations=stations)
    (beam.DATA / 'radar-times.json').write_text(json.dumps(out, separators=(',', ':'), allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
