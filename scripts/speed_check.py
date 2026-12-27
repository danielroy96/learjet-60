"""Test the effect of imposing a groundspeed change. See docs/speed-check.md."""
import argparse
import json

import numpy as np
from numpy.polynomial.polynomial import polyfit, polyval

from pitch_adaptive import AREA, G
from partial_loss import C, R, S, O
import velocity_timing as V

OUT = O.DATA / 'speed-check.json'
START, END = S.T1, S.END
AXES = ('air', 'body', 'horizontal', 'airOriginal', 'bodyOriginal')
PROFILES = ('cubic', 'linear', 'archive')
OPTIONS = [('free', 'free')] + [(name, axis) for name in PROFILES for axis in AXES]
MODES = ('gap', 'gap_advanced')


def profiles():
    archive, xy, speeds = V.fixes()
    info = V.data('velocity-timing')
    dt = V.alignment(archive, xy)['seconds'][1]
    assert dt == info['receiver']['seconds'][1]
    shift = info['windows']['3']['fit']['granular']['used_s']
    result = {}
    for mode in MODES:
        result[mode] = {}
        for name in PROFILES:
            if name == 'archive':
                t, u = archive[:, 0], archive[:, 3]
            else:
                t = speeds[:, 0] + dt - (shift if mode == 'gap_advanced' else 0.)
                u = speeds[:, 1]
            select = (t >= START) & (t <= END)
            x, y = t[select] - START, u[select] * S.lift.KNOT
            coef = polyfit(x, y, 1 if name == 'linear' else 3)
            fit = polyval(x, coef)
            change = polyval(END-START, coef) - coef[0]
            result[mode][name] = dict(n=len(x), coef=coef.tolist(),
                                      rms=float(np.mean((fit-y)**2)**.5), gain=float(change))
    return result


def cases():
    # Use exactly the published fits, including repeated optima. A separate
    # adaptive integration already supplied the unforced reference history.
    C.setup()
    plans = V.data('partial-plan')
    bodies = V.data('retained-mass')['bodies']
    rows = []
    for row in V.data('section-response')['fits']:
        if 'later' not in row:
            continue
        k = row['case']
        model = plans[k.split('-')[0]]['grids'][1]
        body = bodies.get(k, {})
        key = ':'.join(row[x] for x in ('mode', 'case', 'level', 'variant'))
        rows.append((key, row['params'], [model['dCla'], model['dCmq'],
                    *[body.get(x, 0.) for x in ('mass', 'aft', 'high')]], row['later']))
    assert len(rows) == 96
    other = V.data('tail-continue')['fits']
    for mode in MODES:
        for k, desc in C.CASES.items():
            baseline = [r for r in other if r['mode'] == mode and r['case'] == k]
            rows.append((mode+':'+k, C.REF[mode][desc][C.WAY]['params'], [0.]*5, baseline))
    assert all([v['bank'] for v in row[-1]] == [0, 1] for row in rows)
    return rows


def simulate(rows, curves, step):
    """Independent fourth-order integration, vectorized over cases and axes."""
    ids, params, properties, references = zip(*rows)
    p = dict(zip(S.NAMES, np.array(params).T, strict=True))
    assert not any(p[k].any() for k in ('on','off','lag','held','wy','arm','drag',
                                       'tuck','firm_mach','cg','back'))
    dcla, dcmq, lost, aft, high = np.array(properties).T
    mass, chord = p['mass'], p['chord']
    f = R.schedule('gap', R.STEP)
    t0 = f.times[0]
    z, density, temperature = f.air
    air = S.lift.AIR
    bearing = np.radians(99.5)
    tailwind = air[:, 1]*np.sin(bearing) + air[:, 2]*np.cos(bearing)
    u, h, w = f.state[:, None] + np.array([p['dv'], p['dh'], p['dz']])
    x = u - np.interp(t0, air[:, 0], tailwind)
    zero = np.zeros_like(x)
    initial = np.stack((u, h, w, np.arctan2(w, x), zero, zero, zero))
    cl0 = mass*G/(.5 * np.interp(h, z, density) * (x*x+w*w) * AREA)
    times, observed = C.reports()
    mode = [key.split(':')[0] for key in ids]
    # Shape of late state = channel, profile/axis, force tilt, aircraft.
    coefficients = np.zeros((4, len(OPTIONS), 1, len(ids)))
    for i, (name, _) in enumerate(OPTIONS[1:], 1):
        for j, key in enumerate(mode):
            c = curves[key][name]['coef']
            coefficients[:len(c), i, 0, j] = c
    _, c1, c2, c3 = coefficients
    use = np.arange(len(OPTIONS))[:, None, None] != 0
    along_air, horizontal, old = [np.array(mask)[:, None, None] for mask in (
        [a.startswith('air') for _, a in OPTIONS], [a == 'horizontal' for _, a in OPTIONS],
        [a.endswith('Original') for _, a in OPTIONS])]
    bank = np.array([[0.], [1.]])

    def rate(t, state, late):
        gs, height, vertical, theta, q = state[:5]
        elapsed = t - p['onset']

        def ramp(a):
            return np.clip(a, 0., 1.)

        def pulse(k):
            age = elapsed-p[k+'_start']
            grow = p[k+'_grow']
            return p[k]*ramp(age/grow)*ramp(2.+(p[k+'_hold']-age)/grow)

        ax = gs - np.interp(t, air[:, 0], tailwind) - pulse('wx')
        az = vertical - pulse('wz')
        speed = np.hypot(ax, az)
        mach = speed / np.sqrt(1.4 * 287.05 * np.interp(height, z, temperature))
        gamma = np.arctan2(az, ax)
        alpha = theta-gamma
        share = ramp(elapsed/p['seconds'])
        balance = p['size']*share
        for j in ('2', '3'):
            balance += p['size'+j]*ramp((elapsed-p['start'+j])/p['seconds'+j])
        lift = cl0 + (p['slope']+share*dcla)*alpha - share*p['lost']
        drag = (cl0 + p['induced']*(lift*lift/cl0-cl0))/p['glide']
        drag *= 1. + p['rise']*np.maximum(mach-p['rise_mach'], 0.)
        qS = .5 * AREA * np.interp(height, z, density) * speed**2
        lift *= qS
        drag *= qS
        throttle = ramp((elapsed-p['thrust_start'])/p['thrust_seconds'])
        thrust = mass*G*np.maximum(0., p['thrust']+throttle*p['dthrust'])
        cm = p['stability']*((1.+p['firm']*share)*alpha-np.radians(balance))
        cm += (p['damping']+dcmq*share)*q*chord/(2*speed)
        gone = lost*share
        m = mass-gone
        inertia = mass*(p['gyration']**2-gone*(aft**2+high**2)/m)
        # Full lift acts in the body plane before projection into the vertical plane.
        forward = thrust + lift*np.sin(alpha) - drag*np.cos(alpha)
        normal = lift*np.cos(alpha) + drag*np.sin(alpha)
        moment = cm*qS*chord - (gone/m)*(aft*normal+high*forward)
        if late:
            lift = lift*np.cos(bank*np.interp(t, *C.LATE.tilt))
        du = (thrust*np.cos(theta) - lift*np.sin(gamma) - drag*np.cos(gamma))/m
        dw = (thrust*np.sin(theta) + lift*np.cos(gamma) - drag*np.sin(gamma))/m-G
        if late:
            dt = t-START
            target = c1 + dt*(2*c2 + 3*c3*dt)
            direction = np.where(horizontal, 0., np.where(along_air, gamma, theta))
            extra = np.where(use, (target-du)/np.cos(direction), 0.)
            du += extra*np.cos(direction)
            dw += extra*np.sin(direction)
            # Additional force acts at the old center only in the two dedicated tests.
            arm = aft*np.sin(direction-theta)+high*np.cos(direction-theta)
            moment -= old*gone*extra*arm
        else:
            extra = zero
        return np.stack((du, vertical, dw, q, moment/inertia, extra, extra*extra))

    def advance(t, y, late):
        a = rate(t, y, late)
        b = rate(t+step/2, y+(step/2)*a, late)
        c = rate(t+step/2, y+(step/2)*b, late)
        d = rate(t+step, y+step*c, late)
        return y + (step/6)*(a+2*(b+c)+d)

    y = initial
    for i in range(round((START-t0)/step)):
        y = advance(t0+i*step, y, False)
    assert abs(t0 + (i+1)*step-START) < 1.e-8
    first = y.copy()
    y = np.broadcast_to(y[:, None, None, :], (7, len(OPTIONS), 2, len(ids))).copy()
    index = np.rint((times-START)/step).astype(int)
    np.testing.assert_allclose(index*step, times-START, atol=1.e-9, rtol=0.)
    samples = []
    for i in range(index[-1]):
        y = advance(START+i*step, y, True)
        if i+1 in index:
            samples.append(y[[1, 0, 2]])
    path = np.array(samples)
    assert np.isfinite(path).all()
    ref = np.array([[v['predicted'] for v in pair] for pair in references])
    discrepancy = np.abs(path[:, :, 0] - ref.transpose(2,3,1,0)).max(axis=(0,2,3))
    dt = (times-START)[:, None, None, None]
    gain = dt*(c1 + dt*(c2 + dt*c3))
    error = abs(path[:, 1, 1:] - first[0] - gain[:, 1:]).max()
    assert error < 1.e-7
    duration = times[-1] - START
    stats = np.stack([y[5]/duration, np.sqrt(y[6]/duration)])
    return path, stats, discrepancy, error


def solve():
    rows = cases()
    curves = profiles()
    coarse = simulate(rows, curves, .01)
    path, force, prior, gain = simulate(rows, curves, .005)
    change = np.abs(coarse[0]-path).max(axis=(0,2,3,4))
    force_change = np.abs(coarse[1]-force).max(axis=(1,2,3))
    print('Max discrepancy from adaptive, step halving, force and speed gain:',
          prior, change, force_change, gain, flush=True)
    assert np.all(prior < [.01, .001, .001]) and np.all(change < [.01, .001, .001])
    assert np.all(force_change < .001)
    time, observed = C.reports()
    residual = path - observed[:, :, None, None, None]
    rms = np.sqrt(np.mean(residual**2, axis=0))
    table = np.concatenate((residual[-1], rms, force)).transpose(3, 2, 1, 0)
    assert np.isfinite(table).all()
    detail = {}
    for i, (key, *_) in enumerate(rows):
        detail[key] = dict(values=table[i].round(6).tolist(),
                           air=path[:, :, 1, :, i].transpose(2,0,1).round(6).tolist())
    assert len(detail) == len(rows)
    for j, option in enumerate(OPTIONS):
        x = table[:96, :, j, :]
        print(*option, 'range of final w errors', x[:, :, 2].min(), x[:, :, 2].max(),
              'mean acceleration range', x[:, :, 6].min(), x[:, :, 6].max())
    return dict(cut=START, time=time.tolist(), observations=observed.round(6).tolist(),
                profiles=curves, options=OPTIONS, tilt=['none','inferred'],
                columns=['last_h_m','last_u_m_s','last_w_m_s','rms_h_m','rms_u_m_s',
                         'rms_w_m_s','mean_accel_m_s2','rms_accel_m_s2'],
                checks=dict(adaptive=prior.tolist(), halving=change.tolist(),
                            acceleration=force_change.tolist(), gain=gain),
                cases=detail)


def verify_air_path(value):
    """Independently constrain speed by substitution in the adaptive pitch model."""
    from pitch_adaptive import dynamics, pulse
    from scipy.integrate import solve_ivp

    cases_to_check = ('gap:centralSpan-loaded:weak:nominal',
                      'gap_advanced:centralArea-bare:positive:light', 'gap:trim')
    for key, params, model, _ in cases():
        if key not in cases_to_check:
            continue
        mode = key.split(':')[0]
        f = R.schedule(mode, R.STEP)
        f.dCla, f.dCmq = model[:2]
        f.released = model[2:] if model[2] else None
        epoch = f.times[0]
        start = START - epoch
        p = dict(zip(S.NAMES, params, strict=True))
        coeff = value['profiles'][mode]['cubic']['coef']
        initial, free = dynamics(f, params)
        limits = dict(method='DOP853', rtol=2.e-11, atol=1.e-11, max_step=.025)
        leg = solve_ivp(free, (0., start), initial, **limits)
        assert leg.success
        cutoff = leg.y[:, -1]
        _, rhs = dynamics(f, params, bank=lambda t: np.interp(t, *C.LATE.tilt))

        def constrained(t, y):
            dt = t - start
            u = cutoff[0] + polyval(dt, coeff) - coeff[0]
            du, dh, dw, dq, dr = rhs(t, [u, *y])
            wx, wy = [np.interp(t+epoch, S.lift.AIR[:, 0], S.lift.AIR[:, i]) for i in (1, 2)]
            event = t+epoch-p['onset']
            vh = u - wx*np.sin(np.radians(99.5)) - wy*np.cos(np.radians(99.5)) - pulse(event,p,'wx')
            vz = y[1] - pulse(event,p,'wz')
            wanted = np.polyval(np.polyder(coeff[::-1]), dt)
            return [dh, dw+(wanted-du)*vz/vh, dq, dr]

        sol = solve_ivp(constrained, (start, END-epoch), cutoff[1:],
                        t_eval=np.array(value['time'])-epoch, **limits)
        assert sol.success
        ref = np.array(value['cases'][key]['air'][1])[:, [0,2]]
        delta = abs(ref-sol.y[:2].T).max(axis=0)
        print(key, 'independent height and vertical rate', delta)
        assert np.all(delta < [.01,.001])
    assert all(key in value['cases'] for key in cases_to_check)


def check(first, second):
    if isinstance(first, dict):
        assert first.keys() == second.keys()
        for k in first:
            check(first[k], second[k])
    elif np.asarray(first).dtype.kind in 'iuf':
        np.testing.assert_allclose(first, second, atol=2.e-6, rtol=1.e-8)
    else:
        assert first == second


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    value = json.dumps(solve(), separators=(',',':'), allow_nan=False)
    if args.check:
        check(json.loads(value), json.loads(OUT.read_text()))
        verify_air_path(json.loads(value))
    else:
        OUT.write_text(value+'\n')
