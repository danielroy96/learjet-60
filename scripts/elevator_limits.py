"""Test the effect of a weighted tip or much smaller effective drag area.
These are bounds on a model parameter, not estimates of measured debris masses.
Run after local_air.py. See docs/control-surfaces.md for the shape comparison.
"""
import json
import numpy as np
from drift import beta, BASE, releases, times, targets, invoke
from local_air import BASE as public

# Retain the first 77 beta values to compare like for like. Use the last five
# minutes plus exact high fixes, and add a ballistic, drag-free reference.
hi=64094.95
ts=np.unique(np.r_[times,hi,64096.99])
ix=np.where(ts==hi)[0][0]
states=releases(ts)
bs=np.r_[beta,np.geomspace(300,10000,49)[1:]]
ids=[0,4]
q=np.repeat(states,len(bs),axis=0)
cases=np.empty((len(q),7));cases[:,0]=np.tile(bs,len(states));cases[:,1:]=BASE
out=invoke(q,cases,.5).reshape((len(ts),len(bs),3))
assert np.isfinite(out).all()
dist=np.linalg.norm(out[:,:,None,:2]-targets[None,None,ids,:],axis=-1)
def ballistic(states):
    # Exact vacuum time-of-flight from z + w*t - g*t^2/2 = 0
    t,x,y,z,u,v,w=states.T
    tau=(w+np.sqrt(w**2+2*9.80665*z))/9.80665
    return np.column_stack([x+tau*u,y+tau*v,t+tau])
vac=ballistic(states)
dv=np.linalg.norm(vac[:,None,:2]-targets[None,ids,:],axis=-1)
def point(i,j,k):
    x,y,land=vac[i] if j is None else out[i,j]
    target=targets[ids[k]]
    return dict(t=float(ts[i]),beta=None if j is None else round(float(bs[j]),3),
                seconds=round(float(land-ts[i]),2),x=round(x),y=round(y),
                miss=round(float(np.hypot(x-target[0],y-target[1])),1))
def exact(j):
    d=dv if j is None else dist[:,j,:]
    return dict(crest=[point(ix,j,k) for k in range(2)],
                best=[point(np.argmin(d[:,k]),j,k) for k in range(2)])
def cap(limit):
    # Both depart at one time. The two groups may have different beta values.
    good=bs<=limit+1e-6
    d=dist[:,good,:]
    lowest=d.min(axis=1)
    ind=np.argmin(d,axis=1)
    i=np.argmin(lowest.max(axis=1))
    same=np.min(d.max(axis=2),axis=1)
    both=np.where(lowest.max(axis=1)<=500)[0]
    return dict(maxBeta=limit,crest=[point(ix,ind[ix,k],k) for k in range(2)],
        shared=[point(i,ind[i,k],k) for k in range(2)],
        sameBetaWorst=round(float(same.min()),1),
        first=float(ts[both[0]]) if len(both) else None,
        last=float(ts[both[-1]]) if len(both) else None)
result=dict(testCount=len(q),timeCount=len(ts),betaCount=len(bs),
            caps=[cap(v) for v in [10,30,100,300,1000,3000,10000]],
            series=[exact(j) for j in range(len(bs))],vacuum=exact(None))
for c in result['caps']:
    print(c['maxBeta'],'high',[(p['beta'],p['miss']) for p in c['crest']], 'later',[(p['t'],p['beta'],p['miss']) for p in c['shared']], 'thresholds',c['first'],c['last'],'single beta',c['sameBetaWorst'])
print('vacuum',result['vacuum'])
(public/'elevator-limits.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False))

