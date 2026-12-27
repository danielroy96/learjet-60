"""Continue frozen early-fit parameters through 17:48:43. See docs/tail-load.md."""
import json
import argparse
from multiprocessing import Pool

from scipy.integrate import solve_ivp
import numpy as np

from pitch_adaptive import dynamics
import tail_load as L
from tail_load import R, S, O, MODES, WAY

OUT = O.DATA/'tail-continue.json'
CASES = {'trim':'trim run, slow rate', 'steps':'three stages, any size',
         'abrupt':'sudden loss of pitch stability'}
LINKED = [-.40, -.24, -.22, -.20]


def setup():
    global LATE, FIRST, REF
    R.initial()
    LATE = S.real(late=True)
    FIRST = json.loads(L.OUT.read_text())['fits']
    REF = json.loads(R.OUT.read_text())['modes']


def reports():
    k = LATE.t>S.T1
    assert k.sum()==12
    return LATE.t[k], LATE.seen[k,:3]


def run(job):
    mode,key,bank = job
    f=R.schedule(mode,R.STEP)
    if key in CASES:
        p=np.array(REF[mode][CASES[key]][WAY]['params'])
    else:
        record=next(v for v in FIRST if v['mode']==mode and v['case']=='nominal' and v['start']==key)
        p=np.array(record['params'])
        f.dCla=L.coefficients()['dCla']
        f.dCmq=record['damping_change']
    return forecast(f,p,mode,key,bank)


def forecast(f,p,mode,key,bank):
    t,obs=reports()
    epoch=f.times[0]
    initial,early=dynamics(f,p)
    def phi(at):
        return float(np.interp(at,*LATE.tilt))*bank
    _,continuation=dynamics(f,p,bank=phi)
    def solve(max_step):
        options=dict(method='DOP853',max_step=max_step,rtol=2e-11,atol=1e-11)
        a=solve_ivp(early,(0.,S.T1-epoch),initial,**options)
        assert a.success
        b=solve_ivp(continuation,(S.T1-epoch,S.END-epoch),a.y[:,-1],t_eval=t-epoch,**options)
        assert b.success and np.isfinite(b.y).all()
        return b.y[[1,0,2]].T
    pred=solve(.025)
    drop=pred-obs
    extra=solve(.0125)
    # Check with the independently coded time marcher at two step sizes.
    checks=[]
    for step in [.0125,.003125]:
        arr=np.arange(epoch,S.END+step/2,step)
        roll=np.where(arr<S.T1,0.,np.interp(arr,*LATE.tilt)*bank)
        g=S.Flight(t,np.column_stack([obs,np.zeros(len(obs))]),f.state,f.air,late=True,
                   tilt=(arr,roll),start=epoch,step=step)
        g.dCla,g.dCmq=f.dCla,f.dCmq
        g.released=f.released
        path=g.call(p,path=True)[0]
        q=np.stack([np.interp(t,g.times,path[:,i]) for i in range(3)],axis=1)
        checks.append(np.abs(q-pred).max(0))
    return dict(mode=mode,case=key,bank=bank,predicted=pred.round(5).tolist(),
                rms=np.sqrt(np.mean(drop**2,axis=0)).round(5).tolist(),last=drop[-1].round(5).tolist(),
                tolerance=np.abs(extra-pred).max(axis=0).tolist(),steps=np.array(checks).round(6).tolist())

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workers',type=int,default=3)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    setup()
    t,obs=reports()
    jobs=[(m,k,b) for b in (0.,1.) for m in MODES for k in [*CASES,*LINKED]]
    with Pool(args.workers,initializer=setup) as pool:
        rows=pool.map(run,jobs,chunksize=1)
    for r in rows:
        print(r['bank'],r['mode'],r['case'],r['last'],flush=True)
    print('max adaptive sensitivity',np.max([r['tolerance'] for r in rows],axis=0))
    print('max fixed-step difference',np.max([r['steps'] for r in rows],axis=0))
    d=dict(cut=S.T1,columns=['height_m','speed_m_s','vertical_m_s'],time=t.tolist(),
           observed=obs.round(6).tolist(),bank=np.degrees(np.interp(t,*LATE.tilt)).round(4).tolist(),fits=rows)
    if args.check:
        a=json.loads(OUT.read_text())
        for r,v in zip(rows,a['fits'],strict=True):
            for k in ('predicted','rms','last','steps'):
                np.testing.assert_allclose(r[k],v[k],atol=1e-5)
        assert d['time']==a['time'] and d['observed']==a['observed']
        return
    OUT.write_text(json.dumps(d,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
