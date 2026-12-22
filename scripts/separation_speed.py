"""How dependent is the elevator comparison on inheriting the aircraft velocity?

Search entire spheres of instantaneous relative release velocities, one impulse
per target. Keep the original wind, quadratic drag and gravity throughout. Run
from the project root after local_air.py. See docs/separation-speed.md.
"""
from pathlib import Path
from time import perf_counter
import itertools
import json
import numpy as np
from scipy.spatial import ConvexHull
from drift import invoke, beta, targets, releases

FOLDER=Path("public/data")
IDS=[0,4]
TIMES=[64094.95,64119.,64132.,64148.,64149.5]
CAPS=[100,300,10000]
SPEEDS=[0,10,30,60,100,150]
BETAS=np.r_[beta,np.geomspace(300,10000,49)[1:]]

def directions(depth):
    """Subdivide a regular icosahedron. Keep original vertices and antipodes."""
    phi=(1+5**.5)/2
    vs=np.array([np.roll([0.,i,j*phi],k)
                 for i,j,k in itertools.product((-1,1),(-1,1),range(3))])
    vs/=np.linalg.norm(vs,axis=1)[:,None]
    for _ in range(depth):
        faces=ConvexHull(vs).simplices
        edges=np.vstack([faces[:,[0,1]],faces[:,[0,2]],faces[:,[1,2]]])
        mid=vs[np.unique(np.sort(edges,axis=1),axis=0)].sum(axis=1)
        vs=np.vstack([vs,mid/np.linalg.norm(mid,axis=1)[:,None]])
    assert len(vs)==10*4**depth+2 and np.allclose(vs.sum(axis=0),0.)
    return vs

def run(state,velocity,bs,step):
    q=np.broadcast_to(state,(len(velocity),7)).copy()
    q[:,4:]+=velocity
    coeff=np.zeros_like(q)
    coeff[:,0]=bs
    return invoke(q,coeff,step)

def choose(state,vs,bs,out,limit,k):
    target=targets[IDS[k]]
    dist=np.linalg.norm(out[:,:2]-target,axis=1)
    j=np.nanargmin(np.where(bs<=limit,dist,np.inf))
    x,y,t=out[j]
    return dict(id=IDS[k]+1,miss=round(float(dist[j]),1),beta=round(float(bs[j]),4),
          speed=round(float(np.linalg.norm(vs[j])),2),delta=vs[j].round(4).tolist(),
          east=round(float(x),1),north=round(float(y),1),fall=round(float(t-state[0]),2))

def sweep(state,depth=2,details=True):
    start=perf_counter()
    dirs=directions(depth)
    # Compute one direction sample only for the zero increment.
    samples=np.vstack([np.zeros((1,3))]+[v*dirs for v in SPEEDS[1:]])
    vs=np.repeat(samples,len(BETAS),axis=0)
    bs=np.tile(BETAS,len(samples))
    out=run(state,vs,bs,.65)
    good=np.isfinite(out[:,0])
    result=[]
    distances=np.linalg.norm(out[:,None,:2]-targets[None,IDS,:],axis=-1).reshape(len(samples),len(BETAS),2)
    distances[~np.isfinite(distances)]=np.inf
    # Include all smaller sampled magnitudes within each speed ceiling.
    for i,v in enumerate(SPEEDS):
        n=(1+i*len(dirs))*len(BETAS)
        rows=[]
        for cap in CAPS:
            # First minimise each group's distance over its own possible beta.
            # Then either share or independently optimise the velocity change.
            each=distances[:1+i*len(dirs),BETAS<=cap,:].min(axis=1)
            common=float(each.max(axis=1).min())
            separate=float(each.min(axis=0).max())
            assert common>=separate
            item=dict(cap=cap,common=common,free=separate)
            if details:
                item['group']=[choose(state,vs[:n],bs[:n],out[:n],cap,k) for k in range(2)]
            rows.append(item)
        result.append(dict(ceiling=v,rows=rows))
    if not details:
        return dict(time=float(state[0]),count=len(vs),invalid=int(np.sum(~good)),cases=result)
    print(state[0],"trials",len(vs),"invalid",np.sum(~good),"s",round(perf_counter()-start,1),flush=True)
    for c,row in enumerate(rows):
        print(CAPS[c],[[round(p["miss"]) for p in r["rows"][c]["group"]] for r in result],flush=True)
    # Repeat only selected solutions with a smaller step, using the exact
    # starting values, to check convergence separately from grid resolution.
    pairs=[p for r in result for row in r['rows'] for p in row['group']]
    actual=[]
    for p in pairs:
        vec=np.array(p['delta'])
        v=dirs[np.argmax(dirs@vec)]*p['speed']
        b=BETAS[np.argmin(abs(BETAS-p['beta']))]
        actual.append([*v,b])
    data=np.array(actual)
    baseline=run(state,data[:,:3],data[:,3],.65)
    refined=run(state,data[:,:3],data[:,3],.325)
    err=np.linalg.norm(baseline[:,:2]-refined[:,:2],axis=1)
    assert np.isfinite(err).all()
    return dict(time=float(state[0]),initial=state[4:].round(3).tolist(),
                count=len(vs),invalid=int(np.sum(~good)),cases=result,
                integrationCheckM=round(float(np.max(err)),4))

def intervals(ts,keep):
    # Never bridge a failed sample when a second disjoint interval would fit.
    ix=np.flatnonzero(keep)
    if not len(ix):return []
    return [[float(ts[chunk[0]]),float(ts[chunk[-1]])]
        for chunk in np.split(ix,np.flatnonzero(np.diff(ix)>1)+1)]

def scan(details):
    # Whole seconds across the descent. Use quarter seconds around the turn.
    ts=np.unique(np.r_[TIMES,np.arange(64095.,64173.),np.arange(64136.,64160.,.25),64172.75])
    keyed={r["time"]:r for r in details}
    start=perf_counter()
    for j,s in enumerate(releases(ts)):
        if s[0] not in keyed:
            keyed[s[0]]=sweep(s,details=False)
        if j%10==0:print('grid',j+1,'of',len(ts),'elapsed',round(perf_counter()-start),flush=True)
    runs=[keyed[t] for t in ts]
    summary=[]
    for i,v in enumerate(SPEEDS):
        rows=[]
        for j,cap in enumerate(CAPS):
            row={"cap":cap}
            for mode in ["free","common"]:
                score=np.array([r['cases'][i]['rows'][j][mode] for r in runs])
                k=score.argmin()
                row[mode]=dict(miss=round(float(score[k]),1),release=float(ts[k]),
                              within=intervals(ts,score<=500))
            rows.append(row)
        summary.append(dict(ceiling=v,rows=rows))
    return dict(times=ts.tolist(),tests=summary,count=sum(r['count'] for r in runs),
                invalid=sum(r['invalid'] for r in runs))

if __name__=="__main__":
    tests=[sweep(s) for s in releases(np.array(TIMES))]
    check=sweep(releases(np.array(TIMES[:1]))[0],depth=3)
    check['directions']=len(directions(3))
    print('max half step change, m',max(t['integrationCheckM'] for t in tests+[check]),flush=True)
    output=dict(directions=len(directions(2)),betas=len(BETAS),tests=tests,crestCheck=check,scan=scan(tests))
    for test in tests+[check]:
        for case in test['cases']:
            for row in case['rows']:
                for mode in ['common','free']:
                    row[mode]=round(row[mode],1)
    print('sampled',output['scan']['count'],'invalid',output['scan']['invalid'],flush=True)
    (FOLDER/'separation-speed.json').write_text(json.dumps(output,allow_nan=False,separators=(',',':'))+'\n')
