"""Independent weather sensitivity, keeping release states and beta grid fixed."""
import json
from pathlib import Path
import numpy as np
from scipy.interpolate import RegularGridInterpolator
from drift import targets, invoke, air, beta, BASE, releases, times
from export_drift import data_for
from forecast_field import get_forecast
from local_air import TIMES,NORTH,EAST,HEIGHT,get_field


def fixed_times(v,checkpoints):
    states=releases(checkpoints)
    q=np.repeat(states,len(beta),axis=0)
    p=np.zeros((len(q),7))
    p[:,0]=np.tile(beta,len(states))
    end=invoke(q,p,volume=v).reshape(len(states),len(beta),3)
    assert np.isfinite(end).all()
    misses=np.linalg.norm(end[:,None,:,:2]-targets[[0,4]][None,:,None,:],axis=-1).min(axis=2)
    return np.rint(misses).astype(int).tolist()


def sample(field,t):
    v=releases(t)
    interp=RegularGridInterpolator((TIMES,NORTH,EAST,HEIGHT),field)
    return interp(np.column_stack([t,v[:,2],v[:,1],v[:,3]]))


def main():
    f=get_forecast()
    a=get_field()
    assert np.array_equal(a[0],f[0])
    atm=np.ascontiguousarray(f[...,:4],dtype='<f4').ravel()
    assert np.array_equal(np.asarray(a[...,:4],dtype='<f4').ravel(),air)
    trials,joint=data_for('forecast17',BASE,volume=atm)
    print('Joint',joint)
    t=np.unique([64094.95,64096.99,64109.,64119.,64149.5,joint['leftElevator']['release']])
    main_miss=fixed_times(air,t)
    forecast_miss=fixed_times(atm,t)
    tt=np.unique(np.r_[np.arange(64095.,64173.),64172.75,t])
    main_w=sample(a,tt)[:,:3]
    forecast_w=sample(f,tt)[:,:3]
    out={'cases':len(times)*len(beta),'trials':trials,'joint':joint,
         'misses':[[float(r),*x,*y] for r,x,y in zip(t,main_miss,forecast_miss)],
         'winds':np.round(np.column_stack([tt,main_w,forecast_w]),5).tolist(),
         'upRanges':[[round(float(v[...,2].min()),5),round(float(v[...,2].max()),5)] for v in (a,f)]}
    print('Crest and fixed times',out['misses'])
    print('Wind change range',(forecast_w-main_w).min(0),(forecast_w-main_w).max(0))
    print('Vertical',out['upRanges'])
    Path('public/data/forecast-check.json').write_text(json.dumps(out,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
