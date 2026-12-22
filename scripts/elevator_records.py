"""Screen the FAA's annual service difficulty reports for Learjet 60 comparators.

The output includes counts and identifiers only. Review the matched reports
separately. No text search can date an elevator separation on N722BD.
"""
import argparse
from collections import Counter
import csv
from datetime import datetime
import hashlib
import io
import json
from pathlib import Path
import re
import sys

from additional_records import SDR, compact, read_url


OUT = Path(__file__).resolve().parents[1] / 'public/data/elevator-records.json'
YEARS = range(1993, 2027)
MAKE, MODEL = 'LEAR', '60LEAR'
EXAMPLES = {'G41A2025122800836', '2026FA0000063'}
FIELDS = ('PartName', 'PartNumber', 'PartCondition', 'PartLocation',
          'ComponentName', 'ComponentPartNumber', 'ComponentLocation', 'Discrepancy')
REQUIRED = {'AircraftMake', 'AircraftModel', 'AircraftSerialNumber', 'RegistryNNumber',
            'OperatorControlNumber', 'DifficultyDate', 'JASCCode', *FIELDS}
TERMS = re.compile(
    r'ELEV|STAB|TRIM|PITCH|OSCILL|FLUTTER|BUFFET|HINGE|SEPARAT|TAIL[ -]?PLANE|'
    r'BELL[ -]?CRANK|CONTROL[ -]?(COLUMN|SURFACE)|DELTA[ -]?FIN|PUSH[ -]?PULL|'
    r'TORQUE[ -]?TUBE|BALANCE[ -]?(WEIGHT|MASS)|2434000|2331511|5435013'
)


def candidate(row):
    # JASC 22, 27 and 55 cover additional systems as well. Do not treat
    # these broad matches as confirmed elevator failures.
    if row['JASCCode'].strip().startswith(('22', '27', '55')):
        return True
    return any(TERMS.search(row[key].upper()) for key in FIELDS)


def annual(year, raw, digests, codes, examples, inspect):
    records = csv.reader(io.TextIOWrapper(io.BytesIO(raw), encoding='cp1252',
                                         errors='replace', newline=''))
    header = next(records)
    missing = REQUIRED.difference(header)
    if missing:
        raise ValueError(f'{year} missing columns {sorted(missing)}')
    make, model = header.index('AircraftMake'), header.index('AircraftModel')
    rows = matches = 0
    ids = []
    for fields in records:
        if not fields:
            continue
        rows += 1
        if len(fields) <= max(make, model):
            raise ValueError(f'{year} incomplete row {rows}')
        if compact(fields[make]) != MAKE or compact(fields[model]) != MODEL:
            continue
        matches += 1
        row = dict(zip(header, fields))
        if REQUIRED.difference(row):
            raise ValueError(f'{year} incomplete Learjet record {rows}')
        # Detect edits to any model record, independent of CSV row order.
        record = json.dumps([year, row], sort_keys=True, separators=(',', ':'))
        digests.append(hashlib.sha256(record.encode()).digest())
        if not candidate(row):
            continue
        control = row['OperatorControlNumber'].strip()
        codes[row['JASCCode'].strip()] += 1
        ids.append(control)
        if inspect:
            print(year, control, row['JASCCode'], row['PartName'], row['Discrepancy'],
                  file=sys.stderr)
        if control in EXAMPLES:
            examples.append({
                'id': control, 'fileYear': year,
                'date': datetime.strptime(row['DifficultyDate'], '%m/%d/%Y').date().isoformat(),
                'registration': 'N' + compact(row['RegistryNNumber']).removeprefix('N'),
                'serialField': row['AircraftSerialNumber'].strip(), 'jasc': row['JASCCode'].strip()
            })
    if not rows:
        raise ValueError(f'No rows for {year}')
    return {'year': year, 'rows': rows, 'modelRows': matches, 'candidateIds': sorted(ids)}


def study(directory, inspect):
    years, digests, examples = [], [], []
    codes = Counter()
    for year in YEARS:
        raw = (directory / f'SDR-{year}.csv').read_bytes() if directory else read_url(SDR.format(year))
        years.append(annual(year, raw, digests, codes, examples, inspect))
        del raw
    if sorted(item['id'] for item in examples) != sorted(EXAMPLES):
        raise ValueError('Missing or repeated comparator. Review the source reports.')
    return {
        'source': SDR.replace('{}', '{year}'), 'make': MAKE, 'model': MODEL,
        'rows': sum(y['rows'] for y in years), 'modelRows': len(digests),
        'candidateRows': sum(len(y['candidateIds']) for y in years),
        'candidateCodes': dict(sorted(codes.items())),
        'modelSha256': hashlib.sha256(b''.join(sorted(digests))).hexdigest(),
        'examples': sorted(examples, key=lambda item: item['date']), 'annual': years
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument('--download', action='store_true', help='Read FAA files in memory using curl')
    group.add_argument('--directory', type=Path, help='Local folder containing SDR-YYYY.csv files')
    parser.add_argument('--inspect', action='store_true', help='Print candidate reports locally to stderr')
    parser.add_argument('--write', action='store_true', help='Replace the published counts and identifiers')
    args = parser.parse_args()
    result = study(args.directory, args.inspect)
    print(result['rows'], 'rows,', result['modelRows'], 'model records,',
          result['candidateRows'], 'candidates, digest', result['modelSha256'])
    if args.write:
        OUT.write_text(json.dumps(result, separators=(',', ':')) + '\n', encoding='utf-8')
    elif result != json.loads(OUT.read_text(encoding='utf-8')):
        sys.exit('FAA data differ from the published search. Review the files before updating the study.')
