"""Counterfactual tests for groups 1 and 5. Stress the release-at-onset hypothesis.
Each wider sensitivity run relaxes one assumption at a time. No fitted force or
velocity offset should be interpreted as a measurement.
"""
from drift import *
from local_air import BASE as DATA
from pathlib import Path

IDS=[0,4]
test_times=np.array([64094.95,64096.99,64109.,64119.,64132.,64148.,64150.])
def evaluate_at(t):
    state=releases(np.array([t]))[0]
    c=np.array([[b,*val] for val in CHECKS.values() for b in beta],dtype='float64')
    q=np.broadcast_to(state,(len(c),7))
    out=invoke(q,c).reshape((len(CHECKS),len(beta),3))
    d=np.linalg.norm(out[None,:,:,:2]-targets[IDS,None,None,:],axis=-1)
    return {'t':t,'x':round(state[1]),'y':round(state[2]),'h':round(state[3]),
            'base':d[:,0,:].min(axis=1).round().astype(int).tolist(),
            'suite':d.min(axis=(1,2)).round().astype(int).tolist()}

def wider(t,mode):
    bs=beta[::2]
    heads=np.arange(0,360,10)
    lengths=np.arange(1,26,dtype=float)*(1 if mode=='wind' else .05)
    items=[]
    for mag in lengths:
        for theta in np.deg2rad(heads):
            e,n=np.sin(theta)*mag,np.cos(theta)*mag
            params=[0,e,n,0,0,0] if mode=='wind' else [0,0,0,0,e,n]
            items.extend([[b,*params] for b in bs])
    c=np.array(items,dtype='float64')
    state=releases(np.array([t]))[0]
    q=np.broadcast_to(state,(len(c),7))
    out=invoke(q,c).reshape((len(lengths),len(heads),len(bs),3))
    result=[]
    shared=[]
    for loc in targets[IDS]:
        d=np.linalg.norm(out[:,:,:,:2]-loc,axis=-1)
        best=np.nanmin(d,axis=(1,2))
        shared.append(np.nanmin(d,axis=2))
        j=np.where(best<=500)[0]
        first=None
        if len(j):
            j=j[0]
            k,m=np.unravel_index(np.nanargmin(d[j]),d[j].shape)
            first={'speed' if mode=='wind' else 'ratio':round(float(lengths[j]),2),
                'toward':int(heads[k]),'beta':round(float(bs[m]),2),
                'duration':round(float(out[j,k,m,2]-t)), 'miss':round(float(best[j]))}
        result.append({'first':first,'minima':best.round().astype(int).tolist()})
    print('larger stress',mode,t,[s['first'] for s in result],'out of domain',np.isnan(out[...,0]).sum(),flush=True)
    dmax=np.maximum(*shared)
    ik=np.unravel_index(np.nanargmin(dmax),dmax.shape)
    joint={'magnitude':round(float(lengths[ik[0]]),2),'toward':int(heads[ik[1]]),'worst':round(float(dmax[ik])),
           'miss':[round(float(d[ik])) for d in shared]}
    print('shared',joint,flush=True)
    return {'t':t,'mode':mode,'targets':result,'joint':joint,'invalid':int(np.isnan(out[...,0]).sum())}

def paired(t):
    # Force the two left elevator groups to share one release instant, then
    # select independent beta values in the original (unshifted) atmosphere.
    state=releases(np.array([t]))[0]
    results=[]
    for i in IDS:
        c=np.array([[b,*BASE] for b in beta])
        out=invoke(np.broadcast_to(state,(len(c),7)),c)
        j=np.argmin(np.linalg.norm(out[:,:2]-targets[i],axis=1))
        trace=single(state,beta[j],BASE,precision=.35)
        miss=np.linalg.norm(trace[-1,1:3]-targets[i])
        compact=np.column_stack([np.round(trace[:,0]-t,3),np.round(trace[:,1:4],1)])
        results.append(dict(id=i+1,release=float(t),beta=round(float(beta[j]),3),
            miss=round(float(miss),1),touch=round(float(trace[-1,0]),3),path=compact.tolist(),
            edge=bool(j==0 or j==len(beta)-1),timeEdge=False,windows=[],forced=True))
    return results

if __name__=='__main__':
    exact=[evaluate_at(t) for t in test_times]
    print(exact,flush=True)
    wide=[wider(t,k) for t in test_times[:2] for k in ['wind','lift']]
    later=json.loads((DATA/'drift.json').read_text())['joint']['main']['leftElevator']['release']
    pair={'earlyPair':paired(64094.95),'latePair':paired(later)}
    (DATA/'elevator.json').write_text(json.dumps({'fixed':exact,'wide':wide,'pair':pair},allow_nan=False,separators=(',',':')))
