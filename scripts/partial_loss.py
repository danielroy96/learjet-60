"""Loss of the outboard portion of a left elevator. See docs/partial-loss.md."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np
from scipy.optimize import brentq

import elevator_mass as E
import tail_load as L
import tail_continue as C
import tail_wind as W
from tail_load import R,S,O,P,PROXY,MODES,WAY

OUT=O.DATA/'partial-loss.json'
PLANE=O.DATA/'partial-plan.json'
SCALE=O.DATA/'assembly-paths.json'
STATIONS=('lightSpan','centralSpan','heavySpan','lightArea','centralArea','heavyArea','outer','complete')
LOADING={'nominal':(-.10,-.02),'light':(-.10,0.),'large':(-.10,-.05)}


def area(s):
    # Integral of the chord behind the hinge. The straight seam changes
    # to include the forward horn over the last tenth of the semispan.
    def line(a,b,lo,hi):
        return (hi-lo)*(a+b*(lo+hi)/2)
    return P.DX*P.SPAN/2*(line(65.,-39.,s,.9)+line(71.,-11.,.9,1.))


def stations():
    d=json.loads(SCALE.read_text())['draws']['selected']
    a,b=E.dimensions(np.random.default_rng(4))[-2:]
    ans={}
    for k,v in d.items():
        u=v['index']
        face=sum(v['areas'])
        shapes=E.draw(np.random.default_rng(4),turn='assembly',indices=[u])
        np.testing.assert_allclose(shapes['loaded']['A'][0],face,atol=1e-10)
        base=dict(sample=u,cut=a[u],second=b[u],face=face)
        ans[k+'Span']=dict(base,station=.05+.95*a[u])
        ans[k+'Area']=dict(base,station=brentq(lambda s:area(s)-face,.05,.899))
    ans.update(outer=dict(station=.30),complete=dict(station=None))
    assert set(ans)==set(STATIONS)
    return ans


def grid(s,n,nc,mirror=False):
    v=L.coefficients(False,n,nc,s,mirror)
    def measure(kind):
        y,le,te=P.tail(kind,n,mirror=mirror,station=s)
        return np.sum(np.diff(y,axis=1).ravel()*(te-le).mean(axis=1))
    a=measure('intact')-measure('elevator' if s is None else 'outer')
    np.testing.assert_allclose(a,area(.05 if s is None else s),atol=1.e-10)
    return dict(n=n,nc=nc,area=a,**v)


def geometry():
    result=stations()
    controls=json.loads(P.OUT.read_text())['cases'][7]['cases']
    for k in STATIONS:
        d=result[k]
        s=d['station']
        grids=[grid(s,n,nc) for n,nc in [(40,4),(60,6),(80,8)]]
        d['grids']=grids
        v=grids[1]
        if k in ('complete','outer'):
            check=controls['elevator' if k=='complete' else k]
            np.testing.assert_allclose(v['dCma'],check['loss'][1],atol=1e-7)
            np.testing.assert_allclose(v['area'],check['area'],atol=1e-7)
        if k=='centralSpan':
            flipped=grid(s,60,6,True)
            for field in ('dCma','dCla','dCmq','transfer','area'):
                np.testing.assert_allclose(flipped[field],v[field],rtol=1e-9,atol=1e-10)
        print(k,s,v['area'],[round(g['dCma'],5) for g in grids],flush=True)
    return result


def verify_plan(redo):
    data=geometry()
    if redo:
        original=json.loads(PLANE.read_text())
        for key,d in data.items():
            assert original[key].keys()==d.keys()
            for k,v in d.items():
                if k=='grids':
                    for g,t in zip(v,original[key][k],strict=True):
                        for field in g:
                            np.testing.assert_allclose(g[field],t[field],atol=1e-8)
                else:
                    assert v==original[key][k]
        print('Checked geometry, mirror symmetry and control configurations.')
    else:
        PLANE.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
    return data


def setup():
    global MODELS,EARLY
    C.setup()
    L.setup()
    MODELS={k:d['grids'][1] for k,d in json.loads(PLANE.read_text()).items()}
    EARLY=json.loads(L.OUT.read_text())['fits']


def suite():
    for mode in MODES:
        for key in STATIONS:
            for initial in ('anchor','weak','neutral','positive'):
                yield mode,key,initial,'nominal'
        for key in ('centralSpan','centralArea','complete'):
            for initial in ('anchor','weak','positive'):
                for variant in ('light','large','omit','after'):
                    yield mode,key,initial,variant


def settings(job):
    mode,key,level,variant=job
    g=MODELS[key]
    delta=g['dCma']
    adjust=0.
    if 'released' in g:
        m,l,_=g['released']
        adjust=m/(8750.-m)*l/P.MAC*(5.75+g['dCla'])
    initial={'anchor':-.40,'weak':-.22,'neutral':-delta,'positive':.02-delta,'adjusted':.02-delta+adjust}[level]
    load=LOADING.get(variant,LOADING['nominal'])
    start=64093.34 if variant=='omit' else L.I.START
    return g,initial,load,start


def check(job,p,ctl):
    mode,key,level,variant=job
    g,initial,load,start=settings(job)
    for i,hi in W.TIME_COLUMNS:
        assert -10.<=p[i]<=hi and p[i]+p[11]>=L.I.START-1.e-7
        if variant=='after':
            assert p[i]>=0.
    assert abs(p[24])<=5. and abs(p[28])<=5.
    v=L.verify(mode,key,initial,p,ctl,g,load,start)
    v.update(level=level,variant=variant)
    if level in ('weak','positive','adjusted') and variant=='nominal':
        f=R.schedule(mode,R.STEP)
        f.dCla,f.dCmq=g['dCla'],g['dCmq']
        f.released=g.get('released')
        v['later']=[C.forecast(f,p,mode,key,bank) for bank in (0.,1.)]
    if variant=='omit':
        v['allScore']=L.verify(mode,key,initial,p,ctl,g,load)['adaptive']
    return v


def run(task):
    job,extra=task
    mode,key,level,variant=job
    g,initial,load,start=settings(job)
    post=variant=='after'
    f=L.Linked(mode,key,g,start)
    f.loads=load
    cfg=S.HELP[WAY] | S.CASES[PROXY] | dict(stability=initial,firm=g['dCma']/initial,size=f.loads)
    for i,hi in W.TIME_COLUMNS:
        cfg[S.NAMES[i]]=(0.,1.)
    origin=f.call
    f.call=lambda p,**kw: origin(W.timing(p,post),**kw)
    prior=[]
    refs=sorted([v for v in L.REF if v['mode']==mode],
                key=lambda v:abs((v['delta']-.4)-(g['dCma']+initial)))[:3]
    for v in refs:
        w=R.seed(np.array(v['params']),PROXY)
        cm=-w[4]*np.radians(w[12])
        w[12]=(cm-f.matrix[1,0]*f.lift(w[None])[0])/f.matrix[1,1]
        prior.append(w)
    for v in [r for r in EARLY if r['mode']==mode and r['case']=='nominal' and r['start'] in (-.40,-.22)]+extra:
        w=R.seed(np.array(v['params']),PROXY)
        w[12]=v['tail']
        prior.append(w)
    warm=[W.timing(w,post,True)[0] for w in prior]
    r=f.fit(cfg,seeds=R.SEEDS if not extra else (3,),starts=S.STARTS if not extra else 0,warm=warm)
    raw=W.timing(r['p'],post)[0]
    v=check(job,f.convert(raw)[0],raw[12])
    assert abs(v['fixed']-r['misfit'])<1e-5
    v['spread']=round(r['spread'],5)
    return v


def describe(v,t0):
    print(round(perf_counter()-t0),v['mode'],v['case'],v['level'],v['variant'],
          round(v['start'],4),round(v['params'][11],3),round(v['tail'],4),v['adaptive'],v['spread'],flush=True)


def refit(pool,jobs,rows,t0):
    # Restart from the same mode and comparable final slopes, including
    # solutions found in the more restricted component tests.
    tasks=[]
    for job,r in zip(jobs,rows,strict=True):
        near=[v for v in rows if v['mode']==r['mode'] and
              ((v['case']==r['case'] and v['level']==r['level']) or
               (v['variant']=='nominal' and abs(r['final']-v['final'])<.025))]
        tasks.append((job,near))
    for i,v in enumerate(pool.imap(run,tasks,chunksize=1)):
        old=rows[i]
        val=old
        if v['fixed']<old['fixed']:
            val=v
        val['first']=old['adaptive']
        val['spread']=old['spread']
        rows[i]=val
        describe(val,t0)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workers',type=int,default=4)
    cli.add_argument('--check',action='store_true')
    cli.add_argument('--plan',action='store_true')
    args=cli.parse_args()
    if args.plan:
        verify_plan(args.check)
        return
    setup()
    jobs=list(suite())
    t0=perf_counter()
    with Pool(args.workers,initializer=setup) as pool:
        if args.check:
            data=json.loads(OUT.read_text())
            rows=data['fits']
            tasks=[(j,np.array(r['params']),r['tail']) for j,r in zip(jobs,rows,strict=True)]
            for v,old in zip(pool.starmap(check,tasks,chunksize=1),rows,strict=True):
                for k,item in v.items():
                    if k=='later':
                        for a,b in zip(item,old[k],strict=True):
                            for x in ['last','predicted','rms','steps']:
                                np.testing.assert_allclose(a[x],b[x],atol=1e-5)
                    elif isinstance(item,str):
                        assert item==old[k]
                    else:
                        np.testing.assert_allclose(item,old[k],atol=1e-5)
            print('All',len(rows),'motion fits and continuation tests verified.')
            return
        rows=[]
        for v in pool.imap(run,[(j,[]) for j in jobs],chunksize=1):
            rows.append(v)
            describe(v,t0)
        print('Repeating with neighboring fits',flush=True)
        refit(pool,jobs,rows,t0)
    t,obs=C.reports()
    data=dict(fits=rows,second=t.tolist(),obs=obs.round(6).tolist(),count=len(rows))
    OUT.write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
