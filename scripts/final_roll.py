"""Read the first dashcam again without seeing the old readings, then test for roll in the last half second.
See docs/final-roll.md.

    python scripts/final_roll.py read    map the new readings to the old picture and compare them
    python scripts/final_roll.py refit   speed, path, nose and bank with the old, new and both sets of readings
    python scripts/final_roll.py joint   joint fit of zoom_bank.py with each set
    python scripts/final_roll.py lean    which source asks for which bank
    python scripts/final_roll.py roll    let the attitude change, and test that on made-up readings

The readings were fixed before the old ones were opened. They are stored word for word, with their SHA-256.
"""
import collections,hashlib,json,os,sys
for k in('OPENBLAS_NUM_THREADS','VECLIB_MAXIMUM_THREADS','OMP_NUM_THREADS'):os.environ[k]='1'
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares
sys.path.insert(0,str(Path(__file__).parent))
import dashcam_descent as dc
import zoom_bank as zb
from dashcam_descent import axes,rad,see,fit_camera,POLES,RATE,ROWS,CAR

FILE=Path(__file__).parents[1]/'public/data/final-roll.json'
D=json.loads(FILE.read_text())
OLD=[tuple(r) for r in dc.D['readings']]
WORKERS=2
save=lambda:FILE.write_text(json.dumps(D,separators=(',',':'),ensure_ascii=False)+'\n')

# ---- The new readings. A view shows source point (cx,cy) of the 1920 by 1080 player at (ox,oy), z times enlarged.
def readings():
    """{(frame, landmark): [(view, x, y, along, across)]} in player pixels. Frames 3, 4 and 5 are 52, 53 and 54."""
    text=D['fixed'];assert hashlib.sha256(text.encode()).hexdigest()==D['sha256'];V={};out=collections.defaultdict(list)
    for l in text.splitlines():
        p=l.split()
        if len(p)==8 and p[1] in '345' and p[0][0] in 'abcdrl':V[p[0]]=[int(p[1])]+[float(a) for a in p[2:]]
        elif len(p)==6 and p[0] in V:
            k,cx,cy,z,m,ox,oy=V[p[0]];x,y,sa,sc=map(float,p[2:]);out[(k+49,p[1])].append((p[0],(x-ox)/(-z if m else z)+cx,(y-oy)/z+cy,sa/z,sc/z))
    return out
def mean(v):
    a=np.array([q[1:] for q in v]);w=1/(a[:,2]**2+a[:,3]**2);w/=w.sum();m=w@a[:,:2]
    return m,(np.sqrt(((a[:,:2]-m)**2).sum(1).mean()/2) if len(a)>1 else 0.),a[:,2:].mean(0)
TOPS=['pole1','pole2','pole3','pole4','pole5','pole6','pole7']        # the order of the old list
def link(R,frame=53,affine=False):
    """Map from player pixels to the old 1280 by 720 picture, from the seven pole tops only."""
    a=np.array([mean(R[(frame,k)])[0] for k in TOPS])/1.5-[640,360];b=POLES[:,3:5]-[640,360];n=len(a);o,z=np.ones(n),np.zeros(n)
    if affine:M=np.r_[np.c_[a,o,z,z,z],np.c_[z,z,z,a,o]]
    else:M=np.r_[np.c_[a[:,0],-a[:,1],o,z],np.c_[a[:,1],a[:,0],z,o]]
    q=np.linalg.lstsq(M,np.r_[b[:,0],b[:,1]],rcond=None)[0];miss=(M@q-np.r_[b[:,0],b[:,1]]).reshape(2,-1)
    if affine:A=np.array([[q[0],q[1]],[q[3],q[4]]]);t=q[[2,5]]
    else:A=np.array([[q[0],-q[1]],[q[1],q[0]]]);t=q[2:]
    return (lambda p:A@(np.asarray(p)/1.5-[640,360])+t+[640,360]),q,np.sqrt((miss**2).mean(1))
# Which new points stand for each landmark of the old fit. A is the picture's left, B its right.
SAME={'nose':['nose'],'windshield':['ws','wsr'],'right engine':['inA','exA'],'left engine':['inB','exB'],'fin top':['fin'],'right wingtip':['tipA'],'left wingtip':['tipB']}
DEFINE=3.                                                               # px: how well a landmark's place on the model is known
def new_set(R,f,every=False):
    """[(frame, landmark, x, y, 1 sigma)] in the old picture. every: all readings, not only the kinds the old fit used."""
    want=[(r[0],r[1]) for r in OLD];out=[]
    if every:want=[(n,k) for n in(52,53,54) for k in SAME if all((n,a) in R for a in SAME[k])]
    for n,k in want:
        q=[mean(R[(n,a)]) for a in SAME[k]];p=f(np.mean([m[0] for m in q],0));e=np.sqrt(DEFINE**2+np.mean([m[1]**2+(m[2]**2).mean() for m in q])/2.25)
        out.append((n,k,round(float(p[0]),1),round(float(p[1]),1),round(float(e),1)))
    return out
def pooled(a,b):
    """Both sets, each given 1.4 times its uncertainty, so that reading the same picture twice does not count as twice the evidence."""
    return [(n,k,x,y,round(e*2**.5,2)) for n,k,x,y,e in [*a,*b]]
def shake(R,cam,f):
    """Change of the camera's direction in frames 52 and 54 against 53, from the poles, after the car's own motion. Degrees."""
    out={}
    pole=lambda n:np.array([f(mean(R[(n,k)])[0]) for k in TOPS])
    def model(n,d):
        c=cam.copy();c[2:5]+=d;c[6]-=CAR*(n-53)/RATE;return np.stack(see(c,POLES[:,0],POLES[:,1],POLES[:,2]),1)
    for n in(52,54):
        want=pole(n)-pole(53);q=least_squares(lambda d:(model(n,d)-model(53,np.zeros(3))-want).ravel(),np.zeros(3),x_scale=.01)
        still=model(n,np.zeros(3))-model(53,np.zeros(3))-want
        out[n]=dict(turn=q.x,before=np.sqrt((still**2).mean()),after=np.sqrt((q.fun**2).mean()))
    return out
def sets():
    R=readings();f,_,_=link(R);new=new_set(R,f);faint=[r for r in new if 'wingtip' not in r[1]]
    return fit_camera(),{'old':OLD,'new':new,'both':pooled(OLD,new),'new, every point':new_set(R,f,True),'new, old uncertainties':[(*a[:4],b[4]) for a,b in zip(new,OLD)],'new, no wingtips':faint}

def read():
    R=readings();f,q,miss=link(R);g,_,miss2=link(R,affine=True);cam=fit_camera();t=shake(R,cam,f);new=new_set(R,f)
    D['link']=dict(size=round(float(np.hypot(q[0],q[1])),4),turn=round(float(np.degrees(np.arctan2(q[1],q[0]))),2),miss=miss.round(1).tolist(),miss_affine=miss2.round(1).tolist(),
        by_frame={n:link(R,n)[2].round(1).tolist() for n in(52,53,54)},affine_moves=round(float(max(np.linalg.norm(f(mean(v)[0])-g(mean(v)[0])) for k,v in R.items() if k[1] not in TOPS)),1))
    D['repeat']={f'{n} {k}':dict(at=f(mean(v)[0]).round(1).tolist(),reads=len(v),scatter=round(float(mean(v)[1]/1.5),1),along=round(float(mean(v)[2][0]/1.5),1),across=round(float(mean(v)[2][1]/1.5),1)) for (n,k),v in sorted(R.items())}
    D['shake']={n:dict(turn=np.degrees(v['turn']).round(2).tolist(),before=round(float(v['before']),1),after=round(float(v['after']),1)) for n,v in t.items()}
    D['new']=new;D['compare']=[dict(frame=a[0],mark=a[1],old=a[2:],new=b[2:],apart=[round(b[2]-a[2],1),round(b[3]-a[3],1)],sigmas=round(float(np.hypot(b[2]-a[2],b[3]-a[3])/np.hypot(a[4],b[4])),1)) for a,b in zip(OLD,new)]
    v=np.array([c['apart'] for c in D['compare']]);D['apart_rms']=np.sqrt((v**2).mean(0)).round(1).tolist();save()
    for k in('link','shake','apart_rms'):print(k,D[k])
    for c in D['compare']:print(c)
    for k,v in D['repeat'].items():print(k,v)

# ---- Speed, path, nose and bank with the method of dashcam_descent.py
TIDY=lambda r,n=1:{k:round(float(v),n) for k,v in r.items()}
def repeat(job):
    which,read,case,seed=job;dc.READ=read;return which,case,dc.repeat((case,seed))[1]
FITS={'instant':dict(readout=0),'20 ms':dict(readout=.02),'scan free':{},'instant, nose on path':dict(readout=0,path=True),'20 ms, nose on path':dict(readout=.02,path=True),
      'at the crater, instant':dict(readout=0,site=3.3,loose=.1),'at the crater, 20 ms':dict(readout=.02,site=3.3,loose=.1)}
def refit(repeats=300):
    cam,S=sets();D['fits']={k:{n:TIDY(dc.fit_jet(cam,read=r,**kw)) for n,kw in FITS.items()} for k,r in S.items()}
    for k,v in D['fits'].items():
        for n,q in v.items():print(f'{k:24s}{n:24s}',q)
    jobs=[(k,S[k],c,s) for k in('old','new','both') for c in dc.CASES for s in range(repeats)];rows=collections.defaultdict(list)
    with ProcessPoolExecutor(WORKERS) as ex:
        for k,c,q in ex.map(repeat,jobs,chunksize=8):rows[(k,c)].append(q)
    D['ranges']={k:{c:{a:np.round(np.percentile([q[a] for q in rows[(k,c)]],[5,50,95])).astype(int).tolist() for a in('down','across','speed','slope','nose','pitch','bank')} for c in dc.CASES} for k in('old','new','both')}
    D['repeats']=repeats;save()
    for k,v in D['ranges'].items():
        for c,q in v.items():print(k,c,q)

# ---- The joint fit of zoom_bank.py, attitude fixed
def solve(job):
    which,read,j=job;zb.READ=read;return which,zb.solve(j)
def joint():
    cam,S=sets();r=zb_all();jobs=[(k,q,(cam,c,ro,r,284.4)) for k,q in S.items() for ro in(.02,0) for c in(zb.CASES if k in('old','new','both') else ['all four','without wing mark'])];D['joint']={}
    with ProcessPoolExecutor(WORKERS) as ex:
        for k,(c,ro,q) in ex.map(solve,jobs):
            D['joint'].setdefault(k,{}).setdefault('20 ms' if ro else 'instant',{})[c]={a:q[a] for a in('bank','range','nose','pitch','misfit','off_path','parts','poses')}
            print(f'{k:24s}',ro,f'{c:24s}',q['bank'],q['range'],q['nose'],q['pitch'],q['misfit'],q['poses'],flush=True)
    save()
def lean():
    """Where the two answers come from: the best bank from each source alone, with the new readings and no roll."""
    cam,S=sets();D['lean']={}
    for n,kw in {'wing mark and nose on path':dict(first=False,second=False),'the same with zoomed clip':dict(first=False),'first dashcam alone':dict(second=False,mark=None,path=None),'first dashcam and zoomed clip':dict(mark=None,path=None),'first dashcam, nose on path':dict(second=False,mark=None)}.items():
        for scan in(.02,0):
            tab=table(S['new'],scan);q=moving(cam,tab,'fixed',**kw);D['lean'].setdefault(n,{})['20 ms' if scan else 'instant']=dict(bank=round(q['p'][7]),range=allowed(cam,tab,7,BANKS,'fixed',q,**kw))
        print(n,D['lean'][n])
    save()
def zb_all():
    r=json.loads(zb.FILE.read_text())['image']['all'];return np.array(r['reading']),np.array(r['whiten'])

# ---- The same joint fit, with an attitude that may change steadily. Angles are those at contact, times run from contact.
# The zoomed edit shows frames 259 to 272 of the longer copy, matched by the aircraft's place in twelve of them.
REAL=lambda n:(n-(n+2)//6)/25                                           # s, second_camera_descent.py: every sixth frame is a repeat
CONTACT=json.loads((FILE.parent/'second-camera-descent.json').read_text())['result']['best']['contact']
WHEN={k:float(np.mean([REAL(n+259) for n in v])-CONTACT) for k,v in zb.SETS.items()}
Z=json.loads(zb.FILE.read_text())['image'];JAC=zb.view(5)/2.92
DOWN,FIX=284.4,-.40                                                     # m/s, and the last ADS-B fix in s from contact
SECOND=dict(mean=np.array(Z['all']['reading']),whiten=np.array(Z['all']['whiten']),change=np.array(Z['roll']['change']),spread=np.array(Z['roll']['still_films']))
REST=dict(north=42.,site=5.3,track=zb.TRACK,speed=122.5,wing=zb.WING)
def turned(a):
    """Right, up and forward for rows of azimuth, pitch and bank in degrees."""
    a=np.atleast_2d(a)*rad;A,P,B=a.T;f=np.stack([np.sin(A)*np.cos(P),np.cos(A)*np.cos(P),-np.sin(P)],1);s=np.stack([np.cos(A),-np.sin(A),0*A],1);u=np.cross(s,f)
    c,d=np.cos(B)[:,None],np.sin(B)[:,None];return c*s-d*u,c*u+d*s,f
def table(read,scan):
    R=np.array([r[2:] for r in read],float);return R,(np.array([r[0] for r in read])-53)/RATE+scan*R[:,1]/ROWS,np.array([dc.MARKS[r[1]] for r in read])
def predict(cam,p,T,K):
    """Everything the records can show for one motion: p is place at frame 53, speed east and north, three angles at contact and their rates."""
    v=np.array([p[3],p[4],-DOWN]);at=lambda t:p[5:8]+np.multiply.outer(np.atleast_1d(t),p[8:11]);s,u,f=[a[0] for a in turned(p[5:8])]
    tc=(p[2]+f[2]*8.95-u[2]*.25)/DOWN;S,U,F=turned(at(T-tc));w=p[:3]+T[:,None]*v+S*K[:,:1]+U*K[:,1:2]+F*K[:,2:]
    X,Y=see(cam,w[:,0],-w[:,1]+CAR*T,w[:,2]);nose=p[:3]+f*8.95-u*.25;way=v/np.linalg.norm(v)
    a,_,c=turned(at([WHEN['all'],WHEN['early'],WHEN['late']]));P=np.c_[a@JAC.T,c@JAC.T]
    return dict(first=np.stack([X,Y],1),place=np.array([v[1],nose[1]-v[1]*nose[2]/v[2]]),track=np.array([np.arctan2(v[0],v[1])/rad,np.hypot(v[0],v[1])]),mean=P[0],change=(P[2]-P[1])[:2],
        wing=np.arctan2(s[0],s[1])/rad-90,off=np.degrees(turned(at([0,-.2,-.4]))[2]-way),fix=at(FIX)[0,2],tc=tc)
USE={'all four':dict(),'without first dashcam':dict(first=False),'without zoomed clip':dict(second=False),'without wing mark':dict(mark=None),'without nose on path':dict(path=None),'two cameras only':dict(mark=None,path=None),
     'with force estimate':dict(force=(59.2,15.)),'with force estimate, 5':dict(force=(59.2,5.))}
FREE={'fixed':[],'bank':[10],'three':[8,9,10]}
SOFT=lambda r:np.sign(r)*np.sqrt(2*(np.sqrt(1+r*r)-1));wrap=lambda a:(a+540)%360-180
def moving(cam,tab,free='bank',first=True,second=True,mark=2.,path=3.,force=None,hold=(),start=None,clip=None,rest=REST):
    """hold: {parameter number: value}. With no rates this is zoom_bank.joint, plus the clip's change between first and last pictures."""
    R,T,K=tab;clip=clip or SECOND;hold=dict(hold);on=[i for i in range(11) if (i<8 or i in FREE[free]) and i not in hold];base=np.zeros(11)
    for i,x in hold.items():base[i]=x
    def parts(q):
        p=base.copy();p[on]=q;m=predict(cam,p,T,K);o=dict(first=((m['first']-R[:,:2])/R[:,2:]).ravel() if first else np.zeros(1))
        o['place']=np.array([(m['place'][0]-rest['north'])/8,(m['place'][1]-rest['site'])/2.5]);o['track']=np.array([wrap(m['track'][0]-rest['track'])/4,(m['track'][1]-rest['speed'])/8])
        if second:o['second']=clip['whiten']@(m['mean']-clip['mean']);o['change']=(m['change']-clip['change'])/clip['spread']
        if mark:o['mark']=np.array([wrap(m['wing']-rest['wing'])/mark])
        if path:o['path']=np.sign(m['off'][0])*np.sqrt((m['off']**2).mean(0)+1e-12)/path      # rms over contact, 0.2 and 0.4 s before
        if force:o['force']=np.array([(m['fix']-force[0])/force[1]])
        return o
    lo=np.array([-60,-30,0,-200,-20,180,30,-90,-400,-400,-400.])[on];hi=np.array([60,40,80,0,100,400,88,210,400,400,400.])[on];xs=np.array([5,5,5,20,10,15,5,15,60,60,60.])[on];best=None
    for x0 in([start] if start is not None else [np.array([6,4,16,-115,42,a,66,b,0,0,0.]) for a,b in((290,75),(310,50),(320,25))]):
        q=least_squares(lambda q:np.concatenate([SOFT(r) for r in parts(q).values()]),np.clip(np.asarray(x0)[on],lo+1e-6,hi-1e-6),bounds=(lo,hi),x_scale=xs,max_nfev=60,ftol=1e-5,xtol=1e-5)
        if best is None or q.cost<best.cost:best=q
    p=base.copy();p[on]=best.x;return dict(p=p,misfit=best.cost,parts={k:round(float((SOFT(r)**2).sum()/2),1) for k,r in parts(best.x).items()})
def allowed(cam,tab,i,grid,free,best,**kw):
    """Values of one parameter that raise the misfit by less than 2."""
    c={}
    for side in([g for g in grid if g>=best['p'][i]],[g for g in grid if g<best['p'][i]][::-1]):
        x=best['p']
        for g in side:q=moving(cam,tab,free,hold={i:g},start=x,**kw);x=q['p'];c[g]=q['misfit']
    c=np.array([c[g] for g in grid]);fine=np.linspace(grid[0],grid[-1],601);ok=fine[np.interp(fine,grid,c)-min(best['misfit'],c.min())<2];return [round(float(ok[0])),round(float(ok[-1]))]
BANKS,RATES=np.arange(-30,181,10.),np.arange(-400,401,40.)
def study(job):
    k,read,scan,name=job;cam=fit_camera();tab=table(read,scan);kw=USE[name];out={}
    for free in FREE:
        q=moving(cam,tab,free,**kw);p=q['p'];m=predict(cam,p,*tab[1:]);r=dict(misfit=round(q['misfit'],2),nose=round(p[5],1),pitch=round(p[6],1),bank=round(p[7],1),contact=round(m['tc'],4),parts=q['parts'],bank_range=allowed(cam,tab,7,BANKS,free,q,**kw))
        if free!='fixed':r|=dict(rate=round(p[10]),rate_range=allowed(cam,tab,10,RATES,free,q,**kw),fall=round(out['fixed']['misfit']-q['misfit'],2),bank_at_fix=round(m['fix'],1))
        if free=='three':r|=dict(turn_rate=round(p[8]),pitch_rate=round(p[9]))
        out[free]=r
    return k,scan,name,out
def made_up(job):
    """Readings for a known motion, with errors of the stated size, then the same fits."""
    name,read,scan,rate,seed,truth=job;g=np.random.default_rng([7,seed,int(rate)+1000]);cam=fit_camera();tab=table(read,scan);p=np.array(truth,float);p[10]=rate;m=predict(cam,p,*tab[1:])
    R=np.c_[m['first']+g.normal(0,1,(len(read),2))*tab[0][:,2:],tab[0][:,2]];clip=SECOND|dict(mean=m['mean']+np.linalg.solve(SECOND['whiten'],g.normal(0,1,4)),change=m['change']+g.normal(0,1,2)*SECOND['spread'])
    rest=dict(north=m['place'][0]+g.normal(0,8),site=m['place'][1]+g.normal(0,2.5),track=m['track'][0]+g.normal(0,4),speed=m['track'][1]+g.normal(0,8),wing=m['wing']+g.normal(0,2));kw=USE[name]|dict(clip=clip,rest=rest)
    a,b,c=[moving(cam,(R,*tab[1:]),f,**kw) for f in FREE];return name,rate,[a['misfit']-b['misfit'],b['p'][10],a['p'][7],b['p'][7],a['misfit']-c['misfit'],c['p'][10],c['p'][7]]
TRUE_RATES=(0,-200,-120,-60,60,120,200)
def roll(repeats=40):
    _,S=sets();D['when']={k:round(v,3) for k,v in WHEN.items()};D['roll']={}
    with ProcessPoolExecutor(WORKERS) as ex:
        for k,scan,n,q in ex.map(study,[(k,S[k],scan,n) for k in('new','old','both','new, every point') for scan in(.02,0) for n in(USE if k=='new' else ['all four','two cameras only'])]):
            D['roll'].setdefault(k,{}).setdefault('20 ms' if scan else 'instant',{})[n]=q
            print(k,scan,f'{n:24s}',' | '.join(f"{f} {r['misfit']} bank {r['bank']} {r['bank_range']}"+(f" rate {r['rate']} {r['rate_range']} fall {r['fall']}" if f!='fixed' else '') for f,r in q.items()),flush=True)
        save();cam=fit_camera();rows=collections.defaultdict(list);truth={n:moving(cam,table(S['new'],.02),'fixed',**USE[n])['p'].tolist() for n in('all four','two cameras only')}
        for n,r,q in ex.map(made_up,[(n,S['new'],.02,r,i,truth[n]) for n in truth for r in TRUE_RATES for i in range(repeats*(3 if r==0 else 1))],chunksize=4):rows[(n,r)].append(q)
    D['made_up']={}
    for n in truth:
        still=np.array(rows[(n,0)]);cut,cut3=np.percentile(still[:,0],95),np.percentile(still[:,4],95);o=dict(limit=round(float(cut),2),limit_three=round(float(cut3),2),rates={})
        for r in TRUE_RATES:
            q=np.array(rows[(n,r)]);o['rates'][r]=dict(sets=len(q),found=round(float((q[:,0]>cut).mean()),2),rate=np.percentile(q[:,1],[5,50,95]).round().tolist(),bank_fixed=np.percentile(q[:,2],[5,50,95]).round().tolist(),bank_free=np.percentile(q[:,3],[5,50,95]).round().tolist(),found_three=round(float((q[:,4]>cut3).mean()),2),rate_three=np.percentile(q[:,5],[5,50,95]).round().tolist())
        o['true_bank']=round(truth[n][7],1);D['made_up'][n]=o;print(n,o)
    save()

if __name__=='__main__':
    for a in sys.argv[1:]:globals()[a]()
