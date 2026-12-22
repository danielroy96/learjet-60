"""Independent time/drag sweep for N722BD. See docs/fragment-method.md."""
import ctypes as ct
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
import subprocess,json,sys,hashlib
from fetch import path
from local_air import releases
from time import perf_counter

beta=np.geomspace(1,300,77)
source=Path('scripts/drift.cpp')
libpath=path('drift.so')
subprocess.run(['c++','-std=c++17','-shared','-fPIC','-O3',str(source),'-o',str(libpath)],check=True)
native=ct.CDLL(str(libpath.resolve()))
ptr=ct.c_void_p
native.sweep.argtypes=[ptr,ptr,ptr,ct.c_int,ct.c_double,ptr,ct.c_int]
native.sweep.restype=None
native.trace.argtypes=[ptr,ptr,ptr,ct.c_double,ptr,ct.c_int,ct.c_int]
native.trace.restype=ct.c_int
air=np.fromfile(path('atmosphere'),dtype='<f4')
assert air.size==3*44*36*141*4
launches=np.loadtxt(path('launches'))
times=launches[:,0]
raw=subprocess.check_output(['node','--input-type=module','-e',
    'import {parts} from "./src/data.js"; console.log(JSON.stringify(parts))'])
parts=json.loads(raw)
targets=np.array([[p['x']*1000,-p['z']*1000] for p in parts])
def invoke(q,cases,precision=1,volume=air,glide=False):
    q=np.ascontiguousarray(q,dtype=np.float64)
    cases=np.ascontiguousarray(cases,dtype=np.float64)
    assert q.shape==(len(cases),7) and cases.shape==(len(q),7)
    assert volume.flags.c_contiguous and volume.dtype==air.dtype and volume.size==air.size
    out=np.empty((len(q),3))
    def run(sl):
        native.sweep(volume.ctypes.data,q[sl].ctypes.data,cases[sl].ctypes.data,len(out[sl]),precision,out[sl].ctypes.data,int(glide))
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(run,[slice(i,i+128) for i in range(0,len(q),128)]))
    return out

def model(name,condition,inds=slice(None),betas=beta,precision=1,volume=air):
    ls=launches[inds]
    cache=path('grid-'+name+'.npz')
    key=hashlib.sha256(source.read_bytes()+ls.tobytes()+betas.tobytes()+bytes(str((condition,precision)),'utf8')+volume.data).hexdigest()
    if cache.exists():
        z=np.load(cache)
        if z['key']==key:return z['grid']
    t=perf_counter()
    q=np.repeat(ls,len(betas),axis=0)
    cases=np.empty((len(q),7));cases[:,0]=np.tile(betas,len(ls));cases[:,1:]=condition
    grid=invoke(q,cases,precision,volume=volume).reshape((len(ls),len(betas),3))
    np.savez(cache,key=key,grid=grid)
    print(name,'trials',len(q),'seconds',round(perf_counter()-t,2),'invalid',np.isnan(grid[:,:,0]).sum(),flush=True)
    return grid

def single(start,b,condition,precision=.5,glide=False,volume=air):
    record=np.zeros((2048,7))
    case=np.array([float(b),*condition],dtype='float64')
    state=np.array(start,dtype='float64')
    n=native.trace(volume.ctypes.data,state.ctypes.data,case.ctypes.data,precision,record.ctypes.data,len(record),int(glide))
    assert 1<n<len(record)
    return record[:n]

def show(grid,times=times,betas=beta):
    for i,hit in enumerate(targets):
        d=np.linalg.norm(grid[:,:,:2]-hit,axis=-1)
        j,k=np.unravel_index(np.nanargmin(d),d.shape)
        good=times[np.nanmin(d,axis=1)<=500]
        print(i+1,'miss',round(d[j,k]),'time',times[j],'beta',round(betas[k],1),'fall',round(grid[j,k,2]-times[j]),'window', [float(good[0]),float(good[-1])] if len(good) else 'none')

BASE=[0,0,0,0,0,0]
CHECKS={'main':BASE,'h17':[17,0,0,0,0,0],'h18':[18,0,0,0,0,0],
        'east':[0,5,0,0,0,0],'west':[0,-5,0,0,0,0],
        'north':[0,0,5,0,0,0],'south':[0,0,-5,0,0,0],
        'up':[0,0,0,2,0,0],'down':[0,0,0,-2,0,0]}
for i in range(8):
    a=i*np.pi/4
    CHECKS['lift'+str(i)]=[0,0,0,0,.15*np.sin(a),.15*np.cos(a)]
if __name__=='__main__':
    grid=model('main',BASE)
    show(grid)
    if '--all' in sys.argv:
        for name,case in list(CHECKS.items())[1:]:
            alt=model(name,case)
            print('closest m',np.round(np.nanmin(np.linalg.norm(alt[:,None,:,:2]-targets[None,:,None,:],axis=-1),axis=(0,2))),flush=True)
