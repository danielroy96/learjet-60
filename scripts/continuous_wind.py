"""Challenge the discrete wind comparisons with continuously varied inputs.

Local searches produce examples, not global optima. Calculations use no
observations of the shapes or motions of the actual flight control fragments.
"""

import numpy as np
from scipy.optimize import minimize

from glide_duration import TARGETS
from plate_glide import polar, TUMBLE
from turning_glide import SCALE
from wind_envelope import LIMITS, FLOORS


def max_mass(alpha):
    _, cd, _ = polar('li', alpha)
    return np.minimum(32, 300 * cd)


def source(x):
    phi, delay = 6 * x[0], 30 * x[1]
    alpha = np.array(x[2:4]) * 14
    sigma = 1 + np.array(x[4:6]) * (max_mass(alpha) - 1)
    duration = np.array(x[6:8]) * 180
    cl, cd, _ = polar('li', alpha)
    cases = np.zeros((2, 6))
    cases[:, 0], cases[:, 1], cases[:, 2] = sigma / TUMBLE, sigma / cd, cl / cd
    cases[:, 3], cases[:, 4], cases[:, 5] = phi, delay, duration
    return cases, alpha


def initial(row, floor_index, column):
    pair = row['results'][floor_index][column]
    a = np.array([p['angle'] or 0 for p in pair])
    m = np.array([p['sigma'] for p in pair])
    duration = np.array([min(p['cap'], max(p['fall']) - row['delay'] + 2) for p in pair])
    tilt = next((p['tilt'] for p in pair if p['tilt'] is not None), 0)
    residual = max(p['error'] for p in pair)
    return np.r_[
        tilt / 6,
        row['delay'] / 30,
        a / 14,
        (m - 1) / (max_mass(a) - 1),
        np.maximum(0, duration) / 180,
        residual / 1000,
    ]


def evaluate(solver, fields, state, x, scale):
    params, alpha = source(x)
    params[params[:, 2] <= 0, 5] = 0
    # For a two-row evaluation, use the same compiled solver on a single thread.
    z = np.full((len(fields), 2, 7), np.nan)
    z[:, :, 2] = -1
    for field, dest in zip(fields, z):
        solver.lib.turning_glide(
            field.ctypes.data, state.ctypes.data, params.ctypes.data, 2, scale, dest.ctypes.data
        )
    d = np.linalg.norm(z[:, :, :2] - TARGETS[None, :, :], axis=2)
    d[z[:, :, 2] < 0] = 100000
    h = np.where(params[None, :, 5] > 0, z[:, :, 6], 100.0)
    h[z[:, :, 2] < 0] = 0
    return d, h, params, alpha, z


def challenge(solver, air, state, x, cap, floor, iterations=32):
    bounds = [(-1, 1)] + [(0, 1)] * 5 + [(0, cap / 180)] * 2 + [(0, 100)]
    trace = []

    def constraints(v):
        d, h, *_ = evaluate(solver, air, state, v, SCALE)
        if np.min(h) >= floor and d.max() < 100000:
            trace.append((float(d.max()), v.copy()))
        return np.r_[v[-1] - d.ravel() / 1000, (h.ravel() - floor) / 20]

    # Use an epigraph variable for the largest of six horizontal misses.
    opt = minimize(
        lambda v: v[-1],
        x,
        method='SLSQP',
        bounds=bounds,
        constraints={'type': 'ineq', 'fun': constraints},
        options={'ftol': 1e-7, 'eps': 1e-5, 'maxiter': iterations},
    )
    constraints(opt.x)
    # Solvers can leave the feasible region. Score only integrations that
    # satisfy every constraint at the refined scale.
    selected = {}
    for _, v in sorted(trace, key=lambda a: a[0]):
        key = tuple(np.round(v[:8], 4))
        selected.setdefault(key, v)
        if len(selected) == 6:
            break
    best = None
    for v in selected.values():
        d, h, _, _, _ = evaluate(solver, air, state, v, SCALE / 8)
        if d.max() >= 100000 or h.min() < floor:
            continue
        if best is None or d.max() < best[0]:
            best = d.max(), v
    return best


def record(solver, air, state, v, floor):
    d, h, p, a, z = evaluate(solver, air, state, v, SCALE / 32)
    if d.max() >= 100000 or h.min() < floor:
        return None
    return dict(
        delay=p[0, 4],
        tilt=p[0, 3],
        pair=[
            dict(
                sigma=q[0] * TUMBLE,
                angle=a[i] if q[5] else None,
                duration=q[5],
                ratio=q[2] if q[5] else 0,
                fall=(z[:, i, 2] - state[0]).round(3).tolist(),
                lift=z[:, i, 3].round(3).tolist(),
                hMin=round(h[:, i].min(), 3) if q[5] else None,
                points=z[:, i, :2].round(3).tolist(),
                error=round(d[:, i].max(), 3),
            )
            for i, q in enumerate(p)
        ],
    )


def optimize(solver, air, state, rows, floor_index, column, seeds=3):
    cap, floor = LIMITS[column], FLOORS[floor_index]
    examples = []
    for row in sorted(rows, key=lambda r: max(p['error'] for p in r['results'][floor_index][column]))[
        :seeds
    ]:
        x = initial(row, floor_index, column)
        candidate = challenge(solver, air, state, x, cap, floor)
        if candidate is not None:
            example = record(solver, air, state, candidate[1], floor)
            if example is not None:
                examples.append(example)
    if examples:
        return min(examples, key=lambda e: max(p['error'] for p in e['pair']))
    return None
