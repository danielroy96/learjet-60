"""Short relative trajectories for the component close-ups.

Use the same trial choice, releases and solver as the long trajectory. Capture
the unrounded first 100 ms and subtract the release tangent before rounding.
This describes separation relative to a constant-velocity reference point.
"""
from pathlib import Path
import json
import subprocess

import numpy as np

from drift import air, beta, CHECKS, BASE, releases, single
from forecast_field import get_forecast


def dashboard_choices():
    # Import the actual selector so group partitions, simultaneous pairs,
    # weather variations and special trials cannot silently diverge.
    code = """
        import {readFileSync} from 'node:fs'
        import {options,casesFor,withGlides} from './src/drift.js'
        const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
        const d={drift:read('drift'),'group-releases':read('group-releases'),
          'forecast-check':read('forecast-check'),
          elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}
        const choices=Object.fromEntries(options.map(([run])=>[run,
          casesFor({run},d).filter(a=>[1,2,5,7].includes(a.id)).map(a=>({
            id:a.id,release:a.release,beta:a.beta,delay:a.delay,ratio:a.ratio,
            toward:a.toward,switchDelay:a.switchDelay,path:a.path.slice(0,21)
          }))]))
        console.log(JSON.stringify(choices))
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))


def recreate(run, p, forecast):
    t = p['release']
    state = releases(np.array([t]))[0]
    b = p['beta']
    if 'switchDelay' in p:
        assert p['switchDelay'] > .1
    elif not run.startswith(('fixed', 'plate', 'turn')):
        best = beta[np.argmin(np.abs(beta-b))]
        assert abs(best-b) <= .000501, (run, p['id'], b)
        b = best
    params = CHECKS.get(run, BASE)
    field = forecast if run.startswith('forecast') else air
    glide = p.get('delay') == 0
    if glide:
        az = np.deg2rad(p['toward'])
        params = [0,0,0,0,p['ratio']*np.sin(az),p['ratio']*np.cos(az)]
    previous = np.array(p['path'])
    times = np.arange(21)*.005
    assert np.allclose(times, previous[:,0], rtol=0., atol=1.e-8), (run,p['id'])

    def trace(step):
        raw = single(state, b, params, step, glide, field)[:21]
        assert np.max(np.abs(raw[:,0]-t-times)) < 1e-7
        return raw[:,1:4]
    # Refine the solver step independently of the recorded 5 ms sample step.
    positions = trace(.08)
    refine = np.max(np.linalg.norm(trace(.16)-positions,axis=1))
    # The original paths store decimetres. Test every axis, not just range.
    delta = np.max(np.abs(positions-previous[:,1:4]))
    assert delta < .051, (run, p['id'], delta)
    relative = positions-state[1:4]-times[:,None]*state[4:]
    packed = np.rint(relative*1000).astype(int).tolist()
    assert packed[0] == [0,0,0]
    return packed,delta,refine


def main():
    forecast = np.ascontiguousarray(get_forecast()[...,:4],dtype='<f4').ravel()
    choices = dashboard_choices()
    table, paths, errors, checks = {}, [], [], []
    for run, entries in choices.items():
        table[run] = {}
        for p in entries:
            data, error, refine = recreate(run, p, forecast)
            if data not in paths:
                paths.append(data)
            table[run][p['id']] = paths.index(data)
            errors.append(error)
            checks.append(refine)
    output = dict(stepMs=5, endMs=100, runs=table, relativeMm=paths,
                  comparisons=len(errors), maxAxisM=round(float(max(errors)),7),
                  refineMm=round(float(max(checks)*1000),5))
    print(len(choices),'models',len(errors),'comparisons',len(paths),'distinct relative paths')
    print('Max axis delta (m)',max(errors),'refinement (mm)',max(checks)*1000)
    dest = Path('public/data/separation.json')
    dest.write_text(json.dumps(output,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
