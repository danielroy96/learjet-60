"""Matched releases of the two elevator groups. See docs/elevator-split.md.

Run at the repository root with the air volumes from local_air.py and
forecast_field.py. Integration has no knowledge of the recovery locations.
"""
import json
from tempfile import TemporaryDirectory

import numpy as np
from scipy.integrate import solve_ivp
from scipy.interpolate import RegularGridInterpolator

from local_air import EAST, NORTH, HEIGHT, TIMES
from glide_duration import BASE, STARTS, TARGETS, GROUPS, END, VOLUME, fields
from plate_glide import polar, Solver, TUMBLE


# Keep the same two post-split ballistic coefficients as the direct diving
# release in elevator.json. The decompositions into sigma and Cd are examples.
BETA = np.geomspace(1., 300., 77)[[20, 76]]
CD = np.array([1.28, .015])
SIGMA = BETA * CD
OUTBOARD_AREA = .4
LOADING = np.dot([1 - OUTBOARD_AREA, OUTBOARD_AREA], SIGMA)
INITIAL_BETA = LOADING / TUMBLE
G = np.array([0., 0., -9.80665])
EARLY, LATE = STARTS[:, 0]
DELAY = 15.
# Rounded illustration chosen after examining recovery residuals.
ANGLE, BEARING, DURATION = 3.34, 134.3, 262.5


def ground(t, state):
    return state[2]


ground.terminal = True
ground.direction = -1


def samples(solution):
    """Plotting times only. Each leg retains the aircraft release clock."""
    start, stop = solution.t[[0, -1]]
    times = start + np.r_[np.arange(21)*.005, .125, .15, .2, .25, .3, .4,
                          np.arange(.5, 2., .1), np.arange(2., 20., .5),
                          np.arange(20., 100., 2.), np.arange(100., stop-start, 8.)]
    times = np.r_[times[times < stop-.0005], stop]
    xyz = solution.sol(times)[:3].T
    if solution.status == 1:
        xyz[-1, 2] = 0.
    return np.column_stack([times.round(3), xyz.round(1)]).tolist()


def run(weather, *, launch=0, direct=False, bearing=BEARING, duration=DURATION,
        child_cd=CD, floor=.015, mode='glide', step=2., plot=False, turn=0.):
    """Restart the integrator with the full state at every change of forces."""
    field = RegularGridInterpolator((TIMES, NORTH, EAST, HEIGHT), weather)
    release = STARTS[launch, 0]
    start = STARTS[launch, 1:]
    az = np.deg2rad(bearing)
    transverse = np.array([np.cos(az), -np.sin(az), 0.])

    def relative(t, y):
        air = field([release+t, y[1], y[0], max(y[2], 0.)])[0]
        u = y[3:] - air[:3]
        return u, air[3], .5 * air[3] * (u @ u)

    def integrate(t1, t2, y, sigma, drag, lift=0., from_drag=None):
        def derivative(t, state):
            u, _, q = relative(t, state)
            cd = drag if from_drag is None else from_drag+(drag-from_drag)*(t-t1)/(t2-t1)
            force = -cd*u/np.linalg.norm(u)
            if lift:
                normal = np.cross(transverse, u)
                force += lift*normal/np.linalg.norm(normal)
            return np.r_[state[3:], G + q/sigma * force]

        result = solve_ivp(derivative, (t1, t2), y, rtol=2.e-9, atol=2.e-9,
                           method='DOP853', max_step=step, events=ground, dense_output=plot)
        assert result.success and result.t[-1] <= END-release
        return result

    k, y = 0., start
    data = dict(release=release, qRelease=relative(0., start)[2]/1000, parent=[],
                delay=0., duration=0., turn=turn, children=[])
    if not direct:
        cl, cd, _ = polar('square', ANGLE, floor)
        if mode == 'tumble':
            cl, cd = 0., TUMBLE
        elif mode == 'noLift':
            cl = 0.
        onset = integrate(0., DELAY, y, LOADING, TUMBLE)
        assert onset.status == 0
        parent = integrate(DELAY, DELAY+duration, onset.y[:, -1], LOADING, cd, cl)
        data.update(delay=DELAY, duration=duration, angle=ANGLE if cl else None,
                    bearing=bearing if cl else None, cl=cl, cd=cd, ratio=cl/cd,
                    initialBeta=INITIAL_BETA, glideBeta=LOADING/cd)
        if plot:
            data['parent'] = samples(onset)[:-1] + samples(parent)
        k, y = parent.t[-1], parent.y[:, -1]
        if parent.status == 1:
            assert mode == 'noLift'
            data.update(split=None, touch=release+k, east=y[0], north=y[1],
                        qContact=relative(k, y)[2]/1000)
            return data

    v, rho, q = relative(k, y)
    data.update(split=release+k, eastAtSplit=y[0], northAtSplit=y[1], heightAtSplit=y[2],
                velocityAtSplit=y[3:].tolist(), relativeAtSplit=v.tolist(),
                densityAtSplit=rho, qSplit=q/1000)
    for group, sigma, cd in zip(GROUPS, SIGMA, child_cd, strict=True):
        begin, position = k, y
        if turn and group == 1:
            # One-variable control. Allow the middle group's drag to rise
            # gradually from the same low value in both release scenarios.
            assert not plot
            data['turnStartCd'] = polar('square', ANGLE)[1]
            ramp = integrate(k, k+turn, y, sigma, cd, from_drag=data['turnStartCd'])
            assert ramp.status == 0
            begin, position = k+turn, ramp.y[:, -1]
        child = integrate(begin, END-release, position, sigma, cd)
        assert child.status == 1
        east, north = child.y[:2, -1]
        data['children'].append(dict(id=group, cd=cd, sigma=sigma, beta=sigma/cd,
                                     east=east, north=north, touch=release+child.t[-1],
                                     path=samples(child) if plot else []))
    return data


def native_check():
    """Separate trajectory implementation, RK4 with midpoint air in drift.cpp."""
    with TemporaryDirectory() as temp:
        solver = Solver(temp)

        def leg(start, beta, duration=None, ratio=0.):
            az = np.deg2rad(BEARING)
            params = np.array([beta, 0., 0., 0., 0., ratio*np.sin(az), ratio*np.cos(az)])
            out = np.empty((2048, 7))
            n = solver.so.trace(VOLUME.ctypes.data, start.ctypes.data, params.ctypes.data,
                                .025, out.ctypes.data, len(out), 1)
            assert 1 < n < len(out) and out[n-1, 3] == 0
            if duration is None:
                return out[n-1].copy()
            index = np.argmin(abs(out[:n, 0] - start[0] - duration))
            assert abs(out[index, 0] - start[0] - duration) < 1.e-7
            return out[index].copy()

        cl, cd, _ = polar('square', ANGLE)
        state = leg(STARTS[0], INITIAL_BETA, DELAY)
        # Use the native output clock's exact 256 s and 6.5 s samples.
        for interval in (256., DURATION-256.):
            state = leg(state, LOADING/cd, interval, cl/cd)
        return np.array([state[:4], *(leg(state, beta)[:4] for beta in BETA)])


def endpoints(row):
    return np.array([[row['split'], row['eastAtSplit'], row['northAtSplit'], row['heightAtSplit']],
                     *[[c['touch'], c['east'], c['north'], 0.] for c in row['children']]])


def difference(result, other):
    delta = endpoints(result) - other
    metres = np.linalg.norm(delta[:, 1:], axis=1)
    seconds = abs(delta[:, 0])
    assert metres.max() < .05 and seconds.max() < .005
    return dict(splitM=metres[0], contactM=metres[1:].tolist(), contactS=seconds[1:].tolist())


def main():
    pair = json.loads((BASE/'elevator.json').read_text())['pair']['latePair']
    assert [p['id'] for p in pair] == GROUPS
    assert np.allclose([p['beta'] for p in pair], BETA, rtol=0, atol=.0005)
    assert np.allclose([p['release'] for p in pair], LATE, rtol=0, atol=1.e-7)
    air = fields()
    late = dict(direct=True, launch=1)
    cases = dict(
        staged=dict(plot=True), early=dict(direct=True, plot=True), late=dict(**late, plot=True),
        dragOnly=dict(mode='tumble', plot=True), bothTumble=dict(child_cd=[TUMBLE]*2, plot=True),
        middleTumbles=dict(child_cd=[TUMBLE, CD[1]]),
        outboardTumbles=dict(child_cd=[CD[0], TUMBLE]),
        lateBothTumble=dict(**late, child_cd=[TUMBLE]*2),
        lessAligned=dict(child_cd=[CD[0], .030]), lateLessAligned=dict(**late, child_cd=[CD[0], .030]),
        turn1=dict(turn=1.), turn5=dict(turn=5.), lateTurn1=dict(**late, turn=1.),
        lateTurn5=dict(**late, turn=5.),
        left=dict(bearing=BEARING-1.), right=dict(bearing=BEARING+1.),
        sooner=dict(duration=DURATION-10.), later=dict(duration=DURATION+10.),
        rougher=dict(floor=.020), forecast=dict(), radar=dict(), lateForecast=late, lateRadar=late)
    rows = {}
    for name, parameters in cases.items():
        wind = next((k for k in ['forecast', 'radar'] if k in name.lower()), 'analysis')
        row = run(air[wind], **parameters)
        row['wind'] = wind
        for child, target in zip(row['children'], TARGETS, strict=True):
            child['miss'] = np.linalg.norm([child['east'], child['north']] - target)
        print(name, [round(float(c['miss']), 2) for c in row['children']], flush=True)
        rows[name] = row
    for expected, actual in zip(pair, rows['late']['children'], strict=True):
        assert abs(expected['miss']-actual['miss']) < .1
        assert abs(expected['touch']-actual['touch']) < .01
    no_lift = run(VOLUME, mode='noLift', plot=True)
    assert no_lift['split'] is None and no_lift['touch'] < rows['staged']['split']
    validation = dict(rk4=difference(rows['staged'], native_check()),
                      refined=difference(rows['staged'], endpoints(run(VOLUME, step=.55))))
    print('noLift', no_lift['touch'], 'checks', validation)
    output = dict(early=EARLY, late=LATE, targets=TARGETS.tolist(), beta=BETA.tolist(),
                  sigma=SIGMA.tolist(), fraction=OUTBOARD_AREA, sigmaParent=LOADING,
                  tumbleCd=TUMBLE, cases=rows, noLift=no_lift, validation=validation)
    (BASE/'elevator-split.json').write_text(json.dumps(output, allow_nan=False, separators=(',', ':'))+'\n')


if __name__ == '__main__':
    main()
