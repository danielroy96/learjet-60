"""An outer bound for passive falling debris in the finite HRRR field.

The drag acceleration is -k(t)·(velocity - local wind), k>=0. Gravity is
the only other acceleration. No aerodynamic coefficients enter this check.
See docs/changing-drag.md for the derivation, domain and cautions.
"""
from functools import lru_cache
from itertools import product
import json
import sys

import numpy as np
from scipy.optimize import linprog
from scipy.spatial import ConvexHull

from fetch import path
from local_air import BASE, EAST, NORTH, HEIGHT, GROUND, T0, releases

G = 9.80665
END = 19*3600
R = 500
UP = .006
TOP = 11500
DOMAIN = (int(EAST[0]), int(EAST[-1]), int(NORTH[0]), int(NORTH[-1]))
RAW = np.fromfile(path('atmosphere'), dtype='<f4').reshape(3, 36, 44, 141, 4)
assert np.max(RAW[..., 2]) < UP
TRACK = np.array([[p[0], p[4], p[5]] for p in
                  json.loads((BASE/'a9ab17.json').read_text())['trace'] if p[0] > 63000])
SITE = next(q for q in json.loads((BASE/'recovery-check.json').read_text())['groups'] if q['id'] == 5)
HIT = np.array([SITE['eastM'], SITE['northM']])
DIRECTIONS = np.array([[1, 0], [-1, 0], [0, 1], [0, -1]], dtype=float)
ANGLE = np.deg2rad(np.arange(360))
BEARINGS = np.column_stack([np.sin(ANGLE), np.cos(ANGLE)])


def corners(a, b):
    return np.array(list(product(*zip(a, b))))


def initial(low, high, up=UP, limit=None, kick=0.):
    # On this part of the trace the local position, height, speed and track
    # are piecewise linear. Include shifted knots for the five-second velocity.
    assert T0 <= low <= high <= TRACK[-1, 0]-2.5
    ts = TRACK[:, 0]
    split = np.unique(np.clip(np.r_[ts-2.5, ts, ts+2.5], low, high))
    state = releases(split)
    position = corners(state[:, 1:3].min(0)-.01, state[:, 1:3].max(0)+.01)
    v = np.interp(split, ts, TRACK[:, 1])*1852/3600
    track = np.interp(split, ts, TRACK[:, 2])
    angles = np.deg2rad(np.r_[track, np.clip([0, 90, 180, 270, 360], track.min(), track.max())])
    directions = np.column_stack([np.sin(angles), np.cos(angles)])
    components = np.vstack([directions*v.min(), directions*v.max()])
    velocity = corners(components.min(0)-.0001-kick, components.max(0)+.0001+kick)
    w, z = state[:, 6].max()+.0001+kick, state[:, 3].max()+.01
    time = END-low if limit is None else min(END-low, limit)
    height = z+max(0, w-up)**2/(2*G)+up*time
    # Only trajectories inside the finite wind field are being tested.
    # A larger updraft allowance may require the full vertical grid.
    top = max(TOP, min(int(HEIGHT[-1]), 100*int(np.ceil(height/100))))
    if up == UP and kick == 0:
        assert height < TOP
    # Upper bound on the integral of the initial velocity coefficient.
    u = w-up
    budget = (u+np.sqrt(u*u+2*G*(z+up*time)))/G
    return position, velocity, time, np.ceil(1000*budget)/1000, top


def radar_offset():
    # Use the public rounded wind comparison. It gives the same sensitivity
    # adjustment as wind_check.py up to the three-decimal input precision.
    data = json.loads((BASE/'wind-check.json').read_text())
    profiles = np.array([q['rows'] for q in data['profiles']])
    levels = np.r_[0, profiles[0, :, 0]*.3048-GROUND]
    assert np.all(profiles[:, :, 0] == profiles[0, :, 0])
    diff = (profiles[:, :, 1:3]-profiles[:, :, 3:5]).mean(axis=0)
    return np.column_stack([np.interp(HEIGHT, levels, np.r_[0, diff[:, k]]) for k in (0, 1)])


@lru_cache(3)
def wind_volume(start, top, radar):
    # Multilinear interpolation gives convex combinations of the surrounding
    # space/time vertices. Include the two hour boundaries after the release.
    air = RAW[:, :, :, :top//100+1, :2].astype(float)
    assert 17*3600 <= start <= 18*3600
    air[0] += (start/3600-17)*(air[1]-air[0])
    if radar:
        air += radar_offset()[:top//100+1]
    return air


def winds(grid, box):
    w, e, s, n = box
    air = wind_volume(*grid)
    ix = slice((w-DOMAIN[0])//3000, (e-DOMAIN[0])//3000+1)
    iy = slice((s-DOMAIN[2])//3000, (n-DOMAIN[2])//3000+1)
    return air[:, iy, ix].reshape(-1, 2)


@lru_cache(512)
def hull(grid, box):
    # This reduction is only used to find useful projections. Every proposed
    # exclusion is rechecked directly on all the wind vertices below.
    points = winds(grid, box)
    return points[ConvexHull(points).vertices]


def next_box(current, upper):
    # Outward rounding to the next 3 km grid vertices. Leave an extra metre
    # for numerical roundoff when the bound lies close to a grid line.
    w, e, s, n = current
    east, west, north, south = np.ceil((np.array(upper)+1)/3000).astype(int)*3000
    return (max(w, -int(west)), min(e, int(east)), max(s, -int(south)), min(n, int(north)))


def direction_upper(p, v, air, time, budget, radius, axis, lam, gust=0.):
    # Split the horizontal displacement before and after any intermediate
    # point. The two pieces share the initial-velocity and time budgets.
    def rate(q):
        return (np.maximum(0, q@axis)-q@lam).max()
    # Under the optional horizontal perturbation the largest extra projection
    # along each vector is the component limit times the sum of absolute values.
    mu = max(0, (air@(axis-lam)).max()+gust*np.abs(axis-lam).sum(),
             -(air@lam).min()+gust*np.abs(lam).sum())
    return ((p@(axis-lam)).max() + HIT@lam + radius*np.linalg.norm(lam) +
            time*mu + budget*max(0, rate(v)-mu))


def multiplier(p, v, air, time, budget, radius, axis):
    # Minimise a piecewise linear upper bound to suggest a multiplier. The
    # validity of direction_upper does not require the minimiser or LP
    # tolerances to be exact. Round and recheck its two entries directly.
    # Variables: lambda_E, lambda_N, position, wind_rate, extra_rate, norm.
    normals = BEARINGS[::10]/np.cos(np.deg2rad(5))
    size = len(air)+len(v)+len(p)+len(normals)
    rows = np.zeros((size, 6))
    rows[:, :2] = np.vstack([-air, -v, HIT-p, normals])
    i, j, k = len(air), len(air)+len(v), len(air)+len(v)+len(p)
    rows[:j, 3] = -1
    rows[i:j, 4] = -1
    rows[j:k, 2] = -1
    rows[k:, 5] = -1
    rhs = np.r_[-np.maximum(0, air@axis), -np.maximum(0, v@axis),
                -p@axis, np.zeros(len(normals))]
    opt = linprog([0, 0, 1, time, budget, radius], A_ub=rows, b_ub=rhs,
                  bounds=[(-100, 100)]*2+[(None, None)]+[(0, None)]*3, method='highs')
    assert opt.success, opt.message
    return opt.x[:2].round(4)


def final_bound(p, v, air, time, budget, axis, gust=0.):
    # Projection of the endpoint on a single horizontal direction.
    start = np.max(p@axis)
    initial_speed = np.max(v@axis)
    wind = max(0, np.max(air@axis)+gust*np.abs(axis).sum())
    maximum = start + time*wind + budget*max(0, initial_speed-wind)
    return dict(projection=round(HIT@axis, 3), maximum=round(maximum, 3),
                start=round(start, 3), speed=round(initial_speed, 5),
                wind=round(wind, 6), gap=round(HIT@axis-maximum, 3))


def certificate(low, high, radius=R, up=UP, limit=None, radar=False, gust=0., kick=0.):
    p, v, time, budget, top = initial(low, high, up, limit, kick)
    # Use the wind field from the start of this entire interval. This admits
    # winds that some later launches in it could never reach.
    start = max(T0, np.floor(low/60)*60)
    grid = (start, top, radar)
    box = DOMAIN
    steps = []
    for _ in range(12):
        reduced = hull(grid, box)
        if gust:
            ends = gust*corners([-1, -1], [1, 1])
            reduced = (reduced[:, None, :]+ends).reshape(-1, 2)
        projected = np.maximum(0, (reduced@BEARINGS.T).max(0))
        inherited = np.maximum(0, (v@BEARINGS.T).max(0)-projected)
        gaps = BEARINGS@HIT - (p@BEARINGS.T).max(0) - time*projected - budget*inherited
        i = int(gaps.argmax())
        if gaps[i] > radius+1:
            final = final_bound(p, v, winds(grid, box), time, budget, BEARINGS[i], gust)
            assert final['gap'] > radius+1
            return dict(low=float(low), high=float(high), radius=radius, airStart=float(start),
                        up=up, limit=limit, radar=radar, top=top, gust=gust, kick=kick,
                        budget=budget, time=time, steps=steps, box=box, bearing=i, **final)
        lambdas = [multiplier(p, v, reduced, time, budget, radius, a) for a in DIRECTIONS]
        upper = [direction_upper(p, v, reduced, time, budget, radius, a, lam)
                 for a, lam in zip(DIRECTIONS, lambdas)]
        revised = next_box(box, upper)
        if revised == box or revised[0] > revised[1] or revised[2] > revised[3]:
            return None
        steps.append(dict(box=box, lambdas=np.array(lambdas).tolist()))
        box = revised
    return None


def verify(cert):
    # No linear programming or convex-hull algorithm is used for verification.
    p, v, time, budget, top = initial(cert['low'], cert['high'], cert['up'], cert['limit'], cert['kick'])
    assert cert['budget'] == budget and cert['time'] == time
    assert cert['airStart'] <= cert['low']
    assert cert['top'] == top
    grid = (cert['airStart'], top, cert['radar'])
    box = DOMAIN
    for step in cert['steps']:
        assert tuple(step['box']) == box
        air = winds(grid, box)
        upper = [direction_upper(p, v, air, time, budget, cert['radius'], a, np.array(lam), cert['gust'])
                 for a, lam in zip(DIRECTIONS, step['lambdas'])]
        box = next_box(box, upper)
    assert tuple(cert['box']) == box
    axis = BEARINGS[cert['bearing']]
    final = final_bound(p, v, winds(grid, box), time, budget, axis, cert['gust'])
    assert all(cert[k] == value for k, value in final.items())
    assert final['gap'] > cert['radius']+1


def cover(low, high, radius=R):
    cert = certificate(low, high, radius)
    if cert:
        yield cert
        return
    if high-low < .125:
        raise ValueError((low, high, 'bound inconclusive'))
    mid = (low+high)/2
    yield from cover(low, mid, radius)
    yield from cover(mid, high, radius)


def stress():
    # Each test below is an upper bound on the up component of wind at all
    # instants, not a uniform vector applied to a forward simulation.
    rows = []
    for radar in (False, True):
        for limit in (900, 1200, 1800, 3600, None):
            checked = []
            for up in (UP, .5, 2., 5., 10., 20.):
                cert = certificate(64094.95, 64094.95, R, up, limit, radar)
                if cert:
                    verify(cert)
                checked.append(dict(up=up, excluded=cert is not None))
            rows.append(dict(radar=radar, limit=limit, checks=checked))
    return rows


def horizontal():
    # Allow both horizontal components to differ in either direction at each
    # instant. Keep the 2 m/s upward limit throughout this alternative test.
    rows = []
    for duration in (300, 600, 900, 1200, 1800):
        checks = []
        for gust in (0., .5, 1., 2., 5., 10.):
            cert = certificate(64094.95, 64094.95, R, up=2., limit=duration, gust=gust)
            if cert:
                verify(cert)
            checks.append(dict(gust=gust, excluded=cert is not None))
        rows.append(dict(limit=duration, up=2., checks=checks))
    return rows


def quick_check():
    # A separate one-direction test needing neither the vertical budget nor
    # any optimisation. Drag alone cannot put a velocity component outside
    # the range spanned by its initial value and every subsequent wind.
    launch = releases(np.array([64094.95]))[0]
    axis = BEARINGS[188]
    wind = (RAW[..., :2]@axis).max()
    initial_speed = launch[4:6]@axis
    need = (HIT-launch[1:3])@axis
    maximum = 600*max(wind, initial_speed)
    assert need-maximum > R
    return dict(bearing=188, limit=600, wind=round(wind, 6), speed=round(initial_speed, 6),
                required=round(need, 3), maximum=round(maximum, 3))


def all_proofs(data):
    return [*data['spans'], data['crest'], data['kick'],
            *(q for item in data['milestones'] for q in item['spans'])]


def add_wind_vertices(data):
    # Publish each horizontal wind envelope so the stored inequalities can
    # also be checked in JS without 400 MB of gridded source downloads.
    entries, keys = [], {}
    for cert in all_proofs(data):
        grid = (cert['airStart'], cert['top'], cert['radar'])
        for step in [*cert['steps'], cert]:
            key = grid, tuple(step['box'])
            if key not in keys:
                points = hull(*key)
                keys[key] = len(entries)
                entries.append(dict(start=grid[0], top=grid[1], box=step['box'], vectors=points.tolist()))
            step['air'] = keys[key]
    data['air'] = entries


def check_file():
    data = json.loads((BASE/'changing-drag.json').read_text())['bound']
    assert data['target'] == 5 and data['horizon'] == END
    for cert in all_proofs(data):
        verify(cert)
        for step in [*cert['steps'], cert]:
            entry = data['air'][step['air']]
            assert entry['box'] == step['box']
            assert entry['start'] == cert['airStart'] and entry['top'] == cert['top']
            grid = (entry['start'], entry['top'], cert['radar'])
            a = sorted(hull(grid, tuple(entry['box'])).tolist())
            b = sorted(entry['vectors'])
            assert np.allclose(a, b, rtol=0., atol=1e-10)
    assert data['quick'] == quick_check()
    print('Verified', len(all_proofs(data)), 'stored exclusions on complete wind grids')


def evaluate():
    spans = list(cover(T0, 64119.))
    crest = certificate(64094.95, 64094.95, 2000)
    kick = certificate(64094.95, 64094.95, R, kick=30.)
    assert crest is not None and kick is not None
    milestones = [dict(low=64080, high=end, radius=r, spans=list(cover(64080., end, r)))
                  for end, r in [(64096.99, 2000), (64109., 1500)]]
    result = dict(target=5, horizon=END, upLimit=UP, heightLimit=TOP, crest=crest, spans=spans,
                  milestones=milestones, kick=kick, quick=quick_check())
    for c in all_proofs(result):
        verify(c)
    add_wind_vertices(result)
    print('arbitrary drag outer bound', len(spans), 'intervals', spans[0]['low'],
          spans[-1]['high'], 'crest', crest['radius'], 'm')
    return dict(result, stress=stress(), horizontal=horizontal())


if __name__ == '__main__':
    if sys.argv[1:] == ['--verify']:
        check_file()
        raise SystemExit
    results = evaluate()
    print(results['crest'])
    for row in results['stress']:
        print('radar', row['radar'], 'limit', row['limit'], 'excluded at',
              [case['up'] for case in row['checks'] if case['excluded']])
    for row in results['horizontal']:
        print('horizontal perturbation', row['limit'], 'excluded at',
              [case['gust'] for case in row['checks'] if case['excluded']])

