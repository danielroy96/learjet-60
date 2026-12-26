"""Extract a small 4-D air field for the flight path and falling-fragment sensitivity study.
Raw GRIB messages and the intermediate grid remain in LJ_CACHE. Only derivatives ship.
"""
import math
import json
import numpy as np
from pyproj import Proj
import eccodes as ec
from fetch import path
from hrdata import HOURS, LEVELS, sources
from pathlib import Path
from scipy.interpolate import RegularGridInterpolator

LAT, LON = 26.632833, -80.113077
GROUND = 17 * .3048
BASE = Path('public/data')
EAST = np.arange(-90000, 39001, 3000)
NORTH = np.arange(-48000, 57001, 3000)
HEIGHT = np.arange(0, 14001, 100)
X,Y = np.meshgrid(EAST,NORTH)
LATS,LONS = LAT+Y/110798, LON+X/99584
TIMES = np.array(HOURS)*3600
T0 = 64172.75 - 300

# Lambert projection and grid-relative wind rotation from the GRIB2 template.
proj=Proj(proj='lcc',lat_0=38.5,lat_1=38.5,lat_2=38.5,lon_0=-97.5,R=6371229)
x0,y0=proj(237.280472,21.138123)
x,y=proj(LONS,LATS)
gx=(x-x0)/3000
gy=(y-y0)/3000
ix,iy=np.floor(gx).astype(int),np.floor(gy).astype(int)
inds = ix + 1799*iy
nodes,back=np.unique(np.stack([inds,inds+1,inds+1799,inds+1800]),return_inverse=True)
back=back.reshape((4,*inds.shape))
fx,fy=gx-ix,gy-iy
weights=np.stack([(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy])
longitudes,_=proj(x0+(nodes%1799)*3000,y0+(nodes//1799)*3000,inverse=True)
rot=math.sin(math.radians(38.5))*np.deg2rad(longitudes+97.5)
def mapped(values):
    return np.sum(weights*values[back],axis=0)
def rotate(u,v):
    return mapped(u*np.cos(rot)+v*np.sin(rot)),mapped(v*np.cos(rot)-u*np.sin(rot))

def extract(hour,lead=0):
    records={}
    for name,url,b in sources(hour,lead):
        with path(name).open('rb') as fp:
            while (g:=ec.codes_grib_new_from_file(fp)) is not None:
                try:
                    assert ec.codes_get(g,'Nx')==1799 and ec.codes_get(g,'Ny')==1059
                    assert ec.codes_get(g,'dataDate')==20261101 and ec.codes_get(g,'dataTime')==(hour-lead)*100
                    assert ec.codes_get(g,'validityTime')==hour*100
                    k=ec.codes_get(g,'shortName')
                    level=ec.codes_get(g,'level')
                    if k=='dpt':continue
                    if k in ('u','v','10u','10v'):assert ec.codes_get(g,'uvRelativeToGrid')==1
                    vec=ec.codes_get_elements(g,'values',nodes.tolist())
                    records.setdefault(level,{})[k]=np.asarray(vec)
                finally:
                    ec.codes_release(g)
    values=[]
    for p in LEVELS:
        r=records[p]
        h=mapped(r['gh'])-GROUND
        u,v=rotate(r['u'],r['v'])
        T=mapped(r['t'])
        rh=mapped(r['r'])
        rho=p*100/(287.05*T*(1+.608*mapped(r['q'])))
        w=-mapped(r['w'])/(rho*9.80665)
        values.append([h,u,v,w,rho,T,rh])
    u,v=rotate(records[10]['10u'],records[10]['10v'])
    h0=np.zeros_like(u)
    # 10 m wind extended to local ground. Use first pressure-level thermodynamics below 1000 hPa.
    values.insert(0,[h0,u,v,h0,*values[0][4:]])
    profile=np.array(values)
    assert np.all(np.diff(profile[:,0],axis=0)>0)
    out=np.empty((*X.shape,len(HEIGHT),6),dtype='<f4')
    for j,i in np.ndindex(X.shape):
        col=profile[:,:,j,i]
        for n in range(6):
            out[j,i,:,n]=np.interp(HEIGHT,col[:,0],col[:,n+1])
    assert np.isfinite(out).all()
    print(hour,'volume',out.shape,'surface/2/6/10km at impact (m/s)',out[16,30,[0,20,60,100],:3].round(2),flush=True)
    return out

def get_field():
    target=path('fields.npy')
    if target.exists():return np.load(target)
    vol=np.stack([extract(h) for h in HOURS])
    np.save(target,vol)
    return vol

def releases(times, *, velocity_lead=0.):
    # A positive lead tests an older horizontal velocity field. It does
    # not move the fix, alter the vertical speed or shift the time base.
    # np.interp holds the last report at the upper end of the record.
    # Convert the archive's true track and groundspeed to local velocity in m/s.
    trace=json.loads((BASE/'a9ab17.json').read_text())['trace']
    r=[p for p in trace if p[0]>63000]
    tt=np.array([p[0] for p in r])
    def get(c,t=times):return np.interp(t,tt,[p[c] for p in r])
    east=(get(2)-LON)*99584
    north=(get(1)-LAT)*110798
    h=(get(10)+93)*.3048-GROUND
    gs=get(4,np.asarray(times)+velocity_lead)*1852/3600
    track=np.deg2rad(get(5,np.asarray(times)+velocity_lead))
    high=np.minimum(times+2.5,tt[-1])
    low=times-2.5
    vz=(get(10,high)-get(10,low))*.3048/(high-low)
    return np.column_stack([times,east,north,h,gs*np.sin(track),gs*np.cos(track),vz])

if __name__=='__main__':
    vol=get_field()
    vol[...,:4].astype('<f4').tofile(path('atmosphere'))
    ts=np.r_[np.arange(T0,64040,1.), np.arange(64040,64172.751,.25)]
    r=releases(ts)
    np.savetxt(path('launches'),r,fmt='%.7f')
    key=np.column_stack([ts,r[:,2],r[:,1],r[:,3]])
    interp=RegularGridInterpolator((TIMES,NORTH,EAST,HEIGHT),vol)
    raw=interp(key)
    print('track wind brackets',raw[:,:3].min(0),raw[:,:3].max(0))
    print('maxima',np.max(np.abs(vol[...,2])))
    # Tabulate a coarser, inspectable set for the client.
    idx=np.r_[np.arange(63873,64173),64172.75]
    v=releases(idx)
    vals=interp(np.column_stack([idx,v[:,2],v[:,1],v[:,3]]))
    out=np.round(np.column_stack([idx,vals]),4)
    (BASE/'air.json').write_text(json.dumps(out.tolist(),separators=(',',':'),allow_nan=False))
