"""Check the turning-glide grid at half step size.

Run after turning_glide.py. No changes are made to the saved study.
The horizontal speed comparison uses the finer initial screen only, with
the previously refined zero-lift controls. No new heading is assigned.
"""

import json
from tempfile import TemporaryDirectory

import numpy as np

from turning_glide import (
    BASE,
    DURATIONS,
    SCALE,
    STARTS,
    TILTS,
    Solver,
    distance,
    fields,
    path,
    releases,
    search,
)


def speed_check(raw, original):
    # The control prefix contains one direct trajectory per mass loading.
    n = original['rows']
    b = len(TILTS)
    z = raw[original['controls'] :]
    assert len(z) == n * b * (len(DURATIONS) - 1)
    zero = np.asarray([p['miss'] for p in original['cases'][0]['pair']])
    d = distance(z)
    counts = []
    for cutoff in (0.25, 2.0, 5.0, 10.0):
        # Only the lifting phase uses an azimuth. The no-lift controls
        # therefore remain eligible at every horizontal-speed threshold.
        d[z[:, 6] < cutoff] = np.inf
        best = d.reshape(len(DURATIONS) - 1, n, b, 2).min(axis=1)
        cumulative = np.minimum.accumulate(np.minimum(zero, best), axis=0)
        counts.append(cumulative.max(axis=2).min(axis=1) <= 500.0)
    return np.array(counts, dtype=int)


def main():
    data = json.loads((BASE / 'turning-glide.json').read_text())
    air = fields()
    trials = [
        (row, 'analysis', start)
        for row, start in zip(data['scan'], releases(np.array([r['t'] for r in data['scan']])))
    ]
    for wind in ('radar', 'forecast'):
        for stage, start in zip(('high', 'later'), STARTS):
            trials.append((data['tests'][stage + '-' + wind], wind, start))

    deltas, counts, changed = [], [], []
    with TemporaryDirectory() as folder:
        solver = Solver(folder)
        for base, wind, start in trials:
            label = 'check-' + ('t' if wind == 'analysis' else wind) + ('%.2f' % start[0])
            test = search(solver, air[wind], start, label, SCALE / 2)
            if test['invalid'] != base['invalid']:
                changed.append((wind, float(start[0]), base['invalid'], test['invalid']))
            for c, d in zip(base['cases'], test['cases']):
                assert c['cap'] == d['cap']
                a = c['miss'] if 'miss' in c else [p['miss'] for p in c['pair']]
                b = [p['miss'] for p in d['pair']]
                assert (max(a) <= 500) == (max(b) <= 500)
                deltas.append(np.abs(np.subtract(a, b)))
            if wind == 'analysis':
                with np.load(path('turning-' + label + '.npz')) as table:
                    counts.append(speed_check(table['result'], test))
    assert np.max(deltas) < 0.1
    print('Paired results', len(deltas), 'maximum displayed change, m', round(np.max(deltas), 2))
    print('Changes in missing flight counts', changed)
    print('First-pass shared tilt, speed threshold 0.25/2/5/10 m/s by', DURATIONS[1:])
    print(np.sum(counts, axis=0))


if __name__ == '__main__':
    main()
