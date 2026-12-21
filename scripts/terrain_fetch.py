"""Reacquire open geographic inputs from Palm Beach County and USGS. No API key needed."""
import concurrent.futures
import json
import os
from pathlib import Path
import io
import struct
import laspy
import lazrs
import subprocess
import sys
from urllib.parse import urlencode

CACHE=Path(os.environ.get('LJ_TERRAIN_CACHE','.cache/terrain'))
CACHE.mkdir(exist_ok=True,parents=True)
USGS='https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation'
PROJECT='FL_PalmBeach_B25/FL_PalmBeach_1_B25'
LAZ=f'https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/{PROJECT}/LAZ/USGS_LPC_FL_PalmBeach_B25_17RNK'
DEM=f'{USGS}/OPR/Projects/{PROJECT}/TIFF/USGS_OPR_FL_PalmBeach_B25_17RNK'
ORTHO='https://gis.pbcgov.org/image/rest/services/Aerialphotgraphy_2026_WebMercator/ImageServer'
BLDG='https://maps.co.palm-beach.fl.us/arcgis/rest/services/Ags/3/MapServer/51'
DEP='https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer'
TILES=['880460','880450','870460','870450']
LAT,LON=26.632833,-80.113077
DX,DY=99584,110798
def geo(x,y):
    return LON+x/DX,LAT+y/DY

def get(name,url,extra=(),timeout=100,stream=False):
    path=CACHE/name
    if path.exists() and not stream: return path
    print(name,flush=True)
    args=['curl','-fsSL','--max-time',str(timeout),*extra,url]
    if not stream:
        data=subprocess.check_output(args)
        assert data and not data.startswith(b'<html') and not data.startswith(b'{"error"'),data[:500]
        path.write_bytes(data)
    else:
        with path.open('ab') as f:
            subprocess.run(args,stdout=f,check=True)
    return path

def segments(t):
    """Read the actual block index, not a fixed byte offset."""
    header=(CACHE/(t+'.headerdata')).read_bytes()
    tail=(CACHE/(t+'.tail')).read_bytes()
    hdr=laspy.LasHeader.read_from(io.BytesIO(header))
    offset=hdr.offset_to_point_data
    table=struct.unpack_from('<Q',header,offset)[0]
    total=int((CACHE/(t+'.headers')).read_text().lower().split('content-range:')[-1].split('/')[1].split()[0])
    assert 8<total-table<=len(tail)
    vlr=lazrs.LazVlr(hdr.vlrs[1].record_data)
    chunks=lazrs.read_chunk_table_only(io.BytesIO(tail[-(total-table):]),vlr)
    offsets=[offset+8]
    for _,size in chunks:
        offsets.append(offsets[-1]+size)
    assert offsets[-1]==table
    for i,f in enumerate([0,.313,.564,.815]):
        n=round(len(chunks)*f)
        first=offsets[n]
        last=offsets[n+58]
        yield t+'-'+str(i)+'.data', first, last, chunks[n:n+58], hdr

def cloud(t):
    url=LAZ+t+'.laz'
    get(t+'.headerdata',url,('-r','0-5000','-D',str(CACHE/(t+'.headers'))))
    get(t+'.tail',url,('-r','-8192'))
    # Spatially ordered quadrants are scanned repeatedly. Sample one or more
    # complete passes per quadrant, keeping whole chunks and their point records.
    for name,first,last,_,_ in segments(t):
        p=CACHE/name
        length=last-first
        if not p.exists() and (CACHE/(t+'.laz')).exists() and (CACHE/(t+'.laz')).stat().st_size>=last:
            with (CACHE/(t+'.laz')).open('rb') as stream:
                stream.seek(first)
                p.write_bytes(stream.read(length))
        n=p.stat().st_size if p.exists() else 0
        if n<length:
            get(name,url,('-r',f'{first+n}-{last-1}'),timeout=600,stream=True)
        assert p.stat().st_size==length

def acquire():
    for t in TILES:
        get(t+'.tif',DEM+t+'.tif')
    for name,service,bounds,size,fmt in [
        ('district.tif',DEP,(-18000,-13000,10000,15000),1200,'tiff'),
        ('site.jpg',ORTHO,(-540,-350,160,350),4096,'jpg'),
        ('local.jpg',ORTHO,(-1200,-900,600,900),3800,'jpg'),
        ('road.jpg',ORTHO,(-130,-190,150,170),2800,'jpg'),
        ('approach.jpg',ORTHO,(-12500,-4000,3500,12000),4096,'jpg')]:
        x0,y0,x1,y1=bounds
        latlon=(*geo(x0,y0),*geo(x1,y1))
        h=3600 if name=='road.jpg' else size
        opts=dict(bbox=','.join(map(str,latlon)),bboxSR=4326,imageSR=4326,adjustAspectRatio='false',
                  size=f'{size},{h}',format=fmt,interpolation='RSP_BilinearInterpolation',f='image')
        if fmt=='tiff':
            opts.update(pixelType='F32',renderingRule=json.dumps({'rasterFunction':'None'}))
        else:
            opts['f']='json'
            if name=='road.jpg':opts['compressionQuality']=96
            if (CACHE/name).exists():continue
        url=service+'/exportImage?'+urlencode(opts,safe=',')
        if fmt=='jpg':
            for attempt in range(3):
                meta=json.loads(subprocess.check_output(['curl','-fsSL','--max-time','90',url]))
                if 'width' in meta:break
                print(meta)
            assert meta.get('width')==size and meta['height']==h,meta
            assert all(abs(meta['extent'][k]-a)<1e-9 for k,a in zip(('xmin','ymin','xmax','ymax'),latlon))
            url=meta['href']
            assert url.startswith('https://gis.pbcgov.org/image/')
        get(name,url)
    def footprint(x,y,side):
        key=f'blocks-{x}-{y}-{side}.json'
        box=(*geo(x,y),*geo(x+side,y+side))
        opts=dict(f='json',geometry=','.join(map(str,box)),geometryType='esriGeometryEnvelope',inSR=4326,
                  spatialRel='esriSpatialRelIntersects',returnGeometry='true',outSR=4326,outFields='OBJECTID,TYPE')
        data=json.loads(get(key,BLDG+'/query?'+urlencode(opts)).read_text())
        if data.get('exceededTransferLimit'):
            assert side>100
            for i in (0,side//2):
                for j in (0,side//2):
                    footprint(x+i,y+j,side//2)
    for x in [-1200,-600,0]:
        for y in [-900,-300,300]:
            footprint(x,y,600)

if __name__=='__main__':
    if '--cloud' in sys.argv:
        with concurrent.futures.ThreadPoolExecutor(4) as pool:
            list(pool.map(cloud,TILES))
    else:
        acquire()
