"""Horizontal CPR grid tests for N722BD. See docs/direction-check.md."""
import argparse
from hashlib import sha256
import json

import numpy as np
from scipy.integrate import cumulative_trapezoid
from scipy.optimize import linprog

from fetch import root, path
import velocity_timing as V

OUT=V.DATA/'position-cells.json'
BASE=64080.
DEG=np.pi/180.
AZ=99.3
DELAYS=(0.,.21,.56)
WINDOWS={'early':(5.,17.),'later':(14.95,32.98)}
REF=(26.71,-80.21)
SLOPE=.04


def cpr(coord):
    # Recover the closest odd or even airborne grid point, requiring the
    # complete pair to reproduce both coordinates to half a microdegree.
    nl=np.floor(2*np.pi/np.arccos(1-(1-np.cos(np.pi/30.))/np.cos(coord[:,0]*DEG)**2))
    assert np.all(nl==53)
    step=360./np.array([[60,53],[59,52]])/2**17
    centers=np.rint(coord[:,None,:]/step)*step
    error=np.abs(centers-coord[:,None,:]).max(axis=-1)*1e6
    ok=error<=.50001
    assert np.all(ok.sum(1)==1)
    parity=np.argmin(error,axis=1)
    hit=centers[np.arange(len(coord)),parity]
    np.testing.assert_allclose(np.round(hit,6),coord,atol=1e-9,rtol=0)
    return hit,step[parity]/2,parity,dict(count=len(hit),odd=int(parity.sum()),
        maxMicrodegree=error.min(1).max(),step=step.tolist())


def projection(points):
    lat,lon=points.T
    a,b,r=V.EARTH.inv(np.full_like(lon,REF[1]),np.full_like(lat,REF[0]),lon,lat)
    return np.array([r*np.cos((a-AZ)*DEG),r*np.sin((a-AZ)*DEG)]).T,V.angle(b+180-a)


def points(table,shift):
    data=np.array([[p[0]+shift-BASE,p[1],p[2]] for p in table
                   if BASE-1<=p[0]+shift<=BASE+36])
    center,half,parity,info=cpr(data[:,1:])
    a,g=projection(center)
    ne=projection(center+half)[0]
    sw=projection(center-half)[0]
    # The extremal signed distances for any allowed small slope occur at
    # the NE and SW corners. Check the remaining two corners explicitly.
    se=projection(center+half*[-1,1])[0]
    nw=projection(center+half*[1,-1])[0]
    for k in [-.145,.145]:
        for mid in [se,nw]:
            for lo,hi in [(ne,mid),(mid,sw)]:
                assert np.all(hi[:,1]-lo[:,1]>k*(hi[:,0]-lo[:,0]))
    t=data[:,0]
    assert np.all(np.diff(t)>0) and np.all(np.diff(a[:,0])>0)
    extent=sw[:,1]-ne[:,1]
    info['width']=[extent.min(),extent.max()]
    return dict(t=t,center=a,ne=ne,sw=sw,convergence=g,odd=parity),info


def trajectory(obs,vel,delay,step=.02):
    # Align along-track distance to the position series using a single
    # translation. No free change in the cross-track curvature.
    t,speed,track=vel.T
    t=t-BASE-delay
    time=np.arange(-1.,36.2,step)
    assert t[0]<=time[0] and t[-1]>=time[-1]
    direction=np.interp(time,t,track)-np.interp(time,obs['t'],obs['convergence'])
    speed=np.interp(time,t,speed)*V.KT
    def integral(q):
        return cumulative_trapezoid(speed*q,time,initial=0.)
    x=integral(np.cos(DEG*(direction-AZ)))
    y=integral(np.sin(DEG*(direction-AZ)))
    assert np.all(np.diff(x)>0)
    # Include only the registration interval, common to both comparisons.
    use=(obs['t']>=0.)&(obs['t']<35.)
    shift=np.median(obs['center'][use,0]-np.interp(obs['t'][use],time,x))
    x+=shift
    assert np.max(np.abs(np.diff(y)/np.diff(x)))+.04<.075
    return x,y


def fit(xy,curve=None,order=1,controls=False):
    # Fit y(x)=a+b u+c u²+shape(x), u from -1/2 to +1/2. The
    # inequalities enforce intersection with each cell enlarged by
    # signed clearance e. Negative e indicates unused room.
    x=xy['center'][:,0]
    low,high=xy['ne'],xy['sw']
    length=x[-1]-x[0]
    mid=(x[-1]+x[0])/2.
    def design(ab):
        x,y=ab.T
        u=(x-mid)/length
        if curve is not None:
            assert curve[0][0]<x.min() and x.max()<curve[0][-1]
            y=y-np.interp(x,*curve)
        return np.vander(u,order+1,increasing=True),y
    a,lo=design(low)
    b,hi=design(high)
    mat=np.vstack([-a,b])
    rhs=np.r_[-lo,hi]
    deriv=np.zeros((2,order+1))
    deriv[:,1]=1.
    if order==2:
        deriv[:,2]=[-1.,1.]
    def solve_cost():
        return linprog(np.r_[np.zeros(order+1),1.],
                       A_ub=np.vstack([np.c_[mat,-np.ones(len(mat))],
                                       np.c_[deriv,np.zeros(2)],np.c_[-deriv,np.zeros(2)]]),
                       b_ub=np.r_[rhs,np.full(4,length*SLOPE)],
                       bounds=(None,None),method='highs')
    res=solve_cost()
    assert res.success
    # Reconstruct the worst residual directly.
    p=res.x[:-1]
    np.testing.assert_allclose(max((lo-a@p).max(),(b@p-hi).max()),res.fun,atol=1.e-7)
    if order==1:
        # At the optimum the offset centers two parallel support lines.
        # Test the minimax slope independently with a one-dimensional search.
        from scipy.optimize import minimize_scalar
        def spread(s):
            return .5*((lo-a[:,1]*s).max()-(hi-b[:,1]*s).min())
        direct=minimize_scalar(spread,method='bounded',bounds=(-length*SLOPE,length*SLOPE),
                               options={'xatol':1.e-9})
        np.testing.assert_allclose(res.fun,direct.fun,atol=3.e-6)
    out=dict(error=float(res.fun),span=length)
    if order==2:
        out['bend']=p[2]*2/length/DEG
        if controls:
            out['interval']={}
            for meters in (0,1,2,5,10):
                if res.fun>meters+1.e-7:
                    out['interval'][meters]=None
                    continue
                choices=[]
                for sign in [1.,-1.]:
                    extreme=linprog([0.,0.,sign],A_ub=np.vstack([mat,deriv,-deriv]),
                                    b_ub=np.r_[rhs+meters,np.full(4,length*SLOPE)],
                                    bounds=(None,None),method='highs')
                    assert extreme.success
                    choices.append(extreme.x[2]*2/length/DEG)
                out['interval'][meters]=choices
    return out


def analyze(obs,curves,pair,controls):
    start,stop=pair
    keep=(obs['t']>=start-1.e-7)&(obs['t']<=stop+1.e-7)
    a={k:u[keep] for k,u in obs.items()}
    line=fit(a)
    quad=fit(a,order=2,controls=controls)
    assert quad['error']<=line['error']+1.e-6
    shaped=[fit(a,c)['error'] for c in curves]
    return dict(count=int(keep.sum()),odd=int(a['odd'].sum()),span=line['span'],
                line=line['error'],quad=quad,integral=shaped,first=a['t'][0],last=a['t'][-1])


def run():
    source=(root/'exchange26.json').read_bytes()
    gap=V.data('receiver-gap')
    assert gap['sha256']['exchange']==sha256(source).hexdigest()
    assert gap['sha256']['lj-gr']==sha256(path('gr').read_bytes()).hexdigest()
    _,_,vel=V.fixes()
    files={'exchange':(json.loads(source)['trace'],gap['exchange']['clock']['seconds'][1]),
           'archive':(V.data('a9ab17')['trace'],0.)}
    feeds={}
    for key,(rows,dt) in files.items():
        obs,info=points(rows,dt)
        tabs={}
        for interval,(t0,t1) in WINDOWS.items():
            if key=='archive' and interval=='early':
                continue
            curves=[trajectory(obs,vel,delay) for delay in DELAYS]
            a=analyze(obs,curves,(t0,t1),True)
            fine=analyze(obs,[trajectory(obs,vel,d,.005) for d in DELAYS],(t0,t1),False)
            a['resolution']=np.abs(np.subtract(a['integral'],fine['integral'])).max()
            near=[analyze(obs,curves,(t0+i,t1+j),False) for i in (-1,0,1) for j in (-1,0,1)]
            def summary(r):
                return [min(r),max(r)]
            a['near']=dict(line=summary([u['line'] for u in near]),
                           quad=summary([u['quad']['error'] for u in near]),
                           integral=[summary([u['integral'][j] for u in near]) for j in range(3)])
            print(key,interval,a['count'],a['line'],a['quad']['error'],a['integral'],
                  a['resolution'],a['quad']['interval'],flush=True)
            tabs[interval]=a
        feeds[key]=dict(info=info,cases=tabs)
    return dict(origin=BASE,view=AZ,ref=REF,delays=DELAYS,windows=WINDOWS,feeds=feeds)


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    a=cli.parse_args()
    text=json.dumps(run(),allow_nan=False,indent=1)+'\n'
    if a.check:
        def verify(d,b):
            if isinstance(d,dict):
                assert d.keys()==b.keys()
                for name in d:
                    verify(d[name],b[name])
            elif d is None:
                assert b is None
            else:
                np.testing.assert_allclose(d,b,atol=1.e-6)
        verify(json.loads(text),json.loads(OUT.read_text()))
    else:
        OUT.write_text(text)
