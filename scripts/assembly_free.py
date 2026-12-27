"""Free flight before a hypothetical split. See docs/assembly.md."""
import argparse
import ctypes as ct
import json
import os
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from time import perf_counter
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.interpolate import RegularGridInterpolator

import section_fall as F
from local_air import TIMES,EAST,NORTH,HEIGHT,releases
from glide_duration import BASE,VOLUME,TARGETS
from plate_glide import TUMBLE

WORK=Path(os.environ.get("LJ_CACHE",".cache"))/'lj-assembly'
OUT=BASE/'assembly-free.json'
N=256
TIMES_OUT=np.r_[0.,.2,1.,2.,np.arange(5.,1201.,5.),277.5]
TIMES_OUT.sort()
LAUNCH=(64089.71,64094.95)
THREADS=4
SAMPLES=['low','broad']
MID=(1.28,TUMBLE)
TIP=(.015,.04,.10,TUMBLE)
AIR=RegularGridInterpolator((TIMES,NORTH,EAST,HEIGHT),VOLUME)
TMP=TemporaryDirectory()


def library():
    so=Path(TMP.name)/'free-assembly.so'
    subprocess.run(['c++','-std=c++17','-shared','-O3','-fPIC','scripts/assembly_fall.cpp','-o',str(so)],check=True)
    lib=ct.CDLL(str(so))
    p,i,d=ct.c_void_p,ct.c_int,ct.c_double
    lib.free_flight.argtypes=[p,p,p,i,d,p,i,d,i,p]
    lib.descendants.argtypes=[p,p,i,p,i,d,i,p]
    lib.free_flight.restype=lib.descendants.restype=None
    return lib


def draws(n=N):
    # Same components and fitted dimensionless settings in both cases.
    groups=F.sections(np.random.default_rng(271),n,assembly=True)
    for which in ('bare','loaded'):
        b=groups[which]
        assert np.all(b[:,6]*b[:,7]>b[:,8]**2)
        a=groups['middle']
        c=groups['outboard_loaded' if which=='loaded' else 'outboard']
        np.testing.assert_allclose(a[:,:2]+c[:,:2],b[:,:2])
    return groups


def atmosphere(t,at):
    return AIR([t,at[1],at[0],at[2]])[0]


def start(t,kind,n=N):
    at=releases(np.array([t]))[0,1:]
    rng=np.random.default_rng(652)
    a=at[3:]-atmosphere(t,at)[:3]
    x=a/np.linalg.norm(a)
    y=np.cross([0,0,1],x)
    y/=np.linalg.norm(y)
    z=np.cross(x,y)
    # Body x points forward and y toward the left tip.
    upright=Rotation.from_matrix(np.stack([x,y,z],axis=1))
    r=2 if kind=='low' else 10
    disturb=Rotation.from_rotvec(rng.normal(0,np.radians(r),(n,3)))
    angle=np.zeros((n,3))
    if kind=='broad':
        angle[:,0]=rng.uniform(-np.pi,np.pi,n)
    q=(upright*Rotation.from_rotvec(angle)*disturb).as_quat()[:,[3,0,1,2]]
    sigma=.5 if kind=='low' else np.exp(rng.uniform(np.log(3),np.log(60),(n,1)))
    rates=rng.normal(0.,1.,(n,3))*sigma
    return np.ascontiguousarray(np.column_stack([np.tile(at,(n,1)),q,rates]),dtype=float)


def fly(lib,b,initial,t,fine=1.,times=TIMES_OUT,weather=VOLUME):
    assert b.shape==(len(initial),20) and initial.shape[1]==13
    assert weather.dtype==np.float32 and weather.flags.c_contiguous
    bodies=np.ascontiguousarray(b,dtype=float)
    xyz=np.ascontiguousarray(initial,dtype=float)
    epochs=np.ascontiguousarray(times,dtype=float)
    assert epochs[0]==0 and np.all(np.diff(epochs)>0)
    data=np.empty((len(b),len(times),16))
    lib.free_flight(weather.ctypes.data,bodies.ctypes.data,xyz.ctypes.data,len(b),t,
                    epochs.ctypes.data,len(times),fine,THREADS,data.ctypes.data)
    return data


def land(lib,starts,beta,scale=.4,weather=VOLUME):
    x=np.ascontiguousarray(starts,dtype=float)
    b=np.ascontiguousarray(beta,dtype=float)
    assert x.shape==(len(b),7) and b.min()>0.
    res=np.empty((*b.shape,3))
    lib.descendants(weather.ctypes.data,x.ctypes.data,len(x),b.ctypes.data,b.shape[1],scale,THREADS,res.ctypes.data)
    return res


def simulate(n=N,quick=False):
    lib=library()
    pieces=draws(n)
    WORK.mkdir(parents=True,exist_ok=True)
    since=perf_counter()
    for j,t in enumerate(LAUNCH):
        for k in SAMPLES:
            initial=start(t,k,n)
            for parent in ('loaded','bare'):
                for fine in ([1.,.5] if not j else [1.]):
                    count=n if fine==1. else min(n,64)
                    path=fly(lib,pieces[parent][:count],initial[:count],t,fine)
                    bad=np.isinf(path[:,0,0])
                    print(round(perf_counter()-since,1),j,k,parent,fine,'n',count,'invalid',bad.sum(),'underway',
                          np.sum(np.isfinite(path[:,-1,0])), 'median s',np.median(TIMES_OUT[np.isfinite(path[:,:,0]).sum(1)-1]),flush=True)
                    if quick:
                        return
                    np.save(WORK/f'{j}-{k}-{parent}-{fine}.npy',path,allow_pickle=False)
    print('done',perf_counter()-since,flush=True)

def offsets(supplied=None):
    bodies,centers=supplied if supplied is not None else F.sections(np.random.default_rng(271),N,assembly='coordinates')
    result={}
    for name,tip in [('loaded','outboard_loaded'),('bare','outboard')]:
        b=bodies[name]
        moment=np.zeros((N,3))
        parallel=np.zeros((N,3))
        result[name]=[]
        for child in ('middle',tip):
            r=centers[child]-centers[name]
            result[name].append(r)
            a=bodies[child]
            moment+=a[:,0,None]*r
            x,y,_=r.T
            parallel+=a[:,6:9]+a[:,0,None]*np.column_stack([y*y,x*x,-x*y])
        np.testing.assert_allclose(moment,0.,atol=1.e-12)
        np.testing.assert_allclose(parallel,b[:,6:9],atol=1.e-12)
    return result


def quantile(a):
    return np.round(np.percentile(a,[5,50,95]),3).tolist()


def examine(lib,pieces,arms,path,t,which,rotate,scale=.45,epochs=TIMES_OUT,selected=None):
    n=len(path)
    assert np.all(np.isfinite(path[:,0]))
    eligible=np.isfinite(path[:,:,0])
    assert not np.any(eligible[:,1:] & ~eligible[:,:-1])
    # An offset section can be below the ground while the parent center
    # is still above it. Compare both kinematics on the same airborne grid.
    i,j=np.nonzero(eligible & (path[:,:,2]>3.))
    a=path[i,j]
    np.testing.assert_allclose(np.linalg.norm(a[:,6:10],axis=1),1.,atol=1.e-9)
    x=np.column_stack([t+epochs[j],a[:,:6]])
    if rotate:
        turn=Rotation.from_quat(a[:,[7,8,9,6]])
    def state(h):
        if not rotate:
            return x
        y=x.copy()
        arm=arms[which][h][i]
        y[:,1:4]+=turn.apply(arm)
        y[:,4:]+=turn.apply(np.cross(a[:,10:13],arm))
        return y
    first,second=state(0),state(1)
    middle=pieces['middle'][i]
    tip=pieces['outboard_loaded' if which=='loaded' else 'outboard'][i]
    if rotate:
        np.testing.assert_allclose(first[:,1:]*middle[:,0,None]+second[:,1:]*tip[:,0,None],
                                   x[:,1:]*pieces[which][i,0,None],rtol=1.e-10,atol=1.e-8)
    def ends(s,b,cd):
        assert np.min(s[:,3])>0
        beta=b[:,0,None]/b[:,1,None]/np.array(cd)
        on=land(lib,s,beta,scale)
        assert np.isfinite(on).all()
        return on,beta
    m,bm=ends(first,middle,MID)
    o,bo=ends(second,tip,TIP)
    err1=np.linalg.norm(m[:,:,:2]-TARGETS[0],axis=2)
    err5=np.linalg.norm(o[:,:,:2]-TARGETS[1],axis=2)
    pair=np.maximum(err1[:,:,None],err5[:,None,:])
    def example(ix,jm,jo):
        r=int(i[ix])
        return dict(draw=r,cd=[MID[jm],TIP[jo]],beta=[bm[ix,jm],bo[ix,jo]],
                    time=epochs[j[ix]],launch=x[ix].tolist(),armSpeed=np.linalg.norm(
                    [first[ix,4:]-x[ix,4:],second[ix,4:]-x[ix,4:]],axis=1).round(6).tolist(),
                    land=[m[ix,jm].tolist(),o[ix,jo].tolist()],miss=[err1[ix,jm],err5[ix,jo]],
                    air=a[ix,13:].tolist(),spin=np.linalg.norm(a[ix,10:13]))
    def counts(best):
        return [int(np.sum(best<=r)) for r in [500,1000,2000]]
    def summary(v):
        values=np.full(n,np.inf)
        np.minimum.at(values,i,v)
        return dict(best=round(float(values.min()),4),distance=quantile(values),near=counts(values))
    trials=[[summary(pair[:,u,v]) for v in range(len(TIP))] for u in range(len(MID))]
    best=pair.min(axis=(1,2))
    allrows=summary(best)
    ends_at=epochs[eligible.sum(axis=1)-1]
    ix,jm,jo=np.unravel_index(pair.argmin(),pair.shape)
    sample=example(ix,jm,jo)
    if selected is not None:
        idx=np.argmin(pair[:,0,1])
        selected.update(example(idx,0,1),initial=[first[idx].tolist(),second[idx].tolist()])
    # Each draw's most favorable time is an optimistic lower residual.
    # Compare discretization using the same initial 64 in the standard run.
    first64=np.full(64,np.inf)
    sel=i<64
    np.minimum.at(first64,i[sel],best[sel])
    relative=np.linalg.norm(a[:,13:15],axis=1)
    reach=np.zeros(n)
    np.maximum.at(reach,i,relative)
    return dict(count=n,states=len(i),life=quantile(ends_at),underway=int(np.sum(ends_at>=277.5)),
                reach=quantile(reach),cases=trials,all=allrows,example=sample,
                first64=dict(life=quantile(ends_at[:64]),distance=quantile(first64),near=counts(first64)))


def analyze(case_count=None):
    lib=library()
    pieces,arms=draws(),offsets()
    result=[]
    start_time=perf_counter()
    for j,t in enumerate(LAUNCH):
        for k in SAMPLES:
            for parent in ('loaded','bare'):
                for fine in ([1.,.5] if not j else [1.]):
                    path=np.load(WORK/f'{j}-{k}-{parent}-{fine}.npy')
                    np.testing.assert_allclose(path[:,0,:13],start(t,k)[:len(path)])
                    if case_count:
                        path=path[:case_count]
                    row=dict(release=t,attitude=k,mass=parent,fine=fine)
                    for rot in (False,True):
                        r=examine(lib,pieces,arms,path,t,parent,rot)
                        print(round(perf_counter()-start_time,2),j,k,parent,fine,rot,r['life'],r['underway'],
                              r['all']['best'],r['all']['distance'],r['all']['near'],flush=True)
                        row['rotating' if rot else 'common']=r
                        if case_count:
                            return
                    result.append(row)
    return dict(epochs=TIMES_OUT.tolist(),mid=MID,tip=TIP,n=N,runs=result)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--simulate',action='store_true')
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    if args.simulate:
        simulate()
    data=analyze()
    payload=json.dumps(data,separators=(',',':'),allow_nan=False)+'\n'
    if args.check:
        assert payload==OUT.read_text()
        print('All free-assembly comparisons reproduced.')
    else:
        OUT.write_text(payload)


if __name__=='__main__':
    main()
