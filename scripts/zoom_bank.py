"""Measure the attitude just before contact from the zoomed edit of the second dashcam. See docs/zoom-bank.md.

    python scripts/zoom_bank.py                    joint fit from the stored readings
    python scripts/zoom_bank.py --image crops.npz  outline fits, known-attitude tests and readings, from frames you hold
    python scripts/zoom_bank.py --image crops.npz --checks   lighter wings, and first against last pictures

The frames are not in this repository. crops.npz holds L, the gray level of each 60 by 60 px crop,
and idx, the frame number. Only positions and results are stored.
"""
import argparse,json,os,sys
for k in('OPENBLAS_NUM_THREADS','VECLIB_MAXIMUM_THREADS','OMP_NUM_THREADS'):os.environ[k]='1'   # before numpy: two workers, one thread each
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,map_coordinates,shift as move
from scipy.optimize import least_squares
from scipy.spatial import ConvexHull
sys.path.insert(0,str(Path(__file__).parent))
from dashcam_descent import axes,rad,see,fit_camera,READ,MARKS,RATE,ROWS,CAR

FILE=Path(__file__).parents[1]/'public/data/zoom-bank.json'
# Pixels of the zoomed edit per metre east, north and up, from second_camera_descent.py times 6.0.
VIEW={0:[[2.896,-.273,.072],[.116,.574,-2.837]],6:[[2.923,-.186,.078],[.095,.38,-2.907]],11:[[2.931,-.114,.073],[.085,.215,-2.934]]}
FLOW=np.array([-355.,829.])                       # image motion, px/s
FRAMES=[0,1,4,5,6,8,10]                           # distinct and undamaged. 2, 7 and 13 copy the frame before
TRACK=289.9;WING=3.466                            # last ADS-B track and the NTSB heading, degrees true
SIZE,FINE=60,4

def view(n):
    k=sorted(VIEW);return np.array([[np.interp(n,k,[VIEW[a][i][j] for a in k]) for j in range(3)] for i in range(2)])

# Outline of the 3D model in metres: right, up, aft. Stations from src/jetFuselage.js, jetSurfaces.js and jetEngines.js.
BODY=[(-8.95,.01,-.605,-.602),(-8.86,.176,-.698,-.479),(-8.26,.411,-.78,-.255),(-7.19,.691,-.91,.095),(-6.48,.87,-.957,.517),(-5.53,.967,-.963,.956),
      (-.93,.973,-.964,.98),(.59,.835,-.908,.98),(2.55,.707,-.722,.985),(4.12,.607,-.354,.993),(5.81,.429,.062,.992),(7.6,.225,.447,.887),(8.21,.01,.68,.683)]
MAIN=[(0,-.664,-1.046,1.918,.29),(1.05,-.66,-.985,1.929,.282),(2.09,-.625,-.408,1.991,.216),(3.26,-.589,-.067,2.008,.178),(4.68,-.55,.36,2.017,.153),(6.255,-.503,.884,2.082,.104),
      (6.474,-.186,1.348,2.211,.063),(6.661,.55,2.238,2.523,.02)]
TAIL=[(0,2.554,6.98,8.521,.15),(.63,2.561,7.314,8.635,.147),(2.156,2.55,8.238,8.95,.046)]
FIN=[(.697,3.408,8.126,.161),(1.085,4.85,8.163,.145),(1.5,5.885,8.235,.125),(2.44,6.802,8.404,.086),(2.79,7.18,8.36,.02)]
POD=[(1.57,.52),(2.42,.597),(3.34,.536),(4.6,.31),(5.0,.2)]
def solids(tailplane=(1,1)):
    a=np.linspace(0,2*np.pi,16,endpoint=False);out={'body':[],'wing':[],'engine':[],'tail':[]}
    rings=[np.stack([w*np.cos(a),(k+c)/2+(c-k)/2*np.sin(a),np.full(16,z)],1) for z,w,k,c in BODY]
    out['body']=[np.r_[p,q] for p,q in zip(rings,rings[1:])]
    box=lambda s,x:np.array([[x*s[0],s[1]+h*s[4]/2,z] for h in(-1,1) for z in(s[2]+.1*(s[3]-s[2]),s[2]+.6*(s[3]-s[2]))]+[[x*s[0],s[1],s[2]],[x*s[0],s[1],s[3]]])
    for x in(-1,1):
        out['wing']+=[np.r_[box(p,x),box(q,x)] for p,q in zip(MAIN,MAIN[1:])]
        if tailplane[(x+1)//2]:out['tail']+=[np.r_[box(p,x),box(q,x)] for p,q in zip(TAIL,TAIL[1:])]
        pods=[np.stack([x*1.317+r*np.cos(a),.59+r*np.sin(a),np.full(16,z)],1) for z,r in POD];out['engine']+=[np.r_[p,q] for p,q in zip(pods,pods[1:])]
    f=[np.array([[e*t/2,y,z] for e in(-1,1) for z in(a0,(a0+a1)/2,a1)]) for y,a0,a1,t in FIN]
    out['tail']+=[np.r_[p,q] for p,q in zip(f,f[1:])]
    return out
SOLID=solids()
def turn(az,pitch,bank):                          # rows: image x and y per metre right, up, aft, before the view is applied
    s,u,f=axes(az*rad,pitch*rad,bank*rad);return np.stack([s,u,-f],1)

def masks(att,J,solid=None):
    """Separate cover of body, wings, engines and tail on the fine grid, each hidden by those before it."""
    M=J@turn(*att);free=np.ones((SIZE*FINE,)*2,np.float32);out=[]
    for k in('body','engine','wing','tail'):
        im=Image.new('L',(SIZE*FINE,)*2);d=ImageDraw.Draw(im)
        for P in (solid or SOLID)[k]:
            q=(P@M.T+SIZE/2)*FINE
            try:h=q[ConvexHull(q).vertices]
            except Exception:continue
            d.polygon([tuple(p) for p in h],fill=1)
        m=np.asarray(im,np.float32)*free;free=free*(1-m);out.append(m)
    return out
_f=np.fft.fftfreq(SIZE*FINE,1/FINE),np.fft.rfftfreq(SIZE*FINE,1/FINE)
IN=slice(4,56)
GAMMA=1/2.2
def blurred(att,J,solid=None):
    """Transform of the whole outline, and of the wings and tail alone, so that each blur is one multiplication."""
    m=masks(att,J,solid);return np.fft.rfft2(np.minimum(sum(m),1)),np.fft.rfft2(m[2]+m[3])
def light(F,p):
    """Darkness of the picture relative to the sky. p: place x and y, blur, streak, darkness, fading, wing darkness.
    The blur happens in light and the camera then applies its tone curve. "Fading" is how strongly faint parts are
    suppressed by noise reduction and compression: 1 is none, and 2 leaves a half-strong part at a quarter."""
    dx,dy,sigma,streak,dark,fade,wing=p;fy,fx=_f[0][:,None],_f[1][None];u=FLOW/np.hypot(*FLOW)
    H=np.exp(-2*(np.pi*sigma)**2*(fx*fx+fy*fy)-2j*np.pi*(fx*dx+fy*dy))*np.sinc(streak*(u[0]*fx+u[1]*fy))
    t=np.fft.irfft2((F[0]+(wing-1)*F[1])*H,s=(SIZE*FINE,)*2).reshape(SIZE,FINE,SIZE,FINE).mean((1,3))
    top=1-(1-dark)**GAMMA;return top*np.clip((1-np.clip(1-dark*np.clip(t,0,1),.01,None)**GAMMA)/top,1e-6,None)**fade
START=(2.2,3.,.85,1.5,1.)
def match(D,att,J,wing=.15,fade=None,solid=None,full=False,streak=(3.,2.5)):
    """Fit place, blur, streak, darkness and fading at one attitude. Returns the rms miss and the values.
    wing is how far the darkness of wings and tail may differ from the body."""
    F=blurred(att,J,solid);Y=D-np.median(D[4:12,4:56]);y=Y[IN,IN]
    t=light(F,(0,0,*START));c=np.fft.irfft2(np.fft.rfft2(Y)*np.conj(np.fft.rfft2(t)),D.shape);w=np.unravel_index(c.argmax(),c.shape)
    x0=np.array([*[(a+SIZE//2)%SIZE-SIZE//2 for a in w[::-1]],*START],float);on=np.array([1,1,1,1,1,fade is None,wing>0],bool)
    if fade:x0[5]=fade
    def fill(q):
        p=x0.copy();p[on]=q;return p
    def res(q):
        p=fill(q);return np.r_[(light(F,p)[IN,IN]-y).ravel(),.15*(p[3]-streak[0])/streak[1],.15*(p[6]-1)/(wing or 1),.05*(p[5]-1.5)]
    lo,hi=np.array([-30,-30,.7,0,.3,.7,.3]),np.array([30,30,5,10,.98,4,1.8])
    q=least_squares(res,x0[on],bounds=(lo[on],hi[on]),x_scale=np.array([1,1,.5,2,.1,.5,.2])[on],diff_step=.02,max_nfev=14)
    p=fill(q.x);r=light(F,p)[IN,IN]-y;m=float(np.sqrt((r**2).mean()));score=float(np.sqrt(2*q.cost/y.size))
    return (score,p,m,r) if full else (score,p,m)

# Films of known attitudes. Middle of the aircraft in the edit, px, by frame number. Frames 3 and 9 repeat the one before.
PLACE={0:(386.5,336.5),1:(371,370.6),2:(357.3,405),4:(344.6,437.3),5:(330,468.9),6:(316.3,499.2),7:(303.4,531.4),8:(288.2,567.4),10:(275.4,597.2),11:(261.4,629.8),12:(249.2,662),13:(234.7,696.1)}
def code(frames,crf,fps):
    import av,io
    b=io.BytesIO();c=av.open(b,'w',format='mp4');s=c.add_stream('libx264',rate=fps);s.height,s.width=frames[0].shape;s.pix_fmt='yuv420p'
    s.options=dict(crf=str(crf),g='60',preset='medium')
    for f in frames:
        for p in s.encode(av.VideoFrame.from_ndarray(np.repeat(np.uint8(np.clip(f,0,255))[...,None],3,2),format='rgb24')):c.mux(p)
    for p in s.encode():c.mux(p)
    c.close();b.seek(0);return [f.to_ndarray(format='gray').astype(float) for f in av.open(b).decode(video=0)]
def settle(l):
    """Darkness of a crop relative to a plane through the sky at its sides."""
    m=np.ones((60,60),bool);m[6:58,14:46]=False;v,h=np.mgrid[:60,:60];M=np.stack([np.ones(3600),h.ravel(),v.ravel()],1)
    return 1-l/(M@np.linalg.lstsq(M[m.ravel()],l.ravel()[m.ravel()],rcond=None)[0]).reshape(60,60)
def sample(f,shape):
    """Resize a picture, middle to middle, with straight-line interpolation."""
    y,x=[(np.arange(n)+.5)*m/n-.5 for n,m in zip(shape,f.shape)]
    return map_coordinates(f,np.meshgrid(y,x,indexing='ij'),order=1,mode='nearest')
def film(att,seed,rate=0,settings=None):
    """Draw one attitude in every frame at the real size and places, then blur it and compress it twice.
    rate: change of bank, degrees a second, about its value at frame 5."""
    g=np.random.default_rng(seed);u=g.uniform
    q=dict(enlarge=u(2,3.2),lens=u(.7,1.5),streak=u(0,6),dark=u(.85,.98),fade=u(1,1.8),wing=u(.75,1.1),sharp=u(0,1),cam=u(24,36),web=u(28,43),scale=g.normal(1,.0125),roll=g.normal(0,.7),tail=[u()>.25,u()>.25])|(settings or {})
    solid=solids(q['tail']);r=q['roll']*rad;R=q['scale']*np.array([[np.cos(r),-np.sin(r)],[np.sin(r),np.cos(r)]])
    yy,xx=np.mgrid[:854,:480];sky=203-12*np.clip((yy-400)/400,0,1)+3*np.sin(xx/140+u(0,6));fs=[];j=u(-.5,.5,2)
    for k,(x,y) in [(0,(386.5+13.6*k,336.5-32.6*k)) for k in range(8,0,-1)]+list(PLACE.items()):
        if len(fs)<8:t=-(8-len(fs))/25-5/30
        else:t=(k-5)/30
        x,y=x+j[0],y+j[1];ix,iy=int(x),int(y)
        d=light(blurred((att[0],att[1],att[2]+rate*t),R@view(k),solid),(x-ix,y-iy,.7,q['streak'],q['dark'],q['fade'],q['wing']))
        f=sky.copy();y0,x0=iy-30,ix-30;a=max(0,-y0);x1=min(480,x0+60);f[y0+a:y0+60,x0:x1]*=1-d[a:,:x1-x0]
        # The edit is an enlargement. The camera blurred, sharpened and compressed a smaller picture first.
        e=q['enlarge'];small=np.array([round(854/e/2)*2,round(480/e/2)*2]);e=np.array(f.shape)/small
        f=sample(gaussian_filter(f,np.hypot(q['lens'],.35)*e),small);f+=g.normal(0,1.3,f.shape)
        fs.append(f+q['sharp']*(f-gaussian_filter(f,1.)))
    A=[sample(f,(854,480)) for f in code(fs,q['cam'],25)];out=[];lab=[]
    for f,k in zip(A,[None]*8+list(PLACE)):
        out.append(f);lab.append(k)
        if k in(2,8):out.append(f);lab.append(None)
    return {k:settle(f[round(PLACE[k][1]-30):round(PLACE[k][1]+30),round(PLACE[k][0]-30):round(PLACE[k][0]+30)]) for f,k in zip(code(out,q['web'],30),lab) if k is not None}
def stack(D,frames):
    """Mean of several frames after lining them up on each other, centered on its own middle."""
    al=[D[f]-np.median(D[f][4:12]) for f in frames];power=[np.sort(a.ravel())[-120:].mean() for a in al];al=[a/p for a,p in zip(al,power)];ref=al[0]
    for _ in range(4 if len(al)>1 else 1):
        out=[]
        for a in al:
            at=np.zeros(2)
            for _ in range(12):
                q=move(a,(at[1],at[0]),order=1);gy,gx=np.gradient(q);g=np.stack([-gx[IN,IN].ravel(),-gy[IN,IN].ravel()],1)
                d=np.linalg.solve(g.T@g+1e-6*np.eye(2),g.T@(ref-q)[IN,IN].ravel());at+=np.clip(d,-1.5,1.5)
                if abs(d).max()<.02:break
            out.append(move(a,(at[1],at[0]),order=1))
        ref=np.mean(out,0)
    w=np.clip(ref,0,None);yy,xx=np.mgrid[:60,:60]
    return move(ref,(29.5-(w*yy).sum()/w.sum(),29.5-(w*xx).sum()/w.sum()),order=1)*np.mean(power)

# Joint fit. The first dashcam's geometry comes from dashcam_descent.py. The zoomed clip gives four numbers:
# where the right wing and the nose point in the picture, as a share of their true length.
def seen(az,pitch,bank,n=5):
    s,_,f=axes(az*rad,pitch*rad,bank*rad);J=view(n)/2.92;return np.r_[J@s,J@f]
def joint(cam,first=True,second=None,mark=None,path=None,down=284.4,readout=.02,bank=None,north=42,site=5.3,start=None,pose=None,normal=None,heading=None):
    """path: how closely in degrees the nose lies on the path. mark: the same for the wings and the NTSB heading.
    second: (four numbers, 4 by 4 matrix that turns a miss into sigmas). Returns the attitude and what each source adds."""
    R=np.array([r[2:] for r in READ],float);T=(np.array([r[0] for r in READ])-53)/RATE+readout*R[:,1]/ROWS;K=np.array([MARKS[r[1]] for r in READ])
    def parts(p):
        v=np.array([p[3],p[4],-down]);az,pi,b=pose or (p[5] if heading is None else heading,p[6],p[7] if bank is None else bank);s,u,f=axes(az*rad,pi*rad,b*rad);o={}
        w=p[:3]+T[:,None]*v+K@np.stack([s,u,f]);X,Y=see(cam,w[:,0],-w[:,1]+CAR*T,w[:,2]);q=np.r_[(X-R[:,0])/R[:,2],(Y-R[:,1])/R[:,2]]
        o['first']=q if first else np.zeros(1);nose=p[:3]+f*8.95-u*.25;hit=nose[1]-v[1]*nose[2]/v[2]
        o['place']=np.array([(v[1]-north)/8,(hit-site)/2.5])
        o['track']=np.array([((np.arctan2(v[0],v[1])/rad-TRACK+540)%360-180)/4,(np.hypot(v[0],v[1])-122.5)/8])
        if second:o['second']=second[1]@(seen(az,pi,b)-second[0])
        if mark:
            direction = np.arctan2(s[0],s[1])/rad-90 if normal is None else normal(s,u,f,v)
            o['mark']=np.array([((direction-WING+540)%360-180)/mark])
        if path:o['path']=np.degrees(f-v/np.linalg.norm(v))/path
        if bank is not None:o['held']=np.array([(p[7]-bank)/10])          # keeps unused numbers still
        if heading is not None:o['azimuth']=np.array([(p[5]-heading)/10])
        if pose:o['held']=(p[5:8]-pose)/10
        return o
    soft=lambda r:np.sign(r)*np.sqrt(2*(np.sqrt(1+r*r)-1));best=None      # the same soft limit on large misses as in dashcam_descent.py
    for x0 in([start] if start is not None else [[6,4,16,-115,42,az,66,b] for az,b in((290,75),(310,50),(320,25))]):
        q=least_squares(lambda p:np.concatenate([soft(r) for r in parts(p).values()]),x0,bounds=([-60,-30,0,-200,-20,180,30,-60],[60,40,80,0,100,400,88,200]),x_scale=[5,5,5,20,10,15,5,15],max_nfev=200)
        if best is None or q.cost<best.cost:best=q
    p=best.x;v=np.array([p[3],p[4],-down]);az,pi,b=pose or (p[5] if heading is None else heading,p[6],p[7] if bank is None else bank);s,u,f=axes(az*rad,pi*rad,b*rad)
    if heading is not None:p[5]=heading
    return dict(x=p,nose=az,pitch=pi,bank=b,misfit=best.cost,off_path=np.degrees(np.arccos(f@v/np.linalg.norm(v))),wings=(np.arctan2(s[0],s[1])/rad-90)%360,
                parts={k:float((soft(r)**2).sum()/2) for k,r in parts(p).items()})

# Reading the attitude: learn from films of known attitudes, then apply the same steps to the real pictures.
SETS=dict(all=FRAMES,early=[0,1,4],late=[8,10]);WHEN=dict(all=0,early=-1/9,late=2/15)      # seconds after frame 5
def shape(X):
    X=X[:,IN,IN].reshape(len(X),-1);return X/np.linalg.norm(X,axis=1,keepdims=True)
def learn(X,Y,Z,keep=12,smooth=2.,ridge=.05):
    """Smooth regression on the main patterns of the pictures. Returns readings for Z and how unlike the films each Z is."""
    mu=X.mean(0);w,V=np.linalg.eigh((X-mu)@(X-mu).T);V=(V[:,::-1][:,:keep]/np.sqrt(w[::-1][:keep])).T@(X-mu);k=w[::-1][:keep]
    A,B=[(q-mu)@V.T/np.sqrt(k/len(X)) for q in(X,Z)];K=lambda p,q:np.exp(-((p[:,None]-q[None])**2).sum(2)/(2*smooth**2*keep));m=Y.mean(0)
    left=np.linalg.norm((Z-mu)-((Z-mu)@V.T)@V,axis=1)
    return m+K(B,A)@np.linalg.solve(K(A,A)+ridge*np.eye(len(A)),Y-m),left
def held_out(X,Y,folds=10,**q):
    f=np.random.default_rng(1).permutation(len(X))%folds;P=np.zeros_like(Y);L=np.zeros(len(X))
    for i in range(folds):P[f==i],L[f==i]=learn(X[f!=i],Y[f!=i],X[f==i],**q)
    return P,L

FIXED={'replay':(289.9,66.7,74.8),'other':(310,64,55)}|{f'path {b}':(289.9,66.7,b) for b in(20,35,50,60,90,105)}
def one_film(i):
    """Three in eight are the attitudes being compared, and the rest are drawn at random. From 1000 on, all have the nose on the path."""
    g=np.random.default_rng(9000+i);k=i%8;name={1:'replay',2:'other',3:'path 50'}.get(k) if i<1000 else f'path {(20,35,60,90,105)[i%5]}'
    att=FIXED.get(name) or (g.uniform(265,335),g.uniform(56,77),g.uniform(-20,120));rate=g.uniform(-150,150) if i<1000 and k in(5,7) else 0
    D=film(att,i,rate);return i,name or 'random',(*att,rate),[stack(D,f) for f in SETS.values()]
BANKS=list(range(0,121,15))
def outline(M):
    """Miss of the drawn outline at each bank, nose on the path."""
    return [match(M,(TRACK,66.7,b),view(5))[0] for b in BANKS]
def image(crops,films,workers=2):
    f=np.load(crops);D={int(n):settle(l) for n,l in zip(f['idx'],f['L'])};real=np.array([stack(D,s) for s in SETS.values()]);out={}
    films=Path(films)
    with ProcessPoolExecutor(workers) as ex:
        if not films.exists():
            I,N,A,M=zip(*ex.map(one_film,[*range(480),*range(1000,1100)]));np.savez(films,I=I,N=N,A=A,M=np.array(M,np.float32))
        z=np.load(films);N,A,M=z['N'],z['A'],z['M'].astype(float);ok=M.max((2,3)).min(1)>.1;N,A,M=N[ok],A[ok],M[ok];out['films']=int(len(A));P={};R={}
        for j,n in enumerate(SETS):
            X=shape(M[:,j]);Y=np.array([seen(a[0],a[1],a[2]+a[3]*WHEN[n]) for a in A]);P[n],L=held_out(X,Y);r,l=learn(X,Y,shape(real[j:j+1]));R[n]=r[0];E=P[n]-Y
            W=np.linalg.inv(np.linalg.cholesky(np.cov(E.T)));spread=[learn(X,Y,shape(real[j:j+1]),keep=k,smooth=s)[0][0] for k in(8,20) for s in(1.5,2,4)]
            half=[learn(X[h],Y[h],shape(real[j:j+1]))[0][0] for h in(np.arange(len(X))%2==0,np.arange(len(X))%2==1)]
            out[n]=dict(reading=r[0].round(3).tolist(),error=np.sqrt((E**2).mean(0)).round(3).tolist(),whiten=W.round(3).tolist(),bias=E.mean(0).round(3).tolist(),
                other_settings=[np.min(spread+half,0).round(3).tolist(),np.max(spread+half,0).round(3).tolist()],unlike=round(float(l[0]),3),unlike_films=np.percentile(L,[50,95]).round(3).tolist())
        # Known attitudes with the nose on the path: which bank does the reading give back?
        W=np.array(out['all']['whiten']);grid=np.arange(0,151);T=np.array([seen(TRACK,66.7,b) for b in grid]);prof=lambda q:.5*(((T-q)@W.T)**2).sum(1)
        out['known']={}
        for k in FIXED:
            Q=P['all'][N==k]
            if len(Q):out['known'][k]=dict(films=len(Q),reading=Q.mean(0).round(3).tolist(),scatter=Q.std(0).round(3).tolist(),bank_on_path=np.percentile([grid[prof(q).argmin()] for q in Q],[5,50,95]).round().tolist())
        c=prof(R['all']);g=grid[c-c.min()<2];out['bank_on_path']=dict(best=int(grid[c.argmin()]),range=[int(g.min()),int(g.max())],misfit={str(b):round(float(c[b]),1) for b in(20,30,40,50,60,75,90,105,120)})
        near=lambda q,k:((W@(q-seen(*FIXED[k])))**2).sum()/2
        out['replay_or_other']=dict(told_apart=round(float(np.mean([near(q,k)<near(q,o) for k,o in(('replay','other'),('other','replay')) for q in P['all'][N==k]])),2),real={k:round(float(near(R['all'],k)),1) for k in FIXED})
        # Roll: change of the wing direction between the first and last pictures
        d=lambda p:p['late'][...,:2]-p['early'][...,:2];still=A[:,3]==0;G=np.array([(seen(TRACK,66.7,b+a)-seen(TRACK,66.7,b))[:2] for b,a in((60,20),(75,20))])
        out['roll']=dict(change=d(R).round(3).tolist(),still_films=d(P)[still].std(0).round(3).tolist(),twenty_degrees=G.round(3).tolist())
        r=A[:,3]!=0;gap=WHEN['late']-WHEN['early'];true=np.array([(seen(a[0],a[1],a[2]+a[3]*WHEN['late'])-seen(a[0],a[1],a[2]+a[3]*WHEN['early']))[:2] for a in A])
        out['roll']['correlation']=[round(float(np.corrcoef(d(P)[r][:,i],true[r][:,i])[0,1]),2) for i in(0,1)];out['roll']['seconds']=round(gap,3)
        # Second method: least miss of a drawn outline
        kinds=('replay','other','path 35','path 50','path 60','path 90');rows=[(k,m) for k in kinds for m in M[N==k,0]];O=np.array(list(ex.map(outline,[real[0]]+[m for _,m in rows],chunksize=4)))
        lean=O[:,BANKS.index(45)]/O[:,BANKS.index(75)];best=np.array(BANKS)[O.argmin(1)];who=np.array(['']+[n for n,_ in rows])
        out['outline']=dict(banks=BANKS,miss=O[0].round(4).tolist(),best=int(best[0]),ratio=round(float(lean[0]),3),films_miss=np.percentile(O[1:].min(1),[5,50,95]).round(4).tolist(),
            known={k:dict(films=int((who==k).sum()),best=[int(v) for v in np.sort(best[who==k])[[int(q*((who==k).sum()-1)) for q in(.05,.5,.95)]]],ratio=np.percentile(lean[who==k],[5,50,95]).round(3).tolist(),
                as_low=round(float((lean[who==k]<=lean[0]).mean()),2)) for k in kinds})
    return out

def pale(i):
    g=np.random.default_rng(5000+i);D=film(FIXED['replay'],20000+i,settings=dict(wing=g.uniform(.4,.75)));return stack(D,FRAMES)
def lean(M):
    """Miss of the outline at 45 degrees over that at 75, nose on the path. Below 1 leans to the smaller bank."""
    return match(M,(TRACK,66.7,45),view(5))[0]/match(M,(TRACK,66.7,75),view(5))[0]
def checks(crops,films):
    f=np.load(crops);D={int(n):settle(l) for n,l in zip(f['idx'],f['L'])};z=np.load(films);N,M=z['N'],z['M'].astype(float);out={}
    with ProcessPoolExecutor(2) as ex:
        real=np.array(list(ex.map(lean,[stack(D,s) for s in SETS.values()])));p=np.array(list(ex.map(lean,list(ex.map(pale,range(60))))))
        out['outline_by_frames']=dict(zip(SETS,real.round(3).tolist()));out['pale_wings']=dict(films=60,ratio=np.percentile(p,[5,50,95]).round(3).tolist(),as_low=round(float((p<=real[0]).mean()),2))
        for k in('replay','path 50'):
            q=M[N==k][:30];r=np.array(list(ex.map(lean,[m for a in q for m in a[1:]]))).reshape(-1,2);d=r[:,1]-r[:,0]
            out['late minus early, '+k]=dict(films=len(q),range=np.percentile(d,[5,50,95]).round(3).tolist(),as_high=round(float((d>=real[2]-real[1]).mean()),2))
    return out

CASES={'all four':dict(first=True,second=True,mark=2,path=3),'without first dashcam':dict(first=False,second=True,mark=2,path=3),'without zoomed clip':dict(first=True,second=False,mark=2,path=3),
       'without wing mark':dict(first=True,second=True,mark=None,path=3),'without nose on path':dict(first=True,second=True,mark=2,path=None),'two cameras only':dict(first=True,second=True,mark=None,path=None),
       'zoomed clip and path':dict(first=False,second=True,mark=None,path=3),'loose wing mark':dict(first=True,second=True,mark=10,path=3)}
# 'replay' is the pose the replay had before this test. It now uses 'between'.
POSES={'replay':(289.9,66.7,74.8),'other':(310,66,55),'between':(305,67,60)}      # fixed in all three angles
def solve(job):
    cam,name,ro,read,down=job;kw=dict(CASES[name]);kw['second']=read if kw['second'] else None;tidy=lambda r:{k:({a:round(b,1) for a,b in v.items()} if k=='parts' else round(float(v),1)) for k,v in r.items() if k!='x'}
    best=joint(cam,readout=ro,down=down,**kw);grid=list(range(15,111,5));c=dict.fromkeys(grid)
    for side in(sorted(b for b in grid if b>=best['bank']),sorted((b for b in grid if b<best['bank']),reverse=True)):
        x=best['x']
        for b in side:r=joint(cam,readout=ro,down=down,bank=b,start=x,**kw);x,c[b]=r['x'],r['misfit']
    c=[c[b] for b in grid];fine=np.arange(15,110.1,.5);low=min(best['misfit'],min(c));ok=fine[np.interp(fine,grid,c)-low<2]
    return name,ro,tidy(best)|dict(range=[round(float(ok.min())),round(float(ok.max()))],at_replay=tidy(joint(cam,readout=ro,down=down,bank=74.8,**kw)),poses={k:round(float(joint(cam,readout=ro,down=down,pose=v,**kw)['misfit']),1) for k,v in POSES.items()})
def main():
    a=argparse.ArgumentParser();a.add_argument('--image');a.add_argument('--films',default='films.npz');a.add_argument('--checks',action='store_true');a=a.parse_args()
    data=json.loads(FILE.read_text()) if FILE.exists() else dict(note='Directions and fit results only, read from a compressed public copy, 480 by 854 px. Contains no imagery. A reading gives where the right wing (first two) and the nose (last two) point in the picture, right and down, as shares of their true length.',source='https://www.youtube.com/watch?v=J87iMlvpYTM',view=VIEW,frames=FRAMES)
    if a.image and a.checks:data['checks']=checks(a.image,a.films);FILE.write_text(json.dumps(data,separators=(',',':'))+'\n');return print(data['checks'])
    if a.image:data['image']=image(a.image,a.films);FILE.write_text(json.dumps(data,separators=(',',':'))+'\n')
    r=data['image']['all'];read=(np.array(r['reading']),np.array(r['whiten']));cam=fit_camera();out={}
    with ProcessPoolExecutor(2) as ex:
        for n,ro,q in ex.map(solve,[(cam,n,ro,read,284.4) for ro in(.02,0) for n in CASES]):
            out.setdefault('20 ms' if ro else 'instant',{})[n]=q;print('20 ms  ' if ro else 'instant',f'{n:22s}',{k:v for k,v in q.items() if k not in('at_replay','parts')},'| at 74.8:',q['at_replay']['misfit'],q['at_replay']['nose'])
    data['joint']=out;FILE.write_text(json.dumps(data,separators=(',',':'))+'\n')
if __name__=='__main__':main()
