"""Observed directions and departure from a horizontal chord in the initial descent."""
import argparse
import csv
from datetime import datetime,timezone
from hashlib import sha256
import json
import numpy as np
from pyproj import Geod

from fetch import path
from onset_timing import DATA

T0,T1=64094.95,64112.98
WINDOW=3.
EARTH=Geod(ellps='WGS84')
DEG=np.pi/180.
OUT=DATA/'roll-track.json'


def read():
    d=json.loads((DATA/'a9ab17.json').read_text())
    timing=json.loads((DATA/'velocity-timing.json').read_text())
    shift=timing['receiver']['seconds'][1]
    assert sha256(path('gr').read_bytes()).hexdigest()==timing['sha256']['lj-gr']
    origin=datetime.fromtimestamp(d['timestamp'],timezone.utc)
    vel=[]
    pos=[]
    for r in d['trace']:
        if T0-6.<=r[0]<=T1+6.:
            pos.append([r[0],r[2],r[1]])
            if r[4] is not None and r[5] is not None:
                vel.append([r[0],r[5],r[4]])
    feeds={'archive':(np.array(pos),np.array(vel))}
    vel=[]
    pos=[]
    with path('gr').open(newline='') as f:
        for r in csv.DictReader(f):
            t=(datetime.fromisoformat(r['Timestamp'])-origin).total_seconds()+shift
            if T0-6.<=t<=T1+6.:
                if r['ground_speed'] and r['track']:
                    vel.append([t,float(r['track']),float(r['ground_speed'])])
                if r['longitude'] and r['latitude']:
                    pos.append([t,float(r['longitude']),float(r['latitude'])])
    feeds['granular']=(np.array(pos),np.array(vel))
    return feeds


def chord(x,y):
    assert np.all(np.diff(x)>0)
    s=(x-x[0])/(x[-1]-x[0])
    return np.interp([.25,.50,.75],s,y-y[0]-s*(y[-1]-y[0]))


def projected(pos,start,end):
    t,lon,lat=pos.T
    assert t[0]<=start<end<=t[-1] and np.all(np.diff(t)>0)
    use=np.r_[start,t[(t>start)&(t<end)],end]
    x,y=np.interp(use,t,lon),np.interp(use,t,lat)
    fwd,back,meters=EARTH.inv(np.full_like(x,x[0]),np.full_like(x,y[0]),x,y)
    along=meters*np.cos(DEG*(fwd-fwd[-1]))
    right=meters*np.sin(DEG*(fwd-fwd[-1]))
    # A constant course in this chart corresponds to a changing true
    # bearing as the meridians converge.
    meridian=(back+180-fwd+180)%360-180
    meridian[0]=0.
    mid=chord(along,right)
    return dict(span=meters[-1],bearing=fwd[-1],cross=mid.tolist(),
                convergence=meridian[-1],positions=len(use)),use,meridian


def evaluate(pos,vel,offset=0.,start=T0,end=T1):
    geom,use,meridian=projected(pos,start,end)
    time,heading,speed=vel.T
    time=time-offset
    # Edge windows are integrated in time. Avoid over-weighting a burst
    # of repeated velocity messages.
    corrected=heading-np.interp(time,use,meridian)
    a,b=means(time,corrected,start,end)
    u,v=means(time,heading,start,end)
    knots=np.unique(np.r_[start,time[(time>start)&(time<end)],end])
    track=np.interp(knots,time,corrected)
    mag=np.interp(knots,time,speed)*1852/3600
    rel=(track-geom['bearing'])*DEG
    step=np.diff(knots)*.5
    def distance(vel):
        return np.r_[0,np.cumsum(step*(vel[1:]+vel[:-1]))]
    x,y=distance(mag*np.cos(rel)),distance(mag*np.sin(rel))
    return geom|dict(velocity=offset,first=u,last=v,delta=v-u,local=b-a,count=len(knots),
                     byVelocity=chord(x,y).tolist(),tracking=track[-1]-track[0])


def means(time,y,start=T0,end=T1):
    assert time[0]<=start<end<=time[-1] and np.all(np.diff(time)>0)
    def mean(lo,hi):
        at=np.r_[lo,time[(time>lo)&(time<hi)],hi]
        return np.trapezoid(np.interp(at,time,y),at)/(hi-lo)
    return mean(start,start+WINDOW),mean(end-WINDOW,end)


def run():
    feeds=read()
    timing=json.loads((DATA/'velocity-timing.json').read_text())
    fit=timing['windows']['3']['fit']
    times=feeds['archive'][0][:,0]
    starts=times[(times>=64093.34)&(times<=64097.)]
    stops=times[(times>=64110.)&(times<=T1)]
    trials={k:[evaluate(pos,velocity,0.,s,t) for s in starts for t in stops]
            for k,(pos,velocity) in feeds.items()}
    sensitivity={}
    for k,rows in trials.items():
        def ranges(x):
            return [min(x),np.median(x),max(x)]
        sensitivity[k]=dict(local=ranges([r['local'] for r in rows]),
            mid=ranges([r['cross'][1] for r in rows]),velocity=ranges([r['byVelocity'][1] for r in rows]))
    return dict(t0=T0,t1=T1,window=WINDOW,starts=starts.tolist(),ends=stops.tolist(),ranges=sensitivity,
                sha256=timing['sha256']['lj-gr'],shift=timing['receiver']['seconds'][1],feeds={k:[
                    evaluate(pos,velocity,delay) for delay in [0.,fit['trace' if k=='archive' else 'granular']['used_s']]]
                    for k,(pos,velocity) in feeds.items()})


def verify(d):
    # Independent WGS84 local tangent frame. The ellipsoid projection changes
    # slightly over this 4.2 km chord. Do not demand exact identity.
    from pyproj import Transformer
    convert=Transformer.from_crs('EPSG:4979','EPSG:4978',always_xy=True)
    for k,(pos,vel) in read().items():
        t,lon,lat=pos.T
        use=np.r_[T0,t[(t>T0)&(t<T1)],T1]
        lam,phi=np.interp(use,t,lon),np.interp(use,t,lat)
        xyz=np.stack(convert.transform(lam,phi,np.zeros_like(phi)),axis=1)
        lam,phi=DEG*lam[0],DEG*phi[0]
        east=np.array([-np.sin(lam),np.cos(lam),0.])
        up=np.array([np.cos(lam)*np.cos(phi),np.sin(lam)*np.cos(phi),np.sin(phi)])
        along=xyz[-1]-xyz[0]
        along-=np.dot(up,along)*up
        length=np.linalg.norm(along)
        along/=length
        right=np.cross(along,up)
        x=(xyz-xyz[0])@along
        y=(xyz-xyz[0])@right
        row=d['feeds'][k][0]
        assert abs(row['span']-length)<.001
        np.testing.assert_allclose(np.interp([.25,.5,.75],x/length,y),row['cross'],atol=.0001)
        # Compare the exact integral of a piecewise linear angle against a fine grid.
        for t0,key in [(T0,'first'),(T1-WINDOW,'last')]:
            grid=np.linspace(t0,t0+WINDOW,3001)
            avg=np.trapezoid(np.interp(grid,vel[:,0],vel[:,1]),grid)/WINDOW
            assert abs(avg-row[key])<1.e-5


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    d=run()
    verify(d)
    for k,rows in d['feeds'].items():
        print(k,rows[0]['local'],rows[1]['local'],rows[0]['cross'],d['ranges'][k])
    output=json.dumps(d,allow_nan=False,separators=(',',':'))+'\n'
    if args.check:
        assert OUT.read_text()==output
    else:
        OUT.write_text(output)
