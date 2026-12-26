"""What if *either* of the two recovered elevator groups left by a given time?

Compare average likelihood on each side of the boundary, accounting for the
area occupied by each event under two independent uniform time distributions.
Repeat with alternate time bounds and a velocity adjustment. See the protocol
in docs/research-review.md. Run release_velocity.py for both libraries first.
"""
import argparse
import json
from pathlib import Path

import numpy as np

from release_velocity import workspace, lead

OUT = Path("public/data/first-elevator.json")
LANDMARKS = (64092., 64094.95, 64109., 64119.)
LOW, HIGH = 64060., 64172.75
LIMITS = ((LOW, HIGH), (64080., HIGH), (LOW, 64162.), (64080., 64162.))
SEEDS, STEPS = (4019, 9637), 1200


def joint_mass(like, rest, mass):
    """Integrate over the common drag index within each wind and map draw."""
    a, b = like * mass[None, :, None]
    joint = (a * np.exp(rest - rest.max())) @ b.T
    return joint / joint.sum()


def fractions(t, lo, hi):
    """Fraction of each original cell covered. Handle the outer cells too."""
    edge = np.r_[t[0], (t[1:] + t[:-1]) / 2, t[-1]]
    span = np.diff(np.clip(edge, LOW, HIGH))
    return np.divide(np.diff(np.clip(edge, lo, hi)), span, out=np.zeros_like(span), where=span > 0)


def within(t, p, lo, hi):
    """p is a joint mass. The model likelihood is constant inside each cell."""
    v = fractions(t, lo, hi)
    return float(v @ p @ v)


def results(t, p, lo, hi):
    mass = within(t, p, lo, hi)
    assert mass > 0
    def both_after(when):
        return within(t, p, when, hi) / mass

    later = np.array([both_after(boundary) for boundary in LANDMARKS])
    prior = ((hi - np.array(LANDMARKS)) / (hi - lo))**2
    log_later = np.log(later / prior) - np.log((1 - later) / (1 - prior))
    v = fractions(t, lo, hi)
    q = p * np.outer(v, v) / mass
    # Given a tie on the grid the two times are uniform in the same portion
    # of the cell, so the order is equally likely in either direction.
    left = np.triu(q, k=1).sum() + q.trace() / 2
    right = np.tril(q, k=-1).sum() + q.trace() / 2
    np.testing.assert_allclose(left + right, 1., atol=1e-10)
    # Reproduce the quantiles on the original time grid for comparison.
    # Along the diagonal of the reverse cumulative sum both times
    # must be strictly later than the current cell.
    survival = q[::-1, ::-1].cumsum(0).cumsum(1).diagonal()[::-1]
    cdf = 1 - np.r_[survival[1:], 0.]
    quantiles = t[np.searchsorted(cdf, [.05, .5, .95])].tolist()
    # A different question. When was the earliest of the two in a 6 s bin?
    # Lower density near the end of the record under the two-time prior.
    def window(when):
        a, b = when - 3, when + 3
        return (both_after(a) - both_after(b)) / (((hi - a)**2 - (hi - b)**2) / (hi - lo)**2)

    marks = np.arange(lo + 3, np.floor(hi - 3) + 1)
    scores = np.log([window(x) for x in marks])
    return dict(limits=[lo, hi], prior_after=prior.round(7).tolist(), fitted_after=later.round(7).tolist(),
                log_later=log_later.round(4).tolist(), log_middle_first=round(float(np.log(left/right)), 4),
                earlier=quantiles, peak=float(marks[np.argmax(scores)]),
                relative=np.round(np.log([window(x) for x in LANDMARKS]) - scores.max(), 4).tolist())


def check(E):
    E.check()
    t = E.model.S.TIMES
    np.testing.assert_equal([E.START, E.END], [LOW, HIGH])
    w = E.interval(t, LOW, HIGH)
    for lo, hi in LIMITS:
        row = results(t, np.outer(w, w), lo, hi)
        np.testing.assert_allclose(row["log_later"] + row["relative"] + [row["log_middle_first"]], 0., atol=1e-8)
    # Compare integration over the two time cells with explicit enumeration
    # and with the independently computed CDF for their minimum.
    rng = np.random.default_rng(17)
    like, rest = rng.uniform(size=(2, len(t), 4)), rng.normal(size=4)
    p = joint_mass(like, rest, w)
    cdf = E.cumulative(like, rest, w)[2]
    i, j = np.indices(p.shape)
    direct = np.cumsum(np.bincount(np.minimum(i, j).ravel(), weights=p.ravel()))
    np.testing.assert_allclose(cdf, direct, atol=1e-12)
    np.testing.assert_array_equal(t[np.searchsorted(cdf, [.05, .50, .95])], results(t, p, LOW, HIGH)["earlier"])
    # Check normalization and partial cells at the 14.95 s landmark.
    for lo, hi in LIMITS:
        for cut in LANDMARKS:
            a = E.interval(t, cut, hi) * (hi - cut) / (HIGH - LOW)
            raw = np.einsum("ia,ja,a->ij", like[0], like[1], np.exp(rest))
            np.testing.assert_allclose(within(t, p, cut, hi), (a @ raw @ a) / (w @ raw @ w), atol=1e-12)
    print("Uniform timing, joint CDF, enumeration and partial-cell checks passed.", flush=True)


def study(E, section):
    class Joint(E.Independent):
        def draw(self, name, rng):
            assert name == "free"
            self.total += joint_mass(self.like, self.rest, self.w[0])
            self.count += 1
            return [], []

    p = Joint(E.model.build(E.model.ALL, weights=section))
    t = p.falls.t
    runs = []
    for seed in SEEDS:
        p.total = np.zeros((len(t), len(t)))
        p.count = 0
        E.model.chain(p, seed, STEPS, "free", thin=2)
        assert p.count == 480
        runs.append(p.total / p.count)
        print(section, seed, results(t, runs[-1], LOW, HIGH), flush=True)
    return dict(trials=[results(t, np.mean(runs, 0), *limits) for limits in LIMITS],
                repeats=[[results(t, p, *limits) for limits in LIMITS] for p in runs])


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--baseline", action="store_true")
    mode.add_argument("--adjusted", action="store_true")
    args = parser.parse_args()
    if not args.check:
        _, folder = workspace(args.adjusted)
        meta = json.loads((folder / "complete.json").read_text())
        assert meta["lead_s"] == lead(args.adjusted)
    import elevator_order as E
    check(E)
    if not args.check:
        E.model.begin()
        out = dict(meta=meta, **{k: study(E, v) for k, v in E.SCENARIOS.items()})
        file = json.loads(OUT.read_text()) if OUT.exists() else {}
        file.update(landmarks=LANDMARKS, seeds=SEEDS, steps=STEPS, retained_per_seed=480)
        file["adjusted" if args.adjusted else "baseline"] = out
        OUT.write_text(json.dumps(file, separators=(",", ":"), allow_nan=False) + "\n")
