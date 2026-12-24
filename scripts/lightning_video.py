"""Is there a sky flash in the dashcam after contact? Rule in docs/lightning-video.md.
  python scripts/lightning_video.py grid clip.mp4 grid.npz      (needs PyAV)
  python scripts/lightning_video.py test groups.npy grid.npz CONTACT [grid.npz CONTACT ...]
  python scripts/lightning_video.py both groups.npy grid.npz CONTACT      (a copy that starts 10 s before)
GROUPS comes from lightning_clock.py. Only average brightness is stored, never images.
"""
import sys
import numpy as np
from scipy.ndimage import median_filter,label

WINDOWS={'archive':(6.1,7.6),'NTSB':(-3.7,-2.2)}   # s from contact
SPAN=(3,11.7)                                      # exposure settled, same shot
BEFORE=(-9.5,-.2)                                  # for a copy with enough lead-in
AREAS={'centre':(slice(0,8),slice(24,36)),'left':(slice(0,8),slice(2,22))}  # 36 x 64 grid
FLASH=(64179.660,64180.213)                        # 17:49:39.660-40.213

def grid(src,out):
    import av
    T,G=[],[]
    with av.open(src) as c:
        for f in c.decode(video=0):
            y=f.to_ndarray(format='gray').astype('float32');h,w=y.shape
            T.append(f.time);G.append(y[:h//36*36,:w//64*64].reshape(36,h//36,64,w//64).mean((1,3)))
    np.savez(out,T=np.array(T),M=np.array(G));print(len(T),'frames')

def rises(t,A,fps,width):
    n=round(width*fps)//2*2+1
    return np.min([a-median_filter(a,n) for a in A],0)

def wiper(M):
    """Frames where an arm darkens part of the sky, and one frame either side."""
    drop=median_filter(M[:,:18],(61,1,1))-M[:,:18];on=(drop>60).mean((1,2))>.02
    return np.convolve(on,[1,1,1],'same')>0

def clear(t,A,hidden):
    """Bridge hidden frames in a straight line, so that nothing in them can count."""
    return [np.interp(t,t[~hidden],a[~hidden]) for a in A]

def measure(t,A,window,width=1):
    """Largest rise in the window against everything outside it.

    The rule first asked for a chance below 1%. A clip this short holds about
    five separate windows, so nothing could pass. The rise must instead beat
    the largest one elsewhere. See docs/lightning-video.md.
    """
    fps=1/np.median(np.diff(t));r=rises(t,A,fps,width);inside=(t>=window[0])&(t<=window[1])
    peak=r[inside].max();other=r[~inside]
    runs,k=label(r>=max(np.percentile(other,99),1e-6));i=np.flatnonzero(inside)[r[inside].argmax()]
    frames=int((runs==runs[i]).sum()) if runs[i] else 0
    return dict(peak=round(float(peak),2),at=round(float(t[i]),2),limit99=round(float(np.percentile(other,99)),2),
                largest_elsewhere=round(float(other.max()),2),frames=frames,
                flash=bool(peak>other.max() and 1<=frames<=20))

def load(p,contact,span=SPAN):
    z=np.load(p);t=z['T']-contact;M=z['M'] if 'M' in z else z['G'][:,0];m=(t>=span[0])&(t<=span[1])
    return t[m],[np.median(M[m][:,a,b].reshape(m.sum(),-1),1) for a,b in AREAS.values()]

def profile(groups):
    g=groups[(groups[:,0]>=FLASH[0]-.01)&(groups[:,0]<=FLASH[1]+.01)&(groups[:,1]<50)];return g[:,0]-FLASH[0],g[:,2]

def inject(t,A,at,percent,pulse):
    """Brighten the sky by a peak percentage with the satellite's own pulse shape."""
    s,e=pulse;d=np.median(np.diff(t));w=np.array([e[(s>=x-at)&(s<x-at+d)].sum() for x in t])
    if not w.max():return A
    gain=1+percent/100*w/w.max();return [255*np.clip((a/255)**2.2*gain,0,1)**(1/2.2) for a in A]

if __name__=='__main__':
    if sys.argv[1]=='grid':grid(*sys.argv[2:4]);sys.exit()
    pulse=profile(np.load(sys.argv[2]));rng=np.random.default_rng(2)
    print('satellite pulse:',len(pulse[0]),'groups; share of light in first 0.1 s',round(pulse[1][pulse[0]<.1].sum()/pulse[1].sum(),2))
    if sys.argv[1]=='both':
        c=float(sys.argv[4]);z=np.load(sys.argv[3]);T=z['T']-c;H=wiper(z['M'])
        for name,span in (('NTSB',BEFORE),('archive',SPAN)):
            w=WINDOWS[name];t,A=load(sys.argv[3],c,span);h=H[(T>=span[0])&(T<=span[1])];inside=(t>=w[0])&(t<=w[1])
            print(name,'window: wiper hides %d of %d frames'%(h[inside].sum(),inside.sum()))
            for width in (1,3):
                print('  with the wiper, median',width,'s:',measure(t,A,w,width))
                print('  wiper removed, median',width,'s:',measure(t,clear(t,A,h),w,width))
            for pc in (1,2,3,5,10):
                q=[measure(t,clear(t,inject(t,A,x,pc,pulse),h),w)['flash'] for x in rng.uniform(w[0],w[1]-.55,60)]
                print('  added flash, peak +%d%% sky light: found %d of 60'%(pc,sum(q)))
        sys.exit()
    for p,c in zip(sys.argv[3::2],sys.argv[4::2]):
        t,A=load(p,float(c));print(p.split('/')[-1],len(t),'frames',t[0].round(2),'to',t[-1].round(2),'sky levels',[round(float(np.median(a))) for a in A])
        for w in (1,3):print('  running median',w,'s:',measure(t,A,WINDOWS['archive'],w))
        for pc in (1,2,3,5,10,20):
            q=[measure(t,inject(t,A,x,pc,pulse),WINDOWS['archive'])['flash'] for x in rng.uniform(6.1,7.05,60)]
            print('  added flash, peak +%d%% sky light: found %d of 60'%(pc,sum(q)))
