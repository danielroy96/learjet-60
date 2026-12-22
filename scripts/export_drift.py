"""Score the forward predictions against the eight map pins. No endpoint warping."""
from drift import *
from pathlib import Path

PERIOD=64172.75
EARLY=64096.99
MAYDAY=64109
CUTOFF=500
def runs(mask):
    good=np.where(mask)[0]
    if not len(good):return []
    return [[float(times[g[0]]),float(times[g[-1]])] for g in np.split(good,np.where(np.diff(good)>1)[0]+1)]

def validate():
    # Closed form from rest in a constant-density, uniformly moving air mass.
    rho=1.1
    constant=np.empty_like(air)
    constant.reshape(-1,4)[:]=[2,-1,0,rho]
    src=np.array([[64000,0,0,11000,2,-1,0]]*len(beta),dtype=float)
    params=np.zeros((len(src),7));params[:,0]=beta
    trials=invoke(src,params,volume=constant)
    v=np.sqrt(2*beta*9.80665/rho)
    u=9.80665*11000/v**2
    expected=v/9.80665*(u+np.log1p(np.sqrt(1-np.exp(-2*u))))
    delta=np.abs(trials[:,2]-64000-expected)
    print('Uniform-atmosphere check, max time error (s)',delta.max())
    assert delta.max()<.1 and np.max(np.abs(trials[:,0]-2*expected))<.2
    # With wind and velocity rotated together this also checks the vector convention.
    assert np.max(np.abs(trials[:,1]+expected))<.1
    # Check sensitivity of the sweep's endpoints to step size.
    sample=np.arange(0,len(times),21)
    test=beta[::10]
    q=np.repeat(launches[sample],len(test),axis=0)
    params=np.zeros((len(q),7));params[:,0]=np.tile(test,len(sample))
    a=invoke(q,params,precision=1)
    b=invoke(q,params,precision=.5)
    e=np.linalg.norm(a[:,:2]-b[:,:2],axis=1)
    print('Refinement check (m), count, median, max',len(q),np.median(e),np.max(e))
    assert e.max()<10
    return dict(cases=len(q),maxMissChange=round(float(np.max(e)),2),maxTimeError=round(float(delta.max()),4))

def data_for(name,params,common=None,volume=air):
    if common is None:
        grid=model(name,params,volume=volume)
        bs=beta
    else:
        grid=model(name,params,volume=volume,betas=np.array([common],dtype=float))
        bs=[common]
    assert np.isfinite(grid).all()
    selected=[]
    for i,hit in enumerate(targets):
        d=np.linalg.norm(grid[:,:,:2]-hit,axis=-1)
        j,k=np.unravel_index(d.argmin(),d.shape)
        # Draw a separate, finer integration at the minimum of the discrete search.
        traj=single(launches[j],bs[k],params,precision=.35,volume=volume)
        end=traj[-1]
        miss=np.linalg.norm(end[1:3]-hit)
        assert abs(miss-d[j,k])<10
        compact=np.column_stack([np.round(traj[:,0]-times[j],3),np.round(traj[:,1:4],1)])
        best=d.min(axis=1)
        selected.append(dict(id=i+1,release=times[j],beta=round(float(bs[k]),3),
            miss=round(float(miss),1),touch=round(float(end[0]),3),path=compact.tolist(),
            edge=bool(common is None and (k==0 or k==len(bs)-1)),
            timeEdge=bool(j==0 or j==len(times)-1),
            windows=runs(best<=CUTOFF),near=runs(best<=250),wide=runs(best<=1000),
            priorMin=round(float(best[times<=EARLY].min())),
            maydayMin=round(float(best[times<=MAYDAY].min()))))
    print(name,'releases (s to final fix)',[round(float(PERIOD-x['release']),1) for x in selected],'miss m',[round(x['miss']) for x in selected],flush=True)
    best=np.array([np.linalg.norm(grid[:,:,:2]-hit,axis=-1).min(axis=1) for hit in targets])
    report={}
    for k,ids in {'all':range(8),'leftElevator':[0,4],'rightFin':[1,6]}.items():
        worst=best[list(ids)].max(axis=0)
        m=worst.argmin()
        report[k]={'release':float(times[m]),'minimax':round(float(worst[m])),
                   'windows':runs(worst<=CUTOFF)}
    return selected,report

def common_limits():
    # Deliberately relax the shared-assumption constraint. Independently changing
    # the wind for co-located releases is a test for overfitting, not one weather field.
    scores=[]
    for key,params in CHECKS.items():
        grid=model(key,params)
        scores.append([np.linalg.norm(grid[:,:,:2]-hit,axis=-1).min(axis=1) for hit in targets])
    d=np.array(scores)
    summary={}
    for case,which in [('varyLift',[0,*range(9,17)]),('varyAll',range(17))]:
        best=d[list(which)].min(axis=0).max(axis=0)
        k=best.argmin()
        summary[case]={'release':float(times[k]),'minimax':round(float(best[k]))}
    return summary

if __name__=='__main__':
    output={'checks':validate(),'scenarios':{},'joint':{},'sweep':{'times':len(times),'betas':len(beta),'models':len(CHECKS)}}
    for name,condition in CHECKS.items():
        output['scenarios'][name],output['joint'][name]=data_for(name,condition)
    for b in [5,20,100]:
        output['scenarios'][f'fixed{b}'],output['joint'][f'fixed{b}']=data_for(f'fixed{b}',BASE,b)
    output['limits']=common_limits()
    out=Path('public/data/drift.json')
    out.write_text(json.dumps(output,allow_nan=False,separators=(',',':')).replace('.0,',',').replace('.0]',']'))
    print('Written',out.stat().st_size,'bytes')
