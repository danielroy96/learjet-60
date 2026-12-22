"""Compare both GOES GLMs to the moving aircraft, never to a fixed crash point.
Run after flash_archive.py and fetch.py. Publish only aggregates from FR24.
"""
from bisect import bisect_right
import csv
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path

import netCDF4 as nc
import numpy as np
from pyproj import Geod
from fetch import path
from flash_archive import START,STOP,inventory

DATA=Path('public/data')
GEOD=Geod(ellps="WGS84")
DATE=datetime(2026,11,1,tzinfo=timezone.utc)
TIME,LAT,LON=np.array([r[:3] for r in json.loads((DATA/'a9ab17.json').read_text())['trace'] if r[0]>=56231.33]).T
LIMIT=30000   # metres to flash centroid OR any good optical event centre
def elapsed(stamp):
    return (datetime.fromisoformat(stamp)-DATE).total_seconds()

def receiver():
    with path('gr').open() as handle:
        return np.array([(elapsed(r['Timestamp']),float(r['latitude']),float(r['longitude']))
             for r in csv.DictReader(handle) if r['latitude'] and r['longitude']]).T

def distances(t,lat,lon,trace=(TIME,LAT,LON)):
    ts,ys,xs=trace
    y=np.interp(t,ts,ys)
    x=np.interp(t,ts,xs)
    return GEOD.inv(x,y,lon,lat)[2]

def read(t,url,file,fr,counts):
    rows=[]
    with nc.Dataset(file) as f:
        assert elapsed(f.time_coverage_start)==t and elapsed(f.time_coverage_end)==t+20
        def value(key):
            a=f[key][:]
            if key.endswith('id'):
                return np.ma.filled(a.astype('int64'),-1)
            if 'time_offset' in key:
                assert elapsed(f[key].units.split('since ')[1]+'+00:00')==t
            return np.ma.filled(a.astype(float),np.nan)
        # Check flash first-event times and single-pixel event times separately.
        # Test all event centres, including those with a distant parent centroid.
        fields={}
        for kind,time_field in [('flash','flash_time_offset_of_first_event'),('event','event_time_offset')]:
            at=value(time_field)+t
            lat,lon=value(kind+'_lat'),value(kind+'_lon')
            on=(at>=TIME[0])&(at<=TIME[-1])
            counts[kind]+=int(on.sum())
            # A one-degree rectangle is wider than the search distance over this route.
            possible=on&(np.abs(lat-np.interp(at,TIME,LAT))<=1)&(np.abs(lon-np.interp(at,TIME,LON))<=1)
            idx=np.flatnonzero(possible)
            near=np.array([],dtype=int)
            if idx.size:
                ds=np.atleast_1d(distances(at[idx],lat[idx],lon[idx]))
                near=idx[ds<=LIMIT]
            fields[kind]=(at,lat,lon,near)
        ft,fy,fx,fi=fields['flash']
        et,ey,ex,ei=fields['event']
        if not fi.size and not ei.size:return rows
        fid=value('flash_id')
        gid=value('group_id')
        gparent=value('group_parent_flash_id')
        eparent=value('event_parent_group_id')
        gflag=value('group_quality_flag')
        fflag=value('flash_quality_flag')
        affected=gparent[np.isin(gid,eparent[ei])&(gflag==0)]
        keep=np.union1d(fi,np.flatnonzero(np.isin(fid,affected)))
        gt,gy,gx=value('group_time_offset')+t,value('group_lat'),value('group_lon')
        flast=value('flash_time_offset_of_last_event')+t
        area,energy=value('flash_area'),value('flash_energy')
        ee,ge,ga=(value(k) for k in ['event_energy','group_energy','group_area'])
        for i in keep:
            if fflag[i]!=0 or fid[i]<0:
                counts['excluded']+=1
                continue
            if not TIME[0]<=ft[i]<=TIME[-1]:
                counts['boundary']+=1
                continue
            gidx=np.flatnonzero((gparent==fid[i])&(gflag==0))
            eidx=np.flatnonzero(np.isin(eparent,gid[gidx]))
            assert gidx.size and eidx.size
            gidx=gidx[np.argsort(gt[gidx],kind='stable')]
            eidx=eidx[np.argsort(et[eidx],kind='stable')]
            groups=[[round(gt[j],5),round(gy[j],6),round(gx[j],6),round(ge[j]*1e15,2),round(ga[j]*1e-6,2)] for j in gidx]
            event_distances=np.atleast_1d(distances(et[eidx],ey[eidx],ex[eidx]))
            events=[[round(et[j],5),round(ey[j],6),round(ex[j],6),round(ee[j]*1e15,2),
                     int(np.flatnonzero(gid[gidx]==eparent[j])[0]),round(float(dd),1)] for j,dd in zip(eidx,event_distances)]
            d=distances(ft[i],fy[i],fx[i])
            gap=bisect_right(TIME,ft[i])
            dfr=distances(ft[i],fy[i],fx[i],fr) if fr[0][0]<=ft[i]<=fr[0][-1] else None
            rows.append(dict(file=t,url=url,id=int(fid[i]),start=round(ft[i],5),end=round(flast[i],5),
                 lat=round(fy[i],6),lon=round(fx[i],6),energy=round(energy[i]*1e15,2),
                 area=round(area[i]*1e-6,2),distance=round(float(d),1),
                 frDistance=None if dfr is None else round(float(dfr),1),
                 firstFix=TIME[gap-1],nextFix=TIME[min(gap,len(TIME)-1)],
                 groups=groups,events=events))
    return rows

def compare(sat,fr):
    pieces=inventory(sat)
    assert set(range(START,STOP,20))==set(pieces)
    counts={'flash':0,'event':0,'excluded':0,'boundary':0}
    found=[];files=[]
    for t,(name,url,size) in sorted(pieces.items()):
        f=path(name)
        assert f.stat().st_size==size
        files.append([t,url,sha256(f.read_bytes()).hexdigest()])
        found.extend(read(t,url,f,fr,counts))
    found.sort(key=lambda q:q['start'])
    near=[p for p in found if p['distance']<=LIMIT]
    print('GOES',sat,'counts',counts,'near',len(near),'by event or centre',len(found),flush=True)
    if found:
        for p in sorted(found,key=lambda p:p['distance'])[:6]:
            print(p['start'],p['distance'],p['frDistance'],p['area'],len(p['groups']),len(p['events']),min(ev[-1] for ev in p['events']),flush=True)
        nearest=min((ev[-1],ev[0],p['start'],p['distance']) for p in found for ev in p['events'])
        print('closest event',nearest,flush=True)
    return dict(satellite=sat,files=len(files),counts=counts,flashes=found),files

if __name__=='__main__':
    fr=receiver()
    scans=[];inputs={}
    for sat in (19,18):
        scan,files=compare(sat,fr)
        scans.append(scan);inputs[str(sat)]=files
    # A time match is a comparison of the two views, not a deduplicated flash.
    for east in scans[0]['flashes']:
        for west in scans[1]['flashes']:
            if abs(east['start']-west['start'])<=.001:
                dist=GEOD.inv(east['lon'],east['lat'],west['lon'],west['lat'])[2]
                for item,other,peer in [(east,west,18),(west,east,19)]:
                    assert 'match' not in item
                    item['match']=dict(key=f"{peer}-{other['id']}",separation=round(dist,1))
    product=dict(date='2026-11-01',start=TIME[0],end=TIME[-1],radius=LIMIT,scans=scans)
    for key,data in [('optical-files',inputs),('optical',product)]:
        s=json.dumps(data,allow_nan=False,separators=(',',':'))+'\n'
        print(key,len(s))
        (DATA/(key+'.json')).write_text(s)
