"""Aircraft response after loss of the two groups' mass. See docs/partial-loss.md."""
import argparse
import json
from multiprocessing import Pool
from time import perf_counter

import numpy as np

import partial_loss as A
from partial_loss import E, L, O, P, R, MODES
from pitch_adaptive import adaptive

OUT=O.DATA/'retained-mass.json'
SHAPES=('centralSpan','centralArea','complete')
WEIGHTS=('loaded','bare')


def body(profile='central'):
    chosen=json.loads(A.SCALE.read_text())['draws']['selected'][profile]
    i=chosen['index']
    shapes=E.draw(np.random.default_rng(4),turn='assembly',indices=[i])
    widths=E.dimensions(np.random.default_rng(4))
    full=widths[0][i]*(E.TIP-E.INNER)
    cuts=json.loads(A.PLANE.read_text())
    out={}
    for kind in WEIGHTS:
        k=shapes[kind]
        m,forward,centroid=[v[0] for v in (k['m'],k['gx'],k['gy'])]
        actual=chosen['masses'][0]+chosen['masses'][1 if kind=='loaded' else 2]
        np.testing.assert_allclose(m,actual,atol=1.e-10)
        lo=widths[-2][i]
        x=(centroid/full-lo)/(1.-lo)
        assert 0.<x<1.
        for param in (profile+'Span',profile+'Area','complete'):
            key=param+'-'+kind
            # Complete loss of aerodynamic effectiveness still discards
            # only the mass of the recovered groups. Hold their positions
            # at the values used in the proportional span test.
            s=cuts[profile+'Span' if param=='complete' else param]['station']
            eta=s+x*(1.-s)
            l=P.x_m(202+98*eta)-(P.X0+.15*P.MAC)-forward
            out[key]=dict(mass=m,aft=l,left=.5*eta*P.SPAN,high=3.1,centroid=centroid,
                          relative=eta,arm=forward,remaining=widths[3][i]-m)
    return out


def setup():
    global MASSES
    A.setup()
    MASSES=body()
    for k,d in MASSES.items():
        source=k.split('-')[0]
        A.MODELS[k]=A.MODELS[source]|dict(released=[d['mass'],d['aft'],d['high']])


def suite():
    for mode in MODES:
        for shape in SHAPES:
            for weight in WEIGHTS:
                for level in ('anchor','weak','positive','adjusted'):
                    for load in ('nominal','light'):
                        yield mode,shape+'-'+weight,level,load


def reference(v,model,variant):
    # Local static derivative at the initial reference speed and zero
    # perturbation incidence, with the roll terms and pitch rate set to zero.
    p=np.array(v['params'])
    m,x,z=model['released']
    ratio=m/(p[0]-m)
    cl=v['cl0']+v['change_l']
    def correction(alpha):
        normal_lift=cl+(p[3]+model['dCla'])*alpha
        cd=((1.-p[40])*v['cl0']+p[40]*normal_lift**2/v['cl0'])/p[7]
        normal=normal_lift*np.cos(alpha)+cd*np.sin(alpha)
        axial=normal_lift*np.sin(alpha)-cd*np.cos(alpha)+p[6]*v['cl0']
        return -ratio*(x*normal+z*axial)/p[1]
    delta=(correction(1.e-5)-correction(-1.e-5))/2.e-5
    cd0=((1.-p[40])*v['cl0']+p[40]*cl**2/v['cl0'])/p[7]
    cda=2*p[40]*cl*(p[3]+model['dCla'])/p[7]/v['cl0']
    check=-ratio*(x*(p[3]+model['dCla']+cd0)+z*(cl-cda))/p[1]
    np.testing.assert_allclose(delta,check,atol=1.e-9)
    ref=MASSES[v['case']]
    return dict(shift=(np.array([x,ref['left'],z])*ratio*1000).tolist(),
                inertia=ratio*(x*x+z*z)/p[2]**2,change=correction(0.),
                slope=delta,total=v['final']+delta,moment=v['change_m']+correction(0.))


def evaluate(v):
    model=A.MODELS[v['case']]
    p=np.array(v['params'])
    f=R.schedule(v['mode'],R.STEP)
    f.dCla,f.dCmq=model['dCla'],model['dCmq']
    original=f.call(p,path=True)
    f.released=[0.,*model['released'][1:]]
    np.testing.assert_allclose(f.call(p,path=True),original,rtol=1e-11,atol=1e-8,equal_nan=True)
    v['ref']=reference(v,model,v['variant'])
    # Keep the fitted moment transfer fixed when testing new lever arms.
    if v['level'] in ('weak','positive','adjusted') and v['variant']=='nominal':
        m,l,z=model['released']
        variants=[[0.,l,z],[m,0.,0.],[m,l-.5,z-.5],[m,l+.5,z+.5],[m,l,z]]
        trials=[]
        for b in variants:
            f.released=b
            score=adaptive(f,p,tight=b==variants[-1])[0]
            trials.append(round(float(score),6))
        assert abs(trials[-1]-v['adaptive'])<.01
        v['held']=trials
    return v


def verify(task):
    job,v=task
    current=evaluate(A.check(job,np.array(v['params']),v['tail']))
    for k,row in current.items():
        if k=='later':
            for b,c in zip(row,v[k],strict=True):
                for y in ('last','rms','steps','tolerance','predicted'):
                    np.testing.assert_allclose(b[y],c[y],atol=1e-5)
        elif k=='ref':
            for y in row:
                np.testing.assert_allclose(row[y],v[k][y],atol=1e-10)
        elif isinstance(row,str):
            assert row==v[k]
        else:
            np.testing.assert_allclose(row,v[k],atol=1e-5)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--workers',type=int,default=3)
    cli.add_argument('--check',action='store_true')
    cli.add_argument('--one',action='store_true')
    cli.add_argument('--resume',action='store_true')
    args=cli.parse_args()
    setup()
    if args.one:
        print(MASSES,flush=True)
        v=A.run((('gap','centralSpan-loaded','positive','nominal'),[]))
        evaluate(v)
        print(v['ref'],v['held'],v['adaptive'],v['later'][1]['last'],flush=True)
        return
    jobs=list(suite())
    start=perf_counter()
    with Pool(args.workers,initializer=setup) as pool:
        if args.check:
            d=json.loads(OUT.read_text())
            for k,b in MASSES.items():
                for y in b:
                    np.testing.assert_allclose(b[y],d['bodies'][k][y],atol=1e-10)
            pool.map(verify,list(zip(jobs,d['fits'],strict=True)),chunksize=1)
            print('Mass, reference changes, scores and continuation verified.')
            return
        from fetch import path
        cache=path('retained-working')
        rows=json.loads(cache.read_text()) if args.resume else []
        for j,v in zip(jobs,rows):
            assert j==(v['mode'],v['case'],v['level'],v['variant'])
        for v in pool.imap(A.run,[(j,[]) for j in jobs[len(rows):]],chunksize=1):
            rows.append(v)
            cache.write_text(json.dumps(rows,allow_nan=False))
            A.describe(v,start)
        if 'first' not in rows[0]:
            print('Repeating from adjacent fits',flush=True)
            A.refit(pool,jobs,rows,start)
            cache.write_text(json.dumps(rows,allow_nan=False))
        payload=dict(bodies=MASSES,fits=pool.map(evaluate,rows,chunksize=1))
        OUT.write_text(json.dumps(payload,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
