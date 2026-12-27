"""Further solver starts and continuity checks on partial elevator loss."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np
import retained_mass as M
from retained_mass import A
from partial_loss import C,L,O,R,S,W,PROXY,WAY
from fetch import path

OUT=O.DATA/'section-response.json'
CACHE=path('section-restarts')
FIELDS=('mode','case','level','variant')


def key(r):
    return tuple(r[k] for k in FIELDS)


def source():
    cases=[]
    for file in (A.OUT,M.OUT):
        for r in json.loads(file.read_text())['fits']:
            if (r['case'].split('-')[0] in M.SHAPES and r['variant'] in ('nominal','light')
                    and r['level'] in ('anchor','weak','positive','adjusted')):
                cases.append(r)
    assert len(cases)==len(set(map(key,cases)))==132
    return cases


def alternative(row,rows):
    # All fits of the same shape and initial slope, plus up to four
    # lower-score cases in the same range of final static derivatives.
    def predicted(r):
        return r.get('ref',{}).get('total',r['final'])
    near=[other for other in rows if other['level']==row['level'] and
          other['case'].split('-')[0]==row['case'].split('-')[0]]
    extra=sorted([v for v in rows if v['mode']==row['mode'] and v not in near
                  and abs(predicted(v)-predicted(row))<.022],key=lambda v:v['adaptive'])
    return near+extra[:4]


def optimize(job,neighbors):
    mode,k,level,variant=job
    model,initial,load,start=A.settings(job)
    f=L.Linked(mode,k,model,start)
    f.loads=load
    cfg=S.HELP[WAY]|S.CASES[PROXY]|dict(stability=initial,firm=model['dCma']/initial,size=f.loads)
    for i,_ in W.TIME_COLUMNS:
        cfg[S.NAMES[i]]=(0.,1.)
    direct=f.call
    f.call=lambda p,**opt:direct(W.timing(p,False),**opt)
    warm=[]
    for v in neighbors:
        seed=R.seed(np.array(v['params']),PROXY)
        seed[12]=v['tail']
        warm.append(W.timing(seed,False,True)[0])
    fit=f.fit(cfg,seeds=(3,),starts=0,warm=warm)
    raw=W.timing(fit['p'],False)[0]
    p=f.convert(raw)[0]
    result=L.verify(mode,k,initial,p,raw[12],model,load,start)
    assert abs(result['fixed']-fit['misfit'])<1.e-5
    return result|dict(level=level,variant=variant)


def validate(row):
    mode,k,level,variant=key(row)
    p=np.array(row['params'])
    d=A.check(key(row),p,row['tail'])
    model=A.MODELS[k]
    if 'released' in model:
        d=M.evaluate(d)
    if level!='anchor' and 'later' not in d:
        f=R.schedule(mode,R.STEP)
        f.dCla,f.dCmq=model['dCla'],model['dCmq']
        f.released=model.get('released')
        d['later']=[C.forecast(f,p,mode,k,b) for b in (0.,1.)]
    # Check the physical moments at the two alternative reference points.
    if 'ref' in d:
        np.testing.assert_allclose(d['final']+d['ref']['slope'],d['ref']['total'],atol=1.e-9)
        assert d['ref']['inertia']>0.
    assert d['adaptive']==row['adaptive']
    return d


def solve(task):
    row,near=task
    fit=optimize(key(row),near)
    selected=min((row,fit),key=lambda v:v['adaptive'])
    return validate(selected)|dict(prior=row['adaptive'],restart=fit['adaptive'],seeds=len(near))


def nested(rows):
    # The narrower search is also feasible under the wider load bound.
    # Keep both independent scores and compare their adaptive evaluations.
    by={key(r):r for r in rows}
    out=[]
    for row in rows:
        if row['variant']=='light':
            narrower=by[(*key(row)[:-1],'nominal')]
            meta={k:row[k] for k in ('prior','restart','seeds')}
            base=min((row,narrower),key=lambda r:r['adaptive'])
            row=base|meta|dict(variant='light',restricted=narrower['adaptive'])
            row.pop('held',None)
        out.append(row)
    return out


def verify(task):
    original,row=task
    assert key(row)==key(original)
    assert row['prior']==original['adaptive']
    assert row['adaptive']==min(row['prior'],row['restart'],row.get('restricted',np.inf))
    def same(a,b):
        if isinstance(a,dict):
            for k,item in a.items():
                same(item,b[k])
        elif isinstance(a,list) and isinstance(a[0],dict):
            for u,v in zip(a,b,strict=True):
                same(u,v)
        elif isinstance(a,str):
            assert a==b
        else:
            np.testing.assert_allclose(a,b,atol=1.e-5)
    same(validate(row),row)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    cli.add_argument('--resume',action='store_true')
    cli.add_argument('--workers',type=int,default=4)
    args=cli.parse_args()
    M.setup()
    t0=perf_counter()
    rows=source()
    with Pool(args.workers,initializer=M.setup) as pool:
        if args.check:
            out=json.loads(OUT.read_text())
            assert nested(out['fits'])==out['fits']
            pool.map(verify,list(zip(rows,out['fits'],strict=True)),chunksize=1)
            print('All 132 scores and 96 extrapolations verified.')
            return
        saved=json.loads(CACHE.read_text()) if args.resume else []
        for d,b in zip(rows,saved):
            assert key(d)==key(b) and b['prior']==d['adaptive']
        tasks=[(r,alternative(r,rows)) for r in rows[len(saved):]]
        for r in pool.imap(solve,tasks,chunksize=1):
            print(round(perf_counter()-t0),len(saved)+1,*key(r),r['prior'],r['adaptive'],flush=True)
            saved.append(r)
            CACHE.write_text(json.dumps(saved,separators=(',',':'),allow_nan=False))
    assert sum('later' in r for r in saved)==96
    t,obs=C.reports()
    out=dict(fits=nested(saved),seconds=t.tolist(),observed=obs.round(6).tolist())
    OUT.write_text(json.dumps(out,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
