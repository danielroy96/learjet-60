"""Repeat the onset fits at 12.5 ms and save full parameters for validation.

Run initial_state.py first. The primary controls repeat the same two Sobol
seeds with an extra start at the old solution and one additional seed.
"""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter
import numpy as np

import initial_state as I
import slow_change as S
import onset_timing as O

OUT = O.DATA / "pitch-resolution.json"
MODES = ("rows", "gap", "gap_advanced")
SEEDS = (3, 11, 2081)
STEP = .0125


def base(mode, name, way):
    if mode == 'rows':
        return np.array(ORIGINAL["mechanism_p"][name + " | " + way])
    return np.array(EARLY["modes"][mode][name][way]["params"])


def seed(p, name):
    w = np.r_[p, [0., 0., 0.]]
    if name == "trim run, slow rate":
        # Recover any feasible pair with the original rate × effect product.
        prod = -np.radians(p[12]) * p[3] / p[13]
        lo = max(S.SLOW[0], prod / S.pitch.TRIM[1])
        hi = min(S.SLOW[1], prod / S.pitch.TRIM[0], S.TRAVEL / p[13])
        assert lo <= hi + 1e-8
        w[-3] = (lo + hi) / 2
        w[-2] = prod / w[-3]
        np.testing.assert_allclose(-w[13] * w[-3] * np.degrees(w[-2] / w[3]), w[12])
    return w


def schedule(mode, dt):
    if mode == 'rows':
        return O.Schedule(I.BASE, 'rows', I.INPUTS, step=dt)
    return I.schedule(mode, dt)


def initial():
    global ORIGINAL, EARLY
    I.init()
    ORIGINAL = json.loads(S.OUT.read_text())
    EARLY = json.loads(I.OUT.read_text())


def run(job):
    mode, name = job
    f = schedule(mode, STEP)
    out, given = {}, []
    for way in S.WAYS:
        config = S.HELP[way] | S.CASES[name]
        p = base(mode, name, way)
        old = I.verify(f, p)
        r = f.fit(config, seeds=SEEDS, given=given, warm=[seed(p, name)])
        given = [r["all"]]
        values = S.describe(f, r, config)
        best = I.verify(f, r["p"])
        assert best <= old + .01, (mode, name, way, old, best)
        out[way] = values | {"original_at_step": round(old, 5), "new_at_step": round(best, 5),
                             "params": r["p"].tolist()}
    return mode, name, out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workers", type=int, default=3)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    initial()
    for mode in MODES:
        f = schedule(mode, STEP)
        for name in O.CASES:
            for way in S.WAYS:
                p = base(mode, name, way)
                seed(p, name)
                if mode == "rows":
                    expected = EARLY["reference"][name + " | " + way][2]
                else:
                    expected = EARLY["modes"][mode][name][way]["scores"][2]
                assert abs(I.verify(f, p) - expected) < .000051
    print("Prior vectors match the 12.5 ms evaluations.", flush=True)
    if args.check:
        return
    start = perf_counter()
    report = {"seeds": SEEDS, "dt_s": STEP, "modes": {k: {} for k in MODES}}
    with Pool(args.workers, initializer=initial) as pool:
        for mode, name, fits in pool.imap(run, [(m, k) for m in MODES for k in O.CASES], chunksize=1):
            print(round(perf_counter() - start), mode, name, [v["misfit"] for v in fits.values()], flush=True)
            report["modes"][mode][name] = fits
    OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == '__main__':
    main()
