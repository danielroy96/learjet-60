"""Integrate through the gap before the height maximum. See docs/research-review.md.

Use the earlier recorded state as the center of the original error box.
Weights and model parameters are unchanged. Run with the granular input under
LJ_CACHE. Saved full-precision parameter vectors allow separate solver checks.
"""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np
import onset_timing as O
import slow_change as S

START = 64080.9
DTS = (.05, .025, .0125, .00625)
MODES = ("late", "late_advanced", "gap", "gap_advanced")
OUT = O.DATA / "initial-state.json"


def init():
    global BASE, INPUTS, STATE
    BASE = S.real()
    INPUTS = O.read(START)
    # The atmospheric profile uses the archived flight path as the lookup
    # for model temperatures and densities. Only the initial state is new.
    r = json.loads((O.DATA / 'a9ab17.json').read_text())['trace']
    i = next(i for i, row in enumerate(r) if row[0] == START)
    assert r[i + 1][0] == BASE.t[0] == 64093.34 and r[i][6] == 0
    STATE = np.array((r[i][4] * S.lift.KNOT, r[i][10] * S.lift.FT, r[i][11] * S.lift.FT / 60))


def schedule(mode, step=S.STEP):
    advanced = mode.endswith("_advanced")
    score_from = START if mode.startswith("gap") else S.T0
    return O.Schedule(BASE, "messages_advanced" if advanced else "messages", INPUTS,
                      start=START, score_from=score_from, state=STATE, step=step)


def verify(f, params):
    # Evaluate cost components at the exact observation times without using
    # the C++ residual calculation or its time index.
    path = f.call(params, path=True)[0]
    parts = []
    for k, (t, obs) in enumerate(f.channels[:3]):
        pred = np.interp(t, f.times, path[:, k])
        parts.append(np.mean(((pred - obs) / S.SIGMA[k])**2) * len(BASE.t))
    cost = np.sum(f.call(params).reshape(-1, 4)[:, :3]**2, axis=0)
    np.testing.assert_allclose(cost, parts, atol=5e-5, rtol=5e-6)
    return float(cost.sum())


def run(job):
    mode, name = job
    f = schedule(mode)
    previous, out = [], {}
    for way in S.WAYS:
        config = S.HELP[way] | S.CASES[name]
        fit = f.fit(config, given=previous)
        previous = [fit["all"]]
        values = S.describe(f, fit, config)
        err = verify(f, fit["p"])
        assert abs(err - fit["misfit"]) < 1e-6
        assert START < S.pitch.ONSET[0] <= values["fit"]["onset"]
        out[way] = values | {"params": fit["p"].tolist()}
    return mode, name, out


def score_dts(make, p):
    out = []
    for step in DTS:
        f = make(step)
        r = f.call(p).reshape(len(p), -1, 4)
        scores = (r[:, :, :3]**2).sum(axis=(1, 2))
        assert np.isfinite(scores).all()
        out.append(scores)
    return np.array(out).T


def convergence(report):
    """Evaluate every stored vector at each step, retaining the same parameters."""
    ref = json.loads(S.OUT.read_text())
    params = ref["mechanism_p"]
    standard = {r["name"]: r["misfit"] for r in ref["mechanisms"]}
    names = list(params)
    baseline = score_dts(lambda dt: O.Schedule(BASE, 'rows', INPUTS, step=dt), np.array(list(params.values())))
    for i, k in enumerate(names):
        assert abs(baseline[i, 0] - standard[k]) < .050001, k
    report["reference"] = dict(zip(names, baseline.round(4).tolist()))
    for mode, cases in report["modes"].items():
        if not cases:
            continue
        rows = [v for values in cases.values() for v in values.values()]
        costs = score_dts(lambda dt: schedule(mode, dt), np.array([r["params"] for r in rows]))
        for r, c in zip(rows, costs):
            assert abs(r["misfit"] - c[0]) < .050001
            r["scores"] = c.round(4).tolist()


def check():
    O.check(BASE, INPUTS)
    report = {"state": STATE.tolist(), "start": START, "end": S.T1, "steps": DTS,
              "channels": {}, "modes": {m: {} for m in MODES}}
    old = json.loads(O.OUT.read_text())
    params = np.array(next(iter(json.loads(S.OUT.read_text())["mechanism_p"].values())))
    for m in MODES:
        f = schedule(m)
        assert f.times[0] == START and abs(f.times[-1] - S.T1) < 1e-6
        assert len(f.channels[0][0]) == 17
        np.testing.assert_array_equal(f.state, STATE)
        np.testing.assert_allclose(f.call(params, path=True)[0, 0, :3], (f.state + params[8:11])[[1, 0, 2]])
        ref = "messages" + ("_advanced" if m.endswith("_advanced") else "")
        count = [len(t) for t, _ in f.channels[:3]]
        if m.startswith("late"):
            assert count == old["checks"][ref]["count"]
        else:
            assert all(count[i] > old["checks"][ref]["count"][i] for i in (1, 2))
        report["channels"][m] = count
    convergence(report)
    print("Checked original fits, start, channels and integration", len(report["reference"]), report["channels"], flush=True)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    init()
    report = check()
    if args.check:
        return
    start = perf_counter()
    with Pool(args.workers, initializer=init) as pool:
        for mode, name, output in pool.imap(run, [(m, k) for m in MODES for k in O.CASES], chunksize=1):
            print(round(perf_counter() - start), mode, name, [v["misfit"] for v in output.values()], flush=True)
            report["modes"][mode][name] = output
    convergence(report)
    OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
