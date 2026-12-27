"""Profile the change in Cm_alpha at fixed weak initial stability. See docs/tail-plan.md."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np

from pitch_adaptive import adaptive, R, S, I, O

OUT = O.DATA / 'tail-response.json'
MODES = ('gap', 'gap_advanced')
DELTAS = (0., .18, .24, .32, .36, .40, .42, .44, .46, 'range')
START = -.40
WAY = 'full help'
BASE = 'left elevator lost, stability -0.40 before'
PROXY = 'wind-tunnel elevator loss, stability -0.40 before'


def setup():
    global PREVIOUS
    R.initial()
    PREVIOUS = json.loads(R.OUT.read_text())['modes']


def evaluate(f, p, d):
    def val(key):
        return p[S.AT[key]]
    delta = START * val('firm')
    assert -.000001 <= delta <= .320001 if d == 'range' else abs(delta - d) < 1e-7
    assert val('stability') == START and val('seconds') == .5
    assert -1.7 <= val('size') <= 0.
    cost = I.verify(f, p)
    score, parts = adaptive(f, p, tight=True)
    assert np.isfinite(score)
    return dict(delta=round(delta, 7), onset=round(val('onset'), 5), size=round(val('size'), 5),
                fixed=round(cost, 5), adaptive=round(score, 5), parts=parts, params=p.tolist())


def run(job):
    mode, d = job
    f = R.schedule(mode, R.STEP)
    limits = (.32 / START, 0.) if d == 'range' else d / START
    cfg = S.HELP[WAY] | S.CASES[PROXY] | {'firm': limits}
    warm = [R.seed(np.array(PREVIOUS[mode][k][WAY]['params']), k) for k in (BASE, PROXY)]
    r = f.fit(cfg, seeds=R.SEEDS, warm=warm)
    v = evaluate(f, r['p'], d)
    assert abs(v['fixed'] - r['misfit']) < .00001
    return dict(mode=mode, test=d, spread=round(r['spread'], 5), **v)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--workers', type=int, default=3)
    jobs = [(m, d) for d in DELTAS for m in MODES]
    args = cli.parse_args()
    if args.check:
        setup()
        records = json.loads(OUT.read_text())
        for (mode, d), row in zip(jobs, records, strict=True):
            assert (mode, d) == (row['mode'], row['test'])
            v = evaluate(R.schedule(mode, R.STEP), np.array(row['params']), d)
            for k in ('delta', 'onset', 'size', 'fixed', 'adaptive', 'parts'):
                np.testing.assert_allclose(v[k], row[k], atol=1e-4)
        print('Verified all reductions and both integrations.')
        return
    start = perf_counter()
    out = []
    with Pool(args.workers, initializer=setup) as pool:
        for row in pool.imap(run, jobs, chunksize=1):
            print(round(perf_counter()-start), *(row[k] for k in ('mode','test','delta','size','adaptive','spread')), flush=True)
            out.append(row)
    OUT.write_text(json.dumps(out, allow_nan=False, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
