"""Lift relative to instantaneous airflow. No target enters the solver."""

import ctypes as ct
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import hashlib
import json
import subprocess
import numpy as np

from fetch import path
from glide_duration import VOLUME, STARTS, TARGETS, BASE, fields
from local_air import releases
from plate_glide import configurations, TUMBLE, WAIT, polar


class Solver:
    def __init__(self, root):
        lib = Path(root) / 'turning-glide.so'
        subprocess.run(
            [
                'c++',
                '-std=c++17',
                '-O3',
                '-shared',
                '-fPIC',
                'scripts/turning_glide.cpp',
                '-o',
                str(lib),
            ],
            check=True,
        )
        self.lib = ct.CDLL(str(lib.resolve()))
        ptr = ct.c_void_p
        self.lib.turning_glide.argtypes = [ptr, ptr, ptr, ct.c_int, ct.c_double, ptr]
        self.lib.turning_glide.restype = None

    def run(self, start, params, scale=0.5, volume=VOLUME):
        state = np.ascontiguousarray(start, dtype=np.float64)
        params = np.ascontiguousarray(params, dtype=np.float64)
        assert state.shape == (7,) and params.shape == (len(params), 6)
        assert np.isfinite(params).all() and np.all(params[:, :2] > 0)
        assert np.all(params[:, [2, 4, 5]] >= 0)
        assert (
            volume.dtype == VOLUME.dtype
            and volume.flags.c_contiguous
            and volume.shape == VOLUME.shape
        )
        out = np.full((len(params), 7), np.nan)

        def batch(i):
            p, z = params[i : i + 128], out[i : i + 128]
            self.lib.turning_glide(
                volume.ctypes.data, state.ctypes.data, p.ctypes.data, len(p), scale, z.ctypes.data
            )

        with ThreadPoolExecutor(4) as pool:
            list(pool.map(batch, range(0, len(out), 128)))
        return out


def trials(model, tilts, duration, cap=32, max_beta=300):
    # Each loading and incidence defines both the drag and the lift.
    rows = configurations(model)
    rows = rows[(rows[:, 0] <= cap) & (rows[:, 3] <= max_beta) & (rows[:, 1] <= 14)]
    sigma, angle, ratio, beta = np.repeat(rows, len(tilts), axis=0).T
    params = np.column_stack(
        [
            sigma / TUMBLE,
            beta,
            ratio,
            np.tile(tilts, len(rows)),
            np.full(len(sigma), WAIT),
            np.full(len(sigma), duration),
        ]
    )
    return params, angle


TILTS = np.arange(-6.0, 6.01, 0.25)
DURATIONS = [0, 60, 120, 165, 240, 360, 4500]  # 4500 exceeds time remaining to 19Z
SCALE = 0.42


def helix(solver):
    """A constant-speed descending helix is exact in still air."""
    field = np.zeros_like(VOLUME)
    rho = 1.125
    field[..., 3] = rho
    g = 9.80665
    errors = []
    for b in [15.0, 90.0, 300.0]:
        for ratio in [0.45, 1.0, 2.0]:
            for tilt in [-6.0, -1.75, 0.0, 1.75, 6.0]:
                phi = np.deg2rad(tilt)
                theta = np.deg2rad(107.0)
                gamma = np.arctan2(1.0, ratio * np.cos(phi))
                speed = np.sqrt(2 * b * g * np.sin(gamma) / rho)
                h = speed * np.cos(gamma)
                w = g * np.tan(phi) / speed
                duration = 580 / (speed * np.sin(gamma))
                init = [
                    64000.0,
                    0.0,
                    0.0,
                    580.0,
                    h * np.sin(theta),
                    h * np.cos(theta),
                    -speed * np.sin(gamma),
                ]
                row = solver.run(init, [[b, b, ratio, tilt, 0.0, 4500.0]], 0.08, field)[0]
                mid = theta + w * duration / 2
                delta = h * duration * np.sinc(w * duration / (2 * np.pi))
                expected = [delta * np.sin(mid), delta * np.cos(mid), 64000.0 + duration]
                errors.append(np.abs(row[:3] - expected))
    err = np.max(errors, axis=0)
    assert max(err) < 0.003
    return dict(n=len(errors), maxError=err.tolist())


def distance(z):
    residual = np.linalg.norm(z[:, None, :2] - TARGETS[None, :, :], axis=-1)
    residual[z[:, 2] < 0] = np.inf
    return residual


def search(solver, field, start, label, scale=SCALE):
    # Same candidate aerodynamic states at the high point and during descent.
    # The two groups may have different loadings and incidence. Impose a
    # common tilt and independently shorten the two glide intervals.
    params, angle = trials('li', TILTS, 0)
    n = len(params) // len(TILTS)
    matrix = np.repeat(params[None, :, :], len(DURATIONS), axis=0)
    matrix[:, :, 5] = np.array(DURATIONS)[:, None]
    # Give the zero-lift control additional loadings across the full range.
    # In particular, the optimum between 1 and 2 would be easy to miss.
    base = np.unique(np.r_[params[:, 0], np.geomspace(1.0, 32.0, 121) / TUMBLE])
    assert len(base) <= n
    control = np.zeros((len(base), 6))
    control[:, :2] = base[:, None]
    back = np.repeat(np.resize(np.arange(len(base)), n), len(TILTS))
    matrix[0] = control[back]
    todo = np.vstack([control, matrix[1:].reshape(-1, 6)])
    key = hashlib.sha256(start.tobytes() + field.tobytes() + todo.tobytes() + str(scale).encode())
    for src in ['drift', 'glide_duration', 'turning_glide']:
        key.update(Path('scripts/' + src + '.cpp').read_bytes())
    cache = path('turning-' + label + '.npz')
    if cache.exists() and str(np.load(cache)['tag']) == key.hexdigest():
        raw = np.load(cache)['result']
    else:
        raw = solver.run(start, todo, scale, field)
        np.savez(cache, tag=key.hexdigest(), result=raw)
    z = np.concatenate([raw[back], raw[len(base) :]])
    candidates = matrix.reshape(-1, 6)
    d = distance(z)
    # Reintegrate the best candidate at each tilt and limit, plus neighbours
    # in residual space, before comparing the two group minima.
    cube = d.reshape(len(DURATIONS), n, len(TILTS), 2)
    top = np.argsort(cube, axis=1)[:, :4]
    a, b = top.shape[0], top.shape[2]
    rows = np.unique(
        (np.arange(a)[:, None, None, None] * n + top) * b + np.arange(b)[None, None, :, None]
    )
    refined = solver.run(start, candidates[rows], scale / 8, field)
    z[rows] = refined
    d[rows] = distance(refined)
    # The reported minima must all be from the refined subset.
    dd = np.full_like(d, np.inf)
    dd[rows] = d[rows]

    def report(duration, to_ground=False):
        offset = duration * n * b if to_ground else 0
        sub = dd[offset : (duration + 1) * n * b].reshape(-1, b, 2)
        pair = sub.min(axis=0)
        tilt_id = int(np.lexsort((abs(TILTS), pair.sum(axis=1), pair.max(axis=1)))[0])
        winners = sub[:, tilt_id].argmin(axis=0) * b + tilt_id + offset
        data = solver.run(start, candidates[winners], scale / 16, field)
        misses = np.diag(distance(data))
        assert np.max(np.abs(misses - pair[tilt_id])) < 1.0
        records = []
        for i, (row, result, miss) in enumerate(zip(winners, data, misses)):
            p = candidates[row]
            assert result[2] > 0
            item = dict(
                id=[1, 5][i],
                sigma=round(p[0] * TUMBLE, 5),
                ratio=p[2] if p[5] else 0.0,
                beta=round(p[0], 7),
                angle=round(angle[row % len(params)], 7) if p[5] else None,
                glideBeta=round(p[1], 6) if p[5] else None,
                tilt=p[3] if p[5] else None,
                duration=round(result[3], 3),
                fall=round(result[2] - start[0], 3),
                heightAtEnd=round(result[4], 1) if p[5] else None,
                hMin=round(result[6], 2) if p[5] else None,
                east=round(result[0], 2),
                north=round(result[1], 2),
                miss=round(miss, 2),
            )
            records.append(item)
        return dict(
            cap=None if DURATIONS[duration] == 4500 else DURATIONS[duration],
            pair=records,
            noTilt=pair[b // 2].round(1).tolist(),
            separate=pair.min(axis=0).round(1).tolist(),
        )

    cases = [report(i) for i in range(len(DURATIONS))]
    contact = report(len(DURATIONS) - 1, to_ground=True)
    print(
        label,
        len(raw),
        np.sum(raw[:, 2] < 0),
        [[float(q['miss']) for q in r['pair']] for r in cases + [contact]],
        flush=True,
    )
    return dict(
        rows=n,
        n=len(raw),
        invalid=int(np.sum(raw[:, 2] < 0)),
        refined=len(rows),
        controls=len(base),
        cases=cases,
        contactOnly=contact,
    )


def grid():
    with TemporaryDirectory() as folder:
        solver = Solver(folder)
        output = dict(helix=helix(solver), delay=WAIT, tilts=TILTS.tolist(), tests={})
        for wind, air in fields().items():
            for stage, start in zip(['high', 'later'], STARTS):
                label = f'{stage}-{wind}'
                output['tests'][label] = search(solver, air, start, label)
        return output


def sensitivity(solver, pair):
    """Freeze the two mass loadings and angles. Do not refit any quantity."""

    def settings(tilt, wait, offset=0.0):
        p = []
        for a in pair:
            cl, cd, _ = polar('li', a['angle'] + offset)
            p.append([a['sigma'] / TUMBLE, a['sigma'] / cd, cl / cd, tilt, wait, 4500.0])
        return p

    nominal = pair[0]['tilt']
    assert nominal == pair[1]['tilt']
    variants = [(t, WAIT, 0.0) for t in TILTS]
    variants += [(nominal, t, 0.0) for t in (10, 12, 14, 16, 18, 20)]
    variants += [(nominal, WAIT, d) for d in (-0.2, -0.1, 0.1, 0.2)]
    rows = [p for args in variants for p in settings(*args)]
    products = []
    for wind, air in fields().items():
        z = solver.run(STARTS[0], rows, SCALE / 16, air).reshape(-1, 2, 7)
        for (tilt, wait, offset), points in zip(variants, z):
            errors = np.diag(distance(points))
            products.append(
                dict(
                    wind=wind,
                    tilt=tilt,
                    wait=wait,
                    offset=offset,
                    miss=[float(round(m, 2)) if np.isfinite(m) else None for m in errors],
                )
            )
    return products


def playback(solver, pair, later):
    # Integrate the actual replay with adaptive DOP853, local winds and
    # density evaluated inside each step. Independently check both landings.
    from plate_replay import fly

    output = {}
    phi = pair[0]['tilt']
    for run, tilt in [('turnGlide', phi), ('turnZero', 0.0), ('turnPlus', phi + 0.25)]:
        results = []
        for i, p in enumerate(pair):
            cl, cd, cp = polar('li', p['angle'])
            settings = [[p['sigma'] / TUMBLE, p['sigma'] / cd, cl / cd, tilt, WAIT, 4500.0]]
            cpp = solver.run(STARTS[0], settings, SCALE / 16)[0]
            a, xy = fly(dict(p, tilt=tilt), False, 0.0, WAIT)
            a['miss'] = round(np.linalg.norm(xy - TARGETS[i]), 2)
            a['cpChord'] = round(0.5 - cp, 6)
            a['checkMetres'] = round(np.linalg.norm(xy - cpp[:2]), 5)
            assert a['checkMetres'] < 0.1 and abs(a['touch'] - cpp[2]) < 0.01
            if tilt == phi:
                assert abs(a['miss'] - p['miss']) < 0.1
            results.append(a)
            print(run, a['id'], a['miss'], 'm', a['checkMetres'], 'm difference')
        output[run] = results
    # In the matched later test only the outer group generates lift. Keep
    # the denser control grid's mass unrounded when repeating the calculation.
    results = []
    for i, p in enumerate(later):
        tilt = p['tilt'] or 0.0
        sigma = p['beta'] * TUMBLE
        cap = 60.0 if p['ratio'] else 0.0
        settings = [[p['beta'], p['glideBeta'] or p['beta'], p['ratio'], tilt, WAIT, cap]]
        cpp = solver.run(STARTS[1], settings, SCALE / 16)[0]
        a, xy = fly(dict(p, sigma=sigma), False, 0.0, WAIT, launch=STARTS[1], cap=cap)
        a['miss'] = round(np.linalg.norm(xy - TARGETS[i]), 2)
        a['checkMetres'] = round(np.linalg.norm(xy - cpp[:2]), 5)
        assert a['checkMetres'] < 0.1 and abs(a['touch'] - cpp[2]) < 0.01
        assert abs(a['miss'] - p['miss']) < 0.1
        print('turnLater', a['id'], a['miss'], a['checkMetres'], flush=True)
        results.append(a)
    output['turnLater'] = results
    return output


def time_scan(solver, data):
    """Vary the launch time with the same options at every sample.

    Include the first open position following the gap, both height peaks
    used in the study, and the matched later fit. Avoid extrapolation beyond
    the intact part of the altitude channel.
    """
    times = np.sort(np.r_[64093.34, 64094.95, 64096.99, 64149.5, 64100:64160.1:2.5])
    scan = []
    for state in releases(times):
        t = state[0]
        if t in STARTS[:, 0]:
            stage = 'high' if t == STARTS[0, 0] else 'later'
            grid_result = data['tests'][stage + '-analysis']
        else:
            grid_result = search(solver, VOLUME, state, 't%.2f' % t)
        entries = []
        for example in grid_result['cases']:
            pair = example['pair']
            entries.append(
                dict(
                    cap=example['cap'],
                    tilt=next((p['tilt'] for p in pair if p['tilt'] is not None), None),
                    miss=[p['miss'] for p in pair],
                    duration=[p['duration'] for p in pair],
                    noTilt=example['noTilt'],
                    separate=example['separate'],
                )
            )
        scan.append(dict(t=t, invalid=grid_result['invalid'], cases=entries))
    return scan


def vertical_check(solver):
    """Substitute the broadcast geometric rate at four real fixes.

    The earlier observation tests release while still climbing before the
    12.44 s gap. The other three straddle the chosen geometric high.
    """
    trace = json.loads((BASE / 'a9ab17.json').read_text())['trace']
    tests = []
    for t in [64080.90, 64093.34, 64094.95, 64096.99]:
        row = next(r for r in trace if r[0] == t)
        state = releases(np.array([t]))[0]
        vz = state[-1]
        assert row[6] == 0
        first = t == 64080.90
        reference = search(solver, VOLUME, state, 't64080.90') if first else None
        state[-1] = row[11] * 0.3048 / 60
        reported = search(solver, VOLUME, state, 'vz%.2f' % t)
        tests.append(
            dict(
                t=t,
                base=vz,
                fpm=row[11],
                miss=[[p['miss'] for p in c['pair']] for c in reported['cases']],
                reference=[[p['miss'] for p in c['pair']] for c in reference['cases']]
                if first
                else None,
                example=reported['contactOnly']['pair'] if first else None,
            )
        )
    return tests


def main():
    result = grid()
    fixed = result['tests']['high-analysis']['contactOnly']['pair']
    later = result['tests']['later-analysis']['cases'][1]['pair']
    with TemporaryDirectory() as folder:
        solver = Solver(folder)
        result.update(
            targets=TARGETS.tolist(),
            starts=STARTS.tolist(),
            tumbleCd=TUMBLE,
            sensitivity=sensitivity(solver, fixed),
            replays=playback(solver, fixed, later),
            scan=time_scan(solver, result),
            vertical=vertical_check(solver),
        )
    (BASE / 'turning-glide.json').write_text(
        json.dumps(result, separators=(',', ':'), allow_nan=False) + '\n'
    )


if __name__ == '__main__':
    main()
