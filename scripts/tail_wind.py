"""Joint wind limits for trim and linked elevator-loss cases. See docs/tail-load.md."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter
import numpy as np

import tail_load as L
from tail_load import S, R, I, O, MODES, WAY, PROXY, adaptive

OUT = O.DATA / 'tail-wind.json'
TRIM = 'trim run, slow rate'
LIMITS = {'calm':0., 'half':2.5, 'usual':5., 'double':10., 'lower':5., 'after':5.}
TIME_COLUMNS = ((25,15.),(29,15.),(37,20.))


def setup():
    global PRIOR, TRIMS
    L.setup()
    PRIOR=json.loads((O.DATA/'tail-forces.json').read_text())
    TRIMS=json.loads(R.OUT.read_text())['modes']


def timing(p, post, inverse=False):
    # Map each free start fraction into the permitted interval.
    y=np.atleast_2d(p).copy()
    low=0. if post else np.maximum(-10.,I.START-y[:,11])
    for i,high in TIME_COLUMNS:
        value=(y[:,i]-low)/(high-low) if inverse else low+y[:,i]*(high-low)
        y[:,i]=np.where(y[:,i-1]!=0.,value,0.)
    return y


def verify(mode,key,limit,p,tail):
    cap=LIMITS[limit]
    assert abs(p[24])<=cap and abs(p[28])<=cap
    assert p[6]<=.13
    if limit=='lower':
        assert p[6]<=.11 and p[36]<=0.
    for i,high in TIME_COLUMNS:
        assert -10.<=p[i]<=high
        assert p[i]+p[11]>=I.START-1e-8
        if limit=='after':
            assert p[i]>=0.
    np.testing.assert_allclose(timing(timing(p,limit=='after',True),limit=='after')[0],p,atol=1e-8)
    if key!='trim':
        return L.verify(mode,'nominal',key,p,tail)
    R.seed(p,TRIM)
    g=R.schedule(mode,R.STEP)
    score,parts=adaptive(g,p,tight=True)
    fixed=I.verify(g,p)
    return dict(mode=mode,start=p[4],fixed=round(fixed,5),adaptive=round(score,5),
                parts=parts,params=p.tolist())


def run(job, existing=None):
    mode,key=job
    if key=='trim':
        f=R.schedule(mode,R.STEP)
        cfg=S.CASES[TRIM]
        prev=[R.seed(np.array(TRIMS[mode][TRIM][k]['params']),TRIM) for k in (WAY,'thrust change')]
    else:
        f=L.Linked(mode,'nominal')
        cfg=S.CASES[PROXY] | dict(stability=key,firm=f.coefficients['dCma']/key,size=f.loads)
        prior=next(v['cases'] for v in PRIOR if v['mode']==mode and v['start']==key)
        prev=[]
        for k in ('TWD','TD'):
            seed=R.seed(np.array(prior[k]['params']),PROXY)
            seed[12]=prior[k]['tail']
            prev.append(seed)
    # Test for a missed solution. A narrower search gave a lower score
    # than its parent on the first pass. Reuse all six sets of starting
    # parameters, including the strongest wind case, in a second pass.
    if existing is not None:
        prev=[]
        for v in existing.values():
            w=R.seed(np.array(v['params']),TRIM if key=='trim' else PROXY)
            if key!='trim':
                w[12]=v['tail']
            prev.append(w)
    direct=f.call
    result={}
    for limit,cap in LIMITS.items():
        post=limit=='after'
        opt=S.TIGHT | (S.MODEST if limit=='lower' else S.THRUST) | cfg
        if cap:
            opt |= S.wind('wz',(-cap,cap)) | S.wind('wx',(-cap,cap))
        for i,_ in TIME_COLUMNS:
            if S.NAMES[i] in opt:
                opt[S.NAMES[i]]=(0.,1.)
        f.call=lambda p,**kw: direct(timing(p,post),**kw)
        warm=[timing(v,post,True)[0] for v in prev]
        fit=(f.fit(opt,seeds=R.SEEDS,warm=warm) if existing is None else
             f.fit(opt,seeds=(3,),starts=0,warm=warm))
        raw=timing(fit['p'],post)[0]
        v=verify(mode,key,limit,raw if key=='trim' else f.convert(raw)[0],None if key=='trim' else raw[12])
        assert abs(v['fixed']-fit['misfit'])<1e-5
        if key=='trim':
            v.update(rate=fit['rate'],effect=fit['effect'])
        v['spread']=round(fit['spread'],5)
        if existing is not None:
            old=existing[limit]
            if old['fixed']<v['fixed']:
                v=old.copy()
            v.update(first=old['adaptive'],spread=old['spread'])
        result[limit]=v
        if limit in ('half','usual'):
            prev.append(timing(fit['all'],post)[0])
        print(mode,key,limit,v['adaptive'],v['spread'],round(raw[24],3),round(raw[28],3),flush=True)
    return dict(mode=mode,key=key,cases=result)


def refine(row):
    return run((row['mode'],row['key']),row['cases'])


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--workers',type=int,default=3)
    args=parser.parse_args()
    jobs=[(m,k) for m in MODES for k in (-.24,-.22,'trim')]
    if args.check:
        setup()
        for job,z in zip(jobs,json.loads(OUT.read_text()),strict=True):
            assert job==(z['mode'],z['key']) and list(z['cases'])==list(LIMITS)
            for k,v in z['cases'].items():
                p=np.array(v['params'])
                check=verify(*job,k,p,v.get('tail'))
                for name in ('adaptive','fixed','parts'):
                    np.testing.assert_allclose(check[name],v[name],atol=1e-5)
                if job[1]=='trim':
                    assert abs(np.radians(p[12])*p[3]+v['rate']*v['effect']*p[13])<1.e-8
        print('Verified 36 constrained wind tests.')
        return
    start=perf_counter()
    with Pool(args.workers,initializer=setup) as pool:
        rows=pool.map(run,jobs,chunksize=1)
        rows=pool.map(refine,rows,chunksize=1)
    print('elapsed',perf_counter()-start)
    OUT.write_text(json.dumps(rows,allow_nan=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
