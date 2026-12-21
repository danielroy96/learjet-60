"""Test the alternative of sustained, directional gliding of the two elevator groups."""
import json
import numpy as np
from drift import air, beta, invoke, single, BASE, targets
from local_air import BASE as data, releases
import sys

# Do not select a preferred direction based on the target before solving.
bearings=np.arange(0,360,5)
ratios=np.arange(1,41)*.05
rat,deg,bs=np.meshgrid(ratios,bearings,beta,indexing='ij')
cases=np.zeros((rat.size,7))
cases[:,0]=bs.ravel()
cases[:,5]=rat.ravel()*np.sin(np.deg2rad(deg.ravel()))
cases[:,6]=rat.ravel()*np.cos(np.deg2rad(deg.ravel()))
ids=[0,4]
t=64094.95
launch=releases(np.array([t]))[0]

def analytic():
    # A steady glide is an exact solution in still air of constant density.
    # L/D = horizontal speed / vertical speed. Gravity balances the vector
    # sum of lift and drag. Keep initial state well inside the model grid.
    rho=1.125
    field=np.zeros_like(air)
    field[3::4]=rho
    starts=[];check=[];expected=[]
    for b in [1,10,100,300]:
        for r in [0,.1,.55,1,1.5,2]:
            for az in np.deg2rad([0,33,90,160,225,289]):
                vel=np.sqrt(2*b*9.80665/rho/np.sqrt(1+r*r))
                w=vel/np.sqrt(1+r*r)
                e,n=r*np.sin(az),r*np.cos(az)
                starts.append([t,0,0,1000,w*e,w*n,-w])
                check.append([b,0,0,0,0,e,n])
                expected.append([1000*e,1000*n,t+1000/w])
    got=invoke(np.array(starts),np.array(check),.55,field,True)
    err=np.abs(got-np.array(expected)).max(axis=0)
    assert np.max(err)<1e-5
    print('Analytic',len(starts),'max errors',err,flush=True)
    return dict(n=len(starts),delta=err.tolist())

def calculate(delay=0,weather=air):
    # Optional free fall before a directional glide sets in, independent of beta.
    paths=[]
    if delay:
        for b in beta:
            fall=single(launch,b,BASE,.35,volume=weather)
            ts=fall[:,0]
            p=[np.interp(t+delay,ts,col) for col in fall.T]
            paths.append(np.concatenate([fall[ts<t+delay],np.array([p])],axis=0))
        starts=np.tile(np.array([p[-1] for p in paths]),(len(ratios)*len(bearings),1))
    else:
        starts=np.broadcast_to(launch,cases.shape)
    grid=invoke(starts,cases,.7,glide=True,volume=weather).reshape((*rat.shape,3))
    print('Grid',grid.shape,'delay',delay,'left domain',np.count_nonzero(~np.isfinite(grid[...,0])),flush=True)
    d=np.linalg.norm(grid[...,None,:2]-targets[None,None,None,ids,:],axis=-1)
    bad=~np.isfinite(d)
    d[bad]=np.inf
    assert (np.isfinite(d).any(axis=(1,2))).all()
    minima=d.min(axis=(1,2))
    def describe(i,j,k,u,include_path=False):
        b=beta[k]
        az=bearings[j]
        r=ratios[i]
        miss=d[i,j,k,u]
        vals=cases[np.ravel_multi_index((i,j,k),rat.shape)]
        pt=paths[k][-1] if delay else launch
        run=single(pt,b,vals[1:],.28,glide=True,volume=weather)
        if delay:run=np.concatenate([paths[k][:-1],run],axis=0)
        err=np.linalg.norm(run[-1,1:3]-targets[ids[u]])
        # Save second integration. Grid precision need only locate the trial.
        result=dict(id=ids[u]+1,release=t,ratio=round(float(r),2),toward=int(az),
            beta=round(float(b),3),miss=round(float(err),1),touch=round(float(run[-1,0]),3),
            refine=round(float(abs(err-miss)),3),edge=bool(k==0 or k==len(beta)-1),
            timeEdge=False,forced=True,windows=[])
        if include_path:
            result['path']=np.column_stack([np.round(run[:,0]-t,3),np.round(run[:,1:4],1)]).tolist()
        return result
    def first(u,threshold=500):
        found=np.where(minima[:,u]<=threshold)[0]
        if not len(found):return None
        i=found[0]
        j,k=np.unravel_index(np.argmin(d[i,:,:,u]),d.shape[1:3])
        return describe(i,j,k,u)
    # Hold azimuth and L/D fixed for both. Only beta can differ.
    pair_dist=d.min(axis=2).max(axis=2)
    i,j=np.unravel_index(np.argmin(pair_dist),pair_dist.shape)
    pair=[describe(i,j,d[i,j,:,u].argmin(),u,True) for u in range(2)]
    independent=[first(u) for u in range(2)]
    print('First ≤500 m',independent,flush=True)
    print('Best common', [{k:v for k,v in p.items() if k!='path'} for p in pair],flush=True)
    return dict(delay=delay,n=len(cases),invalid=int(bad[...,0].sum()),
                minima=minima.round(1).tolist(),common=pair_dist.min(axis=1).round(1).tolist(),
                independent=independent,pair=pair)
if __name__=='__main__' and sys.argv[1:]==['--radar']:
    from glide_sensitivity import adjusted
    results=[calculate(s,adjusted) for s in (0,15,60)]
    for test in results:
        for p in test['pair']: del p['path']
    (data/'glide-weather.json').write_text(json.dumps(results,separators=(',',':'),allow_nan=False))
elif __name__=='__main__':
    ans=dict(analytic=analytic(),ratios=ratios.round(2).tolist(),directions=bearings.tolist(),
             tests=[calculate(s) for s in (0,15,60)])
    (data/'glide-check.json').write_text(json.dumps(ans,separators=(',',':'),allow_nan=False))

