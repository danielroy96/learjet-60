"""Generate timed comparison paths in three winds, independently of the search."""

from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from tempfile import TemporaryDirectory
import hashlib
import json
from pathlib import Path

import numpy as np
from scipy.interpolate import RegularGridInterpolator

from fetch import path
from local_air import TIMES, NORTH, EAST, HEIGHT
from glide_duration import BASE, TARGETS, END
from plate_glide import polar
from plate_replay import fly
from turning_glide import Solver
from wind_envelope import CLOCKS, DELAYS, LIMITS, FLOORS, WINDS, launch, air_fields, release_search
from continuous_wind import optimize

COLUMNS = (4, 7, 10)


def score(pair):
    return max(p['error'] for p in pair)


def choose(rows, local, i, j):
    column = COLUMNS[j]
    pairs = [row['results'][i][column] for row in rows]
    row = min(range(len(rows)), key=lambda k: score(pairs[k]))
    pair = pairs[row]
    better = local is not None and score(local['pair']) < score(pair)
    if better:
        case = {**local}
    else:
        delay = rows[row]['delay']
        tilt = next((p['tilt'] for p in pair if p['tilt'] is not None), 0)
        case = dict(delay=delay, tilt=tilt, pair=[])
        for p in pair:
            cl, cd, _ = polar('li', p['angle']) if p['angle'] else (0.0, 1.0, 0)
            case['pair'].append(
                {
                    **p,
                    'duration': p['cap'],
                    'ratio': cl / cd,
                    'lift': [min(p['cap'], max(0.0, t - delay)) for t in p['fall']],
                }
            )
    case['continuous'] = bool(better)
    case['grid'] = [score(p) for p in pairs]
    case['local'] = score(local['pair']) if local else None
    return case


def compare(rows, local):
    cases = []
    for i in range(len(FLOORS)):
        row = []
        for j in range(len(COLUMNS)):
            c = choose(rows, local[i * len(COLUMNS) + j], i, j)
            # Every shorter glide and every stricter airflow requirement is
            # also admissible under the longer glide or lower speed floor.
            row.append(c)
        cases.append(row)
    for i in reversed(range(len(FLOORS))):
        for j in range(len(COLUMNS)):
            v = cases[i][j]
            eligible = [v]
            if j:
                eligible.append(cases[i][j - 1])
            if i + 1 < len(FLOORS):
                eligible.append(cases[i + 1][j])
            best = min(eligible, key=lambda c: score(c['pair']))
            if best is not v:
                cases[i][j] = {
                    **v,
                    'pair': best['pair'],
                    'delay': best['delay'],
                    'tilt': best['tilt'],
                    'continuous': best['continuous'],
                    'carried': True,
                }
    return cases


def reduce_path(rows, events, tolerance=2.0):
    # Bound the error of interpolation at every original sample, retaining
    # both endpoints and the two transitions in the force model.
    a = np.array(rows)
    anchors = {0, len(a) - 1}
    for t in events:
        anchors.add(int(np.argmin(np.abs(a[:, 0] - t))))
    keep = set(anchors)
    bounds = sorted(anchors)
    stack = list(zip(bounds[:-1], bounds[1:]))
    peak = 0.0
    while stack:
        start, stop = stack.pop()
        if stop <= start + 1:
            continue
        w = (a[start + 1 : stop, 0] - a[start, 0]) / (a[stop, 0] - a[start, 0])
        approx = a[start, 1:] + w[:, None] * (a[stop, 1:] - a[start, 1:])
        error = np.linalg.norm(approx - a[start + 1 : stop, 1:], axis=1)
        largest = np.argmax(error)
        if error[largest] <= tolerance:
            peak = max(peak, error[largest])
        else:
            mid = int(start + 1 + largest)
            keep.add(mid)
            stack.extend([(start, mid), (mid, stop)])
    return [rows[k] for k in sorted(keep)], peak


@lru_cache(maxsize=1)
def weather():
    return [RegularGridInterpolator((TIMES, NORTH, EAST, HEIGHT), v) for v in air_fields()]


def replay(args):
    time, source, wait, cap, wind = args
    key = hashlib.sha256(json.dumps(args, sort_keys=True).encode())
    for module in ('plate_replay', 'plate_glide', 'wind_replay', 'local_air', 'glide_duration'):
        key.update(Path('scripts/' + module + '.py').read_bytes())
    field = weather()[wind]
    state = launch(time)
    key.update(state.tobytes())
    key.update(field.values.tobytes())
    cache = path('wind-flight-' + key.hexdigest() + '.json')
    if cache.exists():
        return json.loads(cache.read_text())
    item, pos = fly(source, False, 0.0, wait, launch=state, cap=cap, field=field, horizon=END - time)
    points, error = reduce_path(item['path'], [wait, wait + cap])
    result = dict(path=points, pos=pos.tolist(), samples=len(item['path']), peak=error)
    cache.write_text(json.dumps(result, allow_nan=False))
    return result


def build_tracks(pool, time, cases):
    args = []
    for row in cases:
        for c in row:
            for i, p in enumerate(c['pair']):
                source = dict(
                    id=(1, 5)[i],
                    sigma=p['sigma'],
                    angle=p['angle'],
                    tilt=c['tilt'] if p['duration'] else None,
                )
                for w in range(len(WINDS)):
                    args.append(
                        (time, source, c['delay'] if p['duration'] else 0.0, p['duration'], w)
                    )
    # Share identical trials between the two speed floors and duration caps.
    keys = [json.dumps(a, sort_keys=True) for a in args]
    unique = dict(zip(keys, args))
    index = {k: i for i, k in enumerate(unique)}
    out = list(pool.map(replay, unique.values()))
    stats = dict(
        peak=round(max(p['peak'] for p in out), 4),
        paths=len(out),
        samples=sum(p['samples'] for p in out),
        retained=sum(len(p['path']) for p in out),
    )
    refs = np.array([index[k] for k in keys]).reshape(len(FLOORS), len(COLUMNS), 2, len(WINDS))
    errors = []
    for i, row in enumerate(cases):
        for j, c in enumerate(row):
            for g, p in enumerate(c['pair']):
                p['paths'] = refs[i, j, g].tolist()
                for w, k in enumerate(p['paths']):
                    errors.append(np.linalg.norm(np.array(out[k]['pos']) - p['points'][w]))
    stats['endpoint'] = round(max(errors), 5)
    assert max(errors) < 1.0, stats
    return stats, [p['path'] for p in out]


def store(file, obj):
    file.write_text(json.dumps(obj, separators=(',', ':'), allow_nan=False) + '\n')


def export_series(pool, name, time, rows, local):
    cases = compare(rows, local)
    quality, paths = build_tracks(pool, time, cases)
    print(name, quality, [[round(score(c['pair'])) for c in r] for r in cases], flush=True)
    folder = BASE / 'wind-paths'
    folder.mkdir(exist_ok=True)
    store(folder / (name + '.json'), paths)
    return dict(name=name, t=time, velocity=launch(time)[-1], quality=quality, cases=cases)


def export_files(data, raw):
    shared = dict(winds=WINDS, groups=[1, 5], targets=TARGETS.tolist(), floors=FLOORS, delays=DELAYS)
    trials = sum(len(r['rows']) for r in raw) * len(WINDS) * 237321
    excluded = sum(sum(d['excluded']) for r in raw for d in r['rows'])
    store(BASE / 'wind-trials.json', {**shared, 'caps': LIMITS, 'records': raw})
    store(
        BASE / 'wind-envelope.json',
        {
            **shared,
            'caps': [LIMITS[k] for k in COLUMNS],
            'trials': trials,
            'excluded': excluded,
            'records': sorted(data, key=lambda v: v['t']),
        },
    )


def main():
    raw, data = [], []
    air = air_fields()
    with TemporaryDirectory() as folder, ProcessPoolExecutor(2) as pool:
        solver = Solver(folder)
        for name, time in CLOCKS:
            rows = release_search(solver, air, name, time)['states']
            state = launch(time)
            local = [
                optimize(solver, air, state, rows, i, k) for i in range(len(FLOORS)) for k in COLUMNS
            ]
            raw.append(dict(name=name, t=time, rows=rows, local=local))
            data.append(export_series(pool, name, time, rows, local))
        export_files(data, raw)


if __name__ == '__main__':
    main()
