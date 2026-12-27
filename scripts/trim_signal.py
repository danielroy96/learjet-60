"""Compare conditional intervals of stabilizer movement with the Mayday time.

Protocol in docs/evidence-review.md. Requires the same granular CSV under
LJ_CACHE as initial_state.py. Refit with --fit, validate the frozen parameters
without a search with --check. No audio input or detection.
"""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np

import pitch_adaptive as A
from pitch_adaptive import I, O, R, S

OUT = O.DATA / "trim-signal.json"
MODES = ("gap", "gap_advanced")
RUN = "trim run, slow rate"
BURSTS = "trim in short bursts"
CASES = {"continuous": {}, "intermittent": S.CASES[BURSTS],
         "short": S.CASES[BURSTS] | {"on": (.3, .9)},
         "brief": S.CASES[BURSTS] | {"on": (.1, .2)},
         "closely_spaced": S.CASES[BURSTS] | {"on": (.1, .2), "off": (.1, .3)}}
DELAYS = (.25, 1.)
CALL = 64109.


def intervals(p, end=S.T1):
    start, remaining, on, off = (p[S.AT[k]] for k in ("onset", "seconds", "on", "off"))
    out = []
    if not off:
        return [(start, min(end, start + remaining))]
    assert on > 0 and off > 0
    while remaining > 1e-8 and start < end:
        length = min(on, remaining)
        out.append((start, min(end, start + length)))
        remaining -= length
        start += on + off
    return out


def describe(p):
    runs = intervals(p)
    total = sum(b - a for a, b in runs)
    assert 0 < total <= p[13] + 1e-7
    result = {"start": round(runs[0][0], 5), "end": round(runs[-1][1], 5),
              "count": len(runs), "motion_s": round(total, 5),
              "truncated": bool(p[13] > total + 1e-7)}
    for delay in DELAYS:
        cues = [(a + delay, b) for a, b in runs if b > a + delay]
        result[str(delay)] = {
            "seconds": round(sum(b - a for a, b in cues), 5),
            "at_call": [bool(any(a <= t < b for a, b in cues)) for t in (CALL - 1, CALL, CALL + 1)]}
    return result


def evaluate(f, p):
    cost = I.verify(f, p)
    score, parts = A.adaptive(f, p, tight=True)
    assert np.isfinite(score)
    return {"params": p.tolist(), "fixed": round(cost, 5), "adaptive": round(score, 5),
            "parts": parts, "timing": describe(p)}


def init():
    global continuous, baseline
    R.initial()
    continuous = json.loads(R.OUT.read_text())["modes"]
    baseline = json.loads(A.OUT.read_text())["modes"]


def fit(job):
    mode, key = job
    f = R.schedule(mode, R.STEP)
    out, given = {}, []
    for way in S.WAYS:
        ref = continuous[mode][RUN][way]
        if key == 'continuous':
            v = evaluate(f, np.array(ref["params"]))
            assert abs(v["adaptive"] - baseline[mode][RUN][way]["adaptive"]) < .01
            out[way] = v
            continue
        cfg = S.HELP[way] | CASES[key]
        old = np.array(R.ORIGINAL["mechanism_p"][BURSTS + " | " + way])
        seeds = [R.seed(old, RUN), R.seed(np.array(ref["params"]), RUN)]
        # Reuse a continuous fit at a long duty fraction and the original
        # intermittent fit within each set of bounds.
        for w in seeds:
            for field in ("on", "off"):
                j = S.AT[field]
                lo, hi = cfg[field]
                val = w[j] if w[j] else (hi if field == "on" else lo)
                w[j] = np.clip(val, lo, hi)
        r = f.fit(cfg, seeds=R.SEEDS, given=given, warm=seeds)
        given = [r["all"]]
        out[way] = evaluate(f, r["p"]) | {"spread": round(r["spread"], 4)}
    return mode, key, out


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    action = cli.add_mutually_exclusive_group(required=True)
    action.add_argument("--check", action="store_true")
    action.add_argument("--fit", action="store_true")
    cli.add_argument("--workers", type=int, default=3)
    args = cli.parse_args()
    init()
    if args.check:
        data = json.loads(OUT.read_text())
        for mode, cases in data["modes"].items():
            f = R.schedule(mode, R.STEP)
            for key, way in cases.items():
                for name, v in way.items():
                    p = np.array(v["params"])
                    result = evaluate(f, p)
                    assert v["timing"] == result["timing"]
                    for solver in ("fixed", "adaptive"):
                        assert abs(v[solver] - result[solver]) < .001, (mode, key, name)
        print("Verified all trim histories, fixed and adaptive scores.")
        return
    start = perf_counter()
    report = {"start": I.START, "stop": S.T1, "call": CALL,
              "seeds": R.SEEDS, "step": R.STEP, "delays": DELAYS, "index": S.AT,
              "limits": {k: [c.get("on"), c.get("off")] for k, c in CASES.items()},
              "modes": {m: {} for m in MODES}}
    jobs = [(m, k) for k in CASES for m in MODES]
    with Pool(args.workers, initializer=init) as pool:
        for mode, key, result in pool.imap(fit, jobs, chunksize=1):
            print(round(perf_counter() - start), mode, key, [v["adaptive"] for v in result.values()], flush=True)
            report["modes"][mode][key] = result
    OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == '__main__':
    main()
