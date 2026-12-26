"""Follow-up check of elevator_order.py using the unrestricted fit alone.

Run after the two elevator_order.py fits with the same cache. This file is
separate because the extra windows were chosen after seeing an edge maximum.
  python scripts/elevator_validation.py
"""
import json
from pathlib import Path
import numpy as np
import elevator_order as E

START, END, HALF = E.START, E.END, E.WIDTH
SEEDS, STEPS = (1901, 6581), 1200
MARKS = np.arange(START + HALF, np.floor(END - HALF) + 1)
OUT = Path("public/data/elevator-validation.json")


def ratios(t, mass):
    # For a uniform free time, the restricted/unrestricted likelihood ratio
    # equals the posterior mass in that window divided by its prior mass.
    full = E.interval(t, START, END)
    w = np.array([E.interval(t, at - HALF, at + HALF) for at in MARKS])
    assert np.all(w[:, full == 0] == 0)
    return np.divide(w, full, out=np.zeros_like(w), where=full > 0) @ mass


def summarize(t, runs):
    cdf = np.concatenate([r["times"] for r in runs]).mean(axis=0)
    mass = np.diff(cdf, axis=1, prepend=0.)
    assert mass.min() > -1e-12
    np.testing.assert_allclose(mass.sum(1), 1., atol=1e-8)
    result = {}
    for k, label in enumerate((*E.LABELS, "earlier")):
        row = {"time": t[np.searchsorted(cdf[k], [.05, .5, .95])].tolist()}
        if label != "earlier":
            log = np.log(ratios(t, mass[k]))
            # Independent algebra check via conditional density ratios in each
            # shared-wind draw. No bridge sampling or restricted chains here.
            vals = np.vstack([r["scores"] for r in runs])
            names = runs[0]["names"]
            index = [names.index(f"{label}-{j}") for j in E.model.MARKS]
            direct = np.log(np.exp(vals[:, index] - vals[:, [0]]).mean(axis=0))
            np.testing.assert_allclose(np.interp(E.model.MARKS, MARKS, log), direct, atol=1e-7)
            row.update(peak=float(MARKS[np.argmax(log)]), log_ratio=np.round(log, 4).tolist())
        result[label] = row
    return result


def main():
    E.check()
    E.model.begin()
    t = E.model.S.TIMES
    np.testing.assert_allclose(ratios(t, E.interval(t, START, END)), 1.)
    report = {"marks": MARKS.tolist(), "half_width": HALF, "seeds": SEEDS, "steps": STEPS}
    for case, mix in E.SCENARIOS.items():
        p = E.Independent(E.model.build(E.model.ALL, weights=mix))
        runs = []
        for seed in SEEDS:
            r = E.model.chain(p, seed, STEPS, "free", E.NAMES, thin=2)
            runs.append(r)
            print(case, seed, "retained", len(r["scores"]), flush=True)
        out = summarize(t, runs)
        out["repeats"] = [summarize(t, [r]) for r in runs]
        for label in E.LABELS:
            z = np.array(out[label]["log_ratio"])
            print(case, label, out[label]["peak"], "relative at high, Mayday, overspeed",
                  np.interp([64095, 64109, 64119], MARKS, z - z.max()), flush=True)
        report[case] = out
        OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
