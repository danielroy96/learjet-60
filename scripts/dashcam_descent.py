"""Measure the last tenth of a second from the first dashcam. See docs/final-gap.md.

The readings are image positions only: tops and sides of seven utility poles, and
points on the aircraft in three frames. The aircraft's own size sets much of the scale.

    python scripts/dashcam_descent.py [repeats]
"""
import json,sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

FILE=Path(__file__).parents[1]/'public/data/dashcam-descent.json'
D=json.loads(FILE.read_text())
POLES=np.array(D['poles'])            # east, south, height, top x, top y, side x, side y
MARKS={k:tuple(v) for k,v in D['landmarks'].items()}  # metres right, up and forward on the 3D model
READ=[tuple(r) for r in D['readings']]
REPLAY=284.4                          # downward speed in the replay after the last fix, m/s
RATE,ROWS,CAR=30/1.001,720,16.26      # frames/s, picture height, car speed north in m/s
rad=np.pi/180

def see(c,E,S,U,lens='cubic'):
    f,k,yaw,pit,rol,ce,cs,h=c
    X,Y,Z=ce-E,U-h,S-cs               # looking south, so west is to the right
    x=np.cos(yaw)*X-np.sin(yaw)*Z;z=np.sin(yaw)*X+np.cos(yaw)*Z
    y=np.cos(pit)*Y-np.sin(pit)*z;z=np.sin(pit)*Y+np.cos(pit)*z
    x,y=(np.cos(rol)*x-np.sin(rol)*y)/z,(np.sin(rol)*x+np.cos(rol)*y)/z
    q=np.hypot(x,y)+1e-9;a=np.arctan(q)
    s=f*(1+k*q*q) if lens=='cubic' else f*a*(1+k*a*a)/q
    return 640+s*x,360-s*y

def fit_camera(P=POLES,lens='cubic',place=(16.0,-61.0,1.6),tight=1.,v=None):
    def res(c):
        x,y=see(c,P[:,0],P[:,1],P[:,2],lens);u=np.full(len(P),2.)
        for _ in range(4):            # height on the pole that meets the image row of the side reading
            _,a=see(c,P[:,0],P[:,1],u,lens);_,b=see(c,P[:,0],P[:,1],u+.5,lens);u=np.clip(u+(P[:,6]-a)/(b-a)*.5,-3,15)
        w,_=see(c,P[:,0],P[:,1],u,lens)
        return np.r_[(x-P[:,3])/1.5,(y-P[:,4])/3,(w-P[:,5])/2,(c[5]-place[0])/.3/tight,(c[6]-place[1])/.7/tight,(c[7]-place[2])/.25/tight,c[1]/.3]
    c0=np.array([780,-.1,0,.02,0,*place]) if v is None else v
    return least_squares(res,c0,x_scale=np.abs(c0)+.05).x

def axes(az,pitch,bank):
    f=np.array([np.sin(az)*np.cos(pitch),np.cos(az)*np.cos(pitch),-np.sin(pitch)])
    s=np.array([np.cos(az),-np.sin(az),0.]);u=np.cross(s,f)
    return np.cos(bank)*s-np.sin(bank)*u,np.cos(bank)*u+np.sin(bank)*s,f

LO=np.array([-60,-30,0,-300,-50,-500,180*rad,20*rad,-60*rad,0]);HI=np.array([60,40,80,50,150,-100,400*rad,89*rad,200*rad,1/30])
def fit_jet(c,read=READ,marks=MARKS,readout=None,north=42,site=5.3,loose=2.5,path=False,down=None,bank=None,lens='cubic',mark=None):
    """Straight flight and a fixed attitude. `readout` is the time to scan the picture from top to bottom.
    `mark` is how closely, in degrees, the wings lie square to the NTSB heading in plan (003.466 true)."""
    def fix(p):
        p=p.copy()
        if readout is not None:p[9]=readout
        if down:p[5]=-down
        if bank:p[8]=bank*rad
        return p
    def res(p):
        p=fix(p);v=p[3:6];s,u,f=axes(*p[6:9]);o=[]
        for n,k,x,y,e in read:
            a=marks[k];t=(n-53)/RATE+p[9]*y/ROWS;q=p[:3]+v*t+s*a[0]+u*a[1]+f*a[2]
            C=c.copy();C[6]-=CAR*t;X,Y=see(C,q[0],-q[1],q[2],lens);o+=[(X-x)/e,(Y-y)/e]
        nose=p[:3]+f*8.95-u*.25;hit=nose[1]-v[1]*nose[2]/v[2]
        o+=[(v[1]-north)/8,(hit-site)/loose]                 # both lie along the line of sight
        if path:o+=[*(20*(f-v/np.linalg.norm(v)))]
        if mark:o+=[((np.arctan2(s[0],s[1])/rad-90-3.466+540)%360-180)/mark]
        return np.array(o)
    best=None
    for b in (50,80):
        p0=np.array([6,4,16,-125,42,-290,290*rad,66*rad,b*rad,.015])
        z=least_squares(res,p0,bounds=(LO,HI),x_scale=[5,5,5,50,20,100,.3,.2,.5,.01],loss='soft_l1')
        if best is None or z.cost<best.cost:best=z
    p=fix(best.x);v=p[3:6]
    return dict(down=-v[2],across=np.hypot(v[0],v[1]),speed=np.linalg.norm(v),slope=np.arctan2(-v[2],np.hypot(v[0],v[1]))/rad,nose=p[6]/rad,pitch=p[7]/rad,bank=p[8]/rad,readout=p[9]*1000,cost=best.cost)

CASES={'instant':dict(readout=0),'scanned':{},'instant, nose on path':dict(readout=0,path=True),'scanned, nose on path':dict(path=True),
       'replay speed, nose on path':dict(path=True,down=REPLAY),'replay speed, wing mark':dict(down=REPLAY,mark=5)}
def repeat(job):
    name,seed=job;g=np.random.default_rng(seed);P=POLES.copy();n=len(P)
    P[:,:3]+=g.normal(0,.3,(n,3));P[:,3:]+=g.normal(0,[1,1.5,1.5,0],(n,4))
    lens='cubic' if g.random()<.5 else 'angle'
    read=[(a,k,x+g.normal(0,e*.8),y+g.normal(0,e*.8),e) for a,k,x,y,e in READ if g.random()>.1]
    marks={k:tuple(np.array(v)+g.normal(0,[.1,.15,.3])) for k,v in MARKS.items()}
    kw=dict(CASES[name])
    if 'readout' not in kw:kw['readout']=g.uniform(.015,1/30)  # common range for small video cameras, assumed
    return name,fit_jet(fit_camera(P,lens,tight=1.5),read,marks,north=g.normal(42,8),site=g.normal(5.3,1.5),lens=lens,**kw)

def main(repeats):
    c=fit_camera();X,Y=see(c,POLES[:,0],POLES[:,1],POLES[:,2]);tidy=lambda r:{k:round(float(v),1) for k,v in r.items()}
    out={'camera':np.round(c,4).tolist(),'pole_error_px':[round(float(np.sqrt(np.mean((X-POLES[:,3])**2))),1),round(float(np.sqrt(np.mean((Y-POLES[:,4])**2))),1)]}
    print(out)
    var={'best':{},'nose on path':dict(path=True),'instant':dict(readout=0),'readout 20 ms':dict(readout=.02)}
    var|={f'down {d}':dict(readout=.02,down=d) for d in (266,283,300,316,332)}|{f'down {d}, instant':dict(readout=0,down=d) for d in (283,300,316,332)}
    var|={f'bank {b}':dict(readout=.02,path=True,bank=b) for b in (30,45,60,74.6,90)}
    out['tests']={k:tidy(fit_jet(c,**v)) for k,v in var.items()}
    for n,ro in (('instant',0),('20 ms',.02)):  # attitude at the replay's speed
        var2={'nose on path':dict(path=True),'wing mark':dict(mark=2),'both':dict(path=True,mark=2)}|{f'bank {b}':dict(path=True,bank=b) for b in (50,60,74.9)}
        out['tests']|={f'replay speed, {k}, {n}':tidy(fit_jet(c,readout=ro,down=REPLAY,**v)) for k,v in var2.items()}
    for w in (1.5,3.3,5.3):  # nose held to one place on the road, in metres north of the NTSB coordinate
        out['tests']|={f'place {w}, {n}':tidy(fit_jet(c,site=w,loose=.1,**k)) for n,k in (('instant',dict(readout=0)),('20 ms',dict(readout=.02)),('scan free',{}))}
    a=fit_camera(lens='angle');out['tests']['other lens']=tidy(fit_jet(a,readout=.02,lens='angle'))
    out['tests']['published lens place']=tidy(fit_jet(fit_camera(place=(16.0,-60.95,1.59),tight=.1),readout=.02))
    for k in MARKS:out['tests'][f'without {k}']=tidy(fit_jet(c,[r for r in READ if r[1]!=k],readout=.02))
    for k,v in out['tests'].items():print(f'{k:24s}',v)
    with ProcessPoolExecutor(8) as ex:rows=list(ex.map(repeat,[(n,s) for n in CASES for s in range(repeats)],chunksize=8))
    out['ranges']={n:{k:np.round(np.percentile([r[k] for m,r in rows if m==n],[5,50,95]),0).astype(int).tolist() for k in ('down','across','speed','slope','nose','pitch','bank')} for n in CASES}
    for k,v in out['ranges'].items():print(k,v)
    out['repeats']=repeats;D['result']=out;FILE.write_text(json.dumps(D,separators=(',',':'))+'\n')

if __name__=='__main__':main(int(sys.argv[1]) if len(sys.argv)>1 else 400)
