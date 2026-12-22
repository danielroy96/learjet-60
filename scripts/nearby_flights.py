"""Check independent aircraft weather sampling near the N722BD climb high.

Run at the repository root with Python, numpy, scipy, pyproj and curl.
Cached inputs stay outside public/. Pass --download to fetch missing inputs.
Only aggregate distances and counts are exported. See docs/nearby-flights.md.
"""
import argparse
from datetime import date, datetime, timezone
from hashlib import sha256
import gzip
import io
import json
import os
from pathlib import Path
import subprocess
import tarfile

import numpy as np
from pyproj import Geod
from scipy.io import netcdf_file

DAY = date(2026, 11, 1)
MIDNIGHT = datetime(2026, 11, 1, tzinfo=timezone.utc).timestamp()
CREST = 64094.95
ICAO = 'a9ab17'
LAT, LON = 26.708450, -80.206466
GEO = Geod(ellps='WGS84')
HEIGHT = (31000, 39000)
RADIUS = 60  # NM
SLICE = 10  # seconds
OUT = Path('public/data/nearby-flights.json')
CACHE = Path(os.environ.get('LJ_PEER_CACHE', '.cache/ljpeers'))

MADIS = 'https://madis-data.ncep.noaa.gov/madisPublic/data/archive/2026/11/01/point/acars/netcdf/'
MADIS_HASH = {
    17: '88ef743ac104de2d3198e524bf913b6ea1b54e191a056f78cd47cee635bb2aa1',
    18: '22341ab14d5bb1782e87a4fd4d7402e3c81d1eb0d527b19828e2a867d5e05474',
}
TAG = 'v2026.11.01-planes-readsb-prod-0'
ARCHIVE = f'https://github.com/adsblol/globe_history_2026/releases/download/{TAG}/{TAG}.tar.ab'
# Offset of tar header from start of part ab, compressed member size, hash of
# the header + compressed member. Only these specific ranges are needed.
RANGES = {
    './heatmap/34.bin.ttf': (1032534016, 21831059, 'e81caca53dfec9a298018daef2f498b7559ea381e77332abd53b80da19746cee'),
    './heatmap/35.bin.ttf': (752438784, 22088881, 'f00080341004a23e4202c00d6acff14911da16dc2957c24b0d3a3103bf987ada'),
    './heatmap/36.bin.ttf': (514527744, 22193590, '8de1213ba48b196c9ff42dca7372ce1370835a0ac7ca26992c97c18835e5907c'),
    './acas/acas.json.gz': (1118379008, 151315, '14fd00218f79545080f36bca9ef34b62b34057155c6247315733f1ffaab11afd'),
}


def fetch(file, url, digest, download, start=None, length=None):
    path = CACHE / file
    if path.exists():
        raw = path.read_bytes()
    elif download:
        options = [] if start is None else ['-r', f'{start}-{start+length-1}']
        raw = subprocess.check_output([
            'curl', '-fsSL', '--retry', '2', '--max-filesize', str(length or 8000000), *options, url
        ])
    else:
        raise FileNotFoundError(f'{path} missing. Use --download to acquire the public data.')
    if sha256(raw).hexdigest() != digest:
        raise ValueError(f'{file} differs from the archived input')
    if not path.exists():
        path.write_bytes(raw)
    return raw


def member(name, download):
    start, size, digest = RANGES[name]
    data = fetch(f'{start}-ab', ARCHIVE, digest, download, start, 512+size)
    header = tarfile.TarInfo.frombuf(data[:512], 'utf8', 'strict')
    assert header.name == name and header.size == size and header.isfile()
    return gzip.decompress(data[512:])


def distance(lat, lon):
    """WGS84 horizontal distance to the fixed crest column."""
    return GEO.inv(np.full(len(lat), LON), np.full(len(lat), LAT), np.asarray(lon), np.asarray(lat))[2] / 1852


def replay(index, download):
    # readsb handleHeatmap() packs 16 bytes per entry. The special records
    # carry the start of a slice. No sub-slice clock survives for each point.
    raw = member(f'./heatmap/{index}.bin.ttf', download)
    p = np.frombuffer(raw, '<i4').reshape((-1, 4))
    ix = np.flatnonzero(p[:, 0] == 0x0e7f7c9d)
    stamp = (p[ix, 1].astype('u8') * 2**32 + p[ix, 2].astype('u4')) / 1000 - MIDNIGHT
    assert np.array_equal(stamp, index * 1800 + np.arange(0, 1800, SLICE))
    assert np.all((p[ix, 3] & 65535) == SLICE * 1000)
    # Geographical prefilter wider than 60 NM. This also removes metadata,
    # including the callsign rows, before extracting any aircraft positions.
    j = np.flatnonzero((p[:, 1] >= 23000000) & (p[:, 1] <= 30000000) &
                       (p[:, 2] >= -84000000) & (p[:, 2] <= -76000000))
    t = stamp[np.searchsorted(ix, j)-1]
    q = p[j]
    lat, lon = q[:, 1] / 1e6, q[:, 2] / 1e6
    ht = q[:, 3].astype('i2').astype('i4')
    ft = np.where((ht == -123) | (ht == -124), np.nan, ht * 25)
    key = q[:, 0] & 0x1ffffff
    source = q[:, 0].astype('u4') >> 27
    return np.rec.fromarrays([t, lat, lon, key, source, ft, distance(lat, lon)],
                             names='t,lat,lon,key,source,ft,nm')


def check_flight(a):
    """Cross-check the slice, position units and altitude decoder locally."""
    source = json.loads(Path('public/data/a9ab17.json').read_text())
    assert source['icao'] == ICAO and source['timestamp'] == MIDNIGHT
    points = np.array([p[:4] for p in source['trace'] if p[0] >= 61200])
    times = []
    for row in a[a.key == int(ICAO, 16)]:
        selected = ((points[:, 0] >= row.t) & (points[:, 0] <= row.t + SLICE) &
                    (points[:, 1] == row.lat) & (points[:, 2] == row.lon) & (points[:, 3] == row.ft))
        assert selected.sum() == 1
        times.append(points[selected, 0][0] - row.t)
    assert len(times) == 145
    assert np.all(points[points[:, 0] == CREST, 1:3][0] == [LAT, LON])
    return {'matched': len(times), 'minOffsetSec': round(float(min(times)), 2),
            'maxOffsetSec': round(float(max(times)), 2)}


def madis(hour, download):
    raw = fetch(f'acars-{hour}.gz', MADIS + f'20261101_{hour}00.gz', MADIS_HASH[hour], download)
    with netcdf_file(io.BytesIO(gzip.decompress(raw)), mmap=False) as ds:
        fields = ds.variables
        assert fields['missingInputMinutes'].data.item() == 0
        assert fields['altitude'].units == b'meter (pressure altitude, msl)'
        assert fields['maxEDR']._FillValue == 99999 and ds.DD_value_Z == b'No QC applied'
        t = fields['timeObs'][:] - MIDNIGHT
        assert min(t) >= hour * 3600 and max(t) < (hour+1) * 3600
        lat = fields['latitude'][:].astype('f8')
        lon = fields['longitude'][:].astype('f8')
        alt = fields['altitude'][:].astype('f8')
        ft = np.where(alt == fields['altitude']._FillValue, np.nan, alt / .3048)
        speed, direction = fields['windSpeed'][:], fields['windDir'][:]
        wind = (speed != fields['windSpeed']._FillValue) & (direction != fields['windDir']._FillValue)
        edr = fields['maxEDR'][:] != fields['maxEDR']._FillValue
        qc = fields['maxEDRDD'][:]
        return np.rec.fromarrays([t, ft, distance(lat, lon), wind, edr, qc],
                                 names='t,ft,nm,wind,edr,qc')

def combined(parts):
    return np.concatenate(parts).view(np.recarray)


def closest(x):
    return x[int(np.argmin(x.nm))] if len(x) else None


def nm(x):
    return round(float(x.nm), 2) if x is not None else None


def high(x, low=HEIGHT[0], upper=HEIGHT[1]):
    return x[(x.ft >= low) & (x.ft <= upper)]


def window(a, m, minutes):
    span = minutes * 60
    # Include any 10 s replay bucket overlapping either edge of the window.
    peers = a[(a.t <= CREST+span) & (a.t+SLICE >= CREST-span)]
    close = high(peers)
    best = closest(close)
    prior = closest(close[close.t+SLICE <= CREST])
    obs = m[np.abs(m.t-CREST) <= span]
    level = high(obs)
    edr = level[level.edr]
    wind = level[level.wind]
    nearest_edr = closest(edr)
    assert np.all(edr.qc == b'Z')
    # This archive's selected high-altitude rows are all ADS-B ICAO reports.
    assert np.all(close.source == 0)
    return {
        'minutes': minutes, 'tracks': len(np.unique(close.key)), 'samples': len(close),
        'closestNm': nm(best), 'closestUtc': int(best.t), 'closestFt': int(best.ft),
        'earlierNm': nm(prior), 'earlierUtc': int(prior.t) if prior is not None else None,
        'madisRows': len(level), 'edrRows': len(edr), 'edrNm': nm(nearest_edr),
        'edrUtc': int(nearest_edr.t) if nearest_edr is not None else None,
        'windRows': len(wind), 'windNm': nm(closest(wind)),
        'allMadisNm': nm(closest(obs)), 'allMadisRows': len(obs),
        'narrowNm': nm(closest(high(peers, 33000, 37000))),
        'wideNm': nm(closest(high(peers, 25000, 45000))),
    }


def acas_counts(reports):
    def stamp(r):
        return r['acas_ra']['unix_timestamp'] - MIDNIGHT
    assert all(0 <= stamp(r) < 86400 for r in reports)
    in_window = [r for r in reports if abs(stamp(r)-CREST) <= 1800]
    positions = [r for r in in_window if 'lat' in r and 'lon' in r]
    d = distance([r['lat'] for r in positions], [r['lon'] for r in positions])
    return {
        'records': len(reports),
        'withThreatId': sum('threat_id_hex' in r['acas_ra'] for r in reports),
        'senderMatches': sum(r['hex'].lower() == ICAO for r in reports),
        'threatMatches': sum(r['acas_ra'].get('threat_id_hex', '').lower() == ICAO for r in reports),
        'inWindow': len(in_window), 'withPosition': len(positions), 'nearby': int(sum(d <= RADIUS)),
    }


def evaluate_exchange(snapshot_path, log_path):
    """Evaluate two user-supplied samples privately. Never write into public/."""
    def load(path, known):
        raw = path.read_bytes()
        if raw.startswith(b'\x1f\x8b'):
            raw = gzip.decompress(raw)
        if sha256(raw).hexdigest() != known:
            raise ValueError(f'{path} does not match the expected 1 Nov 2026 sample')
        return raw

    snapshot = json.loads(load(snapshot_path, '13de959ff6f251ca46a1a2d5aba71d20bf82220ccc8553657f54175cdf51ea82'))
    log = load(log_path, 'cc81aee528852ed2c83b5a36ee744d68a95f1c24e69af9920f285c73369e720c')
    timestamp = snapshot['now'] - MIDNIGHT
    if abs(timestamp - CREST) > 2:
        raise ValueError('Sample is outside the climb high interval')

    eligible = [p for p in snapshot['aircraft']
                if p['hex'].lower() != ICAO and 'lat' in p and 'lon' in p
                and isinstance(p.get('alt_baro'), (int, float))
                and HEIGHT[0] <= p['alt_baro'] <= HEIGHT[1]
                and 0 <= p.get('seen_pos', -1) <= 5]
    d = distance([p['lat'] for p in eligible], [p['lon'] for p in eligible])
    near = d <= RADIUS
    reports = [json.loads(line) for line in log.splitlines()]
    result = {
        'snapshotUtc': round(timestamp, 3),
        'positions': int(near.sum()),
        'nearestNm': round(float(d[near].min()), 2) if near.any() else None,
        'acas': acas_counts(reports),
    }
    print('Local evaluation only. Data courtesy of ADS-B Exchange.')
    print(json.dumps(result, indent=2, allow_nan=False))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--download', action='store_true')
    parser.add_argument('--evaluate-exchange', nargs=2, type=Path, metavar=('SNAPSHOT', 'LOG'),
                        help='Evaluate the two ADS-B Exchange samples locally, with no published data.')
    args = parser.parse_args()
    if args.evaluate_exchange:
        evaluate_exchange(*args.evaluate_exchange)
        return
    acquire = args.download
    CACHE.mkdir(parents=True, exist_ok=True)
    a = combined([replay(i, acquire) for i in (34, 35, 36)])
    validation = check_flight(a)
    m = combined([madis(h, acquire) for h in (17, 18)])
    peers = a[(a.nm <= RADIUS) & (a.key != int(ICAO, 16))]
    nearby = m[m.nm <= RADIUS]
    rows = [window(peers, nearby, n) for n in (1, 5, 15, 30)]
    at_crest = high(peers[(peers.t <= CREST) & (peers.t + SLICE >= CREST)])
    results = {
        'date': DAY.isoformat(), 'crestUtc': CREST, 'lat': LAT, 'lon': LON, 'radiusNm': RADIUS,
        'heightFt': HEIGHT, 'narrowFt': [33000, 37000], 'wideFt': [25000, 45000],
        'bucketSec': SLICE, 'crestBucketNm': nm(closest(at_crest)),
        'windows': rows, 'madisTotalRows': len(m), 'validation': validation,
        'acas': acas_counts([json.loads(x) for x in member('./acas/acas.json.gz', acquire).splitlines()]),
        'sources': {
            'replay': f'https://github.com/adsblol/globe_history_2026/releases/tag/{TAG}',
            'license': 'https://opendatacommons.org/licenses/odbl/1-0/',
            'madis': MADIS, 'method': 'https://github.com/danielroy96/learjet-60/blob/main/docs/nearby-flights.md',
        },
    }
    assert rows[1]['tracks'] == 4 and rows[1]['closestNm'] == 18.22
    assert rows[2]['madisRows'] == 0
    assert rows[-1]['edrRows'] == 13 and rows[-1]['windRows'] == 1
    assert results['acas']['inWindow'] == results['acas']['withPosition'] == 408
    assert results['acas']['senderMatches'] == results['acas']['threatMatches'] == 0
    OUT.write_text(json.dumps(results, indent=2, allow_nan=False)+'\n')
    print(f'{OUT} · {len(m):,} MADIS rows · {validation["matched"]} replay matches')


if __name__ == '__main__':
    main()
