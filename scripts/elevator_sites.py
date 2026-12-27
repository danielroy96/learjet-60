"""Integrate the two elevator locations without observing any other site.

Run twice in separate processes after the two release_velocity.py libraries.
Each trial starts with wind and map priors, with no posterior draws reused.
See docs/evidence-review.md. Raw integrals are small sufficient statistics.
"""
import argparse
import json
from pathlib import Path
from time import perf_counter

import numpy as np
from scipy.special import ndtri
from scipy.stats import qmc

from first_elevator import LANDMARKS, LIMITS, lead, workspace

SEEDS = (271, 1301, 7049, 18787)
OUT = Path("public/data/elevator-sites.json")


def split(t, interval):
    # Each side has unit probability. No advantage for a longer time window.
    return np.stack([interval(t, x, y) for lo, hi in LIMITS for h in LANDMARKS
                     for x, y in ((lo, h), (h, hi))])


def integrate(like, w):
    """like axes are motion (plain or glide), group, time, drag distribution."""
    n = like.shape[-1]
    r = (w @ like).reshape(2, 2, -1, 2, n)
    # The first output keeps the common drag-distribution index. The second
    # draws an independent index per group. Both retain common wind and map.
    def joint(x):
        return np.einsum('miak,nibk->imnab', x[:, 0], x[:, 1]) / x.shape[-1]
    marg = r.mean(-1)
    return joint(r), joint(marg[..., None]), marg


def compare(cells):
    """Last two axes: before/after for middle, then before/after outboard."""
    assert cells.shape == (len(LIMITS) * len(LANDMARKS), 2, 2)
    prior = np.array([(mark-lo)/(hi-lo) for lo, hi in LIMITS for mark in LANDMARKS])
    aa, ab = cells[:, 0, 0], cells[:, 0, 1]
    ba, bb = cells[:, 1, 0], cells[:, 1, 1]
    either = (prior*aa + (1-prior)*(ab+ba)) / (2-prior)
    return np.log(bb/either).reshape(len(LIMITS), len(LANDMARKS))


def mix(grid, shares):
    m, n = shares
    return np.einsum('imnab,m,n->iab', grid, [1-m, m], [1-n, n])


def check():
    # Verify the area adjustment, side ordering and common vs independent
    # integration with a tiny, non-uniform, exactly enumerable example.
    import elevator_order as E
    from first_elevator import results
    t = E.model.S.TIMES
    w = split(t, E.interval)
    np.testing.assert_allclose(w.sum(1), 1.)
    p = np.random.default_rng(51).uniform(.01, 3, (2, 2, len(t), 4))
    a, b, c = integrate(p, w)
    for m, n in [(0., 0.), (1., 1.), (.1, .05), (1., 0.), (.5, .5)]:
        x, y = [(1-u)*p[0, j] + u*p[1, j] for j, u in enumerate((m, n))]
        common = x @ y.T / 4
        independent = np.outer(x.mean(1), y.mean(1))
        for actual, pairs in [(a, common), (b, independent)]:
            cells = mix(actual, (m, n))
            np.testing.assert_allclose(cells, np.stack([w[i:i+2] @ pairs @ w[i:i+2].T for i in range(0, len(w), 2)]))
            u = E.interval(t, *LIMITS[0])
            joint = pairs * np.outer(u, u)
            scores = [results(t, joint/joint.sum(), *v)['log_later'] for v in LIMITS]
            np.testing.assert_allclose(compare(cells), scores, atol=.000051)
    np.testing.assert_allclose(compare(np.ones((16,2,2))), 0., atol=1.e-10)
    print("Validated cell areas, four combinations, marginalization and time bounds.", flush=True)


def locations(model, location):
    goals = model.S.targets()[model.ELEVATOR].copy()
    # Use float coordinates before placing the nominal compass points.
    goals = goals.astype(float)
    def point(miles, degrees):
        a = np.deg2rad(degrees)
        return miles * 1609.344 * np.array([np.sin(a), np.cos(a)])
    if location != 'figure':
        goals[1] = point(1.3, 22.5)
    if location == 'both':
        goals[0] = point(3.8, 337.5)
    return goals


def cases(model, name, location):
    key = 'weights' if name == 'weighted' else None
    goals = locations(model, location)
    all_goals = model.S.targets().astype(float)
    all_goals[model.ELEVATOR] = goals
    full = model.build(model.ALL, goals=all_goals, weights=key)
    g = model.LIBS[('glide', 'stall')]
    weights = {j: (model.WEIGHTS[key][m][0], 1.) for j, m in enumerate(model.ELEVATOR)} if key else None
    pair = model.Falls(model.R, g, goals, model.ALL, weights)
    # Reindexing 0 and 4 as 0 and 1 must leave the contribution unchanged.
    # With section weights the reduced instance returns the pure glide term.
    def separate(z):
        both = pair.by_time(z)
        return np.stack([pair.plain, both if key else 2*both-pair.plain])
    for z in np.random.default_rng(99).normal(size=(4, pair.dim)):
        test = separate(z)
        ref = full.by_time(z)[model.ELEVATOR]
        np.testing.assert_allclose(test.mean(0), ref, rtol=1.e-5, atol=1.e-22)
    return pair.dim, separate


def run(model, interval, name, power, location):
    dim, response = cases(model, name, location)
    w = split(model.S.TIMES, interval)
    blocks = []
    start = perf_counter()
    for seed in SEEDS:
        u = qmc.Sobol(dim, seed=seed, scramble=True).random_base2(power)
        total = None
        for z in ndtri(u):
            v = integrate(response(z), w)
            if total is None:
                total = list(v)
            else:
                for x, y in zip(total, v):
                    x += y
        grid, independent, single = [a/len(u) for a in total]
        assert np.isfinite(grid).all() and np.min(grid)>0
        blocks.append([grid, independent, single])
        print(name, seed, int(perf_counter()-start), 's',
              *[compare(mix(grid, p))[0].round(3) for p in ((.5, .5), (.1, .05))], flush=True)
    result = {}
    for k, label in enumerate(('common','independent','single')):
        a = np.stack([b[k] for b in blocks])
        # Keep every replicate for the main effects. Other trials can be
        # reconstructed from the average because mixture is linear.
        result[label] = (a if k==0 else a.mean(0)).tolist()
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    which = parser.add_mutually_exclusive_group(required=True)
    for k in ['baseline','adjusted','check']:
        which.add_argument('--'+k, action='store_true')
    parser.add_argument('--location', choices=['figure','outboard','both'], default='figure')
    parser.add_argument('--power', default=10, type=int)
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    if not args.check:
        _, path = workspace(args.adjusted)
        assert json.loads((path/'complete.json').read_text())['lead_s'] == lead(args.adjusted)
    check()
    if args.check:
        return
    import elevator_order as E
    E.model.begin()
    output = {'landmarks': LANDMARKS, 'limits': LIMITS, 'seeds': SEEDS,
              'points': 2**args.power, 'advance': lead(args.adjusted)}
    output.update(location=args.location, goals=locations(E.model, args.location).tolist())
    for name in E.SCENARIOS:
        output[name] = run(E.model, E.interval, name, args.power, args.location)
    path = args.out or OUT.with_name(OUT.stem + '-' + args.location + ('-adjusted' if args.adjusted else '-baseline') + '.json')
    path.write_text(json.dumps(output, separators=(',', ':'), allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
