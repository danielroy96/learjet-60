"""Does static in the longer radio copy line up with GOES-19 lightning?
The rule below was fixed before the recording was decoded. See docs/lightning-clock.md.
  python scripts/lightning_clock.py flashes GLM_DIR groups.npy
  python scripts/lightning_clock.py power groups.npy
  python scripts/lightning_clock.py test groups.npy audio.wav
"""
import json,sys
from concurrent.futures import ProcessPoolExecutor
from datetime import datetime,timezone
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.ndimage import median_filter
from scipy.stats import norm,rankdata

# --- Fixed rule ---------------------------------------------------------
KPBI=(26.6832,-80.0956)   # assumed receiver position
RADIUS=50                 # km from KPBI to the nearest group of a flash
SPAN=(63960,64260)        # flashes from 17:46:00 to 17:51:00 UTC
START=64042.3             # recording zero on the NTSB clock, docs/radio.md
SEARCH=15                 # s either side of START
STEP=.01                  # s, audio frame and offset step
PAD=2                     # frames added to each end of a flash
QUIET=-60                 # dBFS below which the receiver counts as muted
BRIEF=(.02,.6)            # s, length of an isolated squelch opening
ALONE=.3                  # s of muting needed on each side of it
TRIALS=2000
ALPHA=.005                # per score. Two scores, so 1% overall
HITS=3                    # separate flashes that must each show static
RIVAL=.5                  # s. A rival is a peak farther away than this
CLOCKS={'NTSB':64042.3,'9.25 s earlier':64033.05}
# ------------------------------------------------------------------------

def read(p):
    import netCDF4 as nc
    day=datetime(2026,11,1,tzinfo=timezone.utc)
    with nc.Dataset(p) as f:
        base=(datetime.fromisoformat(f['group_time_offset'].units.split('since ')[1]+'+00:00')-day).total_seconds()
        v=lambda k:np.ma.filled(f[k][:].astype(float),np.nan)
        t,la,lo=v('group_time_offset')+base,v('group_lat'),v('group_lon')
        r=6371*np.hypot(np.radians(la-KPBI[0]),np.radians(lo-KPBI[1])*np.cos(np.radians(KPBI[0])))
        ok=(r<150)&(v('group_quality_flag')==0)&np.isfinite(t)
        parent=np.ma.filled(f['group_parent_flash_id'][:].astype('int64'),-1)
        return np.c_[t,r,v('group_energy')*1e15,parent][ok]

def flashes(a,radius=RADIUS,span=SPAN):
    out=[]
    for i in np.unique(a[:,3]):
        g=a[a[:,3]==i]
        for part in np.split(g,np.flatnonzero(np.diff(g[:,0])>5)+1):  # reused IDs
            if part[:,1].min()<radius and span[0]<=part[0,0]<span[1]:
                out.append((part[0,0],part[-1,0],part[:,1].min(),part[:,2].sum()))
    return np.array(sorted(out))

def frames(rate,x):
    x=x.astype(float)/(np.iinfo(x.dtype).max if x.dtype.kind=='i' else 1)
    if x.ndim>1:x=x.mean(1)
    # Frame starts are placed in time, so rates that give no whole number of
    # samples per 10 ms cannot build up a drift.
    n=round(rate*STEP);k=int(len(x)/rate/STEP)-2;at=np.round(np.arange(k)*STEP*rate).astype(int)
    level=20*np.log10(np.sqrt((np.lib.stride_tricks.sliding_window_view(x,n)[at]**2).mean(1))+1e-9)
    # Highest third of the band the codec kept, in 20 ms Hann windows.
    w=np.hanning(2*n);seg=np.lib.stride_tricks.sliding_window_view(np.pad(x,(n//2,2*n)),2*n)[at]
    p=np.abs(np.fft.rfft(seg*w,axis=1))**2;f=np.fft.rfftfreq(2*n,1/rate)
    cum=np.cumsum(p[level>QUIET].mean(0));top=f[np.searchsorted(cum,.999*cum[-1])]
    band=(f>top*2/3)&(f<=top)
    return level,10*np.log10(p[:,band].mean(1)+1e-15),top

def runs(mask):
    e=np.flatnonzero(np.diff(np.r_[0,mask.astype(int),0]));return e.reshape(-1,2)

def scores(level,high):
    is_open=level>QUIET
    # A: high-band power above its own 1 s running median, as normal scores.
    a=np.full(len(level),np.nan)
    rel=high-median_filter(high,round(1/STEP)+1)
    a[is_open]=norm.ppf((rankdata(rel[is_open])-.5)/is_open.sum())
    # B: short squelch openings standing alone between muted stretches.
    b=np.zeros(len(level));gap=round(ALONE/STEP);found=[]
    r=runs(is_open);b[is_open]=np.nan
    for i,(s,e) in enumerate(r):
        before=s-(r[i-1][1] if i else 0);after=(r[i+1][0] if i+1<len(r) else len(level))-e
        if BRIEF[0]<=(e-s)*STEP<=BRIEF[1] and before>=gap and after>=gap:
            b[s:e]=1;found.append((s*STEP,e*STEP))
    return is_open,a,b,found

def scan(score,F,t0):
    """Mean score under each flash for every trial start time, then combined."""
    ok=np.isfinite(score);C=np.r_[0,np.cumsum(np.where(ok,score,0))];N=np.r_[0,np.cumsum(ok)]
    lo=np.clip(np.floor((F[...,0,None]-t0)/STEP).astype(int)-PAD,0,len(score))
    hi=np.clip(np.ceil((F[...,1,None]-t0)/STEP).astype(int)+PAD,0,len(score))
    n=N[hi]-N[lo];use=n>=.5*np.maximum(hi-lo,1)
    use&=(hi-lo)>0
    m=np.where(use,(C[hi]-C[lo])/np.maximum(n,1),0)
    return m.sum(-2)/np.sqrt(np.maximum(use.sum(-2),1)),m,use

def shuffled(F,rng):
    """Same flashes and gaps in random order with a random phase."""
    d=F[:,1]-F[:,0];g=np.diff(np.r_[SPAN[0],F[:,0]]);L=SPAN[1]-SPAN[0]
    s=(np.cumsum(rng.permutation(g))+rng.uniform(0,L))%L+SPAN[0]
    return np.c_[s,s+rng.permutation(d)]

OFFSETS=START+np.arange(-SEARCH,SEARCH+STEP/2,STEP)
def null_peaks(score,F,rng,trials=TRIALS):
    return np.concatenate([scan(score,np.stack([shuffled(F,rng) for _ in range(min(50,trials-k))]),OFFSETS)[0].max(-1)
                           for k in range(0,trials,50)])

def evaluate(score,F,null):
    t0=OFFSETS;T,m,use=scan(score,F,t0);i=T.argmax()
    p=lambda v:(1+(null>=v).sum())/(1+len(null))
    far=np.abs(t0-t0[i])>RIVAL
    thr=np.nanpercentile(score,90) if np.nanmax(score)!=1 else 0
    hit=(m[:,i]>thr)&use[:,i]
    r=dict(best=float(t0[i]),shift=float(t0[i]-START),score=float(T[i]),p=float(p(T[i])),usable=int(use[:,i].sum()),
           hits=int(hit.sum()),rival=dict(shift=float(t0[far][T[far].argmax()]-START),p=float(p(T[far].max()))),
           clocks={k:dict(score=float(T[np.abs(t0-c)<=1].max()),p=float(p(T[np.abs(t0-c)<=1].max()))) for k,c in CLOCKS.items()})
    r['match']=bool(r['p']<ALPHA and r['hits']>=HITS and r['rival']['p']>.05)
    return r

def false_rate(score,F,null,rng,sets=2000):
    """How often shuffled lightning passes the whole rule."""
    return np.mean([evaluate(score,shuffled(F,rng),null)['match'] for _ in range(sets)])

def mock(F,rng,snr,share,rate=11025,length=146):
    """Speech-like audio with muting, plus static under a share of flashes."""
    n=rate*length;x=np.zeros(n);t=0
    while t<length:
        d=rng.uniform(2,9);s=slice(int(t*rate),int(min(t+d,length)*rate));k=s.stop-s.start
        env=np.repeat(rng.gamma(.7,1,k//(rate//8)+1),rate//8)[:k]
        w=rng.normal(size=k);v=np.convolve(w,np.ones(6)/6,'same')
        x[s]=.05*env*v+.004*rng.normal(size=k);t+=d+rng.uniform(.3,6)
    live=x!=0;true=START+rng.uniform(-12,12);chosen=rng.random(len(F))<share
    for (s,e,*_),c in zip(F,chosen):
        if not c:continue
        i,j=(np.clip([s-true,e-true],0,length)*rate).astype(int)
        x[i:j]+=live[i:j]*.004*snr*rng.normal(size=j-i)*(rng.random(j-i)<.4)
    return rate,x.astype('float32'),true

def power_case(a):
    F,snr,share,seed=a;rng=np.random.default_rng(seed);rate,x,true=mock(F,rng,snr,share)
    _,A,_,_=scores(*frames(rate,x)[:2]);r=evaluate(A,F,null_peaks(A,F,rng,400))
    return snr,share,r['match'],abs(r['best']-true)<.1,r['usable']

if __name__=='__main__':
    mode,src=sys.argv[1:3]
    if mode=='flashes':
        with ProcessPoolExecutor(6) as p:a=np.concatenate(list(p.map(read,sorted(Path(src).glob('*.nc')),chunksize=10)))
        np.save(sys.argv[3],a[np.argsort(a[:,0])]);print(len(a),'groups',len(flashes(a)),'flashes in the test');sys.exit()
    F=flashes(np.load(src))
    if mode=='power':
        jobs=[(F,snr,sh,i) for snr,sh in [(0,0),(8,1),(20,1),(50,1),(50,.5),(150,.5)] for i in range(40)]
        with ProcessPoolExecutor(6) as p:res=list(p.map(power_case,jobs,chunksize=4))
        for key in dict.fromkeys(r[:2] for r in res):
            q=np.array([r[2:] for r in res if r[:2]==key]);print('median usable',np.median(q[:,2]),'static/noise',key[0],'share of flashes',key[1],'passes',q[:,0].mean(),'passes at true time',(q[:,0]*q[:,1]).mean(),'peak at true time',q[:,1].mean())
    if mode=='test':
        rate,x=wavfile.read(sys.argv[3]);level,high,top=frames(rate,x);is_open,A,B,found=scores(level,high)
        out=dict(rate=rate,seconds=len(level)*STEP,band_top_hz=float(top),open_share=float(is_open.mean()),
                 openings=[[round(float(s),2),round(float(e),2)] for s,e in runs(is_open)*STEP],
                 isolated=[[round(s,2),round(e,2)] for s,e in found],flashes=len(F))
        for k,s in [('A',A),('B',B)]:
            if k=='B' and not found:out[k]=None;continue
            rng=np.random.default_rng(1);null=null_peaks(s,F,rng);out[k]=evaluate(s,F,null);out[k]['false_rate']=float(false_rate(s,F,null,rng))
        print(json.dumps(out,indent=1))
