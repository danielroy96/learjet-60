"""Can either left elevator group leave early while the other time is free?

See docs/research-review.md for the protocol. Use the prepared combined_release
cache. No photos or flight data outside the existing model enter this test.

  python scripts/elevator_order.py --check
  python scripts/elevator_order.py --case broad
  python scripts/elevator_order.py --case weighted
"""
import argparse
import json
from pathlib import Path
from time import perf_counter

import combined_release as model
import numpy as np

OUT = Path("public/data/elevator-order.json")
START, END = 64060., 64172.75
WIDTH = 3.
LABELS = ("middle", "outboard")
SCENARIOS = {"broad": None, "weighted": "weights, fewer glides"}
SEEDS = (203, 713)
NAMES = ["paired", "free"] + [f"{label}-{mark}" for label in LABELS for mark in model.MARKS]


def interval(t, lo, hi):
    """Uniform time density on [lo, hi]. Integrate the cells of the irregular grid."""
    assert t[0] <= lo < hi <= t[-1] and np.all(np.diff(t) > 0)
    edge = np.r_[t[0], (t[1:] + t[:-1]) / 2, t[-1]]
    return np.diff(np.clip(edge, lo, hi)) / (hi - lo)


def weights(t):
    return np.stack([interval(t, START, END), *(interval(t, m - WIDTH, m + WIDTH) for m in model.MARKS)])


def integrate(like, rest, w):
    """Conditional on the common wind and map error. Columns share one drag distribution.

    Each window in w has unit mass. Its row zero is the full interval.
    Return log likelihoods for free, then middle only, then outboard only.
    """
    a, b = w @ like[0], w @ like[1]
    joint = np.concatenate([a * b[0], a[0] * b[1:]])
    return np.logaddexp.reduce(rest + np.log(joint + 1.e-300), axis=1)


def cumulative(like, rest, mass):
    """Free-fit CDFs for the individual times and the earlier of the two.

    Average over the *same* shared drag parameter in both groups. Taking a
    minimum of two medians or multiplying unconditional CDFs would be incorrect.
    """
    a, b = np.cumsum(mass[None, :, None] * like, axis=1)
    q = np.exp(rest - rest.max())
    q /= (a[-1] * b[-1]) @ q
    left = a @ (b[-1] * q)
    right = b @ (a[-1] * q)
    return np.stack((left, right, left + right - (a * b) @ q))


class Independent:
    def __init__(self, falls):
        self.falls = falls
        self.dim = falls.dim
        self.w = weights(falls.t)

    def scores(self, z, names):
        f = self.falls
        # Reuse the original conditional density and the common sequence of
        # the other six groups. Also evaluate the original elevator model.
        paired, = f.scores(z, ["apart"])
        self.rest = f.add(f.each[model.REST].sum(axis=0), f.much)[0]
        self.like = f.like[model.ELEVATOR]
        family = np.r_[paired, integrate(self.like, self.rest, self.w)]
        return family[[NAMES.index(k) for k in names]]

    def draw(self, name, rng):
        # The shared sampler calls draw after scoring an accepted draw.
        # Integrate release times exactly on the numerical grid instead.
        return (cumulative(self.like, self.rest, self.w[0]) if name == "free" else [], [])


def check():
    t = model.S.TIMES
    w = weights(t)
    np.testing.assert_allclose(w.sum(1), 1)
    assert w.min() >= 0 and not np.any(w[:, t < START])
    np.testing.assert_allclose(interval(t, 64143 - WIDTH, 64143 + WIDTH) @ t, 64143)
    # With no time information, every restricted fit gives the same answer.
    flat = np.ones((2, len(t), 3))
    np.testing.assert_allclose(integrate(flat, np.zeros(3), w), np.log(3))
    prior = w[0].cumsum()
    np.testing.assert_allclose(cumulative(flat, np.ones(3), w[0])[2], 1 - (1 - prior)**2)
    # Directly sum all pairs, including ties and a shared drag index.
    rng = np.random.default_rng(53)
    like = rng.random((2, 8, 3))
    rest = rng.normal(size=3)
    w = np.stack([interval(np.arange(8.), *ends) for ends in [(0, 7), (1, 3), (3.1, 5.5)]])
    pairs = np.einsum("ia,ja,a->ij", like[0], like[1], np.exp(rest))
    direct = [v @ pairs @ w[0] for v in w] + [w[0] @ pairs @ v for v in w[1:]]
    np.testing.assert_allclose(integrate(like, rest, w), np.log(direct))
    pairs *= np.outer(w[0], w[0])
    pairs /= pairs.sum()
    i, j = np.indices(pairs.shape)
    cdf = np.array([[pairs[index <= n].sum() for n in range(8)] for index in (i, j, np.minimum(i, j))])
    np.testing.assert_allclose(cumulative(like, rest, w[0]), cdf)
    print("Time weights, flat likelihood, shared drag and direct pair enumeration passed.")


def summarize(runs):
    # Use the same multi-model bridge calculation as the original pins.
    fit, size = model.evidence(runs)
    free = [r["times"].mean(0) for r in runs if r["names"][0] == "free"]

    def times(cdf):
        return model.S.TIMES[np.searchsorted(cdf, [.05, .50, .95])].tolist()

    result = {"free_minus_paired": round(float(fit["free"] - fit["paired"]), 3)}
    for label, cdf in zip((*LABELS, "earlier"), np.mean(free, 0)):
        result[label] = {"time": times(cdf)}
        if label == "earlier":
            continue
        names = [f"{label}-{m}" for m in model.MARKS]
        score = np.array([fit[k] - fit["free"] for k in names])
        result[label].update(log_ratio=score.round(3).tolist(),
                             relative=(score - score.max()).round(3).tolist(),
                             weight_count=[round(float(size[k])) for k in names])
    return result


def compute(case, steps, output):
    began = perf_counter()
    model.begin()
    p = Independent(model.build(model.ALL, weights=SCENARIOS[case]))
    chains = []
    for seed in SEEDS:
        run = []
        for i, name in enumerate(NAMES):
            n = 2 * steps if name == "free" else steps
            r = model.chain(p, seed + i * 1000, n, name, NAMES, thin=2)
            run.append(r)
            print(f"{case} {seed} {name} {perf_counter() - began:.1f} s", flush=True)
        chains.append(run)
    both = summarize(sum(chains, []))
    both["repeats"] = [summarize(rs) for rs in chains]
    print(json.dumps({k: v for k, v in both.items() if k != "repeats"}))
    data = json.loads(output.read_text()) if output.exists() else {}
    data.update(marks=model.MARKS, half_width=WIDTH, interval=[START, END], seeds=SEEDS)
    data[case] = dict(steps=steps, **both)
    output.write_text(json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    command = parser.add_mutually_exclusive_group(required=True)
    command.add_argument("--check", action="store_true")
    command.add_argument("--case", choices=SCENARIOS)
    parser.add_argument("--steps", type=int, default=300)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    check()
    if args.case:
        compute(args.case, args.steps, args.output)
