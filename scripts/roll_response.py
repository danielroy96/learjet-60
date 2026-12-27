"""Conditional roll and track increments under partial loss. See docs/rolling-moment.md."""
import argparse
import json
from multiprocessing import Pool

import numpy as np
from scipy.integrate import cumulative_trapezoid, solve_ivp

import partial_loss as A
import retained_mass as M
import pitch_adaptive as H
import roll_track as T
import section_response as F
import position_cells as Q
from partial_loss import O, R, S

OUT=O.DATA/'roll-response.json'
PLAN=json.loads((O.DATA/'roll-plan.json').read_text())
B=PLAN['span']
D=T.DEG
RADII=(1.7,2.1,2.6)
DAMP=(.5,1.,1.5)
SAMPLE=np.array([T.T0,64099,64104,64109,T.T1])
STEP=.0125
BANKS=(-5.,-2.,0.,2.,5.)
SCALE=(1.,.5,.25,.1)


def setup():
    global CELLS,STRAIGHT
    M.setup()
    from fetch import root
    from hashlib import sha256
    records=(root/'exchange26.json').read_bytes()
    previous=Q.V.data('receiver-gap')
    assert sha256(records).hexdigest()==previous['sha256']['exchange']
    raw,_=Q.points(json.loads(records)['trace'],previous['exchange']['clock']['seconds'][1])
    selected=(raw['t']>=T.T0-Q.BASE-1.e-7)&(raw['t']<=T.T1-Q.BASE+1.e-7)
    CELLS={k:x[selected] for k,x in raw.items()}
    assert len(CELLS['t'])==37
    STRAIGHT=Q.fit(CELLS)['error']
    np.testing.assert_allclose(STRAIGHT,Q.V.data('position-cells')['feeds']['exchange']['cases']['later']['line'],atol=1.e-7)


def cell_tests(u,v):
    # Preserve curvature and remove arbitrary initial bearing and translation.
    # Use the median longitudinal registration over these same 37 points.
    t=u['time']
    x=integral(u['gs'],t)
    target=CELLS['center'][:,0]
    stamp=CELLS['t']+Q.BASE
    x+=np.median(target-np.interp(stamp,t,x))
    # Pad the path along the endpoint tangent where the last few meters
    # beyond the model end are needed to compare a cell. No dynamics added.
    extra=max(0.,max(CELLS['ne'][-1,0],CELLS['sw'][-1,0])-x[-1])
    assert x[0]<target[0]-10
    keep=x>target[0]-60
    q=x[keep]
    extended=np.r_[q,q[-1]+extra+1.]
    def ordinate(chi):
        y=integral(u['gs']*chi,t)[keep]
        line=np.r_[y,y[-1]+chi[-1]*(extra+1.)]
        # Remove slope to improve conditioning. The affine fit restores it.
        return line-line[0]-(extended-extended[0])*(line[-1]-line[0])/(extended[-1]-extended[0])
    offset=ordinate(D*integral(u['lateral']/u['gs'],t))
    effect=ordinate(v[2])
    def test(scale,bank):
        y=effect*scale+bank*offset
        if np.max(np.abs(np.diff(y)/np.diff(extended)))>.10:
            return None
        return Q.fit(CELLS,(extended,y))['error']
    np.testing.assert_allclose(test(0.,0.),STRAIGHT,atol=1.e-8)
    return dict(padding=extra,bank=[test(1.,b) for b in BANKS],
                residual=[test(r,0.) for r in SCALE])



def forces(v,dt):
    # Calculate loading along the existing fitted trajectory. Independent
    # longitudinal integration with no feedback from this lateral test.
    f=R.schedule(v['mode'],R.STEP)
    key=v['case']
    g=A.MODELS[key]
    f.dCla,f.dCmq=g['dCla'],g['dCmq']
    f.released=g.get('released')
    p=np.array(v['params'])
    epoch=f.times[0]
    start,rhs=H.dynamics(f,p)
    t=np.arange(round((S.T1-epoch)/dt)+1)*dt
    assert abs(epoch+t[-1]-S.T1)<1.e-9
    sol=solve_ivp(rhs,(0,t[-1]),start,t_eval=t,rtol=2.e-11,atol=1.e-11,
                  max_step=.025,method='DOP853')
    assert sol.success
    gs,h,w,theta,q=sol.y
    t=t+epoch
    z,rho,temp=f.air
    air=S.lift.AIR
    wx=air[:,1]*np.sin(D*99.5)+air[:,2]*np.cos(D*99.5)
    def pulse(i):
        size,lag,grow,hold=p[i:i+4]
        s=(t-p[11]-lag)/grow
        return size*np.clip(s,0.,1.)*np.clip(2+hold/grow-s,0.,1.)
    x=gs-np.interp(t,air[:,0],wx)-pulse(28)
    zspeed=w-pulse(24)
    speed=np.hypot(x,zspeed)
    gamma=np.arctan2(zspeed,x)
    alpha=theta-gamma
    mach=speed/np.sqrt(1.4*287.05*np.interp(h,z,temp))
    dyn=.5*np.interp(h,z,rho)*speed**2
    cl0=v['cl0']
    np.testing.assert_allclose(dyn[0]*H.AREA*cl0,p[0]*H.G,atol=1.e-6,rtol=1.e-10)
    assert p[13]==.5 and not (p[14] or p[17] or p[21] or p[32])
    a=np.clip((t-p[11])/p[13],0.,1.)
    cl=cl0+(p[3]+a*f.dCla)*alpha+a*v['change_l']
    cd=((1-p[40])*cl0+p[40]*cl**2/cl0)/p[7]
    cd*=1+p[42]*np.maximum(mach-p[41],0.)
    lift=dyn*H.AREA*cl
    drag=dyn*H.AREA*cd
    thrust=np.maximum(0.,p[6]+p[36]*np.clip((t-p[11]-p[37])/p[38],0.,1.))*p[0]*H.G
    normal=lift*np.cos(alpha)+drag*np.sin(alpha)
    # Positive upward force at the old center acts to the left of the
    # new reference point. It therefore contributes positive right roll.
    body=M.MASSES.get(key)
    left,high,mass=(body[k] for k in ('left','high','mass')) if body else (0.,0.,0.)
    kept=p[0]-mass*a
    ratio=a*mass/kept
    correction=left*ratio*normal
    inertia=p[0]*ratio*(left**2+high**2)
    r=PLAN['cases'][key.split('-')[0]][1]
    # Dimensionless derivative held fixed for the 2.020-2.050 m
    # reference chord range of the longitudinal fit.
    cl_roll=np.dot(r['transfer'],[cl0,v['tail']])+r['alpha']*alpha+r['q']*p[1]*q/(2*speed)
    aero=a*dyn*H.AREA*B*cl_roll
    damping=(r['intact']+a*(r['damaged']-r['intact']))*dyn*H.AREA*B**2/(2*speed)
    assert damping.max()<0. and x.min()>150.
    lateral=(lift+thrust*np.sin(alpha))/kept
    # Check the force calculation independently against the ODE.
    accel=(thrust*np.cos(theta)-lift*np.sin(gamma)-drag*np.cos(gamma))/kept
    climb=(thrust*np.sin(theta)+lift*np.cos(gamma)-drag*np.sin(gamma))/kept-H.G
    for i in range(0,len(t),25):
        point=rhs(t[i]-epoch,sol.y[:,i])
        np.testing.assert_allclose([accel[i],climb[i]],np.asarray(point)[[0,2]],atol=1.e-9)
    return dict(time=t,gs=gs,air=x,gamma=gamma,alpha=alpha,accel=accel,lateral=lateral,
                aero=aero,offset=correction,mass=p[0],inertia=inertia,damping=damping,
                onset=p[11],angle=theta,dt=dt)


def integral(x,t):
    return cumulative_trapezoid(x,t,initial=0.)


def compare(u,rate,phi,chi):
    t,gs=u['time'],u['gs']
    a,b=T.means(t,chi/D)
    use=t[(t>T.T0)&(t<T.T1)]
    k=np.r_[T.T0,use,T.T1]
    x=integral(np.interp(k,t,gs),k)
    y=integral(np.interp(k,t,gs*chi),k)
    cross=T.chord(x,y)
    # Vertical component lost from tilting the normal acceleration.
    dz=integral(integral(u['lateral']*(np.cos(phi)-1.),t),t)
    return dict(delta=b-a,peakRate=abs(rate).max()/D,peakBank=abs(phi).max()/D,
                lastBank=np.interp(T.T1,t,phi)/D,cross=cross.tolist(),
                vertical=np.interp(T.T1,t,dz))


def linear(u,radius=2.1,damping=1.,scale=1.,reference=1.,aero=1.):
    t=u['time']
    arm=u['mass']*radius**2-u['inertia']
    assert arm.min()>0.
    b=scale*(aero*u['aero']+reference*u['offset'])/arm
    c=damping*u['damping']/arm
    # Piecewise midpoint exponential solution for dp/dt=b+cp.
    step=np.diff(t)
    l=.5*(c[1:]+c[:-1])*step
    growth=np.exp(np.cumsum(l))
    rate=np.r_[0.,growth*np.cumsum(.5*(b[1:]+b[:-1])*step*np.expm1(l)/l/growth)]
    phi=integral(rate,t)
    chi=integral(phi*u['lateral']/u['gs'],t)
    return rate,phi,chi


def kinematic(u,rate):
    # Instantaneous zero sideslip relative to the horizontal air velocity.
    # The background wind remains longitudinal. This adds changing path
    # direction, not a dynamic model of sideslip or yaw.
    t=u['time']
    x=u['air']
    gg=u['gamma']
    xdot=np.gradient(x,t,edge_order=2)
    gdot=np.gradient(gg,t,edge_order=2)
    tab=np.stack([rate,x,gg,xdot,gdot,u['alpha'],u['accel'],u['lateral']],axis=1)
    def rhs(n,y):
        i=min(int(n),len(t)-2)
        p,xa,g,dx,dg,a,ax,an=tab[i]+(n-i)*(tab[i+1]-tab[i])
        mu,vy=y
        # Linearized air-relative azimuth. sin(mu) is retained.
        daz=(ax*vy/xa+an*np.sin(mu)-dx*vy/xa)/xa
        r=-dg*np.sin(mu)+daz*np.cos(g)*np.cos(mu)
        dmu=(p+r*np.sin(a))/np.cos(a)+daz*np.sin(g)
        return np.array([dmu,ax*vy/xa+an*np.sin(mu)])*u['dt']
    # Fourth-order integration over each forcing sample.
    y=np.zeros((len(t),2))
    for i in range(len(t)-1):
        a=rhs(i,y[i])
        b=rhs(i+.5,y[i]+.5*a)
        c=rhs(i+.5,y[i]+.5*b)
        d=rhs(i+1,y[i]+c)
        y[i+1]=y[i]+(a+2*b+2*c+d)/6.
    return rate,y[:,0],y[:,1]/u['gs']


def trial(u):
    t=u['time']
    def at(q):
        return np.interp(SAMPLE,t,q).tolist()
    def summary(*args):
        r=compare(u,*args)
        return r|dict(bank=at(args[1]/D),direction=at(args[2]/D))
    v=linear(u)
    shifted=linear(u,aero=0.)
    initial=linear(u,reference=0.)
    np.testing.assert_allclose(np.add(initial,shifted),v,atol=1.e-10)
    np.testing.assert_allclose(linear(u,scale=-1.),np.negative(v),atol=1.e-10)
    np.testing.assert_allclose(linear(u,scale=0.),0.,atol=1.e-10)
    np.testing.assert_allclose(linear(u,scale=.5),np.array(v)*.5,atol=1.e-10)
    tests=[[compare(u,*linear(u,k,c)) for c in DAMP] for k in RADII]
    combined=u['aero']+u['offset']
    start=u['onset']
    # The change in track per degree of *constant* incremental bank
    # is a diagnostic for a possible offset in the unobserved reference.
    before,after=T.means(t,integral(u['lateral']/u['gs'],t))
    unit=compare(u,np.zeros_like(t),np.full_like(t,D),D*integral(u['lateral']/u['gs'],t))
    np.testing.assert_allclose(unit['delta'],after-before,atol=1.e-9)
    return dict(unitBank=after-before,unitCross=unit['cross'],cells=cell_tests(u,v),nominal=summary(*v),kinematic=summary(*kinematic(u,v[0])),
                reference=compare(u,*shifted),air=compare(u,*initial),
                aero=at(u['aero']),offset=at(u['offset']),peakTorque=abs(combined).max(),
                impulse=np.trapezoid(combined,t),aeroImpulse=np.trapezoid(u['aero'],t),
                meanTorque=np.trapezoid(combined,t)/(t[-1]-start),sweep=tests)


def solve(fit):
    u=forces(fit,STEP)
    result=trial(u)
    keys=('case','mode','level','variant')
    return {k:fit[k] for k in keys}|dict(score=fit['adaptive'])|result


def refine(fit):
    original=forces(fit,STEP)
    fine=forces(fit,STEP/2)
    def compare_sample(u):
        basic=compare(u,*linear(u))
        return np.array([basic['delta'],basic['cross'][1],basic['lastBank'],basic['vertical']])
    error=np.abs(compare_sample(original)-compare_sample(fine))
    assert error.max()<.003, error
    return error


def verify_math():
    # Constant inertia, positive moment and negative linear roll damping.
    # p, phi and chi have closed form solutions.
    n=1601
    t=np.linspace(0.,20.,n)
    u=dict(time=t,mass=1.,inertia=np.zeros(n),aero=.04*np.ones(n),offset=np.zeros(n),
           damping=-1.75*np.ones(n),lateral=8.*np.ones(n),gs=200.*np.ones(n))
    rate,bank,track=linear(u,1.)
    b=.04/1.75
    term=(1.-np.exp(-1.75*t))/1.75
    np.testing.assert_allclose(rate,b*1.75*term,atol=1.e-12)
    np.testing.assert_allclose(bank,b*(t-term),atol=6.e-7)
    np.testing.assert_allclose(track,.04*b*(t**2/2.-(t-term)/1.75),atol=6.e-7)
    # In level steady flight at small bank, both projections converge.
    u.update(dt=STEP,air=u['gs'],gamma=np.zeros(n),alpha=np.zeros(n),accel=np.zeros(n))
    _,mu,chi=kinematic(u,rate*.001)
    np.testing.assert_allclose(mu,bank*.001,atol=1.e-12)
    np.testing.assert_allclose(chi,track*.001,atol=2.e-10)


def run(workers):
    verify_math()
    rows=json.loads(F.OUT.read_text())['fits']
    assert len(rows)==132
    with Pool(workers,initializer=setup) as pool:
        result=list(pool.imap(solve,rows,chunksize=1))
        use=[v for v in rows if v['level']=='positive' and v['variant']=='nominal']
        err=np.max(pool.map(refine,use,chunksize=1),axis=0)
    print(len(rows),'flights, repeat errors over',len(use),'examples',err)
    return dict(radii=RADII,damping=DAMP,banks=BANKS,residuals=SCALE,straight=STRAIGHT,sample=SAMPLE.tolist(),comparison=err.tolist(),
                checked=len(use),trials=result)


def identical(d,ref):
    if isinstance(d,dict):
        assert d.keys()==ref.keys()
        for key,item in d.items():
            identical(item,ref[key])
    elif isinstance(d,(tuple,list)):
        for a,b in zip(d,ref,strict=True):
            identical(a,b)
    elif d is None:
        assert ref is None
    elif isinstance(d,str):
        assert d==ref
    else:
        np.testing.assert_allclose(d,ref,atol=1.e-6,rtol=1.e-6)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--one',type=int)
    cli.add_argument('--workers',type=int,default=2)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    setup()
    if args.one is not None:
        v=json.loads(M.OUT.read_text())['fits'][args.one]
        d=solve(v)
        print({k:x for k,x in d.items() if k!='sweep'},flush=True)
        print('grid',[[r['delta'] for r in row] for row in d['sweep']])
        verify_math()
        print('step check',refine(v))
        return
    d=run(args.workers)
    if args.check:
        identical(d,json.loads(OUT.read_text()))
        print('Roll response, convergence and consistency checks passed.')
    else:
        OUT.write_text(json.dumps(d,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
