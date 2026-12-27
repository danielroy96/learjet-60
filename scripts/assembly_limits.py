"""Repeat the assembly test at L/D up to 5 and shorten the directed flight."""
import argparse
import json
from multiprocessing import Pool
import numpy as np
from scipy.optimize import minimize
from plate_glide import roots
import assembly_paths as A

OUT=A.BASE/'assembly-limits.json'
SCALE=np.array([5.,140.,250.])
LIMIT=5.
A1,A2=roots('square',LIMIT)
RADIUS=500.
STEPS=[(.25,0.,0.),(0.,1.,0.),(0.,0.,5.)]


def restricted(args):
    i,config=args
    f=A.Trial(**config)
    branches=[]
    for lo,hi in [(.05,A1),(A2,28.)]:
        f.bounds[0]=(lo,hi)
        possible=[A.improve(f,A.fit(f,k)) for k in A.SEEDS]
        x=min(possible,key=lambda y:f(y,.06).max())
        b=f.details(A.improve(f,x,.06))
        assert b['ratio']<=LIMIT+1.e-6
        branches.append(b)
    return dict(index=i,config=config,branches=branches)


def constrain(f,best):
    # A feasible point supplies a starting value. Use different starts
    # around the two polar branches, then require both distances <=500 m.
    bounds=np.array(f.bounds)/SCALE[:,None]
    def answer(u):
        return u[2]
    def allowed(u):
        return (RADIUS-.02-f(u*SCALE,.12)[0])/RADIUS
    seed=np.array(best['setting'])
    viable=[best]
    for ratio in (.7,.9,1.,1.1,1.4):
        x=seed.copy()
        x[0]*=ratio
        sol=minimize(answer,x/SCALE,method='SLSQP',bounds=bounds,
                    constraints=[dict(type='ineq',fun=allowed)],
                    options={'ftol':1.e-10,'eps':2.e-5,'maxiter':100})
        row=f.details(sol.x*SCALE)
        if row and max(row['miss'])<=RADIUS:
            viable.append(row)
    return min(viable,key=lambda z:z['setting'][2])


def deriv(f,b):
    out=[]
    for delta in STEPS:
        for sign in (-1.,1.):
            x=np.asarray(b['setting'])+sign*np.array(delta)
            row=f.details(x)
            out.append(row['miss'])
    return out


def validate(d,input_data):
    for row in d['bounded']:
        assert row['config']==input_data['rows'][row['index']]['config']
        f=A.Trial(**row['config'])
        for b in row['branches']:
            check=f.details(b['setting'])
            np.testing.assert_allclose(b['miss'],check['miss'],atol=.001)
            assert check['ratio']<=LIMIT+1.e-6
    for row in d['duration']:
        x=input_data['rows'][row['index']]
        f=A.Trial(**x['config'])
        b=row['short']
        assert b['setting'][2]<=x['best']['setting'][2] and max(b['miss'])<=RADIUS
        np.testing.assert_allclose(f.details(b['setting'])['miss'],b['miss'],atol=.001)
        np.testing.assert_allclose(deriv(f,x['best']),row['changes'],atol=.001)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    data=json.loads(A.OUT.read_text())
    so=A.compile_model()
    A.setup(data['draws'],so)
    if args.check:
        validate(json.loads(OUT.read_text()),data)
        print('Verified the restricted flights and duration checks.')
        return
    jobs=[(i,q['config']) for i,q in enumerate(data['rows']) if q['name']=='main' and q['config']['release']==A.DATUM[0]]
    short=[]
    with Pool(4,initializer=A.setup,initargs=(data['draws'],so)) as pool:
        bounded=pool.map(restricted,jobs,chunksize=1)
        for r in bounded:
            print(r['index'],[np.round(max(v['miss']),2) for v in r['branches']],flush=True)
        for i,params in jobs:
            best=data['rows'][i]['best']
            if max(best['miss'])>RADIUS:
                continue
            f=A.Trial(**params)
            example=constrain(f,best)
            short.append(dict(index=i,short=example,changes=deriv(f,best)))
            print(i,'short',example['setting'],example['miss'],flush=True)
        verify=[(r['config'],r['index'],b) for r in bounded for b in r['branches'] if max(b['miss'])<RADIUS]
        verify.extend((data['rows'][z['index']]['config'],z['index'],z['short']) for z in short)
        tests=pool.map(A.verify_leg,verify,chunksize=1)
    d=dict(limit=LIMIT,angles=[A1,A2],steps=STEPS,bounded=bounded,duration=short,checks=tests)
    validate(d,data)
    OUT.write_text(json.dumps(d,allow_nan=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
