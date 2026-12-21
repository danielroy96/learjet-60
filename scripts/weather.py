"""Derive radar rasters and vertical section, lightning centroids, IR and model column."""
from fetch import *
import numpy as np, netCDF4 as nc, eccodes as ec, math, csv
from pyproj import Proj
from PIL import Image
from scipy.interpolate import interp1d
from scipy.spatial import cKDTree
from metpy.io import Level2File
out=Path('public/data')
track=json.loads((out/'a9ab17.json').read_text())['trace']
peak=track[904]
t,lat,lon=[np.asarray([p[c] for p in track]) for c in [0,1,2]]
def save(key,v): (out/(key+'.json')).write_text(json.dumps(v,separators=(',',':'),allow_nan=False))
def model():
    col=[]
    for p in [950,900,850,800,750,700,650,600,550,500,450,400,350,300,275,250,225,200,150]:
        with path('wx'+str(p)).open('rb') as f:
            fields={}
            for j in range(8):
                g=ec.codes_grib_new_from_file(f)
                assert ec.codes_get(g,'level')==p
                name=ec.codes_get(g,'shortName')
                fields[name]=ec.codes_get_elements(g,'values',[260536])[0]
                ec.codes_release(g)
        # HRRR Lambert grid winds to ENU at nearest node.
        a=math.sin(math.radians(38.5))*math.radians(279.792348-262.5)
        u,v=fields['u'],fields['v']
        east=u*math.cos(a)+v*math.sin(a)
        north=v*math.cos(a)-u*math.sin(a)
        col.append([p,round(fields['gh']/.3048),round(fields['t']-273.15,1),round(fields['r'],1),round(east*1.94384,1),round(north*1.94384,1)])
    print('model',col,flush=True)
    save('profile',col)
# Raster bounds shared by radar and infrared, with linear latitude and longitude.
bbox=(-81.35,26.06,-79.82,27.16)
w,s,e,n=bbox
X,Y=np.meshgrid(np.linspace(w,e,640),np.linspace(n,s,512))
def satellite():
    flashes=[]
    for j in range(30):
        with nc.Dataset(path('glm'+str(j)+'.nc')) as f:
            def var(name):return f['flash_'+name][:].filled(np.nan) if name!='quality_flag' else f['flash_'+name][:]
            for y,x,dt,energy,flag in zip(var('lat'),var('lon'),var('time_offset_of_first_event'),var('energy'),var('quality_flag')):
                if w<=x<=e and s<=y<=n and not flag: flashes.append([round(63600+j*20+float(dt),3),round(float(y),5),round(float(x),5),round(float(energy)*1e15,1)])
    flashes.sort()
    save('lightning',flashes)
    print('lightning',len(flashes),len([p for p in flashes if 63840<=p[0]<64140 and math.hypot(110.8*(p[1]-peak[1]),99.5*(p[2]-peak[2]))<=10]),flush=True)
    for k in [0,1]:
        with nc.Dataset(path(f'ir{k}.nc')) as f:
            g=f['goes_imager_projection']
            h=g.perspective_point_height
            proj=Proj(proj='geos',h=h,lon_0=g.longitude_of_projection_origin,sweep='x',a=g.semi_major_axis,b=g.semi_minor_axis)
            x,y=proj(X,Y)
            def index(arr,z):
                return np.rint((z/h-arr[0])/(arr[1]-arr[0])).astype(int)
            a=f['CMI'][:].filled(np.nan)[index(f['y'][:],y),index(f['x'][:],x)]-273.15
            print('IR',np.nanmin(a),np.nanmax(a))
            np.nan_to_num(np.round(a),nan=127).astype('int8').tofile(out/f'ir{k}.bin')
def volume(name):
    f=Level2File(path(name))
    v=f.sweeps[0][0][1]
    proj=Proj(proj='aeqd',lat_0=v.lat,lon_0=v.lon,ellps='WGS84')
    def coords(x,y):
        u,z=proj(x,y); return np.hypot(u,z)/1000,np.degrees(np.arctan2(u,z))%360
    r,az=coords(X,Y)
    ts=np.arange(63600,64173)
    rr,aa=coords(np.interp(ts,t,lon),np.interp(ts,t,lat))
    heights=[];values=[];times=[];grid=np.full(X.shape,-50.)
    for i,sweep in enumerate(f.sweeps):
        if i in [1,3,5] or (i>5 and sweep[0][0].el_angle<1.5):continue
        if sweep[0][0].el_angle>10:continue
        azs=np.array([ray[0].az_angle for ray in sweep])
        elev=np.radians([ray[0].el_angle for ray in sweep])
        secs=np.array([ray[0].time_ms/1000 for ray in sweep])
        kd=cKDTree(azs[:,None],boxsize=360)
        a=sweep[0][4][b'REF'][0]
        ref=np.stack([ray[4][b'REF'][1] for ray in sweep])
        def sample(rng,bearing):
            indices=kd.query(bearing[...,None])[1]
            radius=6371*4/3
            slant=radius*np.sin(rng/radius)/np.cos(elev[indices]+rng/radius)
            h=(radius*np.cos(elev[indices])/np.cos(elev[indices]+rng/radius)-radius)*1000+v.site_amsl+v.feedhorn_agl
            gates=np.rint((slant-a.first_gate)/a.gate_width).astype(int)
            val=ref[indices,gates.clip(0,a.num_gates-1)]
            val[(gates>=a.num_gates)|(gates<0)]=np.nan
            return np.nan_to_num(val,nan=-50),h/.3048,secs[indices]
        val,alt,timescan=sample(rr,aa)
        heights.append(alt);values.append(val);times.append(timescan)
        level,h,_=sample(r,az)
        grid=np.maximum(grid,level)
    np.round(grid*2).clip(-100,127).astype('int8').tofile(out/(name+'.bin'))
    if name!='radar':return
    # Individual beam centers for the curtain, no extrapolation beyond radials.
    section=np.stack([np.round(heights),np.round(np.array(values)*2),np.round(np.array(times)*10)],axis=-1).astype('int32').transpose(1,0,2)
    save('section',section.tolist())
    for j in [420,450,460,470,477,490,500,540,560,572]:
        print(j,section[j,:7,:].tolist(),flush=True)
if __name__=='__main__':
    model()
    satellite()
    for name in scans:volume(name)
