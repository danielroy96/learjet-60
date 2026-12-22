"""Duration-limited glide tests for the two elevator groups.

The forward solver has no target coordinates. Scoring and all fitted choices
are made here. See docs/glide-duration.md for assumptions and interpretation.
"""
import ctypes as ct
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter

import numpy as np

from fetch import path
from local_air import BASE, HEIGHT, GROUND, releases

SOURCE = Path('scripts/glide_duration.cpp')
TIMES = [64094.95, 64149.50]
STARTS = releases(np.asarray(TIMES))
GROUPS = [1, 5]
TARGETS = np.array([[q['eastM'], q['northM']] for q in
                    json.loads((BASE/'recovery-check.json').read_text())['groups'] if q['id'] in GROUPS])
VOLUME = np.fromfile(path('atmosphere'), dtype='<f4').reshape(3, 36, 44, 141, 4)
END = 19*3600


def fields():
    radar = VOLUME.copy()
    profiles = np.array([p['rows'] for p in json.loads((BASE/'wind-check.json').read_text())['profiles']])
    diff = (profiles[:, :, 1:3]-profiles[:, :, 3:5]).mean(axis=0)
    heights = np.r_[0, profiles[0, :, 0]*.3048-GROUND]
    for i in range(2):
        radar[..., i] += np.interp(HEIGHT, heights, np.r_[0, diff[:, i]])
    forecast = np.ascontiguousarray(np.load(path('forecast17.npy'))[..., :4])
    assert forecast.shape == radar.shape
    return dict(analysis=VOLUME, radar=radar, forecast=forecast)


class Solver:
    def __init__(self, directory):
        so = Path(directory)/'glide-duration.so'
        subprocess.run(['c++', '-std=c++17', '-shared', '-fPIC', '-O3',
                        str(SOURCE.with_name('glide_duration_path.cpp')),
                        '-o', str(so)], check=True)
        self.native = ct.CDLL(str(so.resolve()))
        ptr = ct.c_void_p
        self.native.finite_glide.argtypes = [ptr, ptr, ptr, ct.c_int, ct.c_double, ptr]
        self.native.finite_glide.restype = None
        self.native.glide_path.argtypes = [ptr, ptr, ptr, ct.c_int, ptr, ct.c_double, ptr]
        self.native.glide_path.restype = ct.c_int

    def run(self, start, tests, weather=VOLUME, scale=.68):
        start = np.ascontiguousarray(start, dtype=np.float64)
        tests = np.ascontiguousarray(tests, dtype=np.float64)
        assert start.shape == (7,) and tests.shape == (len(tests), 5)
        assert weather.flags.c_contiguous and weather.dtype == VOLUME.dtype and weather.size == VOLUME.size
        out = np.empty_like(tests)
        self.native.finite_glide(weather.ctypes.data, start.ctypes.data, tests.ctypes.data,
                                 len(tests), scale, out.ctypes.data)
        return out

    def path(self, start, weather, row, wait):
        b, az, ratio = row[:3]
        duration = row[10] if row[10] >= 0 else END-start[0]
        test = np.array([b, az, ratio, wait, duration], dtype=float)
        stamps = np.unique(np.r_[np.arange(21)*.005, .2, .3, .5, .75,
                                 np.arange(1., 5., .25), np.arange(5., 25., .5),
                                 np.arange(25., row[5]-start[0]+5., 2.), wait, wait+duration])
        samples = np.empty((len(stamps), 4))
        n = self.native.glide_path(weather.ctypes.data, start.ctypes.data, test.ctypes.data,
                                   len(stamps), stamps.ctypes.data, SCALE/16, samples.ctypes.data)
        assert n > 1 and samples[n-1, 3] == 0 and np.all(np.diff(samples[:n, 0]) > 0)
        assert np.linalg.norm(samples[n-1, 1:3]-row[3:5]) < .05
        assert abs(samples[n-1, 0]+start[0]-row[5]) < .005
        return np.column_stack([samples[:n, 0].round(3), samples[:n, 1:].round(1)]).tolist()

# Duration and ratio are upper limits for display. Enumerate actual times
# separately so either group may stop before the selected maximum.
DURATIONS = [0, 15, 30, 60, 75, 90, 120, 135, 150, 165, 180, 195, 210, 240,
             270, 300, 330, 360, 390, 420, 480, 600, 900, 1200, None]
RATIOS = np.arange(41)/20
CAPS = [100, 300]
WAITS = [0, 15]
BETA = np.geomspace(1, 300, 77)
SCALE = .60


def comparisons():
    # Carry over previously fitted parameter triples without privileging
    # one weather field or release. Recompute with unrounded beta.
    old = json.loads((BASE/'glide-check.json').read_text())['tests']
    adjusted = json.loads((BASE/'glide-weather.json').read_text())
    return np.unique([[BETA[np.argmin(abs(BETA-q['beta']))], q['toward'], q['ratio']]
                      for row in old+adjusted for q in row['pair']], axis=0)


def grid():
    # The beta ceilings get dense coverage for long-distance flights.
    def mesh(*axes):
        return np.array(np.meshgrid(*axes, indexing='ij')).reshape(3, -1).T
    dense = mesh(CAPS, np.arange(0, 360, 5), RATIOS[1:])
    broad = mesh([1, 3, 10, 30, 60, 175, 250], np.arange(0, 360, 15), RATIOS[5::5])
    return np.unique(np.vstack([dense, broad, comparisons()]), axis=0)


def run_batch(solver, start, weather, wait, seconds, params, scale=SCALE):
    tests = np.empty((len(params), 5))
    tests[:, :3] = params
    tests[:, 3:] = [wait, seconds if seconds is not None else END-start[0]]
    out = solver.run(start, tests, weather, scale)
    ok = np.isfinite(out).all(1)
    distance = np.linalg.norm(out[:, None, :2]-TARGETS, axis=2)
    distance[~ok] = np.inf
    return np.column_stack([params, out, distance])


def coarse(solver, start, weather, wait, label):
    import hashlib
    params = grid()
    tag = hashlib.sha256(SOURCE.read_bytes()+SOURCE.with_name('drift.cpp').read_bytes()+
                         start.tobytes()+weather.tobytes()+params.tobytes()+TARGETS.tobytes()+
                         repr((SCALE, wait, DURATIONS, 'broad-v1')).encode()).hexdigest()
    cache = path('glide-duration-broad-'+label+'.npz')
    if cache.exists():
        with np.load(cache) as prior:
            if str(prior['tag']) == tag:
                return prior['trials']
    stamp = perf_counter()
    trials = np.stack([run_batch(solver, start, weather, wait, t, params) for t in DURATIONS[1:]])
    np.savez(cache, tag=tag, trials=trials)
    print(label, 'coarse', len(params)*len(trials), 'seconds', round(perf_counter()-stamp, 1),
          'invalid', np.count_nonzero(~np.isfinite(trials[:, :, 3])), flush=True)
    return trials


def settings():
    volumes = fields()
    for name, start in zip(['crest', 'later'], STARTS):
        for wind, volume in volumes.items():
            for wait in [15, 0]:
                yield name, start, wind, volume, wait, f'{name}-{wind}-{wait}'


def leaders(data, cap, group):
    # Closest landing per ratio for one beta ceiling, site and glide time.
    mask = (data[:, 0] <= cap) & np.isfinite(data[:, 8+group])
    valid = np.flatnonzero(mask)
    order = valid[np.lexsort((data[mask, 8+group], data[mask, 2]))]
    return order[np.unique(data[order, 2], return_index=True)[1]]


def refine(data):
    # Refine the bearing and beta near each grid winner. Share all resulting
    # trajectories across both sites and beta ceilings. No in-flight feedback.
    offsets = np.array(np.meshgrid([.90, 1., 1.10], [-2, -1, 0, 1, 2], [0.])).reshape(3, -1).T
    broad = np.array(np.meshgrid([1.], [-10, -5, 0, 5, 10], [-.10, -.05, 0, .05, .1])).reshape(3, -1).T
    rows = []
    for cap in CAPS:
        for k in range(2):
            top = data[leaders(data, cap, k), :3]
            # Carry the fine ratio spacing onto the coarser low-beta candidates.
            for seeds, delta in [(top, offsets), (top[~np.isin(top[:, 0], CAPS)], broad)]:
                if not len(seeds):
                    continue
                q = np.repeat(seeds, len(delta), axis=0)
                alt = np.tile(delta, (len(seeds), 1))
                q[:, 0] = np.clip(q[:, 0]*alt[:, 0], 1., cap)
                q[:, 1] = (q[:, 1]+alt[:, 1]) % 360
                q[:, 2] = (q[:, 2]+alt[:, 2]).round(2)
                rows.append(q[(q[:, 2] > 0) & (q[:, 2] <= 2)])
    extra = np.unique(np.vstack(rows), axis=0)
    joint, seen = np.unique(np.vstack([data[:, :3], extra]), axis=0, return_index=True)
    return joint[seen >= len(data)]


def selected(solver, start, weather, wait, label):
    import hashlib
    import inspect
    search = coarse(solver, start, weather, wait, label)
    cache = path('glide-duration-select-'+label+'.npz')
    functions = ''.join(inspect.getsource(f) for f in [run_batch, leaders, refine, selected])
    tag = hashlib.sha256(SOURCE.read_bytes()+SOURCE.with_name('drift.cpp').read_bytes()+
                         start.tobytes()+weather.tobytes()+TARGETS.tobytes()+BETA.tobytes()+
                         search.tobytes()+repr((wait, CAPS, DURATIONS, SCALE)).encode()+functions.encode()).hexdigest()
    if cache.exists():
        with np.load(cache) as prior:
            if str(prior['tag']) == tag:
                return prior['best'], prior['stats']
    started = perf_counter()
    beta = np.unique(np.r_[BETA, CAPS])
    drag = np.column_stack([beta, np.zeros((len(beta), 2))])
    control = run_batch(solver, start, weather, wait, 0, drag)
    best = []
    total = excluded = checks = 0
    max_change = max_coarse = 0.
    for j, d in enumerate(DURATIONS):
        if d == 0:
            data = control
        else:
            main = search[j-1]
            extra = refine(main)
            data = np.vstack([main, run_batch(solver, start, weather, wait, d, extra)])
        total += len(data)
        excluded += np.count_nonzero(~np.isfinite(data[:, 3]))
        indices = np.unique(np.concatenate([leaders(data, cap, k) for cap in CAPS for k in range(2)]))
        keep = data[indices]
        a = run_batch(solver, start, weather, wait, d, keep[:, :3], SCALE/2)
        b = run_batch(solver, start, weather, wait, d, keep[:, :3], SCALE/4)
        checks += len(keep)
        finite = np.isfinite(a[:, 3]) & np.isfinite(b[:, 3])
        a, b, keep = a[finite], b[finite], keep[finite]
        max_change = max(max_change, np.linalg.norm(a[:, 3:5]-b[:, 3:5], axis=1).max())
        max_coarse = max(max_coarse, np.linalg.norm(keep[:, 3:5]-b[:, 3:5], axis=1).max())
        best.append(np.column_stack([b, np.full(len(b), -1 if d is None else d)]))
    best = np.vstack(best)
    stats = np.array([total, excluded, checks, max_change, max_coarse, checks-len(best)])
    np.savez(cache, tag=tag, best=best, stats=stats)
    print(label, 'selected', stats.round(4), 'seconds', round(perf_counter()-started, 1), flush=True)
    return best, stats


RADIUS = 500


def verified(solver, start, weather, wait, label):
    """Halve the step again on all retained trajectories and repeat where
    necessary. Near-zero projection in the glide plane can be sensitive.
    """
    import inspect
    import hashlib
    best, stats = selected(solver, start, weather, wait, label)
    cache = path('glide-duration-refine-'+label+'.npz')
    tag = hashlib.sha256(SOURCE.read_bytes()+SOURCE.with_name('drift.cpp').read_bytes()+
                         start.tobytes()+weather.tobytes()+TARGETS.tobytes()+best.tobytes()+
                         repr((wait, SCALE, RADIUS)).encode()+inspect.getsource(verified).encode()).hexdigest()
    if cache.exists():
        with np.load(cache) as prior:
            if str(prior['tag']) == tag:
                return prior['best'], stats, prior['check']
    jobs = np.column_stack([best[:, :3], np.full(len(best), wait),
                            np.where(best[:, 10] < 0, END-start[0], best[:, 10])])
    pending = np.arange(len(jobs))
    extra = 0
    max_err = 0.
    changes = 0
    max_first = 0.
    for step in range(1, 8):
        if not len(pending):
            break
        out = solver.run(start, jobs[pending], weather, SCALE/(4*2**step))
        dist = np.linalg.norm(out[:, None, :2]-TARGETS, axis=2)
        diff = np.linalg.norm(best[pending, 3:5]-out[:, :2], axis=1)
        safe = np.isfinite(diff) & (diff < .1) & (np.min(abs(dist-RADIUS), axis=1) > 3*diff)
        if step == 1:
            extra = int((~safe).sum())
            max_first = float(np.nanmax(diff))
        if safe.any():
            max_err = max(max_err, float(diff[safe].max()))
        changes += int(np.count_nonzero((best[pending, 8:10] <= RADIUS) != (dist <= RADIUS)))
        best[pending, 3:8] = out
        best[pending, 8:10] = dist
        pending = pending[~safe]
    check = np.array([extra, len(pending), max_err, changes, max_first])
    best = np.delete(best, pending, axis=0)
    np.savez(cache, tag=tag, best=best, check=check)
    print(label, 'rechecks', check.round(4), flush=True)
    return best, stats, check


def descriptor(row, i, start, wait, cap):
    b, az, ratio, x, y, t, elapsed, height = row[:8]
    return dict(id=GROUPS[i], release=float(start[0]), delay=wait, beta=round(b, 5),
                toward=float(az) if ratio else None, ratio=float(ratio),
                duration=round(float(elapsed), 3), touch=round(float(t), 3),
                fall=round(float(t-start[0]), 3), east=round(x, 2), north=round(y, 2),
                miss=round(row[i+8], 2), edge=bool(b == 1 or b == cap),
                heightAtEnd=round(height, 1) if ratio else None)


def summarize(solver, best, name, start, wind, weather, wait, cap):
    data = best[best[:, 0] <= cap]
    first, miss, example = [], [], None
    first_cap = None
    for k, seconds in enumerate(DURATIONS):
        limit = seconds if seconds is not None else END-start[0]
        eligible = data[data[:, 6] <= limit+1e-6]
        best_pair = []
        weakest = []
        for i in range(2):
            j = i+8
            passing = eligible[eligible[:, j] <= RADIUS]
            if len(passing):
                r = passing[np.lexsort((passing[:, j], passing[:, 2]))[0]]
                weakest.append(float(r[2]))
                best_pair.append(r)
            else:
                weakest.append(None)
        first.append(weakest)
        miss.append(eligible[:, 8:10].min(0).round(2).tolist())
        if len(best_pair) == 2 and example is None:
            first_cap = k
            example = [descriptor(r, i, start, wait, cap) for i, r in enumerate(best_pair)]
            if name == 'crest' and wind == 'analysis' and wait == 15 and cap == 300:
                for q, r in zip(example, best_pair):
                    path_data = solver.path(start, weather, r, wait)
                    q.update(path=path_data, windows=[], forced=True, timeEdge=False)
                    assert abs(q['fall']-path_data[-1][0]) < .0011
    return dict(launch=name, wind=wind, wait=wait, cap=cap, miss=miss, first=first,
                example=example, firstIndex=first_cap)


def evaluate(solver):
    rows, raw, checks = [], [], []
    for name, start, wind, weather, wait, label in settings():
        best, stats, check = verified(solver, start, weather, wait, label)
        raw.append(stats)
        checks.append(check)
        for cap in CAPS:
            row = summarize(solver, best, name, start, wind, weather, wait, cap)
            rows.append(row)
            k = row['firstIndex']
            print(label, cap, 'first cap', DURATIONS[k] if k is not None else 'never',
                  '120 s', row['miss'][DURATIONS.index(120)], 'weakest', row['first'][-1])
    raw = np.stack(raw)
    checks = np.stack(checks)
    quality = dict(trials=int(raw[:, 0].sum()), invalid=int(raw[:, 1].sum()),
                   selected=int(raw[:, 2].sum()), invalidOnRepeat=int(raw[:, 5].sum()),
                   further=int(checks[:, 0].sum()), rejected=int(checks[:, 1].sum()),
                   stepChangeM=round(float(checks[:, 2].max()), 5),
                   passChanges=int(checks[:, 3].sum()),
                   beforeRefinementM=round(float(checks[:, 4].max()), 3))
    return dict(times=dict(crest=TIMES[0], later=TIMES[1]), groups=GROUPS,
                winds=['analysis', 'radar', 'forecast'], waits=WAITS, caps=CAPS,
                durations=DURATIONS, ratios=RATIOS.tolist(), radius=RADIUS, quality=quality, rows=rows)



def matched_check(solver):
    """Separate targeted controls after exploring the main grid.
    Both pieces must have the same bearing, L/D and specified duration.
    """
    start, wait = STARTS[0], 15
    old = json.loads((BASE/'glide-check.json').read_text())['tests'][1]
    reference = json.loads((BASE/'glide-sensitivity.json').read_text())[1]
    assert old['delay'] == reference['delay'] == wait
    frozen = np.array([[BETA[np.argmin(abs(BETA-p['beta']))], p['toward'], p['ratio']]
                       for p in old['pair']])

    def replay(params, duration, weather=VOLUME):
        q = run_batch(solver, start, weather, wait, duration, params, SCALE/16)
        return np.array([q[0, 8], q[1, 9]])

    until_ground = replay(frozen, None)
    limited = replay(frozen, 120)
    original = next(q['miss'] for q in reference['cut'] if q['seconds'] == 120)
    delta = max(np.max(abs(until_ground-reference['ref'])), np.max(abs(limited-original)))
    assert delta < 1
    # Restrict this additional search to the neighbourhood of successes in
    # the main run. Compare both sites for every candidate beta.
    bearings = np.arange(125, 141)
    ratio = RATIOS[30:]
    beta = np.arange(80, 301, 2)
    params = np.array(np.meshgrid(beta, bearings, ratio, indexing='ij')).reshape(3, -1).T
    answers = []
    max_change = 0.
    for duration in [120, 150, 165, 180]:
        row = run_batch(solver, start, VOLUME, wait, duration, params, SCALE/2)
        assert np.allclose(row[:, 6], duration, atol=1e-5)
        distance = row[:, 8:10].reshape(len(beta), -1, 2)
        which = int(distance.min(axis=0).max(axis=1).argmin())
        chosen = np.argmin(distance[:, which], axis=0)*distance.shape[1]+which
        selected = params[chosen]
        assert np.array_equal(selected[0, 1:], selected[1, 1:])
        a = run_batch(solver, start, VOLUME, wait, duration, selected, SCALE/8)
        b = run_batch(solver, start, VOLUME, wait, duration, selected, SCALE/16)
        max_change = max(max_change, np.linalg.norm(a[:, 3:5]-b[:, 3:5], axis=1).max())
        assert max_change < .05
        answers.append(dict(duration=duration,
                            pair=[descriptor(q, j, start, wait, 300) for j, q in enumerate(b)]))
    print('matched cases', [(r['duration'], [(q['beta'], q['ratio'], q['toward'], q['miss'])
                            for q in r['pair']]) for r in answers], flush=True)
    return dict(trials=len(params)*len(answers), originalAll=until_ground.round(2).tolist(),
                original120=limited.round(2).tolist(), previousChangeM=round(delta, 4),
                stepChangeM=round(max_change, 5), cases=answers)


def perturbations(solver, rows):
    """Keep the two displayed examples fixed while changing one assumption."""
    nominal = next(r for r in rows if r['launch'] == 'crest' and r['wind'] == 'analysis'
                   and r['wait'] == 15 and r['cap'] == 300)
    picked = nominal['example']
    effects = []
    for wind, field in fields().items():
        cases = [(0, 1.)]
        if wind == 'analysis':
            cases.extend([(-5, 1.), (-2, 1.), (2, 1.), (5, 1.), (0, .9)])
        for offset, fraction in cases:
            tests = np.array([[p['beta']*fraction, p['toward']+offset, p['ratio'], p['delay'],
                               DURATIONS[nominal['firstIndex']]]
                              for p in picked])
            result = solver.run(STARTS[0], tests, field, SCALE/16)
            miss = np.linalg.norm(result[:, :2]-TARGETS, axis=1)
            effects.append(dict(wind=wind, offset=offset, betaScale=fraction, miss=miss.round(2).tolist()))
    assert max(abs(p['miss']-v) for p, v in zip(picked, effects[0]['miss'])) < .1
    return effects


def independent_check(rows):
    """A separate, adaptive integrator for the two replay examples."""
    from scipy.integrate import solve_ivp
    from scipy.interpolate import RegularGridInterpolator
    from local_air import EAST, NORTH, HOURS
    field = RegularGridInterpolator((np.asarray(HOURS)*3600, NORTH, EAST, HEIGHT), VOLUME,
                                    bounds_error=True)
    example = next(r for r in rows if r['launch'] == 'crest' and r['wind'] == 'analysis'
                   and r['wait'] == 15 and r['cap'] == 300)
    cap = DURATIONS[example['firstIndex']]
    errors = []
    for q in example['example']:
        angle = np.deg2rad(q['toward'])
        axis = np.array([np.sin(angle), np.cos(angle), 0.])
        start = STARTS[0]
        y = start[1:].copy()
        samples = np.array(q['path'])
        maximum = 0.
        wait = q['delay']

        def ground(t, state):
            return state[2]

        ground.terminal = True
        ground.direction = -1
        for a, b, r in [(0., wait, 0.), (wait, wait+cap, q['ratio']), (wait+cap, 500., 0.)]:
            def rhs(t, state):
                air = field([start[0]+t, state[1], state[0], max(state[2], 0.)])[0]
                rel = state[3:]-air[:3]
                velocity = np.linalg.norm(rel)
                unit_lift = np.cross(np.cross([0., 0., 1.], axis), rel)
                # h × up is the transverse axis. Its cross product with
                # relative motion gives the normal pointing upward in glide.
                normal = -unit_lift/np.linalg.norm(unit_lift)
                rate = .5*air[3]*velocity/q['beta']
                acceleration = rate*(normal*r*velocity-rel)-np.array([0., 0., 9.80665])
                return np.r_[state[3:], acceleration]

            result = solve_ivp(rhs, (a, b), y, events=ground, method='DOP853', dense_output=True,
                               rtol=1.e-8, atol=1.e-8, max_step=1.)
            assert result.success
            y = result.y[:, -1]
            keep = (samples[:, 0] >= a) & (samples[:, 0] <= result.t[-1])
            reference = result.sol(samples[keep, 0])[:3].T
            maximum = max(maximum, np.linalg.norm(reference-samples[keep, 1:], axis=1).max())
            if result.status == 1:
                break
        assert result.status == 1
        end = np.linalg.norm(y[:2]-[q['east'], q['north']])
        delta = abs(result.t[-1]-q['fall'])
        print('independent', q['id'], end, delta, maximum)
        assert end < .05 and delta < .003 and maximum < .2
        errors.append(dict(id=q['id'], endM=round(end, 5), fallS=round(delta, 6),
                           pathM=round(maximum, 5)))
    return errors


def analytic_check(solver):
    # In still air a gliding terminal state maintains constant velocity.
    # Verify exact positions to contact and heights after a finite interval.
    density = 1.125
    field = np.zeros_like(VOLUME)
    field[..., 3] = density
    errors = []
    for b in [1, 10, 100, 300]:
        for r in [.1, .5, 1., 1.75, 2.]:
            v = np.sqrt(2*b*9.80665/density/np.sqrt(1+r*r))
            w = v/np.sqrt(1+r*r)
            for angle in [0, 33, 90, 133, 225, 287]:
                az = np.deg2rad(angle)
                axis = np.array([np.sin(az), np.cos(az)])
                state = np.r_[TIMES[0], 0., 0., 1000., axis*(w*r), -w]
                duration = 1000/w
                full, short = solver.run(state, [[b, angle, r, 0, duration+10],
                                                 [b, angle, r, 0, duration/3]], field, SCALE)
                delta = np.linalg.norm(full[:2]-axis*(1000*r))
                errors.append(max(delta, abs(short[4]-2000/3), abs(full[3]*w-1000)))
    assert max(errors) < .00001
    return dict(trials=2*len(errors), errorM=round(float(max(errors)), 10))


if __name__ == '__main__':
    with TemporaryDirectory() as directory:
        engine = Solver(directory)
        result = evaluate(engine)
        result['matched'] = matched_check(engine)
        result['perturbations'] = perturbations(engine, result['rows'])
        result['reference'] = independent_check(result['rows'])
        result['steady'] = analytic_check(engine)
    (BASE/'glide-duration.json').write_text(json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n')
