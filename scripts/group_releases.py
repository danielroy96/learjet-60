"""Compare partitions of eight recovery groups on the existing forward landing grids.
Rebuild after export_drift.py and forecast_check.py. No path is steered to a target.
"""
from pathlib import Path
import hashlib
import json

import numpy as np

from drift import BASE, CHECKS, air, beta, invoke, launches, model, releases, single, source, targets, times
from fetch import path
from forecast_field import get_forecast

RADII = [250, 500, 1000]
BITS = 1 << np.arange(len(targets))


def partitions(n):
    """Put the last item into a new block, or each existing block in turn."""
    if n == 0:
        yield []
        return
    bit = 1 << (n - 1)
    for blocks in partitions(n - 1):
        yield [*blocks, bit]
        for i, block in enumerate(blocks):
            yield [*blocks[:i], block + bit, *blocks[i + 1:]]


def members(mask):
    return np.nonzero(BITS & mask)[0]


def set_cover(misses, radius):
    """Separate check using only the attainable target sets at each time."""
    masks = np.unique((misses.T <= radius) @ BITS)
    reached = {0}
    for k in range(1, 9):
        reached = {m | b for m in masks for b in reached}
        if 255 in reached:
            return k
    return None


def solve(landings, time_grid, groups, build_path=None):
    # Best beta may differ across sites, but weather and release time are
    # shared within a block. Store only the independent minimum at each time.
    assert np.isfinite(landings).all()
    costs, choices = [], []
    for hit in targets:
        delta = np.linalg.norm(landings[:, :, :2] - hit, axis=-1)
        costs.append(delta.min(axis=1))
        choices.append(delta.argmin(axis=1))
    costs = np.array(costs)
    # Minimise the *largest* miss over the subset, before partitioning it.
    errors = np.zeros((256, len(time_grid)))
    for mask in range(1, 256):
        errors[mask] = costs[members(mask)].max(axis=0)
    times_idx = errors.argmin(axis=1)
    worst = errors.min(axis=1)
    result = []
    for rows in groups:
        by_block = worst[rows]
        # Break exact ties lexicographically by the next-largest block miss.
        best = np.lexsort(np.sort(by_block, axis=1).T)[0]
        selected = rows[best]
        schedule = []
        for mask in sorted(selected, key=times_idx.__getitem__):
            t = times_idx[mask]
            ids = members(mask)
            schedule.append(dict(ids=(ids+1).tolist(), t=float(time_grid[t]),
                                 miss=round(float(worst[mask]), 3)))
            if build_path:
                for i in ids:
                    build_path(int(i), int(t), int(choices[i][t]), float(costs[i, t]))
        result.append(dict(miss=round(float(by_block[best].max()), 3), blocks=schedule,
                           fits=[int((by_block.max(axis=1) <= r).sum()) for r in RADII]))
    assert np.all(np.diff([r['miss'] for r in result]) <= 0)
    for n, radius in enumerate(RADII):
        assert set_cover(costs, radius) == next((k for k, c in enumerate(result, 1) if c['fits'][n]), None)
    return result


def fine_grid(field, volume):
    # The caller keeps all earlier times. Densify the last 45 seconds.
    new_times = np.arange(-900, 1) / 20 + times[-1]
    states = releases(new_times)
    assert np.allclose(states[::5], launches[-181:])
    new_beta = np.geomspace(1, 300, 305)
    assert np.allclose(new_beta[::4], beta)
    cache = path('dense-group-' + field + '.npz')
    key = hashlib.sha256(source.read_bytes()+states.tobytes()+new_beta.tobytes()+volume.data).hexdigest()
    if cache.exists():
        with np.load(cache) as previous:
            if previous['key'] == key:
                return previous['grid'], new_times
    q = np.repeat(states, len(new_beta), axis=0)
    conditions = np.zeros((len(q), 7))
    conditions[:, 0] = np.tile(new_beta, len(states))
    grid = invoke(q, conditions, volume=volume).reshape(len(states), len(new_beta), 3)
    np.savez(cache, grid=grid, key=key)
    return grid, new_times


def main():
    combinations = list(partitions(len(targets)))
    groups = [np.array([row for row in combinations if len(row) == n]) for n in range(1, 9)]
    counts = [len(p) for p in groups]
    assert counts == [1, 127, 966, 1701, 1050, 266, 28, 1]
    out = dict(partitions=counts, radii=RADII, models={}, dense={}, paths={})
    drift = json.loads(Path('public/data/drift.json').read_text())
    forecast = json.loads(Path('public/data/forecast-check.json').read_text())
    alternate = np.ascontiguousarray(get_forecast()[..., :4], dtype='<f4').ravel()
    for key, params in [*CHECKS.items(), ('forecast', BASE)]:
        name = 'forecast17' if key == 'forecast' else key
        volume = alternate if key == 'forecast' else air
        joint = forecast['joint'] if key == 'forecast' else drift['joint'][key]
        grid = model(name, params, volume=volume)
        paths = {}

        def trace(i, j, k, expected):
            # Multiple partitions often share a path. Store it once.
            tag = format(times[j], '.10g')
            if str(i+1) in paths.setdefault(tag, {}):
                return
            samples = single(launches[j], beta[k], params, precision=.35, volume=volume)
            miss = np.linalg.norm(samples[-1, 1:3] - targets[i])
            assert abs(miss-expected) < 1
            xyh = np.column_stack([np.round(samples[:, 0]-times[j], 3),
                                   np.round(samples[:, 1:4], 1)])
            paths[tag][str(i+1)] = dict(beta=round(float(beta[k]), 3), miss=round(float(miss), 1),
                                        touch=round(float(samples[-1, 0]), 3), edge=k in (0, len(beta)-1),
                                        path=xyh.tolist())

        primary = key in ('main', 'forecast')
        reports = solve(grid, times, groups, trace if primary else None)
        assert round(reports[0]['miss']) == joint['all']['minimax']
        out['models'][key] = reports
        print(key, [round(r['miss']) for r in reports], flush=True)
        if primary:
            assert all(len(set(b['t'] for b in row['blocks'])) == k for k, row in enumerate(reports, 1))
            out['paths'][key] = paths
            dense, time_grid = fine_grid(key, volume)
            assert np.allclose(dense[::5, ::4], grid[-181:])
            # Keep the original early times and 77 drag choices. Duplicating
            # columns just pads out the array for the 305-choice late grid.
            early = grid[:-181, np.arange(305) % len(beta)]
            results = solve(np.vstack([early, dense]), np.r_[times[:-181], time_grid], groups)
            out['dense'][key] = results
            assert all(a['miss'] <= b['miss'] for a, b in zip(results, reports))
            print('denser grid', [r['miss'] for r in results], [r['fits'] for r in results[:4]], flush=True)
    file = Path('public/data/group-releases.json')
    file.write_text(json.dumps(out, separators=(',', ':'), allow_nan=False))
    print(file, file.stat().st_size)


if __name__ == '__main__':
    main()
