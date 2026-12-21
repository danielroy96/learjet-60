"""Change one assumption without refitting. Requires glide_check.py and wind_check.py."""
import json
import numpy as np
from drift import air,beta,single,targets,BASE,CHECKS
from local_air import BASE as data, releases, GROUND, HEIGHT
from wind_check import VOLUME, LEVELS

results=json.loads((data/'glide-check.json').read_text())
observations=json.loads((data/'wind-check.json').read_text())
profiles=np.asarray([p['rows'] for p in observations['profiles']])
diff=(profiles[:,:,1:3]-profiles[:,:,3:5]).mean(axis=0)
adjusted=VOLUME.copy()
for i in range(2):
    adjusted[...,i]+=np.interp(HEIGHT,np.r_[0,np.array(LEVELS)*.3048-GROUND],np.r_[0,diff[:,i]])

def state_at(path,elapsed):
    return np.array([np.interp(elapsed,path[:,0]-path[0,0],col) for col in path.T])

def repeat(pair,delay,angle=0,last=1e5,weather=air,precision=.28):
    errors=[]
    for p in pair:
        b=beta[np.argmin(np.abs(beta-p['beta']))]
        az=np.deg2rad(angle+p['toward'])
        start=releases(np.array([p['release']]))[0]
        if delay>0:
            start=state_at(single(start,b,BASE,.35,volume=weather),delay)
        limits=[0,0,0,0,p['ratio']*np.sin(az),p['ratio']*np.cos(az)]
        trajectory=single(start,b,limits,precision,True,weather)
        if last<trajectory[-1,0]-start[0]:
            trajectory=single(state_at(trajectory,last),b,BASE,precision,volume=weather)
        error=np.linalg.norm(trajectory[-1,1:3]-targets[p['id']-1])
        errors.append(round(float(error),2))
    return errors

if __name__=='__main__':
    tests=[]
    for case in results['tests']:
        pair=case['pair'];delay=case['delay']
        ref=repeat(pair,delay)
        diff=np.abs(np.subtract(ref,repeat(pair,delay,precision=.14)))
        assert diff.max()<1
        assert max(abs(a['miss']-b) for a,b in zip(pair,ref))<.11
        tests.append(dict(delay=delay,ref=ref,maxNumericalChange=round(float(diff.max()),2),
            direction=[dict(offset=i,miss=repeat(pair,delay,angle=i)) for i in [-10,-5,-2,0,2,5,10]],
            cut=[dict(seconds=i,miss=repeat(pair,delay,last=i)) for i in [30,60,120,240,600]],
            radar=repeat(pair,delay,weather=adjusted)))
    print(tests)
    (data/'glide-sensitivity.json').write_text(json.dumps(tests,separators=(',',':'),allow_nan=False))

    # Regression against the stored 20 non-gliding fits after extending the solver.
    baseline=json.loads((data/'drift.json').read_text())
    max_delta=0
    for case,trials in baseline['scenarios'].items():
        for a in trials:
            b=a['beta'] if case.startswith('fixed') else beta[np.argmin(abs(beta-a['beta']))]
            st=releases(np.array([a['release']]))[0]
            path=single(st,b,CHECKS.get(case,BASE),.35)
            max_delta=max(max_delta,float(np.linalg.norm(path[-1,1:4]-np.array(a['path'][-1][1:]))))
    print('Largest change across original 160 paths (m)',max_delta)
    assert max_delta<.15
