"""Sensitivity of a shared release to drag limits and numerical spacing.

Run after local_air.py. See docs/control-surfaces.md for the shape comparison.
The beta limits are test inputs. No mass was measured in this study.
"""
import json
import numpy as np
from drift import beta, BASE, releases, times, targets, invoke
from local_air import BASE as public

HIGH = 64094.95
GROUPS = targets[[0, 4]]
LIMITS = [10, 30, 100, 300, 1000, 3000, 10000]


def ballistic(states):
    """Exact vacuum time of flight from z + w*t - g*t^2/2 = 0."""
    t, x, y, z, u, v, w = states.T
    tau = (w + np.sqrt(w**2 + 2*9.80665*z)) / 9.80665
    return np.column_stack([x + tau*u, y + tau*v, t + tau])


def sweep(ts, bs, references=False):
    states = releases(ts)
    ix = np.flatnonzero(ts == HIGH)[0]
    q = np.repeat(states, len(bs), axis=0)
    cases = np.empty((len(q), 7))
    cases[:, 0] = np.tile(bs, len(ts))
    cases[:, 1:] = BASE
    out = invoke(q, cases, .5).reshape(len(ts), len(bs), 3)
    assert np.isfinite(out).all()
    dist = np.linalg.norm(out[:, :, None, :2] - GROUPS, axis=-1)
    vac = ballistic(states)

    def point(i, j, k):
        x, y, land = vac[i] if j is None else out[i, j]
        target = GROUPS[k]
        return dict(t=float(ts[i]), beta=None if j is None else round(float(bs[j]), 3),
                    seconds=round(float(land - ts[i]), 2), x=round(x), y=round(y),
                    miss=round(float(np.hypot(x - target[0], y - target[1])), 1))

    def exact(j):
        d = np.linalg.norm(vac[:, None, :2] - GROUPS, axis=-1) if j is None else dist[:, j, :]
        return dict(crest=[point(ix, j, k) for k in range(2)],
                    best=[point(np.argmin(d[:, k]), j, k) for k in range(2)])

    def cap(limit):
        # The release time is common. Select beta independently for each
        # group, then minimize the larger of the two landing distances.
        d = dist[:, :np.searchsorted(bs, limit + 1e-6), :]
        worst = d.min(axis=1).max(axis=1)
        ind = np.argmin(d, axis=1)
        i = np.argmin(worst)
        both = ts[worst <= 500]
        return dict(maxBeta=limit,
                    crest=[point(ix, ind[ix, k], k) for k in range(2)],
                    shared=[point(i, ind[i, k], k) for k in range(2)],
                    sameBetaWorst=round(float(d.max(axis=2).min()), 1),
                    first=float(both[0]) if both.size else None,
                    last=float(both[-1]) if both.size else None)

    result = dict(testCount=len(q), timeCount=len(ts), betaCount=len(bs),
                  caps=[cap(v) for v in LIMITS])
    if references:
        result.update(series=[exact(j) for j in range(len(bs))], vacuum=exact(None))
    return result


if __name__ == '__main__':
    # Preserve the published comparison, including the two exact high fixes.
    ts = np.unique(np.r_[times, HIGH, 64096.99])
    bs = np.r_[beta, np.geomspace(300, 10000, 49)[1:]]
    result = sweep(ts, bs, references=True)

    # Divide the final 45 s into 0.05 s steps, quarter each logarithmic
    # interval in beta, and test the exact lower limits of 30 and 100.
    end = round(times[-1]*100)
    dense_ts = np.union1d(ts, np.arange(end - 4500, end + 1, 5) / 100)
    dense_bs = np.unique(np.r_[np.geomspace(1, 300, 305), 30, 100,
                               np.geomspace(300, 10000, 193)[1:]])
    assert np.array_equal(np.intersect1d(ts, dense_ts), ts)
    assert np.allclose(np.min(abs(bs[:, None] - dense_bs), axis=1), 0)
    result['fine'] = sweep(dense_ts, dense_bs)
    for grid in (result, result['fine']):
        print(grid['testCount'], 'trajectories')
        for c in grid['caps']:
            print(c['maxBeta'], 'later', [(p['t'], p['beta'], p['miss']) for p in c['shared']],
                  'thresholds', c['first'], c['last'])
    (public/'elevator-limits.json').write_text(json.dumps(result, separators=(',', ':'), allow_nan=False))

