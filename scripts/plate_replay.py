"""Replay fitted plate examples independently of the search program.

The solver uses the stored inputs and air grid without a target. Check its
endpoints against the C++ results only after landing. Save the velocity
relative to local air to orient the illustrated surfaces.
"""
import json

import numpy as np
from scipy.integrate import solve_ivp
from scipy.interpolate import RegularGridInterpolator

from local_air import EAST, NORTH, TIMES, HEIGHT, BASE
from glide_duration import STARTS, TARGETS, VOLUME
from plate_glide import TUMBLE, polar

FIELD = RegularGridInterpolator((TIMES, NORTH, EAST, HEIGHT), VOLUME)
UP = np.array([0., 0., 1.])


def fly(source, aligned, extra, wait, launch=STARTS[0], cap=None, field=FIELD, horizon=None):
    t0, *initial = launch
    tilt = source.get('tilt')
    model = 'li' if tilt is not None else 'rectangle' if aligned else 'square'
    sigma, alpha, bearing = source['sigma'], source['angle'], source.get('toward')
    cd_rest = .015 if aligned else TUMBLE
    cl, cd, _ = polar(model, alpha, .015 + extra) if alpha is not None else (0., cd_rest, None)
    az = np.radians(bearing or 0.)
    transverse = np.array([np.cos(az), -np.sin(az), 0.])
    # The 165 s budget is cut short automatically at ground contact.
    if cap is None:
        cap = 480. - wait if tilt is not None else 165. if aligned else 120.
    limit = (480. if cl else 900.) if horizon is None else horizon

    def ground(t, y):
        return y[2]

    ground.terminal = True
    ground.direction = -1
    stamp = np.unique(np.r_[np.arange(21)*.005, .125, .15, .2, .25, .3, .4,
                           np.arange(.5, 2., .1), np.arange(2., 25., .5),
                           np.arange(25., limit, 2.), wait, wait + cap,
                           wait + cap + np.arange(.1, 5., .2)])
    times, states = [], []
    state = np.array(initial)
    for start, stop, drag, lift in [(0., wait, cd_rest, 0.),
                                     (wait, wait + cap, cd, cl),
                                     (wait + cap, limit, cd_rest, 0.)]:
        if start >= stop:
            continue
        def rhs(t, y):
            air = field([t0 + t, y[1], y[0], max(0., y[2])])[0]
            rel = y[3:] - air[:3]
            speed = np.linalg.norm(rel)
            force = -drag * rel / speed
            if lift:
                if tilt is None:
                    normal = np.cross(transverse, rel)
                    force += lift * normal / np.linalg.norm(normal)
                else:
                    # Rotate the upward normal about the changing air path.
                    right = np.cross(rel, UP)
                    assert np.linalg.norm(right) > .25
                    right /= np.linalg.norm(right)
                    phi = np.radians(tilt)
                    normal = np.cos(phi)*np.cross(right, rel)/speed + np.sin(phi)*right
                    force += lift*normal
            return np.r_[y[3:], -9.80665 * UP + .5 * air[3] * speed**2 / sigma * force]

        trajectory = solve_ivp(rhs, (start, stop), state, events=ground, method='DOP853',
                               max_step=.55, rtol=2.e-9, atol=2.e-9, dense_output=True)
        assert trajectory.success
        state = trajectory.y[:, -1]
        t = stamp[(stamp >= start) & (stamp < trajectory.t[-1] - 1.e-7)]
        # Optimized delays may be shorter than one output interval.
        # Keep the integrated state even when no display samples fall inside.
        if t.size:
            times.extend(t)
            states.extend(trajectory.sol(t).T)
        if trajectory.status == 1:
            state[2] = 0.
            times.append(trajectory.t[-1])
            states.append(state)
            break
    assert trajectory.status == 1
    times, states = np.array(times), np.array(states)
    # Omit a sample if rounding would give the same time as ground contact.
    keep = np.r_[np.diff(times.round(3)) > 0., True]
    times, states = times[keep], states[keep]
    winds = field(np.column_stack([t0+times, states[:, 1], states[:, 0], states[:, 2]]))
    relative = states[:, 3:] - winds[:, :3]
    end = min(wait + cap, times[-1])
    height = np.interp(end, times, states[:, 2])
    result = dict(id=source['id'], release=t0, delay=wait, duration=round(end-wait, 3),
                  touch=round(t0+times[-1], 3), fall=round(times[-1], 3),
                  toward=bearing, ratio=round(cl/cd, 8), beta=round(sigma/cd_rest, 8),
                  glideBeta=round(sigma/cd, 6), angle=alpha, sigma=sigma, aligned=aligned,
                  addedDrag=extra, plate=model, heightAtEnd=round(height, 2),
                  east=round(state[0], 2), north=round(state[1], 2),
                  path=np.column_stack([times.round(3), states[:, :3].round(1)]).tolist(),
                  flow=relative.round(3).tolist(), windows=[], forced=True,
                  timeEdge=False, edge=aligned)
    if alpha is None:
        for key in ['toward','ratio','delay','duration','glideBeta','angle','aligned',
                    'addedDrag','plate','heightAtEnd','flow']:
            del result[key]
    elif tilt is not None:
        del result['toward']
        result['tilt'] = tilt
    return result, state[:2]


def main():
    data = json.loads((BASE/'plate-glide.json').read_text())
    regular = next(c['pair'] for c in data['cases'] if c['launch']=='crest'
                   and c['cap']==32 and c['rule']=='higherBeta' and c['model']=='square')
    aligned = next(c['pair'] for c in data['aligned'] if c['model']=='rectangle')
    replay = {}
    for key, pair, extra in [('plate120', regular, 0.), ('plateDrag', regular, .005),
                             ('plateAligned', aligned, 0.)]:
        output = []
        for i, row in enumerate(pair):
            result, xy = fly(row, pair is aligned, extra, data['wait'])
            miss = np.linalg.norm(TARGETS[i] - xy)
            check = row['miss'] if not extra else next(c['miss'][i] for c in data['sensitivity']
                    if c['wind']=='analysis' and c['dragAdded']==extra and not c['angleOffset'])
            print(key, result['id'], round(miss, 3), 'm vs', check, 'm', flush=True)
            assert abs(miss-check) < .15
            result['miss'] = round(miss, 2)
            output.append(result)
        replay[key] = output
    (BASE/'plate-replay.json').write_text(json.dumps(replay,separators=(',',':'),allow_nan=False)+'\n')


if __name__ == '__main__':
    main()
