"""Independent continuous-time check on nine early longitudinal responses.

This implementation integrates Newton's equations with SciPy DOP853. It
does not call the C++ time marcher for the adaptive solutions. Shared inputs
are the parameter vectors, initial state, atmospheric tables and data.
"""
import argparse
import json
from math import atan2, cos, sin, hypot, radians, sqrt
from multiprocessing import Pool

import numpy as np
from scipy.integrate import solve_ivp

import pitch_resolution as R
from pitch_resolution import I, O, S

OUT = O.DATA / "pitch-adaptive.json"
G, AREA = 9.80665, 24.57


def ramp(x):
    return min(1., max(0., x))


def pulse(t, p, key):
    s = (t - p[key + "_start"]) / p[key + "_grow"]
    hold = p[key + "_hold"] / p[key + "_grow"]
    return p[key] * ramp(s) * ramp(2 + hold - s)


def dynamics(f, params, constant_wind=False, bank=None):
    """State = horizontal speed, height, vertical speed, pitch and pitch rate."""
    p = dict(zip(S.NAMES, params, strict=True))
    # Deliberately limited to the cases under test.
    assert not any(p[k] for k in ('lag','held','wy','arm','drag','tuck','firm_mach','cg','back'))
    u, h, w = f.state + np.array([p['dv'], p['dh'], p['dz']])
    z, rho, temp = f.air
    epoch = f.times[0]
    wx = S.lift.AIR[:, 1] * sin(radians(99.5)) + S.lift.AIR[:, 2] * cos(radians(99.5))
    wt = S.lift.AIR[:, 0] - epoch
    def wind(t):
        return 0. if constant_wind else np.interp(t, wt, wx)

    x0 = u - wind(0.)
    mass = p['mass']
    c = p['chord']
    cl0 = mass * G / (.5 * np.interp(h, z, rho) * (x0*x0 + w*w) * AREA)
    initial = (u, h, w, atan2(w, x0), 0.)
    onset = p['onset'] - epoch

    def rhs(t, y):
        gs, height, climb, theta, q = y
        event = t - onset
        x = gs - wind(t) - pulse(event, p, 'wx')
        v = climb - pulse(event, p, 'wz')
        speed = hypot(x, v)
        mach = speed / sqrt(1.4 * 287.05 * np.interp(height, z, temp))
        dyn = .5 * np.interp(height, z, rho) * speed**2
        gamma = atan2(v, x)
        alpha = theta - gamma
        elapsed = event
        if p['off'] > 0:
            # The duration parameter counts motor-on time. This independent
            # evaluation removes accumulated pauses from the elapsed time.
            cycle = p['on'] + p['off']
            n, remainder = divmod(max(0., event), cycle)
            elapsed -= n * p['off'] + max(0., remainder - p['on'])
        a = ramp(elapsed / p['seconds'])
        balance = p['size'] * a
        for j in ('2','3'):
            balance += p['size'+j] * ramp((event - p['start'+j]) / p['seconds'+j])
        cl = cl0 + p['slope'] * alpha + a * (f.dCla*alpha - p['lost'])
        ip = p['induced']
        cd = ((1 - ip)*cl0 + ip*cl**2/cl0) / p['glide']
        cd *= 1 + p['rise'] * max(mach - p['rise_mach'], 0.)
        lift = dyn * AREA * cl
        if bank is not None:
            lift *= cos(bank(epoch+t))
        drag = dyn * AREA * cd
        thrust = max(0., p['thrust'] + p['dthrust'] * ramp((event-p['thrust_start']) / p['thrust_seconds'])) * mass * G
        fx = thrust*cos(theta) - lift*sin(gamma) - drag*cos(gamma)
        fz = thrust*sin(theta) + lift*cos(gamma) - drag*sin(gamma) - mass*G
        cm = p['stability'] * (alpha * (1 + p['firm']*a) - radians(balance))
        cm += (p['damping'] + a*f.dCmq) * q * c / (2*speed)
        moment = cm * dyn * AREA * c
        if f.released is not None:
            lost,aft,high=f.released
            gone=a*lost
            m=mass-gone
            # Transform total non-gravitational force to body axes. Subtract
            # its moment arm about the new center, then use the parallel-axis theorem.
            Fz=fz+mass*G
            forward=(fx*cos(theta)+Fz*sin(theta))
            normal=Fz*cos(theta)-fx*sin(theta)
            if bank is not None:
                # Lift in the body plane precedes the vertical-bank projection.
                short=dyn*AREA*cl-lift
                forward+=short*sin(alpha)
                normal+=short*cos(alpha)
            moment-=gone/m*(aft*normal+high*forward)
            inertia=mass*p['gyration']**2-gone*(aft**2+high**2)*(1.+gone/m)
            return [fx/m,climb,Fz/m-G,q,moment/inertia]
        return [fx / mass, climb, fz / mass, q, moment / (mass*p['gyration']**2)]
    return initial, rhs


def adaptive(f, p, tight=False, samples=False):
    initial, rhs = dynamics(f, p)
    epoch = f.times[0]
    t = np.unique(np.concatenate([v[0] for v in f.channels[:3]])) - epoch
    sol = solve_ivp(rhs, (0, S.T1 - epoch), initial, method='DOP853', max_step=.025 if tight else .10,
                    t_eval=t, rtol=2e-11 if tight else 2e-9, atol=1e-11 if tight else 1e-9)
    assert sol.success and np.isfinite(sol.y).all()
    parts = []
    for k, (time, actual) in enumerate(f.channels[:3]):
        predicted = sol.y[(1,0,2)[k], np.searchsorted(t, time - epoch)]
        parts.append(len(I.BASE.t) * np.mean(((predicted - actual) / S.SIGMA[k])**2))
    pair = float(sum(parts)), np.round(parts, 4).tolist()
    if not samples:
        return pair
    # Predictions only. Always display at the same archived height instants
    # even when the velocity residuals use a denser message stream.
    i = np.searchsorted(t, f.channels[0][0] - epoch)
    a = sol.y[:, i]
    return (*pair, {"geo": np.rint(a[1] / .3048).astype(int).tolist(),
                    "grate": np.rint(a[2] * 60 / .3048).astype(int).tolist(),
                    "gs": np.round(a[0] * 3600 / 1852, 2).tolist()})


def job(arg):
    mode, name, way, p, tight = arg
    f = R.schedule(mode, R.STEP)
    cost, parts, predicted = adaptive(f, p, samples=True)
    old = R.base(mode, name, way)
    prior, _ = adaptive(f, old)
    out = dict(prior=round(prior, 5), adaptive=round(cost, 5), parts=parts, predicted=predicted)
    if tight:
        extra, _ = adaptive(f, p, True)
        out["tight"] = round(extra, 5)
    return mode, name, way, out


def check():
    # In constant-density level flight with thrust equal to drag, the
    # derivative of every state vanishes.
    f = R.schedule("gap", R.STEP)
    p = R.base("gap", O.CASES[0], "alone").copy()
    p[S.AT["thrust"]] = 1 / p[S.AT["glide"]]
    p[S.AT["dz"]] = -f.state[2]
    p[S.AT["rise"]] = 0.
    y0, rhs = dynamics(f, p, True)
    np.testing.assert_allclose(rhs(0, y0), np.zeros(5), atol=1e-10)
    print("Level equilibrium check passed.", flush=True)
    for k in (0, 1, 4, 5, 6, 7, 8):
        p = R.base("gap", O.CASES[k], "full help")
        a = adaptive(f, p)[0]
        b = adaptive(f, p, tight=True)[0]
        ds = R.EARLY["modes"]["gap"][O.CASES[k]]["full help"]["scores"]
        print(k, 'time-step scores', ds, 'DOP853', round(a, 5), round(b, 5), flush=True)
        assert abs(a-b) < .01 and abs(b - ds[-1]) < abs(b - ds[0]) + .01


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--workers", type=int, default=3)
    args = parser.parse_args()
    R.initial()
    check()
    if args.check:
        return
    fitted = json.loads(R.OUT.read_text())
    counts = {m: [len(t) for t, _ in R.schedule(m, R.STEP).channels[:3]] for m in R.MODES}
    report = {"archive_s": I.BASE.t.tolist(), "counts": counts, "step_s": fitted["dt_s"],
              "modes": {m: {k: {} for k in O.CASES} for m in R.MODES}}
    jobs = [(m,k,w,v["params"], w == "full help") for m, cases in fitted["modes"].items()
            for k, values in cases.items() for w, v in values.items()]
    with Pool(args.workers, initializer=R.initial) as pool:
        for m, k, w, out in pool.imap(job, jobs, chunksize=1):
            result = fitted["modes"][m][k][w]
            p = dict(zip(S.NAMES, result["params"], strict=True))
            prior = (R.EARLY["reference"][k + " | " + w] if m == "rows"
                     else R.EARLY["modes"][m][k][w]["scores"])
            out.update(coarse=prior[0], refined=result["new_at_step"], spread=result["spread"],
                       initial=round(p["stability"], 5),
                       final=round(p["stability"]*(1+p["firm"]), 5))
            report["modes"][m][k][w] = out
            if w == 'full help':
                print(m, k, out["adaptive"], out["tight"], flush=True)
    OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
