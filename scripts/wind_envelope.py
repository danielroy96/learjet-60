"""Fit the same two hypothetical fragments through three alternative winds.

The aircraft positions, times and winds are inputs. Recovery markers enter
only after integration. See docs/wind-envelope.md for limits and interpretation.
"""

import hashlib
import json
from pathlib import Path
from time import perf_counter

import numpy as np

from fetch import path
from glide_duration import fields, BASE, TARGETS
from local_air import releases
from turning_glide import trials, TILTS, TUMBLE, SCALE

# Nominal ATC times use the archive clock here. They are not synchronized.
CLOCKS = [
    ('high', 64094.95),
    ('later', 64149.50),
    ('climb', 64080.90),
    ('mayday', 64109.0),
    ('overspeed', 64119.0),
    ('bank', 64143.0),
    ('last', 64162.0),
]
DELAYS = (0, 1, 3, 5, 10, 15, 30)
LIMITS = (0, 5, 15, 30, 60, 90, 120, 165, 240, 360, 4500)
FLOORS = (0.25, 10.0)
WINDS = ('analysis', 'radar', 'forecast')


def launch(t):
    state = releases(np.array([t]))[0]
    if t == 64080.90:
        # Last climb fix before the gap. Do not interpolate through it.
        row = next(r for r in json.loads((BASE / 'a9ab17.json').read_text())['trace'] if r[0] == t)
        assert row[6] == 0 and row[11] == 1344
        state[-1] = row[11] * 0.3048 / 60
    return state


def grid(delay):
    p, inc = trials('li', TILTS, 0)
    n = len(p) // len(TILTS)
    base = np.unique(np.r_[p[:, 0], np.geomspace(1.0, 32.0, 121) / TUMBLE])
    control = np.zeros((len(base), 6))
    control[:, :2] = base[:, None]
    fly = np.tile(p, (len(LIMITS) - 1, 1))
    fly[:, 4] = delay
    fly[:, 5] = np.repeat(LIMITS[1:], len(p))
    assert n == 484 and len(base) == 161
    return np.vstack([control, fly]), inc, len(base)


def air_fields():
    wx = fields()
    return [wx[key] for key in WINDS]


def screen(solver, air, state, params, name, scale=SCALE):
    key = hashlib.sha256(state.tobytes() + params.tobytes() + str(scale).encode())
    for field in air:
        key.update(field.tobytes())
    for src in ['drift', 'glide_duration', 'turning_glide']:
        key.update(Path('scripts/' + src + '.cpp').read_bytes())
    file = path('envelope-' + name + '.npz')
    if file.exists():
        with np.load(file) as saved:
            if str(saved['tag']) == key.hexdigest():
                return saved['result']
    z = np.stack([solver.run(state, params, scale, field) for field in air])
    np.savez(file, tag=key.hexdigest(), result=z)
    return z


def errors(z, params, floor):
    """Worst horizontal residual over all winds for each piece and candidate."""
    difference = z[:, :, None, :2] - TARGETS[None, None, :, :]
    d = np.linalg.norm(difference, axis=-1).max(axis=0)
    bad = (z[:, :, 2] < 0).any(axis=0)
    bad |= (params[:, 5] > 0) & (z[:, :, 6].min(axis=0) < floor)
    d[bad] = np.inf
    return d


def shortlist(err, k):
    # Keep k best choices per tilt, duration and group. The same nonlifting
    # controls are available at each tilt. Invalid candidates never qualify.
    nc, nt = 161, len(TILTS)
    a = np.argsort(err[:nc], axis=0)[:k].ravel()
    d = err[nc:].reshape(len(LIMITS) - 1, -1, nt, 2)
    idx = np.argsort(d, axis=1)[:, :k]
    layer = np.arange(len(LIMITS) - 1)[:, None, None, None] * d.shape[1]
    b = nc + (layer + idx) * nt + np.arange(nt)[None, None, :, None]
    keep = np.unique(np.r_[a, b.ravel()])
    return keep[np.isfinite(err[keep, 0])]


def winners(err):
    """One shared tilt. Either group can select any shorter duration, including zero."""
    nc, nt = 161, len(TILTS)
    cols = np.arange(2)
    indices = np.tile(err[:nc].argmin(axis=0), (nt, 1))
    assert np.isfinite(err[indices, cols]).all()
    results = []
    for layer, cap in enumerate(LIMITS):
        if cap:
            step = (len(err) - nc) // (len(LIMITS) - 1)
            off = nc + (layer - 1) * step
            d = err[off : off + step].reshape(-1, nt, 2)
            candidate = off + d.argmin(axis=0) * nt + np.arange(nt)[:, None]
            indices = np.where(err[candidate, cols] < err[indices, cols], candidate, indices)
        score = err[indices, cols]
        best = np.lexsort((np.abs(TILTS), score.sum(axis=1), score.max(axis=1)))[0]
        results.append(indices[best].copy())
    return np.array(results)


def summarize(solver, air, state, delay, data):
    params, inc, nc = grid(delay)
    check = [int(np.sum(data[i, :, 2] < 0)) for i in range(len(air))]
    shortlist_ids = np.unique(
        np.concatenate([shortlist(errors(data, params, floor), 4) for floor in FLOORS])
    )

    # Re-run in all three fields. Step scales shrink by factors of four
    # and sixteen. Retain all candidates that won at either speed floor.
    def refine(indices, scale):
        data[:, indices] = np.stack([solver.run(state, params[indices], scale, a) for a in air])

    refine(shortlist_ids, SCALE / 4)
    fine = [np.full((len(params), 2), np.inf) for _ in FLOORS]
    for d, floor in zip(fine, FLOORS):
        d[shortlist_ids] = errors(data[:, shortlist_ids], params[shortlist_ids], floor)
    chosen = np.unique(np.concatenate([winners(d).ravel() for d in fine]))
    before = data[:, chosen, :2].copy()
    refine(chosen, SCALE / 16)
    difference = np.linalg.norm(before - data[:, chosen, :2], axis=-1)
    result = []
    for d, floor in zip(fine, FLOORS):
        rows = winners(d)
        # If the horizontal speed threshold or endpoint changed sides during
        # refinement, reselect and check any replacement at the final scale.
        for _ in range(8):
            ids = np.unique(rows)
            pending = np.setdiff1d(ids, chosen)
            if len(pending):
                refine(pending, SCALE / 16)
                chosen = np.union1d(chosen, pending)
            d[ids] = errors(data[:, ids], params[ids], floor)
            new = winners(d)
            if np.array_equal(new, rows):
                break
            rows = new
        else:
            raise RuntimeError('Refined candidates did not stabilize')
        assert np.all(np.diff(d[rows, np.arange(2)].max(axis=1)) <= 0)
        cases = []
        for ids in rows:
            pair = []
            for group, i in enumerate(ids):
                p = params[i]
                alpha = inc[(i - nc) % len(inc)] if p[5] else None
                z = data[:, i]
                assert np.all(z[:, 2] > 0) and (not p[5] or z[:, 6].min() >= floor)
                pair.append(
                    dict(
                        sigma=float(p[0] * TUMBLE),
                        angle=alpha,
                        tilt=p[3] if p[5] else None,
                        cap=int(p[5]),
                        hMin=round(z[:, 6].min(), 3) if p[5] else None,
                        points=z[:, :2].round(2).tolist(),
                        fall=(z[:, 2] - state[0]).round(3).tolist(),
                        error=round(d[i, group], 3),
                    )
                )
            cases.append(pair)
        result.append(cases)
    return dict(
        delay=delay,
        excluded=check,
        refined=len(shortlist_ids),
        final=len(chosen),
        difference=float(np.max(difference)),
        results=result,
    )


def release_search(solver, air, name, t):
    state = launch(t)
    rows = []
    for delay in DELAYS:
        label = name + '-' + str(delay)
        params, _, _ = grid(delay)
        start = perf_counter()
        z = screen(solver, air, state, params, label)
        row = summarize(solver, air, state, delay, z)
        print(
            label,
            row['refined'],
            row['final'],
            'check',
            '%.4g' % row['difference'],
            [[int(round(max(p['error'] for p in pair))) for pair in f] for f in row['results']],
            round(perf_counter() - start, 2),
            flush=True,
        )
        rows.append(row)
    return dict(name=name, t=t, states=rows)
