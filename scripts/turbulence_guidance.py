"""Compare limited weather-model TKE with separate Doppler radar observations.

Run from the project root with the dependencies in scripts/requirements.txt.
No interpolation of energy or radar data in time and no conversion to EDR.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
import math

import eccodes as ec
import numpy as np
from pyproj import Geod

import beam_check as beam
from fetch import get

CALLS = dict(ice=63849, turbulence=63969, excursions=64029, climb=64080, crest=64094.95)
LEVELS = (28, 29, 30, 31)
CYCLES = ((16, 2), (17, 1), (17, 0), (18, 0))
MODELS = dict(HRRR=(1799, 1059, 3000), RAP=(451, 337, 13545))
PARAMS = dict(PRES=(3, 0, 'Pa'), TKE=(19, 11, 'J kg**-1'))
INPUTS = '9ef5fd4df7864ac508be18c083b7a801f40615f960fca0ab903d31f5108db0f4'
GEOD = Geod(ellps='WGS84')


def pressure(feet):
    """Standard pressure in Pa through the first isothermal layer."""
    h = .3048 * feet
    assert 0 <= h <= 20000
    p = 101325 * (1 - .0065 * min(11000, h) / 288.15) ** 5.25588
    return p * math.exp(-max(0, h - 11000) * 9.80665 / (287.05287 * 216.65))


def positions():
    track = json.loads((beam.DATA / 'a9ab17.json').read_text())
    assert track['timestamp'] == 1793491200 and track['r'] == 'N722BD'
    fixes = np.array([r[:4] for r in track['trace'] if 63600 <= r[0] <= CALLS['crest']])
    assert (np.diff(fixes[:, 0]) > 0).all() and fixes[-1, 0] == CALLS['crest']
    lat, lon, msl = beam.route()
    events = []
    for key, t in CALLS.items():
        j, = np.flatnonzero(beam.TIMES == t)
        ft = float(np.interp(t, fixes[:, 0], fixes[:, 3]))
        events.append(dict(id=key, t=t, lat=lat[j], lon=lon[j], pressureFt=ft,
                           pressurePa=round(pressure(ft), 2), mslFt=round(msl[j]), radar={}))
    return fixes, events


def messages(model, cycle, lead, digest):
    """Fetch each index and exactly eight complete GRIB messages via HTTP ranges."""
    if model == 'HRRR':
        url = (f'https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/'
               f'hrrr.t{cycle}z.wrfnatf{lead:02d}.grib2')
    else:
        url = (f'https://noaa-rap-pds.s3.amazonaws.com/rap.20261101/'
               f'rap.t{cycle}z.awp130bgrbf{lead:02d}.grib2')
    key = f"guidance-{model[0].lower()}{cycle}{'' if lead else 'a'}"
    index = get(key + '.idx', url + '.idx').read_bytes()
    digest.update(index)
    rows = [line.split(':') for line in index.decode().splitlines()]

    def read(spec):
        field, level = spec
        i, = [i for i, r in enumerate(rows) if r[3:5] == [field, f'{level} hybrid level']]
        assert rows[i][2] == f'd=20261101{cycle}'
        assert rows[i][5] == (f'{lead} hour fcst' if lead else 'anl')
        start, end = int(rows[i][1]), int(rows[i + 1][1])
        raw = get(f'{key}-{level}-{field}.grib', url, (start, end)).read_bytes()
        assert len(raw) == end - start and raw[:4] == b'GRIB' and raw[-4:] == b'7777'
        return raw

    fields = [(k, l) for k in PARAMS for l in LEVELS]
    with ThreadPoolExecutor(4) as pool:
        result = dict(zip(fields, pool.map(read, fields)))
    for message in result.values():
        digest.update(message)
    return url + '.idx', result


def window(g, model, crest):
    """Keep nearby native grid centres. Check the search radius at every query."""
    nx, ny, dx = MODELS[model]
    y, x = divmod(ec.codes_grib_find_nearest(g, crest['lat'], crest['lon'])[0]['index'], nx)
    half = math.ceil(180000 / dx)
    assert half <= min(x, y, nx - x - 1, ny - y - 1)
    j, i = np.mgrid[y-half:y+half+1, x-half:x+half+1]
    ix = j * nx + i
    lat = ec.codes_get_array(g, 'latitudes')[ix]
    lon = ec.codes_get_array(g, 'longitudes')[ix] - 360
    return ix, lat, lon


def unpack(model, cycle, lead, raw, crest):
    """Check metadata, the coding interval and the entire decoded fields for repeats."""
    columns, layers, packing, decoded = None, {}, set(), sha256()
    for (key, level), message in raw.items():
        g = ec.codes_new_from_message(message)
        try:
            def props(*keys):
                return tuple(ec.codes_get(g, k) for k in keys)

            assert props('centre', 'edition', 'discipline') == ('kwbc', 2, 0)
            assert props('parameterCategory', 'parameterNumber', 'units') == PARAMS[key]
            assert props('typeOfLevel', 'level', 'numberOfMissing') == ('hybrid', level, 0)
            assert props('dataDate', 'validityDate') == (20261101, 20261101)
            assert props('dataTime', 'validityTime') == (cycle * 100, (cycle + lead) * 100)
            assert props('stepUnits', 'forecastTime', 'stepType') == (1, lead, 'instant')
            assert props('Nx', 'Ny', 'DxInMetres') == MODELS[model]
            assert props('gridType', 'DyInMetres') == ('lambert', MODELS[model][2])
            assert props('iScansNegatively', 'jScansPositively', 'jPointsAreConsecutive',
                         'alternativeRowScanning') == (0, 1, 0, 0)
            if columns is None:
                columns = window(g, model, crest)
                grid = ec.codes_get(g, 'md5Section3')
            assert ec.codes_get(g, 'md5Section3') == grid
            values = ec.codes_get_values(g)
            assert np.isfinite(values).all()
            decoded.update(values.astype('<f8', copy=False).tobytes())
            layers[key, level] = values[columns[0]]
            if key == 'TKE':
                ref, e, d = props('referenceValue', 'binaryScaleFactor', 'decimalScaleFactor')
                floor, step = ref * 10.**(-d), 2.**e * 10.**(-d)
                code = (values - floor) / step
                assert code.min() == 0 and code.max() > 1
                assert np.max(np.abs(code - np.rint(code))) < 1e-8
                packing.add((floor, step))
        finally:
            ec.codes_release(g)
    (floor, step), = packing
    pres, tke = [np.stack([layers[key, l] for l in LEVELS]) for key in PARAMS]
    assert np.all(np.diff(pres, axis=0) < 0)
    return columns, pres, tke, floor, step, decoded.hexdigest()


def compare(model, cycle, lead, digest, seen, fixes, events):
    url, raw = messages(model, cycle, lead, digest)
    (ix, lats, lons), p, energy, floor, step, key = unpack(model, cycle, lead, raw, events[-1])

    def sample(lat, lon, feet, detailed=True):
        km = GEOD.inv(lons, lats, np.full_like(lons, lon), np.full_like(lats, lat))[2] / 1000
        assert min(km[[0, -1], :].min(), km[:, [0, -1]].min()) > 30
        pa = pressure(feet)
        between = (p[:-1] >= pa) & (p[1:] < pa)
        assert np.all(between.sum(axis=0) == 1)
        j, i = np.unravel_index(km.argmin(), ix.shape)
        k, = np.flatnonzero(between[:, j, i])
        high = np.maximum(energy[:-1], energy[1:])
        top = np.where(between, high, 0).max(axis=0)
        result = dict(column=int(ix[j, i]), distanceKm=round(km[j, i], 3),
                      levels=LEVELS[k:k+2], pressurePa=np.round(p[k:k+2, j, i], 2).tolist(),
                      tkeJkg=np.round(energy[k:k+2, j, i], 5).tolist())
        if not detailed:
            return result

        def area(radius):
            values = top[km <= radius]
            return dict(count=len(values), aboveFloor=int((values > floor).sum()),
                        maxJkg=round(values.max(), 5))

        return dict(pressureFt=round(feet, 2), nearest=result, near15=area(15), near30=area(30))

    points = [sample(lat, lon, ft, False) for _, lat, lon, ft in fixes]
    positive = [dict(t=row[0], **pt) for row, pt in zip(fixes, points)
                if max(pt['tkeJkg']) > round(floor, 5)]
    name = f'{model}-{cycle}f{lead:02d}'
    duplicate = seen.get(key)
    seen.setdefault(key, name)
    return dict(id=name, model=model, gridM=MODELS[model][2], cycleUtc=cycle * 3600,
                leadHours=lead, validUtc=(cycle + lead) * 3600, indexUrl=url,
                floorJkg=round(floor, 5), stepJkg=step, sameFieldsAs=duplicate,
                routeColumns=len({pt['column'] for pt in points}), routeAboveFloor=positive,
                events=[sample(e['lat'], e['lon'], e['pressureFt']) for e in events],
                crestLevels=[sample(events[-1]['lat'], events[-1]['lon'], h)
                             for h in (35000, 36000, 37000)])


def doppler(volume, p, station, t, height):
    """Extract VEL and SW at the identical gate as the reflectivity comparison."""
    ray = volume.sweeps[p['sweep']][p['radial']]
    assert ray.header.date == beam.DAY and ray.header.time_ms == round(p['rayUtc'] * 1000)
    assert ray.header.stid.decode() == station
    gate = p['gate']
    assert ray.moments[b'REF'][1][gate] == p['dbz']
    for channel in (b'VEL', b'SW'):
        meta, values = ray.moments[channel]
        assert (meta.first_gate, meta.gate_width) == (2.125, .25)
        assert (meta.data_size, meta.scale, meta.offset) == (8, 2., 129.)
        assert 4 <= gate < meta.num_gates - 4
        assert meta.first_gate + gate * meta.gate_width == p['slant']
        codes = values[np.isfinite(values)] * meta.scale + meta.offset
        assert ((codes >= 2) & (codes <= 255) & (codes == np.rint(codes))).all()
    velocity = ray.moments[b'VEL'][1][gate]
    widths = ray.moments[b'SW'][1]
    width = widths[gate]
    antenna = ray.vol_consts.site_amsl + ray.vol_consts.feedhorn_agl
    d = beam.diagnostic(p, 'inside', t, antenna, height)
    result = {k: d[k] for k in ('rayUtc', 'dtSeconds', 'sweepIndex', 'radialIndex', 'gateIndex',
                                'volumeIndex', 'centerFt', 'lowFt', 'highFt', 'tiltDeg', 'dbz',
                                'gateSlantKm', 'unambiguousRangeKm', 'angularOffsetDeg')}
    result.update(offsetKm=d['horizontalOffsetKm'], nyquistMs=round(ray.radial_consts.nyq_vel, 2),
                  velocityMs=beam.finite(velocity), velocityStatus=beam.flag(velocity),
                  widthMs=beam.finite(width), widthStatus=beam.flag(width),
                  widthTransectMs=[beam.finite(z) for z in widths[gate-4:gate+5]])
    return result


def radar(station, events, reference):
    """Use exactly the rays selected by the verified eight-volume beam study."""
    lat, lon, height = beam.route()
    az, _, r = GEOD.inv(np.full_like(lon, reference['lon']), np.full_like(lat, reference['lat']),
                        lon, lat)
    geometry = (r / 1000, az % 360, reference['antennaM'])
    sources = []
    for index in (1, 2):
        info = reference['volumes'][index]
        stamp = beam.VOLUMES[station][index]
        assert info['id'] == f'{station}20261101_{stamp}_V06'
        assert info['url'] == f"{beam.S3}/{station}/{info['id']}"
        path = get(beam.REUSE.get(stamp, f'{station}-{stamp}'), info['url'])
        assert sha256(path.read_bytes()).hexdigest() == info['sha256']
        sources.append(dict(volumeIndex=index, **info))
        volume = beam.WeatherVolume(path)
        assert volume.vol_hdr.stid.decode() == station and volume.vol_hdr.date == beam.DAY
        columns = [[] for _ in beam.TIMES]
        for n, (rays, cut) in enumerate(zip(volume.sweeps, volume.vcp_info.els, strict=True)):
            beam.sweep_rows(rays, cut, n, index, geometry, columns)
        for e in events:
            t = e['t']
            j, = np.flatnonzero(beam.TIMES == t)
            eligible, status = beam.choices(columns[j], height[j])
            if e['id'] == 'crest':
                selected = reference['crest']['before' if index == 1 else 'after']
                expected = [selected[k] for k in beam.COLUMNS]
            else:
                expected = reference['rows'][j]
            if expected[beam.COLUMNS.index('volumeIndex')] != index:
                continue
            p = min(eligible, key=lambda x: (abs(x['rayUtc'] - t), abs(x['center'] - height[j])))
            assert status == 'inside' and beam.encode(p, status) == expected
            entry = doppler(volume, p, station, t, height[j])
            e['radar'].setdefault(station, []).append(entry)
        del volume
    assert [len(e['radar'][station]) for e in events] == [1, 1, 1, 1, 2]
    return sources


def main():
    fixes, events = positions()
    digest, seen = sha256(), {}
    runs = [compare(m, c, l, digest, seen, fixes, events)
            for m in MODELS for c, l in CYCLES]
    assert digest.hexdigest() == INPUTS
    reference = json.loads((beam.DATA / 'beam-check.json').read_text())
    sources = {s: radar(s, events, dict(reference[s], crest=reference['events']['crest'][s]))
               for s in beam.VOLUMES}
    for e in events:
        for k in ('lat', 'lon', 'pressureFt'):
            e[k] = round(e[k], 6 if k != 'pressureFt' else 2)
    result = dict(date='2026-11-01', events=events, runs=runs, radarSources=sources,
                  weatherSha256=INPUTS, sampledFixes=len(fixes), firstUtc=fixes[0, 0],
                  lastUtc=fixes[-1, 0], levels=LEVELS)
    out = beam.DATA / 'turbulence-guidance.json'
    out.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n')
    print(out, out.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
