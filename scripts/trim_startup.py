"""Finite response sensitivity for the briefest trim pulses. See evidence-review.md."""
import argparse
from multiprocessing import Pool
from time import perf_counter
import json
import numpy as np
import trim_signal as T
from trim_signal import S, R, O

OUT = O.DATA / 'trim-startup.json'
LOSS = (.025, .05, .075)
WAY = 'full help'


def run(job):
    mode, key, loss = job
    f = R.schedule(mode, R.STEP)
    base = T.CASES[key]
    cfg = S.HELP[WAY] | base | {'on': tuple(t-loss for t in base['on']),
                               'off': tuple(t+loss for t in base['off'])}
    seed = json.loads(T.OUT.read_text())['modes'][mode][key][WAY]
    warm = R.seed(np.array(seed['params']), T.RUN)
    warm[20] -= loss
    warm[21] += loss
    assert warm[20] > 0
    r = f.fit(cfg, seeds=R.SEEDS, warm=[warm])
    p = r["p"]
    v = T.evaluate(f, p)
    return dict(mode=mode, case=key, loss=loss, spread=round(r['spread'], 5), **v)


if __name__ == '__main__':
    jobs = [(m, k, t) for t in LOSS for k in ('brief', 'closely_spaced') for m in T.MODES]
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--check", action="store_true")
    if cli.parse_args().check:
        T.init()
        records = json.loads(OUT.read_text())
        assert len(records) == len(jobs)
        for job, record in zip(jobs, records, strict=True):
            assert (record["mode"], record["case"], record["loss"]) == job
            f = R.schedule(job[0], R.STEP)
            v = T.evaluate(f, np.array(record["params"]))
            assert v["timing"] == record["timing"]
            assert all(abs(record[k] - v[k]) < .001 for k in ("adaptive","fixed"))
        print("Verified motor response timing and both scores.")
        raise SystemExit
    start = perf_counter()
    results = []
    with Pool(3, initializer=T.init) as pool:
        for v in pool.imap(run, jobs, chunksize=1):
            print(round(perf_counter()-start), v['mode'], v['case'], v['loss'], v['adaptive'], flush=True)
            results.append(v)
    OUT.write_text(json.dumps(results, allow_nan=False, separators=(',', ':'))+'\n')
