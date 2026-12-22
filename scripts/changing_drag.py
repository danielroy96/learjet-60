"""Elevator drag sensitivity. See docs/changing-drag.md before using the results.
The forward solver receives no recovery positions. β can change once with
no impulse. The accompanying analytic bound allows arbitrary variation.
Run at project root after local_air.py. No existing shared library is touched.
"""

from concurrent.futures import ThreadPoolExecutor
from ctypes import CDLL, c_double, c_int, c_void_p
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter
import hashlib
import json
import subprocess

import numpy as np

from fetch import path
from local_air import BASE, releases

CREST = 64094.95
MARKS = [CREST, 64096.99, 64109., 64119., 64132., 64140., 64149.5]
TIMES = np.unique(np.r_[MARKS, np.arange(64095., 64173.), np.arange(64136., 64160., .25), 64172.75])
# These are exact integration stops in drift.cpp when recording a trajectory.
DELAYS = np.array([.05, .2, .5, 1, 2, 3, 5, 8, 10, 15, 21, 30, 45, 60, 90, 120,
                   160, 240, 320, 480, 640, 960, 1200, 1600], dtype=float)
BETAS = np.r_[np.geomspace(1, 300, 77), np.geomspace(300, 10000, 49)[1:]]
CAPS = [100, 300, 10000]
MODES = ['constant', 'lowerDrag', 'higherDrag', 'either']
STEP = .65
IDS = [1, 5]
TARGETS = np.array([[p['eastM'], p['northM']] for p in
                    json.loads((BASE/'recovery-check.json').read_text())['groups'] if p['id'] in IDS])
AIR = np.fromfile(path('atmosphere'), dtype='<f4')
assert AIR.size == 3*44*36*141*4
SOURCE = Path('scripts/drift.cpp')


class Integrator:
    """Run the existing integrator through a separate transient shared object."""
    def __init__(self, directory):
        so = Path(directory)/'changing-drag.so'
        # This translation unit includes the unchanged drift.cpp.
        subprocess.run(['c++', '-std=c++17', '-shared', '-fPIC', '-O3',
                        'scripts/changing_drag_mach.cpp', '-o', str(so)], check=True)
        self.native = CDLL(str(so.resolve()))
        ptr = c_void_p
        self.native.trace.argtypes = [ptr, ptr, ptr, c_double, ptr, c_int, c_int]
        self.native.trace.restype = c_int
        self.native.sweep.argtypes = [ptr, ptr, ptr, c_int, c_double, ptr, c_int]
        self.native.sweep.restype = None
        self.native.relative_vectors.argtypes = [ptr, ptr, c_int, ptr]
        self.native.relative_vectors.restype = c_int

    def trace(self, q, beta, precision):
        q = np.ascontiguousarray(q, dtype='float64')
        args = np.array([beta, 0, 0, 0, 0, 0, 0], dtype='float64')
        points = np.empty((2048, 7))
        count = self.native.trace(AIR.ctypes.data, q.ctypes.data, args.ctypes.data,
                                  precision, points.ctypes.data, len(points), 0)
        assert 1 < count < len(points) and points[count-1, 3] == 0
        return points[:count]

    def sweep(self, states, betas, precision):
        states = np.ascontiguousarray(states, dtype='float64')
        args = np.zeros((len(betas), 7))
        args[:, 0] = betas
        out = np.empty((len(states), 3))
        assert states.shape == args.shape
        self.native.sweep(AIR.ctypes.data, states.ctypes.data, args.ctypes.data,
                          len(states), precision, out.ctypes.data, 0)
        assert np.isfinite(out).all()
        return out

    def trial(self, launch):
        # The position, velocity and absolute time at a switch are copied exactly.
        states = [launch]
        first = [0.]
        for b in BETAS:
            flight = self.trace(launch, b, STEP)
            elapsed = flight[:, 0] - launch[0]
            available = DELAYS[DELAYS < elapsed[-1]-1e-7]
            loc = np.searchsorted(elapsed, available-1e-7)
            assert np.allclose(elapsed[loc], available, atol=1e-7, rtol=0)
            states.extend(flight[loc])
            first.extend([b] * len(loc))
        # Each constant case is run once. At later switches, allow every
        # distinct final β, excluding identical values (repeated constants).
        pos, col = np.nonzero(np.array(first)[:, None] != BETAS[None, :])
        starts = np.array(states)[pos]
        after = BETAS[col]
        before = np.where(pos == 0, after, np.array(first)[pos])
        end = self.sweep(starts, after, STEP)
        distance = np.linalg.norm(end[:, None, :2] - TARGETS, axis=2)
        modes = dict(constant=before == after, lowerDrag=before <= after,
                     higherDrag=before >= after, either=before > 0)
        selections = []
        for cap in CAPS:
            ok = (before <= cap) & (after <= cap)
            for mode in MODES:
                score = np.where((ok & modes[mode])[:, None], distance, np.inf)
                winners = np.argmin(score, axis=0)
                pair = np.array([[before[j], after[j], starts[j, 0]-launch[0],
                                  distance[j, k], *end[j]] for k, j in enumerate(winners)])
                selections.append(pair)
        return len(end), np.stack(selections)

    def check(self, launch, winner):
        b1, b2, delay = winner[:3]
        state = launch
        if delay:
            flight = self.trace(launch, b1, STEP/2)
            i = np.argmin(abs(flight[:, 0] - launch[0] - delay))
            state = flight[i]
            assert abs(state[0]-launch[0]-delay) < 1e-7
        end = self.sweep([state], [b2], STEP/2)[0]
        return np.hypot(*(end[:2]-winner[4:6]))

    def trajectory(self, release, fit, cap, group, grid):
        # Reconstruct the precise grid values from rounded presentation
        # fields. Integrate the second segment from the exact switch state.
        launch = releases(np.array([release]))[0]
        start_beta, end_beta = [grid[np.argmin(abs(grid-fit[k]))] for k in ('before', 'after')]
        assert abs(fit['before']-start_beta) < 1e-5 and abs(fit['after']-end_beta) < 1e-5
        dt = fit['delay']

        def path_at(precision):
            path0 = self.trace(launch, start_beta, precision)
            if dt is None:
                assert start_beta == end_beta
                return path0
            i = np.argmin(abs(path0[:, 0]-release-dt))
            assert 0 < i < len(path0)-1 and abs(path0[i, 0]-release-dt) < 1e-7
            path1 = self.trace(path0[i], end_beta, precision)
            assert np.array_equal(path0[i], path1[0])
            return np.concatenate([path0[:i], path1])

        original = path_at(STEP/2)
        actual = path_at(STEP/4)
        delta = np.linalg.norm(original[-1, 1:3]-actual[-1, 1:3])
        end = actual[-1]
        miss = np.linalg.norm(end[1:3]-TARGETS[group])
        assert abs(miss-fit['miss']) < 1 and delta < .5
        compact = np.column_stack([np.round(actual[:, 0]-release, 3), np.round(actual[:, 1:4], 1)])
        relative = np.empty((len(actual), 3))
        assert actual.flags.c_contiguous
        ok = self.native.relative_vectors(AIR.ctypes.data, actual.ctypes.data,
                                          len(actual), relative.ctypes.data)
        assert ok and np.allclose(np.linalg.norm(relative, axis=1), 1., atol=1e-12, rtol=0.)
        assert np.all(np.diff(compact[:, 0]) > 0)
        assert compact[-1, 3] == 0
        upper = grid[grid <= cap].max()
        edge = bool(min(start_beta, end_beta) == grid.min() or max(start_beta, end_beta) == upper)
        return dict(id=IDS[group], release=release, beta=round(float(start_beta), 5),
                    betaAfter=round(float(end_beta), 5), switchDelay=dt,
                    miss=round(float(miss), 1), touch=round(float(end[0]), 3),
                    relative=np.round(relative, 5).tolist(),
                    path=compact.tolist(), edge=edge, timeEdge=False, windows=[], forced=True,
                    stepChangeM=round(float(delta), 5))


def scan(runner, launches):
    # Store only numbers needed to recheck the selected solutions, not the
    # tens of millions of unselected landing points.
    tag = hashlib.sha256(SOURCE.read_bytes()+AIR.tobytes()+launches.tobytes()+
                         DELAYS.tobytes()+BETAS.tobytes()+TARGETS.tobytes()+
                         repr((CAPS, MODES, STEP, 'matrix-v1')).encode()).hexdigest()
    cache = path('changing-drag-scan.npz')
    if cache.exists():
        old = np.load(cache)
        if str(old['tag']) == tag:
            return int(old['trials']), old['selected']
    start = perf_counter()
    trials = 0
    results = []
    with ThreadPoolExecutor(2) as pool:
        for j, (n, selected) in enumerate(pool.map(runner.trial, launches), 1):
            trials += n
            results.append(selected)
            if j % 10 == 1 or j == len(launches):
                print(j, '/', len(launches), 'trials', trials, 'seconds', round(perf_counter()-start, 1), flush=True)
    selected = np.stack(results)
    np.savez(cache, tag=tag, trials=trials, selected=selected)
    return trials, selected


# Broadside CD on face area divided by tumbling CD on (4/π²) of face
# area in the thin-sheet limit. See docs/control-surfaces.md for the sources.
RATIOS = {'plate': 1.28/(.75*4/np.pi**2), 'thinPlate': 1.28/(.95*4/np.pi**2)}


def plate_grid(ratio):
    # Preserve the upper 300 boundary. Also include the exact case whose
    # broadside value is 1. The two beta values are linked by one ratio.
    high = np.r_[ratio, BETAS[(BETAS > ratio) & (BETAS <= 300)]]
    return high/ratio, high


def plate_scan(runner, launches):
    tag = hashlib.sha256(SOURCE.read_bytes()+AIR.tobytes()+launches.tobytes()+
                         DELAYS.tobytes()+BETAS.tobytes()+TARGETS.tobytes()+
                         repr((RATIOS, STEP, 'plates-v2')).encode()).hexdigest()
    cache = path('changing-drag-plates-v2.npz')
    if cache.exists():
        old = np.load(cache)
        if str(old['tag']) == tag:
            return int(old['trials']), old['selected']
    start = perf_counter()
    trials = 0
    results = []
    for i, launch in enumerate(launches, 1):
        winners = []
        for ratio in RATIOS.values():
            low, high = plate_grid(ratio)
            before, after, states = [], [], []
            for b1, b2 in zip(np.r_[low, high], np.r_[high, low]):
                flight = runner.trace(launch, b1, STEP)
                elapsed = flight[:, 0]-launch[0]
                available = DELAYS[DELAYS < elapsed[-1]-1e-7]
                indices = np.searchsorted(elapsed, available-1e-7)
                assert np.allclose(elapsed[indices], available, atol=1e-7, rtol=0)
                states.extend(flight[indices])
                before.extend([b1]*len(indices))
                after.extend([b2]*len(indices))
            states, before, after = map(np.asarray, [states, before, after])
            end = runner.sweep(states, after, STEP)
            trials += len(end)
            distance = np.linalg.norm(end[:, None, :2] - TARGETS, axis=2)
            elapsed = np.round(states[:, 0]-launch[0], 3)

            def choose(allowed):
                score = np.where(allowed[:, None], distance, np.inf)
                indices = np.argmin(score, axis=0)
                assert allowed[indices].all()
                return np.array([[before[j], after[j], elapsed[j],
                                  distance[j, k], *end[j]] for k, j in enumerate(indices)])

            for allowed in (before < after, before > after, before > 0):
                winners.append(choose(allowed))
            for allowed in (before < after, before > after):
                # Restrict exactly the same integrations to a common delay,
                # then separately to two early changes in the first 15 s.
                fixed = [choose(allowed & (elapsed == t)) for t in np.unique(elapsed[allowed])]
                winners.append(min(fixed, key=lambda pair: pair[:, 3].max()))
                winners.append(choose(allowed & (elapsed <= 15)))
        results.append(winners)
        if i % 50 == 1 or i == len(launches):
            print('plate trial', i, 'of', len(launches), 'count', trials,
                  'seconds', round(perf_counter()-start, 1), flush=True)
    selected = np.stack(results)
    np.savez(cache, tag=tag, trials=trials, selected=selected)
    return trials, selected


def summarize(runner, launches, selected, specs):
    # Reintegrate each unique selected solution at every time, including
    # solutions close to the 500 m screen, with a halved integration step.
    change = []
    for state, runs in zip(launches, selected):
        unique = np.unique(runs.reshape((-1, 7)), axis=0)
        change.extend(runner.check(state, row) for row in unique)
    print('checked', len(change), 'maximum numerical movement', max(change), flush=True)
    results = []
    for j, spec in enumerate(specs):
        pair = selected[:, j, :, :]
        worst = pair[:, :, 3].max(axis=1)
        good = np.flatnonzero(worst <= 500)
        within = [[float(TIMES[v[0]]), float(TIMES[v[-1]])]
                  for v in np.split(good, np.flatnonzero(np.diff(good) > 1)+1) if len(v)]

        def detail(i):
            group = []
            for k, (b1, b2, delay, miss, x, y, touch) in enumerate(pair[i]):
                group.append(dict(id=IDS[k], before=round(b1, 5), after=round(b2, 5),
                                  delay=round(delay, 2) if delay > 0 else None,
                                  miss=round(miss, 2), east=round(x, 2), north=round(y, 2),
                                  fall=round(touch-TIMES[i], 3)))
            return dict(time=float(TIMES[i]), group=group, worst=round(worst[i], 2))
        best = detail(worst.argmin())
        examples = [detail(np.where(TIMES == t)[0][0]) for t in MARKS]
        results.append(dict(**spec, within=within, best=best, examples=examples,
                            worst=np.round(worst, 2).tolist()))
        print(spec, within, 'best', best['time'], best['worst'], 'crest',
              [q['miss'] for q in examples[0]['group']], flush=True)
    return results, len(change), round(max(change), 4)


def plates_report(runner, launches):
    count, selected = plate_scan(runner, launches)
    specs = []
    for shape, ratio in RATIOS.items():
        base = dict(cap=300, shape=shape, ratio=round(ratio, 8))
        specs.extend(dict(**base, mode=mode) for mode in MODES[1:])
        specs.extend(dict(**base, mode=mode, timing=timing)
                     for mode in MODES[1:3] for timing in ('sameDelay', 'first15'))
    rows, checks, delta = summarize(runner, launches, selected, specs)
    results = [q for q in rows if 'timing' not in q]
    restrictions = [q for q in rows if 'timing' in q]
    # For the animation require a common direction of drag change, and
    # a common area ratio. Delays and absolute beta remain independent.
    row = min((q for q in results if q['mode'] != 'either'), key=lambda q: q['best']['worst'])
    best = row['best']
    grid = np.concatenate(plate_grid(RATIOS[row['shape']]))
    trial = [runner.trajectory(best['time'], fit, row['cap'], k, grid)
             for k, fit in enumerate(best['group'])]
    assert all(path['switchDelay'] is not None for path in trial)
    spec = {k: row[k] for k in ['shape', 'ratio', 'mode', 'cap']}
    return dict(plateTrials=count, plateChecks=checks, plateStepChangeM=delta, plates=results,
                timing=restrictions,
                trial=trial, trialCap=row['cap'],
                trialSpec=dict(**spec, minimum=1, time=best['time'], changed=IDS))


def report(runner):
    launches = releases(TIMES)
    count, selected = scan(runner, launches)
    specs = [dict(cap=b, mode=m) for b in CAPS for m in MODES]
    results, checks, delta = summarize(runner, launches, selected, specs)
    return dict(times=TIMES.tolist(), delays=DELAYS.tolist(), betas=np.round(BETAS, 6).tolist(),
                trials=count, checks=checks, stepChangeM=delta, cases=results,
                **plates_report(runner, launches))


def mach_report(runner):
    """Compare two published generic plate laws and a matched constant control.
    Each uses the 77 values of beta at low Mach from the original 1–300 grid.
    """
    native = runner.native
    native.mach_sweep.argtypes = [c_void_p]*4+[c_int, c_int, c_double, c_void_p]
    native.mach_sweep.restype = c_int
    field = np.load(path('fields.npy'))
    assert np.array_equal(field[..., :4].ravel(), AIR)
    # Use the first channel of a second field for local temperature.
    kelvin = np.zeros((*field.shape[:-1], 4), dtype='<f4')
    kelvin[..., 0] = field[..., 4]
    beta = BETAS[BETAS <= 300]
    starts = np.repeat(releases(TIMES), len(beta), axis=0)
    values = np.tile(beta, len(TIMES))

    def endpoints(law, states, coefficients, scale):
        assert states.flags.c_contiguous and states.dtype == np.float64
        assert coefficients.flags.c_contiguous and coefficients.dtype == np.float64
        assert states.shape == (len(coefficients), 7)
        out = np.empty((len(states), 4))
        ok = native.mach_sweep(AIR.ctypes.data, kelvin.ctypes.data, states.ctypes.data,
                               coefficients.ctypes.data, len(states), law, scale, out.ctypes.data)
        assert ok and np.isfinite(out).all() and out[:, 3].max() <= 1.4
        return out

    models = []
    for law, name in enumerate(['constant', 'plate', 'thinPlate']):
        raw = endpoints(law, starts, values, .5)
        if law == 0:
            fixed = raw
        shift = np.linalg.norm(raw[:, :2]-fixed[:, :2], axis=1)
        dist = np.linalg.norm(raw[:, None, :2]-TARGETS, axis=2)
        indices = dist.reshape((len(TIMES), len(beta), 2)).argmin(axis=1)
        indices += np.arange(len(TIMES))[:, None]*len(beta)
        selected = np.unique(indices.ravel())
        check = endpoints(law, starts[selected], values[selected], .25)
        change = np.linalg.norm(raw[selected, :2]-check[:, :2], axis=1)
        misses = dist[indices, np.arange(2)]
        worst = misses.max(axis=1)
        good = np.flatnonzero(worst <= 500)
        within = [[float(TIMES[v[0]]), float(TIMES[v[-1]])]
                  for v in np.split(good, np.flatnonzero(np.diff(good) > 1)+1) if len(v)]

        def detail(i):
            group = [dict(id=IDS[k], beta=round(values[j], 5), miss=round(misses[i, k], 2),
                          east=round(raw[j, 0], 2), north=round(raw[j, 1], 2),
                          fall=round(raw[j, 2]-TIMES[i], 3), peakMach=round(raw[j, 3], 5))
                     for k, j in enumerate(indices[i])]
            return dict(time=float(TIMES[i]), group=group, worst=round(worst[i], 2))

        best = detail(worst.argmin())
        examples = [detail(np.where(TIMES == t)[0][0]) for t in MARKS]
        models.append(dict(law=name, within=within, best=best, examples=examples,
                           worst=np.round(worst, 2).tolist(),
                           maxShiftFromFixedM=round(float(shift.max()), 3),
                           peakMach=round(float(raw[:, 3].max()), 5), checks=len(selected),
                           stepChangeM=round(float(change.max()), 4)))
        print(name, within, 'best', best['time'], best['worst'], 'crest',
              [q['miss'] for q in examples[0]['group']], 'shift', shift.max(),
              'peak M', raw[:, 3].max(), 'refinement', change.max(), flush=True)
    return dict(trials=len(starts)*len(models), cap=300, models=models)


def pressure_ramp(runner, numeric):
    """At the chosen release only, let the initial exposure to drag vary.
    Keep the original beta changes at their absolute times. This synthetic
    linear ramp is a sensitivity check. There is no measured wake profile.
    """
    from scipy.integrate import solve_ivp
    from scipy.interpolate import RegularGridInterpolator
    from local_air import EAST, NORTH, HEIGHT, HOURS

    spec = numeric['trialSpec']
    fits = numeric['trial']
    release = spec['time']
    launch = releases(np.array([release]))[0]
    grid = np.concatenate(plate_grid(RATIOS[spec['shape']]))
    field = RegularGridInterpolator((np.asarray(HOURS)*3600, NORTH, EAST, HEIGHT),
                                    AIR.reshape(3, 36, 44, 141, 4))
    weather = field(launch[[0, 2, 1, 3]])[0]
    speed = np.linalg.norm(launch[4:7]-weather[:3])
    pressure = .5*weather[3]*speed**2
    horizon = 8.
    assert min(q['switchDelay'] for q in fits) > 0

    def solve(index, duration, refinement):
        fit = fits[index]
        b1, b2 = [grid[np.argmin(abs(grid-fit[k]))] for k in ('beta', 'betaAfter')]
        switch = fit['switchDelay']
        times = sorted({0., duration, min(horizon, switch), horizon})
        state = launch[1:].copy()
        peak, peak_time = 0., 0.
        for left, right in zip(times, times[1:]):
            beta = b1 if left < switch else b2

            def rhs(t, y):
                air = field([release+t, y[1], y[0], y[2]])[0]
                rel = y[3:]-air[:3]
                fraction = min(1., t/duration) if duration else 1.
                rate = fraction*air[3]*np.linalg.norm(rel)/(2*beta)
                return np.r_[y[3:], [0., 0., -9.80665]-rate*rel]

            # The solver restarts at each discontinuity in drag or slope.
            tolerance = 1.e-8/refinement**2
            solution = solve_ivp(rhs, (left, right), state, method='DOP853', dense_output=True,
                                 rtol=tolerance, atol=tolerance*.1, max_step=.25/refinement)
            assert solution.success
            state = solution.y[:, -1]
            # Resolve rapid changes in the first two seconds. Also sample
            # both sides of a switch by including each segment endpoint.
            stamps = np.unique(np.r_[left, np.arange(left, min(2., right), .0002/refinement),
                                     np.arange(max(left, 2.), right, .01/refinement), right])
            y = solution.sol(stamps).T
            air = field(np.column_stack([stamps+release, y[:, [1, 0, 2]]]))
            speed2 = ((y[:, 3:]-air[:, :3])**2).sum(axis=1)
            scale = np.minimum(1., stamps/duration) if duration else 1.
            drag_g = .5*scale*air[:, 3]*speed2/(beta*9.80665)
            i = drag_g.argmax()
            if drag_g[i] > peak:
                peak, peak_time = drag_g[i], stamps[i]

        q = np.r_[release+horizon, state]
        if switch > horizon:
            trace = runner.trace(q, b1, STEP/(2*refinement))
            i = np.argmin(abs(trace[:, 0]-release-switch))
            q = trace[i]
            assert abs(q[0]-release-switch) < 1.e-7
        end = runner.sweep([q], [b2], STEP/(2*refinement))[0]
        miss = np.linalg.norm(end[:2]-TARGETS[index])
        return dict(id=fit['id'], peakG=round(peak, 3), peakAt=round(peak_time, 5),
                    east=round(end[0], 3), north=round(end[1], 3),
                    miss=round(miss, 2), fall=round(end[2]-release, 3))

    rows = []
    errors = []
    for duration in [0., .05, .2, .5, 1., 2.]:
        group = []
        for i in range(len(fits)):
            original = solve(i, duration, 1)
            final = solve(i, duration, 2)
            delta = np.hypot(original['east']-final['east'], original['north']-final['north'])
            assert delta < .5 and abs(original['peakG']-final['peakG']) < .5
            if not duration:
                assert abs(final['miss']-fits[i]['miss']) < .5
            errors.append(delta)
            group.append(final)
        rows.append(dict(duration=duration, group=group))
        print('initial exposure', duration, 's', [(q['peakG'],q['miss']) for q in group], flush=True)
    return dict(time=release, horizon=horizon, speed=round(speed, 4), density=round(weather[3], 6),
                pressurePa=round(pressure, 2), stepChangeM=round(max(errors), 4), rows=rows)


if __name__ == '__main__':
    with TemporaryDirectory() as tmp:
        solver = Integrator(tmp)
        numeric = report(solver)
        mach = mach_report(solver)
        ramp = pressure_ramp(solver, numeric)
    from changing_drag_bound import evaluate
    bound = evaluate()
    result = dict(switch=numeric, bound=bound, mach=mach, pressureRamp=ramp)
    (BASE/'changing-drag.json').write_text(json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n')

