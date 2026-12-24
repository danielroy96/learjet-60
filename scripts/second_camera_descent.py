"""Measure the final descent from the longer second-camera clip. See docs/final-gap.md.

The readings are image positions only: points on eight utility poles, three pole
tops, the horizon, the shift of the clouds and the aircraft. The camera is fitted without the aircraft.

    python scripts/second_camera_descent.py [repeats]
"""
import json,sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

FILE=Path(__file__).parents[1]/'public/data/second-camera-descent.json'
D=json.loads(FILE.read_text())
R=D['readings']
SITE=D['poles']                       # metres east and south of the reported coordinate
KEYS=list(SITE);TALL=['w731','e731','e771']
CONTACT=277                           # reference frame, only an origin for time
EAST,SOUTH,HEIGHT=4.2,-2.7,8.5        # modelled reference point at contact
real=lambda n:(np.asarray(n)-(np.asarray(n)+2)//6)/25   # every sixth frame is a repeat
FRAMES=np.array(sorted({p[1] for p in R['poles']}|{t[1] for t in R['tops']}|{a[0] for a in R['aircraft']}))
FRAMES=FRAMES[FRAMES<=276];NF=len(FRAMES);NB=11;NK=len(KEYS)

def project(X,Y,Z,f,k,yaw,pitch,roll,lens):
    x=np.cos(yaw)*X-np.sin(yaw)*Z;z=np.sin(yaw)*X+np.cos(yaw)*Z
    y=np.cos(pitch)*Y-np.sin(pitch)*z;z=np.sin(pitch)*Y+np.cos(pitch)*z
    x,y=np.cos(roll)*x+np.sin(roll)*y,-np.sin(roll)*x+np.cos(roll)*y
    r=np.hypot(x,y)+1e-9;t=np.arctan2(r,z)
    s=f*(t+k*t**3) if lens=='angle' else f*np.tan(np.minimum(t,1.3))*(1+(k-1/3)*np.minimum(t,1.3)**2)
    return s*x/r,-s*y/r

def camera(v,n):
    t=real(n)-real(CONTACT);d=v[5]-v[6]*t-.5*v[7]*t*t
    return v[8]-v[9]*(d-800),d

def see(v,E,Sth,U,n,i,lens):
    c,d=camera(v,n);x,y=project(E-c,U-v[10],d-Sth,v[0],v[1],v[NB+i],v[NB+NF+i],v[2],lens)
    return x+v[3],y+v[4]

def soft(r,c=1.5):return np.sign(r)*np.sqrt(2*c*c*(np.sqrt(1+(r/c)**2)-1))

def fit_camera(poles,tops,horizon,site,tip=12.2,gps=20.6,lens='angle',use=('horizon','tip','gps','sky'),lean=.012,sky=None,v=None):
    sky=np.array(R['sky'] if sky is None else sky);sky=sky[sky[:,0]<=276];si=np.searchsorted(FRAMES,sky[:,0]);ref=int(np.searchsorted(FRAMES,252))
    P=np.array([(site[k][0],site[k][1],KEYS.index(k),n,x,y) for k,n,x,y in poles if n<=276])
    pi=np.searchsorted(FRAMES,P[:,3]);pk=P[:,2].astype(int)
    per={}
    for a in P:per[(a[2],a[3])]=per.get((a[2],a[3]),0)+1
    w=np.array([per[(a[2],a[3])]**-.5 for a in P])
    T=np.array([(site[k][0],site[k][1],KEYS.index(k),n,x,y,TALL.index(k)) for k,n,x,y in tops])
    ti=np.searchsorted(FRAMES,T[:,3]);tk=T[:,2].astype(int);th=T[:,6].astype(int)
    Z=np.array(horizon);zi=np.searchsorted(FRAMES,Z[:,0])
    def res(v):
        yaw,pit=v[NB:NB+NF],v[NB+NF:NB+2*NF];q=v[NB+2*NF:]
        tall,dE,dS,le,drift=q[:3],q[3:3+NK],q[3+NK:3+2*NK],q[3+2*NK:3+3*NK],q[3+3*NK:]
        E0,S0=P[:,0]+dE[pk],P[:,1]+dS[pk];u=np.full(len(P),8.)
        for _ in range(3):                                  # height on the pole that meets the image row
            _,a=see(v,E0+le[pk]*u,S0,u,P[:,3],pi,lens);_,b=see(v,E0+le[pk]*(u+.5),S0,u+.5,P[:,3],pi,lens)
            u=np.clip(u+(P[:,5]-a)/(b-a)*.5,-2,40)
        x,_=see(v,E0+le[pk]*u,S0,u,P[:,3],pi,lens)
        h=tall[th];tx,ty=see(v,T[:,0]+dE[tk]+le[tk]*h,T[:,1]+dS[tk],h,T[:,3],ti,lens)
        o=[soft((x-P[:,4])/.6)*w,soft((tx-T[:,4])/1.),soft((ty-T[:,5])/1.),(yaw-yaw.mean())/.02,(pit-pit.mean())/.02,
           np.diff(yaw)/.004,np.diff(pit)/.004,dE/.6,dS/1.2,le/lean,
           [(v[3]-317)/8,(v[4]-180)/8,v[7]/1.,(v[9]-.037)/.01,v[1]/.35,(v[10]-1.4)/.15]]
        if 'sky' in use:                                    # a far point near row 80, with free cloud drift
            c,d=camera(v,sky[:,0]);far=np.full(len(sky),1e6);x,y=see(v,c+.1*far,d-far,.33*far,sky[:,0],si,lens)
            c,d=camera(v,252);x0,y0=see(v,c+1e5,d-1e6,3.3e5,252,ref,lens);t=real(sky[:,0])-real(252)
            o+=[(x-x0-sky[:,1]-drift[0]*t)/.3,(y-y0-sky[:,2]-drift[1]*t)/.2,drift/[2.,.3]]
        if 'gps' in use:o.append([(v[6]-gps)/.5])
        if 'tip' in use:o.append([(tall[2]-tip)/.35])
        if 'horizon' in use:                                # headlights about 200 m ahead, 0.65 m up
            c,d=camera(v,Z[:,0]);_,y=see(v,c-14,d-200,.65,Z[:,0],zi,lens);o.append((y-Z[:,1])/1.5)
        return np.concatenate([np.ravel(a) for a in o])
    if v is None:v=np.r_[380,0,.02,317,180,787,20.6,0,-12.5,.035,1.4,np.full(NF,.107),np.full(NF,.085),21.7,11.5,12.2,np.zeros(3*NK+2)]
    xs=np.r_[40,.1,.02,5,5,3,.5,1,1,.005,.1,np.full(2*NF,.01),np.ones(3+2*NK),np.full(NK,.01),1,.3]
    q=least_squares(res,v,x_scale=xs,max_nfev=40);return q.x,q.cost

def fit_aircraft(v,air,lens='angle',north=42.,bend=False,east=EAST):
    A=np.array(air);n=A[:,0];i=np.searchsorted(FRAMES,n);t=real(n)
    def path(p):
        s=p[0]-t;return p[1]+p[3]*s,SOUTH+north*s,HEIGHT+p[2]*s-.5*(p[4] if bend else 0)*s*s
    def res(p):
        x,y=see(v,*path(p),n,i,lens);return np.r_[soft(np.r_[x-A[:,1],y-A[:,2]]/.4,2.),(p[1]-east)/4]
    q=least_squares(res,[9.2,east,290,110]+([0] if bend else []),x_scale=[.1,3,30,10]+([20] if bend else []))
    x,y=see(v,*path(q.x),n,i,lens);return q.x,float(np.sqrt(np.mean(np.r_[x-A[:,1],y-A[:,2]]**2)))

def once(seed):
    g=np.random.default_rng(seed);j={}
    lens='angle' if g.random()<.5 else 'plane'
    drop=g.choice([None,*KEYS]) if g.random()<.7 else None
    if drop in('e731','e771','w731'):drop=None               # these carry the tops
    poles=[]
    for k,n,x,y in R['poles']:
        if k==drop:continue
        poles.append([k,n,x+j.setdefault((k,n//9),g.normal(0,.35)),y])
    off={k:(g.normal(0,.6),g.normal(0,.8)) for k in TALL}
    tops=[[k,n,x+g.normal(0,.7),y+off[k][1]+g.normal(0,.5)] for k,n,x,y in R['tops']]
    hz=g.normal(0,1.2);site={k:(e+g.normal(0,.5),s+g.normal(0,1.)) for k,(e,s) in SITE.items()}
    air=[[n,x+g.normal(0,.3),y+g.normal(0,.3)] for n,x,y in R['aircraft']]
    tilt=g.normal(0,.3);sky=[[n,x+g.normal(0,.1),y+tilt*(n-252)/30+g.normal(0,.1)] for n,x,y in R['sky']]
    v,_=fit_camera(poles,tops,[[n,y+hz] for n,y in R['horizon']],site,tip=12.2+g.normal(0,.35),gps=20.6+g.normal(0,.4),lens=lens,sky=sky)
    p,_=fit_aircraft(v,air,lens,north=42+g.normal(0,12),east=EAST+g.normal(0,1));b,_=fit_aircraft(v,air,lens,bend=True)
    return [*p,b[2],b[4],v[0],v[5],v[6],*v[NB+2*NF:NB+2*NF+3]]

def show(name,v,cost,lens='angle'):
    p,e=fit_aircraft(v,R['aircraft'],lens);t=v[NB+2*NF:NB+2*NF+3]
    print(f"{name:24s} down {p[2]:5.1f} west {p[3]:5.1f} contact {p[0]:.3f} s, {p[1]:4.1f} E, miss {e:.2f} px | f {v[0]:.0f} k {v[1]:.2f} centre {v[3]:.0f} {v[4]:.0f} south {v[5]:.1f} speed {v[6]:.1f} lens {v[10]:.2f} m, tops {np.round(t,1)} cost {cost:.0f}")
    return p,e

if __name__=='__main__':
    site={k:tuple(a) for k,a in SITE.items()};a=(R['poles'],R['tops'],R['horizon'],site)
    v,c=fit_camera(*a);best,miss=show('all',v,c)
    show('no horizon',*fit_camera(*a,use=('tip','gps','sky')));show('no pole height',*fit_camera(*a,use=('horizon','gps','sky')))
    show('no dashboard speed',*fit_camera(*a,use=('horizon','tip','sky')));show('upright poles',*fit_camera(*a,lean=.0005))
    show('no clouds',*fit_camera(*a,use=('horizon','tip','gps')))
    show('flat-plane lens',*fit_camera(*a,lens='plane'),lens='plane')
    b,_=fit_aircraft(v,R['aircraft'],bend=True);print('with bend: down at contact %.1f, change %.1f m/s²'%(b[2],b[4]))
    half=len(R['aircraft'])//2
    for name,s in(('first half',R['aircraft'][:half]),('second half',R['aircraft'][half:])):print(name,'down %.1f'%fit_aircraft(v,s)[0][2])
    if len(sys.argv)>1:
        with ProcessPoolExecutor(8) as pool:s=np.array(list(pool.map(once,range(int(sys.argv[1])))))
        q=np.percentile(s,[5,50,95],axis=0);names=['contact','east','down','west','downAtContact','change','focal','south','speed','w731','e731','e771']
        for i,k in enumerate(names):print(k,np.round(q[:,i],2))
        D['result']=dict(repeats=len(s),missPixels=round(miss,2),best=dict(contact=round(best[0],3),east=round(best[1],1),down=round(best[2],1),west=round(best[3],1)),
            range={k:[round(float(z),2) for z in q[:,i]] for i,k in enumerate(names)})
        FILE.write_text(json.dumps(D,separators=(',',':'),ensure_ascii=False)+'\n')
