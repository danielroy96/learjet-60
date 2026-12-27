"""Fitted directed flight of a combined middle and outboard group. See docs/assembly.md."""
import argparse
import ctypes as ct
import json
from multiprocessing import Pool
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter

import numpy as np
from scipy.optimize import differential_evolution,minimize
from scipy.stats import rankdata
from scipy.interpolate import RegularGridInterpolator
from scipy.integrate import solve_ivp

import elevator_mass as E
from local_air import TIMES,NORTH,EAST,HEIGHT,releases
from glide_duration import BASE,END,GROUPS,TARGETS,fields,VOLUME
from plate_glide import polar,TUMBLE

OUT=BASE/'assembly-paths.json'
TMP=TemporaryDirectory()
DATUM=(64089.71,64094.95,64149.50)
ORIGINAL=(3.34,134.3,262.5)
EPS=.02
GROUP_OPTIONS=[(m,o) for m in (1.28,TUMBLE) for o in (.015,.04,.10,TUMBLE)]
SEEDS=(271,1256)
NAMES=('light','central','heavy')
PARENTS=('loaded','bare')
WEATHER=('analysis','radar','forecast')


def profiles():
    data=E.draw(np.random.default_rng(4))
    m1,a1=data['middle']
    m5,a5=data['outboard']
    ml=data['outboard_loaded'][0]
    np.testing.assert_allclose(ml-m5,data['weight'])
    area=a1+a5
    cols=np.stack([m1/a1,ml/a5,m5/a5,(m1+ml)/area,(m1+m5)/area,a5/area])
    rank=rankdata(cols,axis=1)/(E.N+1)
    out={}
    for key,x in zip(NAMES,(.05,.5,.95),strict=True):
        reference=np.array([x,x,x,x,x,.5])
        i=int(np.argmin(np.sum((rank-reference[:,None])**2,axis=0)))
        out[key]=dict(index=i,masses=[m1[i],ml[i],m5[i]],areas=[a1[i],a5[i]],
            ranks=rank[:,i].tolist(),values=cols[:,i].tolist())
    return dict(size=E.N,columns=['middle','outboard_loaded','outboard','loaded','bare','fraction'],
                percentiles=np.percentile(cols,[5,50,95],axis=1).T.tolist(),selected=out,
                below_prior=(cols[:5]<np.array([5.742,4.50,4.50,5.245,5.245])[:,None]).sum(1).tolist())


def masses(data,profile,parent):
    v=data['selected'][profile]['values']
    return (v[3],v[0],v[1]) if parent=='loaded' else (v[4],v[0],v[2])


def compile_model():
    lib=Path(TMP.name)/'prescribed.so'
    subprocess.run(['c++','-std=c++17','-O3','-shared','-fPIC','scripts/assembly_paths.cpp','-o',str(lib)],check=True)
    return str(lib)


def setup(d,lib):
    global SOLVE,WEATHERS,PROFILES
    PROFILES=d
    SOLVE=ct.CDLL(lib).assembly_paths
    p=ct.c_void_p
    SOLVE.argtypes=[p,p,p,ct.c_int,ct.c_double,p]
    SOLVE.restype=None
    WEATHERS=fields()


def markers(model):
    def mark(mi,hdg):
        a=np.radians(hdg)
        return 1609.344*mi*np.array([np.sin(a),np.cos(a)])
    ends=TARGETS.astype(float)
    if model in ('outboard','both'):
        ends[1]=mark(1.3,22.5)
    if model=='both':
        ends[0]=mark(3.8,337.5)
    return ends


class Trial:
    def __init__(self,release,profile,parent,child,atmosphere='analysis',targets='figure',
                 law='square',floor=.015,wait=15.,lead=0.):
        self.at=releases(np.array([release]),velocity_lead=lead)[0]
        self.target=markers(targets)
        self.air=WEATHERS[atmosphere]
        self.field=RegularGridInterpolator((TIMES,NORTH,EAST,HEIGHT),self.air)
        self.model=law
        self.floor=floor
        self.wait=wait
        self.sigma,self.m,self.o=masses(PROFILES,profile,parent)
        self.beta=np.array([self.m,self.o])/GROUP_OPTIONS[child]
        self.maxangle={'square':28.,'rectangle':13.,'li':90.}[law]
        self.bounds=[(.05,self.maxangle),(0.,360.),(.05,650.)]

    def batch(self,x,step=.52,delay=None,release=None):
        z=np.atleast_2d(x)
        angle,az,seconds=z.T
        cl,cd,_=polar(self.model,angle,self.floor)
        p=np.empty((len(z),8))
        p[:]=np.column_stack(np.broadcast_arrays(self.sigma,az,self.wait if delay is None else delay,seconds,cl,cd,*self.beta))
        initial=np.ascontiguousarray(np.broadcast_to(self.at if release is None else release,(len(z),7)),dtype=float)
        res=np.empty((len(z),14))
        SOLVE(self.air.ctypes.data,initial.ctypes.data,p.ctypes.data,len(z),step,res.ctypes.data)
        return res

    def errors(self,out):
        return np.linalg.norm(out[:,8:].reshape(len(out),2,3)[:,:,:2]-self.target,axis=2)

    def __call__(self,x,step=.52):
        values=self.errors(self.batch(x,step))
        return np.nan_to_num(values,nan=1.e6)

    def details(self,x,step=EPS,delay=None):
        row=self.batch(x,step,delay=delay)
        if not np.isfinite(row).all():
            return None
        s=row[0]
        cl,cd,_=polar(self.model,x[0],self.floor)
        return dict(setting=np.asarray(x).tolist(),beta=self.beta.tolist(),mass=[self.sigma,self.m,self.o],
                    ratio=cl/cd if x[2] else 0.,lift=cl if x[2] else 0.,drag=cd if x[2] else None,split=s[:7].tolist(),q=s[7],
                    force_ratio=s[7]*np.hypot(cl,cd)/(9.80665*self.sigma) if x[2] else None,end=s[8:].reshape(2,3).tolist(),
                    miss=self.errors(row)[0].tolist())


def fit(f,seed):
    # A distribution of starting points spanning the full circle. Multiple
    # initial angles at the earlier settings help expose narrow solutions.
    def fn(x):
        return f(x.T).max(axis=1)
    start=np.clip(ORIGINAL,*np.array(f.bounds).T)
    y=differential_evolution(fn,f.bounds,seed=seed,init='sobol',x0=start,vectorized=True,
            updating='deferred',popsize=10,polish=False,tol=2.e-5,maxiter=55)
    return y.x


def improve(f,x,step=.14):
    scale=np.array([8.,180.,300.])
    def cost(y):
        return f(y*scale,step)[0].max()
    bounds=np.array(f.bounds)/scale[:,None]
    r=minimize(cost,x/scale,bounds=bounds,method='Nelder-Mead',
               options={'xatol':1.e-8,'fatol':.01,'maxiter':270})
    return r.x*scale


def compare(job):
    name,params=job
    f=Trial(**params)
    fits=[improve(f,fit(f,seed)) for seed in SEEDS]
    score=np.max(f(fits,.06),axis=1)
    x=improve(f,fits[np.argmin(score)],.06)
    row=f.details(x)
    assert row is not None
    return dict(name=name,config=params,best=row,search=score.round(3).tolist(),transfer=f.details(ORIGINAL),
                direct=f.details([3.34,134.3,0.],delay=0.))


def control():
    # Reproduce the earlier demonstration with its own mass decomposition.
    import elevator_split as old
    f=Trial(DATUM[1],'central','loaded',0)
    f.sigma=old.LOADING
    f.beta=old.BETA.copy()
    a=f.details(ORIGINAL)
    b=json.loads((BASE/'elevator-split.json').read_text())['cases']['staged']
    np.testing.assert_allclose(a['miss'],[v['miss'] for v in b['children']],atol=.1)
    return a['miss']


def suite():
    groups=[]
    for t in DATUM[:2]:
        for parent in PARENTS:
            for child in range(8):
                groups.append(('main',dict(release=t,profile='central',parent=parent,child=child)))
    return groups

OPTIONS={
    'light':dict(profile='light'), 'heavy':dict(profile='heavy'),
    'rectangular':dict(law='rectangle'), 'higher':dict(floor=.03), 'high':dict(floor=.06),
    'stall':dict(law='li'), 'radar':dict(atmosphere='radar'), 'forecast':dict(atmosphere='forecast'),
    'moved':dict(targets='outboard'), 'directions':dict(targets='both'), 'timing':dict(lead=.56)
}


def tests():
    jobs=suite()
    for name,change in OPTIONS.items():
        jobs.extend((name,d|change) for _,d in suite() if d['release']==DATUM[0] or name in ('light','heavy'))
    return jobs


def direct(profile,parent,child):
    f=Trial(DATUM[2],profile,parent,child)
    t=np.arange(64092,64173,.25)
    initial=releases(t)
    x=np.tile([3.34,134.3,0.],(len(t),1))
    arr=f.batch(x,step=.15,delay=0.,release=initial)
    miss=f.errors(arr)
    assert np.isfinite(miss).all()
    j=int(np.argmin(np.max(miss,axis=1)))
    other=Trial(t[j],profile,parent,child)
    return dict(profile=profile,parent=parent,child=child,reference=f.details(x[0],delay=0.),
                best=other.details(x[0],delay=0.),trials=len(t))


def repeat(job):
    index,cfg=job
    f=Trial(**cfg)
    fits=[improve(f,fit(f,seed)) for seed in (4711,73,6691)]
    score=np.max(f(fits,.06),axis=1)
    x=improve(f,fits[np.argmin(score)],.06)
    return index,score.round(3).tolist(),f.details(x)


def refine(rows,workers,profiles_out,so):
    # Additional starts chosen after inspecting the first pair of results.
    jobs=[(i,v['config']) for i,v in enumerate(rows) if abs(v['search'][1]-v['search'][0])>25
          or abs(max(v['best']['miss'])-500)<50]
    with Pool(workers,initializer=setup,initargs=(profiles_out,so)) as pool:
        for i,extra,value in pool.imap(repeat,jobs,chunksize=1):
            v=rows[i]
            v['repeat']=extra
            v['first']=max(v['best']['miss'])
            if max(value['miss'])<v['first']:
                v['best']=value
            print('extra',i,round(v['first'],2),round(max(v['best']['miss']),2),flush=True)


def finish(rows):
    for row in rows:
        p=row['config']
        if row['name']=='main':
            continue
        ref=next(v['best'] for v in rows if v['name']=='main' and all(
            v['config'][k]==p[k] for k in ('release','parent','child')))
        row['fixed']=Trial(**p).details(ref['setting'])
    return [direct(pro,parent,child) for pro in NAMES for parent in PARENTS for child in range(8)]


def compute(workers):
    profiles_out=profiles()
    so=compile_model()
    setup(profiles_out,so)
    old=control()
    start=perf_counter()
    rows=[]
    with Pool(workers,initializer=setup,initargs=(profiles_out,so)) as pool:
        for v in pool.imap(compare,tests(),chunksize=1):
            rows.append(v)
            b=v['best']
            print(round(perf_counter()-start,1),len(rows),v['name'],v['config']['parent'],
                  v['config']['child'],np.round(b['miss']).tolist(),np.round(b['setting'],2).tolist(),
                  v['search'],flush=True)
    refine(rows,workers,profiles_out,so)
    later=finish(rows)
    for key in ('main',*OPTIONS):
        subset=[max(v['best']['miss']) for v in rows if v['name']==key]
        print(key,min(subset),sum(v<=500 for v in subset),'/',len(subset))
    out=dict(draws=profiles_out,targets=TARGETS.tolist(),control=old,options=GROUP_OPTIONS,rows=rows,later=later)
    OUT.write_text(json.dumps(out,allow_nan=False,separators=(',',':'))+'\n')

def verify_leg(item,trace=None):
    """Independent adaptive integration for close fits. Continuity at each event."""
    job,index,entry=item
    f=Trial(**job)
    angle,az,dt=entry['setting']
    cl,cd,_=polar(f.model,angle,f.floor)
    r=np.radians(az)
    normal=np.array([np.cos(r),-np.sin(r),0.])
    horizontal=(WEATHERS[job.get('atmosphere','analysis')])
    field=RegularGridInterpolator((TIMES,NORTH,EAST,HEIGHT),horizontal)
    def ground(t,y):
        return y[2]
    ground.terminal=True
    ground.direction=-1
    def solve(start,stop,y,beta,lift_drag):
        def rhs(t,v):
            env=field([t,v[1],v[0],max(0.,v[2])])[0]
            u=v[3:6]-env[:3]
            mag=np.linalg.norm(u)
            a=-u*mag
            if lift_drag:
                n=np.cross(normal,u)
                a+=lift_drag*mag**2*n/np.linalg.norm(n)
            return np.r_[v[3:6],0.5*env[3]*a/beta-[0,0,9.80665],u]
        v=solve_ivp(rhs,(start,stop),y,method='DOP853',rtol=2.e-9,atol=2.e-9,max_step=2.,events=ground,dense_output=trace is not None)
        assert v.success
        return v
    t=f.at[0]
    p=np.r_[f.at[1:],np.zeros(3)]
    split=t
    if dt:
        u=solve(t,t+f.wait,p,f.sigma/TUMBLE,0.)
        v=solve(u.t[-1],u.t[-1]+dt,u.y[:,-1],f.sigma/cd,cl/cd)
        assert not u.status and not v.status
        p=v.y[:,-1]
        split=v.t[-1]
        if trace is not None:
            trace.extend([u,v])
    delta=np.linalg.norm(p[:3]-np.array(entry['split'][1:4]))
    results=[]
    delays=[]
    for beta,end in zip(f.beta,entry['end'],strict=True):
        z=solve(split,END,p,beta,0.)
        if trace is not None:
            trace.append(z)
        assert z.status==1
        results.append(np.linalg.norm(z.y[:2,-1]-end[:2]))
        delays.append(abs(z.t[-1]-end[2]))
    assert delta<.01 and max(results)<.02 and max(delays)<.001
    return dict(index=index,split=delta,touch=results,seconds=delays,air=p[6:9].tolist())


def validate(d,workers):
    so=compile_model()
    setup(d['draws'],so)
    np.testing.assert_allclose(d['control'],control())
    for actual,(name,config) in zip(d['rows'],tests(),strict=True):
        assert actual['name']==name and actual['config']==config
        f=Trial(**config)
        for k in ('best','transfer','direct'):
            if actual[k] is None:
                assert k=='transfer' and f.details(ORIGINAL) is None
                continue
            b=actual[k]
            test=f.details(b['setting'],delay=0. if k=='direct' else None)
            for field in ('miss','beta','split','q','ratio','force_ratio','end'):
                if b[field] is None:
                    assert test[field] is None
                    continue
                np.testing.assert_allclose(test[field],b[field],atol=.001)
    rows=[r.copy() for r in d['rows']]
    later=finish(rows)
    for v,row in zip(d['rows'],rows,strict=True):
        if v['name']=='main':
            continue
        if v['fixed'] is None:
            assert row['fixed'] is None
        else:
            for key in ('setting','end','miss','split'):
                np.testing.assert_allclose(row['fixed'][key],v['fixed'][key],atol=.001)
    for v,row in zip(d['later'],later,strict=True):
        assert all(v[k]==row[k] for k in ('profile','parent','child','trials'))
        for field in ('best','reference'):
            np.testing.assert_allclose(v[field]['miss'],row[field]['miss'],atol=.001)
    jobs=[(v['config'],i,v['best']) for i,v in enumerate(d['rows'])
          if max(v['best']['miss'])<=500 or v['name']=='main' and v['config']['child']==1]
    print('Repeating',len(jobs),'selected fits with DOP853',flush=True)
    with Pool(workers,initializer=setup,initargs=(d['draws'],so)) as pool:
        rows=pool.map(verify_leg,jobs,chunksize=1)
    print('Max differences m, m, s',max(v['split'] for v in rows),
          max(max(v['touch']) for v in rows),max(max(v['seconds']) for v in rows),flush=True)
    return rows


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--verify-existing',action='store_true')
    parser.add_argument('--workers',type=int,default=4)
    args=parser.parse_args()
    if not (args.check or args.verify_existing):
        compute(args.workers)
    d=json.loads(OUT.read_text())
    assert profiles()==d['draws']
    checks=validate(d,args.workers)
    if args.check:
        for row,v in zip(checks,d['checks'],strict=True):
            for k in ('index','split','touch','seconds','air'):
                np.testing.assert_allclose(row[k],v[k],atol=1.e-5)
        print('Verified mass estimates, settings, endpoints and independent integration.')
    else:
        d.update(checks=checks)
        OUT.write_text(json.dumps(d,allow_nan=False,separators=(',',':'))+'\n')


if __name__=='__main__':
    main()
