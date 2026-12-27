"""Extra near-neutral probes and restarts at all first-pass optima."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np

import tail_response as T
from tail_response import R, S

OUT = T.O.DATA / 'tail-profile.json'
EXTRA = (.30, .34, .37, .38, .39, .395, .405, .41, .43)
TESTS = sorted([*T.DELTAS[:-1], *EXTRA]) + ['range']


def setup():
    global FIRST
    T.setup()
    FIRST = json.loads(T.OUT.read_text())


def run(job):
    mode, d = job
    f = R.schedule(mode, R.STEP)
    limits = (.32 / T.START, 0.) if d == 'range' else d / T.START
    cfg = S.HELP[T.WAY] | S.CASES[T.PROXY] | {'firm': limits}
    rows = [v for v in FIRST if v['mode'] == mode]
    warm = [R.seed(np.array(v['params']), T.PROXY) for v in rows]
    r = f.fit(cfg, seeds=(89,), starts=12, warm=warm)
    prior = next((v for v in rows if v['test'] == d), None)
    p = r['p']
    if prior and prior['fixed'] < r['misfit']:
        p = np.array(prior['params'])
    v = T.evaluate(f, p, d)
    return dict(mode=mode, test=d, restart=round(r['misfit'], 5), **v)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    cli.add_argument('--workers', type=int, default=3)
    jobs = [(m, d) for d in TESTS for m in T.MODES]
    args = cli.parse_args()
    if args.check:
        setup()
        records = json.loads(OUT.read_text())
        for (mode, d), row in zip(jobs, records, strict=True):
            assert (mode, d) == (row['mode'], row['test'])
            v = T.evaluate(R.schedule(mode, R.STEP), np.array(row['params']), d)
            for k in ('delta', 'onset', 'size', 'fixed', 'adaptive', 'parts'):
                np.testing.assert_allclose(v[k], row[k], atol=1e-4)
            if d in T.DELTAS:
                old = next(r for r in FIRST if r['mode'] == mode and r['test'] == d)
                assert row['fixed'] <= old['fixed'] + .00001
        print('Verified the extended slope profile.')
        return
    start = perf_counter()
    out = []
    with Pool(args.workers, initializer=setup) as pool:
        for v in pool.imap(run, jobs, chunksize=1):
            print(round(perf_counter()-start), *(v[k] for k in ('mode','test','delta','size','adaptive')), flush=True)
            out.append(v)
    OUT.write_text(json.dumps(out, allow_nan=False, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
