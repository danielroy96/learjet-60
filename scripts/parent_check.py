"""Could one elevator piece depart early and split into the two groups later?
Deliberately broad diagnostic only. No glide and no breakup impulse. The state
handed to each child is interpolated along the unmodified parent trajectory.
"""
import numpy as np
import json
from drift import releases, targets, BASE, single, invoke, beta
from local_air import BASE as public

# Start with a split 0.2 seconds after release and also test later splits
# as a fraction of the full fall time. Reuse the reference atmosphere.
bs=np.r_[beta[::2],np.geomspace(300,1e4,25)[1:]]
delays=[.2,.5,1,2,3,5,8,10,15,20,25,30,40,50,60,90,120,180,240,300]
def after(t):
    state=releases(np.array([t]))[0]
    tests=[]
    for b in bs:
        flight=single(state,b,BASE,.35)
        elapsed=flight[:,0]-t
        ts=np.unique(np.r_[delays,np.arange(.05,1,.05)*elapsed[-1]])
        ts=ts[ts<elapsed[-1]]
        for dt in ts:
            pt=np.array([np.interp(dt,elapsed,col) for col in flight.T])
            tests.append((b,dt,pt))
    starts=np.array([s for _,_,s in tests])
    parents=np.array([v[0] for v in tests])
    children=np.repeat(starts,len(bs),axis=0)
    conditions=np.zeros((len(children),7));conditions[:,0]=np.tile(bs,len(tests))
    ends=invoke(children,conditions,.65).reshape((len(tests),len(bs),3))
    assert np.isfinite(ends).all()
    dist=np.linalg.norm(ends[:,:,None,:2]-targets[None,None,[0,4],:],axis=-1)
    def best(cap):
        d=np.where(((parents[:,None]<=cap)&(bs[None,:]<=cap))[:,:,None],dist,np.inf)
        x=int(np.argmin(d.min(axis=1).max(axis=1)))
        sel=d[x].argmin(axis=0)
        b,dt,s=tests[x]
        result=dict(cap=cap,beta=round(float(b),3),delay=round(float(dt),2),
            split=[round(float(v),2) for v in s[1:4]],
            childBeta=np.round(bs[sel],3).tolist(),
            miss=[round(float(dist[x,i,k])) for k,i in enumerate(sel)],
            independent=np.round(d.min(axis=(0,1))).astype(int).tolist())
        return result
    cases=[best(v) for v in [30,100,300,10000]]
    print(t,'child trials',len(children),[(v['cap'],v['delay'],v['beta'],v['miss']) for v in cases],flush=True)
    return dict(t=t,parents=len(bs),starts=len(tests),trials=len(children),cases=cases)
if __name__=='__main__':
    later=json.loads((public/'drift.json').read_text())['joint']['main']['leftElevator']['release']
    results=[after(t) for t in [64094.95,64096.99,64119.,later]]
    (public/'parent-check.json').write_text(json.dumps(results,allow_nan=False,separators=(',',':')))

