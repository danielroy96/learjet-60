"""Compare the stored height pair to HRRR isobaric surfaces and Miami soundings.
From the repository root, after hrdata.py and forecast_field.py. See docs/pressure.md.
"""
import csv
from functools import lru_cache
import json
import subprocess
import numpy as np
from pyproj import Transformer
from scipy.interpolate import RegularGridInterpolator
import eccodes as ec
from fetch import get,path
from hrdata import LEVELS,sources,HOURS
from local_air import EAST,NORTH,BASE,LAT,LON,nodes,mapped,TIMES,T0

MIAMI='https://mesonet.agron.iastate.edu/cgi-bin/request/raob.py?station=KMFL&sts=2026-11-01T00:00:00Z&ets=2026-11-02T12:00:00Z'
GEOID='https://cdn.proj.org/us_nga_egm08_25.tif'
FT=.3048

@lru_cache
def heights(hour,lead):
    # Read the actual geopotential height variable. Do not infer pressure
    # by inverting a density grid or combining receiver altitude fields.
    fields={}
    surface={}
    for key,url,section in sources(hour,lead,include_surface=True):
        if key.endswith('pressure'):
            with get(key,url,section).open('rb') as fp:
                for _ in range(2):
                    g=ec.codes_grib_new_from_file(fp)
                    try:
                        assert ec.codes_get(g,'validityDate')==20261101 and ec.codes_get(g,'validityTime')==100*hour
                        k=ec.codes_get(g,'shortName')
                        units=ec.codes_get(g,'units')
                        print(key,k,units,flush=True)
                        assert units in ('Pa','gpm','m')
                        surface[units]=mapped(np.asarray(ec.codes_get_elements(g,'values',nodes.tolist())))
                    finally:
                        ec.codes_release(g)
            continue
        with path(key).open('rb') as fp:
            g=ec.codes_grib_new_from_file(fp)
            try:
                level=ec.codes_get(g,'level')
                if ec.codes_get(g,'shortName')!='gh':continue
                assert ec.codes_get(g,'units')=='gpm'
                assert ec.codes_get(g,'dataDate')==20261101 and ec.codes_get(g,'dataTime')==100*(hour-lead)
                assert ec.codes_get(g,'validityDate')==20261101 and ec.codes_get(g,'validityTime')==100*hour
                fields[level]=mapped(np.asarray(ec.codes_get_elements(g,'values',nodes.tolist())))
            finally:
                ec.codes_release(g)
    return np.stack([surface['Pa']/100,surface.get('gpm',surface.get('m')),*[fields[p] for p in LEVELS]],axis=-1)


def columns(t,lat,lon,forecast):
    raw=np.stack([heights(h,h-17 if forecast else 0) for h in HOURS])
    assert np.all(np.diff(raw[...,2:],axis=-1)>0)
    xy=np.column_stack([t,(lat-LAT)*110798,(lon-LON)*99584])
    a=RegularGridInterpolator((TIMES,NORTH,EAST),raw)(xy)
    assert np.all(a[:,0]>1000) and np.all(np.diff(a[:,1:],axis=-1)>0)
    return a[:,1:],np.column_stack([a[:,0],np.tile(LEVELS,(len(t),1))])


def potentials(lat,lon,geo):
    file=path('us_nga_egm08_25.tif')
    if not file.exists():
        subprocess.run(['curl','-fsSL','--retry','2','--max-filesize','90000000',GEOID,'-o',str(file)],check=True)
    transformer=Transformer.from_pipeline('+proj=vgridshift +grids='+str(file.resolve())+' +multiplier=1.0')
    offset=transformer.transform(lon,lat,np.zeros_like(geo))[2]
    assert np.all((-29<offset)&(offset<-26))
    z=geo*FT-offset
    # Normal-gravity approximation following Dirksen et al. (2014) B7-B9.
    u=np.sin(np.deg2rad(lat))**2
    gravity=9.780325*(1+.0019318*u)/np.sqrt(1-.081819**2*u)
    radius=6378137/(1.006803-.006706*u)
    H=gravity/9.80665*radius*z/(radius+z)
    return H,z,offset


def soundings():
    with get('miami-raob.csv',MIAMI).open(newline='') as fh:
        raw=list(csv.DictReader(fh))
    result=[]
    for key in ('2026-11-01 12:00:00','2026-11-02 00:00:00'):
        rows=[r for r in raw if r['validUTC']==key and r['station']=='KMFL']
        fields=('height_m','pressure_mb','tmpc','dwpc','drct','speed_kts')
        vals=[[float(r[k]) if r[k]!='M' else None for k in fields] for r in rows]
        assert len(vals)>100
        result.append(dict(time=key,rows=vals))
    return result


def pressure_height(pressure):
    # All pressure altitudes in this comparison are in the first ISA layer.
    return 288.15/.0065/FT*(1-(np.asarray(pressure)/1013.25)**(1/5.25588))


def convert(H,heights,p):
    # Never extrapolate below or above the supplied column.
    pp=np.broadcast_to(np.log(p),heights.shape)
    out=[np.interp(h,z,v,left=np.nan,right=np.nan) for h,z,v in zip(H,heights,pp)]
    return pressure_height(np.exp(out))


def build():
    r=json.loads((BASE/'a9ab17.json').read_text())['trace']
    t,lat,lon,b,geo=np.array([[a[0],a[1],a[2],a[3],a[10]] for a in r if a[0]>=T0]).T
    H,z,offset=potentials(lat,lon,geo)
    main=columns(t,lat,lon,False)
    calc=convert(H,*main)
    earlier=convert(H,*columns(t,lat,lon,True))
    flat=convert(z,*main)
    raob=soundings()
    miami=[]
    for s in raob:
        h,p=np.asarray([x[:2] for x in s['rows']]).T
        assert np.all(np.diff(h)>0) and np.all(np.diff(p)<0)
        miami.append(convert(H,np.tile(h,(len(t),1)),p))
    rows=np.column_stack([t,geo,b,offset,H,calc,earlier,flat,*miami])
    assert np.isfinite(rows).all()
    print('Seconds, stored geo / pressure, model pressure height, residuals against hourly, forecast, flat, Miami x 2')
    for j,row in enumerate(rows):
        if j%12==0 or t[j] in (64094.95,64096.99,64116.,64163.06,64172.75):
            print(round(t[j],2),geo[j],b[j],round(calc[j],1),np.round(b[j]-row[5:]))
    finite=[[round(x,3) if np.isfinite(x) else None for x in row] for row in rows]
    return dict(soundingURL=MIAMI,geoidURL=GEOID,soundings=raob,rows=finite)


if __name__=='__main__':
    data=build()
    (BASE/'pressure-check.json').write_text(json.dumps(data,separators=(',',':'),allow_nan=False)+'\n')
