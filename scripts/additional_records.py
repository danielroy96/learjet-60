"""Read-only checks on three archives for N722BD, previously N954WS and N271L.

Usage is in docs/additional-records.md. Uses the Python standard library
and curl. No downloaded records or KMZ models are published by this script.
"""
import argparse
import csv
import hashlib
import io
import json
import math
import re
import subprocess
import sys
import zipfile
from collections import Counter
from datetime import datetime
from pathlib import Path
from xml.etree import ElementTree as ET

SDR = 'https://external.apic4e.faa.gov/sdrs/retrieve/SDR-{}.csv'
WILDLIFE = 'https://wildlife.faa.gov/assets/database_excel.zip'
REGISTRATIONS = {'271L', '954WS', '722BD'}
TRACE = Path(__file__).resolve().parents[1] / 'public/data/a9ab17.json'


def read_url(url):
    return subprocess.check_output(['curl', '--fail', '--silent', '--show-error',
                                    '--location', '--retry', '2', '--max-time', '240', url])


def compact(s):
    return re.sub('[^0-9A-Z]', '', (s or '').upper())


def service_reports(years):
    total = hits = 0
    for year in years:
        raw = read_url(SDR.format(year))
        data = csv.DictReader(io.TextIOWrapper(io.BytesIO(raw), encoding='cp1252',
                                               errors='replace', newline=''))
        assert {'RegistryNNumber', 'AircraftMake', 'AircraftModel',
                'AircraftSerialNumber'} <= set(data.fieldnames)
        count = 0
        for row in data:
            count += 1
            reg = compact(row['RegistryNNumber']).removeprefix('N')
            if reg not in REGISTRATIONS:
                serial = compact(row['AircraftSerialNumber']).lstrip('0')
                if serial not in ('271', '60271', '600271'):
                    continue
                make = compact(row['AircraftMake'])
                model = compact(row['AircraftModel'])
                if '60' not in model or not any(k in make for k in ('LEAR', 'BOMB', 'GATES')):
                    continue
            hits += 1
            print({k: row[k] for k in (
                'OperatorControlNumber', 'DifficultyDate', 'RegistryNNumber', 'AircraftMake',
                'AircraftModel', 'AircraftSerialNumber', 'JASCCode', 'EngineModel',
                'EngineSerialNumber', 'PartName', 'PartCondition', 'PartLocation', 'Discrepancy')})
        total += count
        print(year, count, 'rows', hashlib.sha256(raw).hexdigest(), flush=True)
    print('FAA service reports', len(years), 'files', total, 'rows', hits, 'matches')


def workbook_rows(sheet):
    # Stream the large worksheet in row-sized records. Only decode candidates.
    partial = b''
    while block := sheet.read(256 * 1024):
        *complete, partial = (partial + block).split(b'</row>')
        yield from complete
    assert b'<row ' not in partial


def cells(row, strings):
    # The FAA Public.xlsx uses plain numeric values and shared string indices.
    result = {}
    for col, attrs, value in re.findall(rb'<c\b[^>]*?\br="([A-Z]+)\d+"([^>]*)>\s*<v>([^<]*)</v>', row):
        result[col] = strings[int(value)] if b't="s"' in attrs else value.decode()
    return result


def strike_reports():
    raw = read_url(WILDLIFE)
    print('FAA wildlife archive', hashlib.sha256(raw).hexdigest(), flush=True)
    with zipfile.ZipFile(io.BytesIO(raw)) as source:
        workbook = source.read('Public.xlsx')
    del raw
    with zipfile.ZipFile(io.BytesIO(workbook)) as book:
        strings = []
        with book.open('xl/sharedStrings.xml') as shared:
            for _, el in ET.iterparse(shared):
                if el.tag.endswith('}si'):
                    strings.append(''.join(q.text or '' for q in el.iter() if q.tag.endswith('}t')))
                    el.clear()
        tags = ['945985'] + [str(i) for i, v in enumerate(strings)
                             if v.strip().upper().removeprefix('N') in REGISTRATIONS | {'945985'}]
        match = re.compile(('<v>(' + '|'.join(tags) + ')</v>').encode())
        with book.open('xl/worksheets/sheet1.xml') as sheet:
            rows = workbook_rows(sheet)
            header = cells(next(rows), strings)
            assert {'INDEX_NR', 'REG', 'DAM_TAIL', 'DAMAGE_LEVEL'} <= set(header.values())
            hits = 0
            for i, row in enumerate(rows, 2):
                if not match.search(row):
                    continue
                decoded = {header[k]: v for k, v in cells(row, strings).items() if k in header}
                reg = compact(decoded.get('REG')).removeprefix('N')
                if decoded.get('INDEX_NR') == '945985' or reg in REGISTRATIONS:
                    hits += 1
                    print('Excel row', i, {k: decoded.get(k) for k in (
                        'INDEX_NR', 'INCIDENT_DATE', 'REG', 'AIRCRAFT', 'AIRPORT_ID',
                        'PHASE_OF_FLIGHT', 'HEIGHT', 'SPEED', 'SPECIES', 'DAMAGE_LEVEL',
                        'DAM_WING_ROT', 'DAM_FUSE', 'DAM_TAIL', 'EFFECT')})
            print('FAA strike reports', i - 1, 'rows', hits, 'matches')


def seconds(stamp):
    dt = datetime.fromisoformat(stamp.replace('Z', '+00:00'))
    assert dt.date().isoformat() == '2026-11-01'
    return dt.hour * 3600 + dt.minute * 60 + dt.second + dt.microsecond / 1e6


def description_fields(description):
    def read(pattern):
        return re.search(pattern, description).group(1).strip()

    return {
        'time': seconds(read(r'Time: (.*?) UTC')),
        'lat': float(read(r'Lat (.*?)°')),
        'lon': float(read(r'Lon (.*?)°')),
        'geom': read(r'geom alt: (.*?)<'),
        'std': read(r'ADS-B alt \(baro\): (.*?) ·'),
        'qnh': read(r'QNH alt: (.*?) ·'),
        'track': read(r'Track (.*?) ·'),
        **{k: read(re.escape(k) + r' (.*?)[·<]') for k in
           ('IAS', 'TAS', 'Mach', 'mag hdg', 'roll', 'MCP alt')},
    }


def kmz_summary(path):
    # The project Export menu offers a KMZ. Only inspect doc.kml.
    # Ignore the 3D model, external links and any embedded HTML.
    with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()) if path == '-' else path) as zf:
        if zf.getinfo('doc.kml').file_size > 32 * 1024 ** 2:
            raise ValueError('Unexpectedly large KML')
        root = ET.fromstring(zf.read('doc.kml'))
    for el in root.iter():
        el.tag = el.tag.split('}')[-1]
    track, = root.findall('.//Track')
    times = [seconds(p.text) for p in track.findall('when')]
    coords = [tuple(map(float, p.text.split())) for p in track.findall('coord')]
    angles = [tuple(map(float, p.text.split())) for p in track.findall('angles')]
    channels = {q.attrib['name']: [p.text for p in q] for q in track.findall('.//SimpleArrayData')}
    assert len(coords) == len(times) == len(angles)
    assert all(len(c) == len(times) for c in channels.values())
    print('KMZ track', len(times), 'rows', len(set(times)), 'unique times',
          len({(x, y) for x, y, z in coords}), 'unique positions')
    print('Time range', times[0], times[-1], 'fractional timestamps', sum(not t.is_integer() for t in times))
    print('Non-empty channel values', {k: sum(bool(v) for v in a) for k, a in channels.items()})
    print('Second and third angle values', Counter(q[1:] for q in angles).most_common(2))
    print('Final KMZ elevation m', coords[-1][-1], 'alt_ft', channels['alt_ft'][-1])
    points = [description_fields(p.findtext('description')) for p in root.findall('.//Placemark')
              if p.find('Point') is not None and 'N722BD' in (p.findtext('description') or '')]
    print('Descriptive points', len(points), 'populated fields',
          {k: sum(p[k] not in ('—', '') for p in points)
           for k in ('IAS', 'TAS', 'Mach', 'mag hdg', 'roll', 'MCP alt')})
    print('Last three geometric heights', [(p['time'], p['geom']) for p in points[-3:]])
    print('Last pressure height, QNH height, track',
          tuple(points[-1][k] for k in ('std', 'qnh', 'track')))
    trace = json.loads(TRACE.read_text())['trace']
    final = [r for r in trace if coords[-1][:2] == (r[2], r[1])]
    print('Exact coordinate matches to final KMZ point', [(r[0], r[10], r[5]) for r in final])
    # Test every replay position in each interval. Multiple rows can share
    # a coordinate or time. Count each replay fix only once.
    for start in (63000, 64080, 64140):
        raw = [(t, y, x) for t, (x, y, z) in zip(times, coords) if t >= start - 1]
        replay = [r for r in trace if r[0] >= start]
        matches = 0
        for t, lat, lon, *_ in replay:
            matches += any(abs(t - u) <= 1 and
                           math.hypot((lat - y) * 110800, (lon - x) * 99584) <= 2
                           for u, y, x in raw)
        print('From', start, 's UTC', matches, 'of', len(replay),
              'archive fixes matched within one second and two metres')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sdr', type=int, nargs='*', metavar='YEAR',
                        help='FAA annual service reports, defaults to all 2004–2026')
    parser.add_argument('--wildlife', action='store_true', help='FAA wildlife strike workbook')
    parser.add_argument('--kmz', metavar='PATH', help='RealTraffic project export, use - for stdin')
    args = parser.parse_args()
    if args.sdr is not None:
        service_reports(args.sdr or range(2004, 2027))
    if args.wildlife:
        strike_reports()
    if args.kmz:
        kmz_summary(args.kmz)
