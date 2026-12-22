"""Test coupled plate lift, drag and mass per face area, conditionally.

Run at the project root after scripts/glide_duration.py. No measured plate
properties for either N722BD recovery group are assumed. See docs/plate-glide.md.
"""
import ctypes as ct
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter
import hashlib
import json
import subprocess

import numpy as np
from scipy.optimize import brentq

from fetch import path
from glide_duration import STARTS, TARGETS, TIMES, VOLUME, END, BASE

SOURCE = Path('scripts/plate_glide.cpp')
TUMBLE = .75*4/np.pi**2
MODELS = ['li', 'square', 'rectangle']
TM = {'square': (1.59, .53, 28.), 'rectangle': (2.59, .374, 13.)}
RADIUS = 500
WAIT = 15
ANGLES = np.arange(0, 360, 15)
LOADS = np.array([1., 2, 3, 4, 4.5, 5, 6, 8, 10, 12, 14, 15, 20, 25, 30, 32, 40, 60, 80, 300*TUMBLE, 100])
CAPS = [5, 15, 32, 100]
RATIOS = np.sort(np.r_[np.arange(1, 21)/10, .05, .15, .25, .75, 1.25, 1.75, 2.25, 2.5, 3, 3.5, 4, 5])
DURATIONS = [0, 30, 60, 90, 120, 150, 165, 180, 210, 240, 300, 420, 600, 900, None]
SCALE = .65


def polar(model, angle, floor=.015):
    """Angle of attack in degrees. Return CL, CD and pressure centre from
    mid-chord toward the leading edge, as a chord fraction where available.
    """
    a = np.deg2rad(angle)
    s, c = np.sin(a), np.cos(a)
    if model == 'li':
        # Li et al. (2022), eqs. 5.1, 5.2, 5.4 and 5.6.
        f = (1-np.tanh((np.asarray(angle)-14)/6))/2
        lift = f*5.2*s+(1-f)*.95*np.sin(2*a)
        drag = f*(.1+5*s*s)+(1-f)*1.9*s*s
        cp = f*(.3-3.5*a*a)+(1-f)*.2*(1-a/(np.pi/2))
    else:
        # Torres and Mueller as reported by Ortiz et al. (2015), eqs. 1a,b.
        kp, k, maximum = TM[model]
        assert np.all(np.asarray(angle) <= maximum)
        lift = s*c*(kp*c+np.pi*s)
        drag = floor+k*lift**2
        cp = None
    return lift, drag, cp


def roots(model, ratio, floor=.015):
    """Solve each branch independently. Do not extrapolate beyond the
    angle range of a published correlation.
    """
    stop = 90. if model == 'li' else TM[model][2]
    samples = np.linspace(0, stop, 9001)

    def fn(a):
        cl, cd, _ = polar(model, a, floor)
        return cl-ratio*cd

    values = fn(samples)
    roots = [brentq(fn, samples[i], samples[i+1]) for i in
             np.flatnonzero(values[:-1]*values[1:] < 0)]
    roots.extend(samples[values == 0])
    return sorted(roots)


class Solver:
    def __init__(self, root):
        lib = Path(root)/'plate-glide.so'
        subprocess.run(['c++', '-std=c++17', '-shared', '-fPIC', '-O3',
                        str(SOURCE), '-o', str(lib)], check=True)
        self.so = ct.CDLL(str(lib.resolve()))
        ptr = ct.c_void_p
        self.so.plate_paths.argtypes = [ptr, ptr, ptr, ct.c_int, ct.c_double, ptr]
        self.so.plate_paths.restype = None
        self.so.trace.argtypes = [ptr, ptr, ptr, ct.c_double, ptr, ct.c_int, ct.c_int]
        self.so.trace.restype = ct.c_int

    def run(self, start, tests, scale=SCALE, weather=VOLUME):
        start = np.ascontiguousarray(start, dtype=np.float64)
        tests = np.ascontiguousarray(tests, dtype=np.float64)
        assert start.shape == (7,) and tests.ndim == 2 and tests.shape[1] == 6
        assert weather.flags.c_contiguous and weather.size == VOLUME.size and weather.dtype == VOLUME.dtype
        assert np.isfinite(tests).all() and tests[:, :2].min() > 0
        out = np.empty((len(tests), 5))
        self.so.plate_paths(weather.ctypes.data, start.ctypes.data, tests.ctypes.data,
                            len(tests), scale, out.ctypes.data)
        return out

    def onset(self, beta):
        # The baseline trace function records a sample at exactly 15 s.
        start = STARTS[0]
        test = np.array([beta, 0, 0, 0, 0, 0, 0], dtype=float)
        out = np.empty((2048, 7))
        n = self.so.trace(VOLUME.ctypes.data, start.ctypes.data, test.ctypes.data,
                          SCALE/16, out.ctypes.data, len(out), 0)
        assert n > 0
        t = out[:n, 0]-start[0]
        row = np.argmin(abs(t-WAIT))
        assert abs(t[row]-WAIT) < 1.e-6
        return out[row].copy()


def examples():
    data = json.loads((BASE/'glide-duration.json').read_text())
    return next(row['example'] for row in data['rows'] if row['launch'] == 'crest'
                and row['wind'] == 'analysis' and row['wait'] == WAIT and row['cap'] == 300)


def inverse(solver):
    rows = []
    for k, piece in enumerate(examples()):
        ratio, azimuth, beta = piece['ratio'], piece['toward'], piece['beta']
        control = solver.run(STARTS[0], [[beta, beta, azimuth, ratio, WAIT, 165]], SCALE/16)[0]
        assert np.linalg.norm(control[:2]-[piece['east'], piece['north']]) < .025
        for model in MODELS:
            for angle in roots(model, ratio):
                cl, cd, cp = polar(model, angle)
                assert abs(cl/cd-ratio) < 1e-9
                sigma = beta*cd
                other = sigma/TUMBLE
                q = [[other, beta, azimuth, ratio, WAIT, 165]]
                a, b = [solver.run(STARTS[0], q, h)[0] for h in (SCALE/8, SCALE/16)]
                assert np.linalg.norm(a[:2]-b[:2]) < .1
                miss = np.linalg.norm(b[:2]-TARGETS[k])
                # Isolate the two changes with the same glide coefficients.
                def separate(before, after):
                    s = solver.onset(before)
                    trial = [[after, beta, azimuth, ratio, 0., 165.]]
                    p = solver.run(s, trial, SCALE/16)[0]
                    return np.linalg.norm(p[:2]-TARGETS[k])
                assert abs(separate(other, other)-miss) < .05
                # An opposite limiting assumption. Stay exactly aligned
                # with the airflow outside the directionally lifting phase.
                aligned = sigma/polar(model, 0.)[1]
                q = [[aligned, beta, azimuth, ratio, WAIT, 165]]
                c, d = [solver.run(STARTS[0], q, h)[0] for h in (SCALE/8, SCALE/16)]
                assert np.linalg.norm(c[:2]-d[:2]) < .1
                rows.append(dict(id=piece['id'], model=model, ratio=ratio, beta=beta,
                                 angle=round(angle, 6), cl=round(cl, 8), cd=round(cd, 8),
                                 centre=None if cp is None else round(.5-cp, 6),
                                 cpSlope=None if cp is None else round(pressure_centre(angle), 6),
                                 leadFraction=None if cp is None else round(2*cp, 6),
                                 sigma=round(sigma, 4), otherBeta=round(other, 4),
                                 preOnly=round(separate(other, beta), 2),
                                 postOnly=round(separate(beta, other), 2),
                                 alignedBeta=round(aligned, 4),
                                 aligned=round(np.linalg.norm(d[:2]-TARGETS[k]), 2),
                                 miss=round(miss, 2), east=round(b[0], 2), north=round(b[1], 2)))
    return rows


def configurations(model, floor=.015):
    rows = []
    for ratio in RATIOS:
        for angle in roots(model, ratio, floor):
            _, cd, _ = polar(model, angle, floor)
            masses = np.unique(np.r_[LOADS, 300*cd])
            for sigma in masses:
                beta = sigma/cd
                if sigma < LOADS.min() or sigma > LOADS.max() or beta < 1.:
                    continue
                rows.append([sigma, angle, ratio, round(beta, 9)])
    return np.asarray(rows)


def run_grid(solver, start, params, seconds, axes):
    # Rows of params are sigma, angle of attack, L/D and glide beta.
    width = axes.shape[1]
    p = np.repeat(params, width, axis=0)
    jobs = np.column_stack([p[:, 0]/TUMBLE, p[:, 3], axes.ravel(), p[:, 2],
                            np.full(len(p), WAIT), np.full(len(p), seconds)])
    out = solver.run(start, jobs)
    d2 = np.sum((out[:, None, :2]-TARGETS)**2, axis=2)
    d2[~np.isfinite(d2)] = np.inf
    return np.column_stack([jobs[:, 2], out, d2]).reshape(len(params), width, 8)


def search_time(solver, start, params, seconds):
    global_grid = np.broadcast_to(ANGLES, (len(params), len(ANGLES)))
    first = run_grid(solver, start, params, seconds, global_grid)
    # Quadratic interpolation of squared distance near each site's best
    # bearing proposes new angles. Reintegrate at all proposed angles.
    n = np.arange(len(first))
    extra = []
    for k in range(2):
        scores = first[:, :, 6+k]
        index = np.argmin(scores, axis=1)
        y0 = scores[n, index]
        yp = scores[n, (index+1)%len(ANGLES)]
        ym = scores[n, (index-1)%len(ANGLES)]
        with np.errstate(invalid='ignore', divide='ignore'):
            offset = np.nan_to_num(.5*(ym-yp)/(ym+yp-2*y0), nan=0.)
        center = ANGLES[index]+15*np.clip(offset, -.5, .5)
        extra.append((center[:, None]+[-2., -.5, 0., .5, 2.]).round(2)%360)
    local = run_grid(solver, start, params, seconds, np.hstack(extra))
    all_rows = np.concatenate([first, local], axis=1)
    selected = []
    for k in range(2):
        index = np.argmin(all_rows[:, :, 6+k], axis=1)
        best = all_rows[n, index]
        # [mass loading, angle, ratio, glide beta, bearing, x, y, contact,
        # seconds of lift, height at lift end, miss 1, miss 5, command]
        selected.append(np.column_stack([params, best[:, :6], np.sqrt(best[:, 6:]), np.full(len(best), seconds)]))
    valid = np.count_nonzero(np.isfinite(all_rows[:, :, 1]))
    picks = np.vstack(selected)
    picks = picks[np.isfinite(picks[:, 5])]
    return picks, len(first)*all_rows.shape[1], valid


def scan(solver, model, start, key):
    import inspect
    params = configurations(model)
    text = ''.join(inspect.getsource(fn) for fn in (run_grid, search_time))
    files = [SOURCE, SOURCE.with_name('glide_duration.cpp'), SOURCE.with_name('drift.cpp')]
    tag = hashlib.sha256(b''.join(name.read_bytes() for name in files)+VOLUME.tobytes()+
                         text.encode()+params.tobytes()+start.tobytes()+TARGETS.tobytes()+
                         repr((SCALE, DURATIONS, WAIT, ANGLES.tolist(), TUMBLE)).encode()).hexdigest()
    cache = path(f'plate-glide-{key}-{model}.npz')
    if cache.exists():
        with np.load(cache) as old:
            if str(old['tag']) == tag:
                return old['choices'], old['counts']
    begin = perf_counter()
    total = valid = 0
    choices = []
    for j, limit in enumerate(DURATIONS[1:], 1):
        t = limit if limit is not None else END-start[0]
        selected, n, correct = search_time(solver, start, params, t)
        total += n
        valid += correct
        choices.append(selected)
        if j == 1 or j%5 == 0 or j == len(DURATIONS)-1:
            print(key, model, limit, total, 'invalid', total-valid, 'seconds',
                  round(perf_counter()-begin, 1), flush=True)
    choices = np.vstack(choices)
    counts = np.array([total, total-valid, len(params)])
    np.savez(cache, tag=tag, choices=choices, counts=counts)
    return choices, counts


def controls(solver, start):
    # Keep a drag-only reference and include the beta values used for
    # previous drag controls where compatible with the explored loading.
    loads = np.unique(np.r_[LOADS, np.geomspace(1, 300, 77)*TUMBLE])
    loads = loads[loads >= LOADS.min()]
    beta = loads/TUMBLE
    zero = np.zeros_like(loads)
    tests = np.column_stack([beta, beta, zero, zero, zero, zero])
    out = solver.run(start, tests)
    miss = np.linalg.norm(out[:, None, :2]-TARGETS, axis=2)
    return np.column_stack([loads, zero, zero, beta, zero, out, miss, zero])


def refine(solver, start, model, key):
    import inspect
    choices, counts = scan(solver, model, start, key)
    reference = controls(solver, start)
    data = np.vstack([reference, choices])
    cache = path(f'plate-glide-check-{key}-{model}.npz')
    tag = hashlib.sha256(data.tobytes()+inspect.getsource(refine).encode()+start.tobytes()+
                         VOLUME.tobytes()+repr((SCALE, RADIUS, WAIT, TUMBLE)).encode()).hexdigest()
    if cache.exists():
        with np.load(cache) as old:
            if str(old['tag']) == tag:
                return old['data'], counts, old['checks']
    requests = np.column_stack([data[:, 0]/TUMBLE, data[:, 3], data[:, 4], data[:, 2],
                                np.full(len(data), WAIT), data[:, 12]])
    begin = perf_counter()
    pending = np.arange(len(data))
    maximum = 0.
    changed = 0
    for j in range(7):
        if not len(pending):
            break
        out = solver.run(start, requests[pending], SCALE/(4*2**j))
        dist = np.linalg.norm(out[:, None, :2]-TARGETS, axis=2)
        delta = np.linalg.norm(out[:, :2]-data[pending, 5:7], axis=1)
        changed += int(np.count_nonzero((dist<=RADIUS) != (data[pending, 10:12]<=RADIUS)))
        data[pending, 5:10] = out
        data[pending, 10:12] = dist
        if j == 0:
            continue
        safe = np.isfinite(delta) & (delta < .1) & (np.min(abs(dist-RADIUS), axis=1) > 3*delta)
        if safe.any():
            maximum = max(maximum, delta[safe].max())
        pending = pending[~safe]
    checks = np.array([len(reference), len(data), len(pending), changed, maximum])
    data = np.delete(data, pending, axis=0)
    np.savez(cache, tag=tag, data=data, checks=checks)
    print('verified', key, model, checks, 'seconds', round(perf_counter()-begin, 1), flush=True)
    return data, counts, checks


RULES = dict(original=(300, 2.), higherRatio=(300, 5.), higherBeta=(np.inf, 2.), both=(np.inf, 5.))


def select(data, cap, rule, seconds=165):
    ceiling, l_d = RULES[rule]
    fits = ((data[:, 0] <= cap) & (data[:, 3] <= ceiling+1e-7) &
            (data[:, 0]/TUMBLE <= ceiling+1e-7) & (data[:, 2] <= l_d))
    allowed = data[fits]
    restricted = allowed[allowed[:, 8] <= seconds+1e-6]
    pair = restricted[restricted[:, 10:12].argmin(0)]
    shortest = []
    for k in range(2):
        valid = allowed[allowed[:, 10+k] <= RADIUS]
        shortest.append(round(valid[:, 8].min(), 3) if len(valid) else None)
    return pair, shortest


def pressure_centre(angle):
    # Li et al., eq. 5.6. Differentiate with respect to angle in radians.
    x = np.deg2rad(angle)
    f = .5*(1-np.tanh((angle-14)/6))
    df = -2*f*(1-f)/np.deg2rad(6)
    shift = df*(.3-3.5*x*x-.2*(1-2*x/np.pi))-f*7*x-(1-f)*.4/np.pi
    d = 1e-5
    numerical = (polar('li', angle+d)[2]-polar('li', angle-d)[2])/(2*np.deg2rad(d))
    assert abs(numerical-shift) < 1.e-7
    return shift


def describe(pair, model, outside=TUMBLE):
    rows = []
    for k, trial in enumerate(pair):
        load, alpha, ratio, beta, toward, x, y, t, active, height = trial[:10]
        record = dict(id=(1, 5)[k], sigma=round(load, 6), angle=round(alpha, 6) if ratio else None,
                      ratio=round(float(ratio), 7), beta=round(beta, 4), otherBeta=round(load/outside, 4),
                      toward=round(toward, 2) if ratio else None, duration=round(active, 3),
                      east=round(x, 2), north=round(y, 2), touch=round(t, 3),
                      heightAtEnd=round(height, 2) if ratio else None, miss=round(trial[10+k], 2))
        if model == 'li' and ratio:
            record['cpSlope'] = round(pressure_centre(alpha), 6)
        rows.append(record)
    return rows


def floor_test(solver, start, key):
    """Refit both sites for alternative zero-lift drag in the square model.
    Both the ratio and beta are recomputed. Use only L/D up to 2 and
    sample the same physical loading caps with no other beta ceiling.
    """
    import inspect
    pitch = [.015, .02, .03, .05, .075, .10]
    grids = []
    for floor in pitch:
        a = configurations('square', floor)
        grids.append(a[(a[:, 0] <= 32) & (a[:, 2] <= 2.)])
    cache = path('plate-glide-floor-'+key+'.json')
    source = ''.join(inspect.getsource(fn) for fn in (search_time, run_grid, floor_test, select))
    tag = hashlib.sha256(b''.join(p.tobytes() for p in grids)+start.tobytes()+VOLUME.tobytes()+
                         source.encode()+SOURCE.read_bytes()+SOURCE.with_name('drift.cpp').read_bytes()+
                         SOURCE.with_name('glide_duration.cpp').read_bytes()+TARGETS.tobytes()+
                         repr((SCALE, WAIT, TUMBLE, DURATIONS)).encode()).hexdigest()
    if cache.exists():
        before = json.loads(cache.read_text())
        if before['tag'] == tag:
            return before['answer']
    answer = []
    for floor, params in zip(pitch, grids):
        parts = [controls(solver, start)]
        n = len(parts[0])
        for limit in DURATIONS[1:7]:
            rows, total, valid = search_time(solver, start, params, limit)
            assert total == valid
            n += total
            parts.append(rows)
        data = np.vstack(parts)
        result = dict(floor=floor, trials=int(n), misses=[])
        for cap in [15, 32]:
            pair, _ = select(data, cap, 'higherBeta')
            jobs = np.column_stack([pair[:, 0]/TUMBLE, pair[:, 3], pair[:, 4], pair[:, 2],
                                    np.full(len(pair), WAIT), pair[:, 12]])
            a, b = [solver.run(start, jobs, step) for step in (SCALE/8, SCALE/16)]
            assert np.max(np.linalg.norm(a[:, :2]-b[:, :2], axis=1)) < .1
            miss = np.linalg.norm(b[:, :2]-TARGETS, axis=1)
            result['misses'].append(miss.round(2).tolist())
        print(key, 'zero-lift drag', result, flush=True)
        answer.append(result)
    cache.write_text(json.dumps(dict(tag=tag, answer=answer)))
    return answer


def reynolds(solver, betas):
    # Illustrative chord, not a measured dimension of a recovered piece.
    from scipy.interpolate import RegularGridInterpolator
    from local_air import EAST, NORTH, HEIGHT, HOURS
    fields = np.load(path('fields.npy'))
    assert np.array_equal(fields[..., :4], VOLUME)
    grid = RegularGridInterpolator((np.asarray(HOURS)*3600, NORTH, EAST, HEIGHT), fields)
    chord = .4
    results = []
    for beta in betas:
        state = solver.onset(beta)
        wind = grid(state[[0, 2, 1, 3]])[0]
        rho, temperature = wind[3:5]
        speed = np.linalg.norm(state[4:7]-wind[:3])
        viscosity = 1.716e-5*(temperature/273.)**1.5*(273+111)/(temperature+111)
        results.append(dict(beta=round(beta, 5), height=round(state[3], 2),
                            speed=round(speed, 4), rho=round(rho, 6), kelvin=round(temperature, 4),
                            Re=round(chord*rho*speed/viscosity)))
    return dict(chord=chord, states=results)


def sensitivity(solver, specific):
    from glide_duration import fields
    # Keep nominal bearings, mass and 120 s glide. Change one input at a time.
    rows = []
    for name, weather in fields().items():
        options = [(0., 0.)]
        if name == 'analysis':
            options += [(-.25, 0.), (-.1, 0.), (.1, 0.), (.25, 0.),
                        (0., .005), (0., .015), (0., .035)]
        for da, dc in options:
            params = []
            for row in specific:
                mass, angle = row[:2]
                cl, cd, _ = polar('square', angle+da, .015+dc)
                params.append([mass/TUMBLE, mass/cd, row[4], cl/cd, WAIT, 120.])
            a, b = [solver.run(STARTS[0], params, step, weather) for step in (SCALE/8, SCALE/16)]
            assert np.max(np.linalg.norm(a[:, :2]-b[:, :2], axis=1)) < .1
            miss = np.linalg.norm(b[:, :2]-TARGETS, axis=1)
            rows.append(dict(wind=name, angleOffset=da, dragAdded=dc, miss=miss.round(2).tolist()))
    return rows


def reference(pair):
    # Recompute the square-plate counterexample with a separate adaptive
    # solver. Time, position, velocity and winds are in SI throughout.
    from scipy.integrate import solve_ivp
    from scipy.interpolate import RegularGridInterpolator
    from local_air import EAST, NORTH, HEIGHT, HOURS
    field = RegularGridInterpolator((np.array(HOURS)*3600, NORTH, EAST, HEIGHT), VOLUME)
    errors = []
    for q in pair:
        state = STARTS[0, 1:].copy()
        t0 = STARTS[0, 0]
        mass, angle, _, _, target = q[:5]
        cl, cd, _ = polar('square', angle)
        direction = np.array([np.sin(np.deg2rad(target)), np.cos(np.deg2rad(target)), 0.])
        up = np.array([0., 0., 1.])
        transverse = np.cross(direction, up)

        def contact(t, y):
            return y[2]
        contact.terminal = True
        contact.direction = -1
        for low, high, drag, lift in [(0, WAIT, TUMBLE, 0.), (WAIT, WAIT+120, cd, cl),
                                       (WAIT+120, END-t0, TUMBLE, 0.)]:
            def rate(t, y):
                air = field([t0+t, y[1], y[0], max(0., y[2])])[0]
                relative = y[3:]-air[:3]
                v = np.linalg.norm(relative)
                normal = np.cross(transverse, relative)
                force = -drag*relative/v+lift*normal/np.linalg.norm(normal)
                return np.r_[y[3:], -9.80665*up+.5*air[3]*v*v/mass*force]
            solved = solve_ivp(rate, (low, high), state, events=contact, method='DOP853',
                               max_step=.8, rtol=1.e-8, atol=1.e-8)
            assert solved.success
            state = solved.y[:, -1]
            if solved.status == 1:
                break
        assert solved.status == 1
        delta = np.linalg.norm(state[:2]-q[5:7])
        dt = abs(t0+solved.t[-1]-q[7])
        assert delta < .05 and dt < .005
        errors.append(dict(distance=round(delta, 5), seconds=round(dt, 6)))
    return errors



def aligned_pair(solver, model):
    """Counterfactual edge-on control. Match both loadings, preserve the
    previous beta ceiling everywhere and use the low-angle branch.
    """
    cd0 = float(polar(model, 0.)[1])
    sigma = 300*cd0
    trials = 0

    def make_jobs(ratios, bearings):
        nonlocal trials
        params = []
        for ratio in ratios:
            angle = roots(model, ratio)[0]
            beta = sigma/polar(model, angle)[1]
            # The blend in Li et al. dips just below its zero-angle
            # drag at very small angles, which would exceed this cap.
            if beta > 300:
                continue
            assert beta >= 1
            params.extend([sigma, angle, ratio, beta, bearing] for bearing in bearings)
        trials += len(params)
        return np.array(params)

    def run(params, scale):
        jobs = np.column_stack([np.full(len(params), 300), params[:, 3], params[:, 4],
                                params[:, 2], np.full(len(params), WAIT), np.full(len(params), 165)])
        result = solver.run(STARTS[0], jobs, scale)
        miss = np.linalg.norm(result[:, None, :2]-TARGETS, axis=2)
        assert np.all(np.isfinite(result))
        return np.column_stack([params, result, miss])

    broad = run(make_jobs(np.arange(1, 41)/20, np.arange(440, 581)/4), SCALE)
    fine = []
    for k in range(2):
        best = broad[broad[:, 10+k].argmin()]
        r, azimuth = round(200*best[2]), round(20*best[4])
        fine.append(make_jobs(np.arange(max(10, r-10), min(400, r+10)+1)/200,
                              np.arange(azimuth-5, azimuth+6)/20))
    local = run(np.vstack(fine), SCALE/2)
    choices = np.vstack([broad, local])
    pair = choices[choices[:, 10:12].argmin(0), :5]
    a, b = [run(pair, scale) for scale in [SCALE/8, SCALE/16]]
    assert np.max(np.linalg.norm(a[:, 5:7]-b[:, 5:7], axis=1)) < .1
    return dict(model=model, cd0=round(cd0, 9), trials=trials, pair=describe(b, model, cd0))


def off_grid(solver, model, cap, rule, floor=.015):
    """Check selected marginal site 5 results between grid points.
    Evaluate every eligible angle interval, with both beta limits imposed
    through mass loading. The optimizer provides no guarantee of optimality.
    """
    from scipy.optimize import differential_evolution
    ceiling, rmax = RULES[rule]
    maximum = 90. if model == 'li' else TM[model][2]
    knots = sorted([0., maximum, *roots(model, .05, floor), *roots(model, rmax, floor)])
    best = np.inf
    tested = 0
    for low, high in zip(knots[:-1], knots[1:]):
        lift, drag, _ = polar(model, .5*(low+high), floor)
        if not .05 <= lift/drag <= rmax:
            continue

        def jobs(x):
            angle, fraction, bearing, seconds = x
            cl, cd, _ = polar(model, angle, floor)
            lower = np.maximum(1., cd)
            upper = np.minimum(min(cap, ceiling*TUMBLE), ceiling*cd)
            assert np.all(lower <= upper)
            sigma = lower+fraction*(upper-lower)
            return np.column_stack([sigma/TUMBLE, sigma/cd, bearing, cl/cd,
                                    np.full(len(angle), WAIT), seconds])

        def scores(x):
            nonlocal tested
            batch = jobs(x)
            tested += len(batch)
            results = solver.run(STARTS[0], batch)
            return np.nan_to_num(np.linalg.norm(results[:, :2]-TARGETS[1], axis=1), nan=1.e7)

        fit = differential_evolution(scores, [(low, high), (0., 1.), (0., 360.), (0., 165.)],
                                     vectorized=True, updating='deferred', seed=821, polish=False,
                                     popsize=12, maxiter=70, tol=1.e-6)
        if fit.fun < best:
            best = fit.fun
            trial = jobs(fit.x[:, None])
            alpha = fit.x[0]
    a, b = [solver.run(STARTS[0], trial, h)[0] for h in (SCALE/8, SCALE/16)]
    assert np.linalg.norm(a[:2]-b[:2]) < .1
    other, beta, toward, ratio = trial[0, :4]
    return dict(model=model, cap=cap, rule=rule, floor=floor if model != 'li' else None,
                trials=tested, sigma=round(other*TUMBLE, 6), angle=round(alpha, 6),
                beta=round(beta, 5), otherBeta=round(other, 5), toward=round(toward, 5),
                ratio=round(ratio, 7), duration=round(b[3], 4), east=round(b[0], 2),
                north=round(b[1], 2), miss=round(np.linalg.norm(b[:2]-TARGETS[1]), 2))


def calculate(solver):
    labels = ['crest', 'later']
    data = dict(times=dict(zip(labels, TIMES)), groups=[1, 5], radius=RADIUS,
                wind='analysis', wait=WAIT, limit=165, tumbleCd=TUMBLE,
                models=MODELS, caps=CAPS, ratios=RATIOS.tolist(), loads=LOADS.tolist(),
                durations=DURATIONS, rules={k: [b if np.isfinite(b) else None, ratio]
                                            for k, (b, ratio) in RULES.items()},
                inverse=inverse(solver), cases=[], quality=[], drag={}, floorCaps=[15, 32], floor={})
    for label, start in zip(labels, STARTS):
        data['drag'][label] = []
        for model in MODELS:
            q, counts, checks = refine(solver, start, model, label)
            data['quality'].append(dict(launch=label, model=model,
                                        trials=int(counts[0]), invalid=int(counts[1]),
                                        configurations=int(counts[2]), controls=int(checks[0]),
                                        verified=int(checks[1]), excluded=int(checks[2]),
                                        crossings=int(checks[3]), maximumShift=round(checks[4], 5)))
            for cap in CAPS:
                if model == MODELS[0]:
                    drag = select(q, cap, 'original', seconds=0)[0]
                    data['drag'][label].append(dict(cap=cap, pair=describe(drag, model)))
                for rule in RULES:
                    pair, shortest = select(q, cap, rule)
                    data['cases'].append(dict(launch=label, model=model, cap=cap,
                                              rule=rule, first=shortest, pair=describe(pair, model)))
            if label == 'crest' and model == 'square':
                exemplar = select(q, 32, 'higherBeta')[0]
                assert np.allclose(exemplar[:, 8], 120.) and np.all(exemplar[:, 9] > 0)
                data['sensitivity'] = sensitivity(solver, exemplar)
                data['reference'] = reference(exemplar)
                data['reynolds'] = reynolds(solver, [300, *(exemplar[:, 0]/TUMBLE)])
        data['floor'][label] = floor_test(solver, start, label)
    data['aligned'] = [aligned_pair(solver, model) for model in MODELS]
    data['offGrid'] = [off_grid(solver, model, cap, rule) for model in MODELS
                       for cap, rule in [(32, 'original'), (100, 'higherRatio')]]
    data['offGrid'].extend(off_grid(solver, 'square', cap, 'higherBeta', floor)
                           for cap, floor in [(15, .03), (32, .075)])
    return data


if __name__ == '__main__':
    with TemporaryDirectory() as directory:
        result = calculate(Solver(directory))
    output = BASE/'plate-glide.json'
    output.write_text(json.dumps(result, separators=(',', ':'), allow_nan=False)+'\n')
    print(output, output.stat().st_size, 'bytes')

