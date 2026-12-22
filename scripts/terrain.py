"""Create the terrain tiers and extract heights above ground.
Run from the repository root. The field in Three.js is metres divided by 1,000.
"""
import collections
import io
import json
from pathlib import Path
import struct
import sys

import laspy
import lazrs
import numpy as np
from PIL import Image
import pyproj
import rasterio
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from shapely.geometry import Polygon, box
from shapely import make_valid, get_parts

from terrain_fetch import CACHE, TILES, LAT, LON, DX, DY, segments

DATA=Path('public/terrain')
DATA.mkdir(exist_ok=True)
Z0 = 5.18  # NAVD88. Value in the cell at the NTSB coordinate.
# Extents in east/north metres from the NTSB point, ordered W,S,E,N.
DIST=(-18000,-13000,10000,15000)
LOCAL=(-1200,-900,600,900)
SITE=(-540,-350,160,350)
ROAD=(-130,-190,150,170)
CS=pyproj.Transformer.from_crs(4326,6346,always_xy=True)
GROUND=None
def local(lon,lat):
    return (lon-LON)*DX,(lat-LAT)*DY

def dem():
    global GROUND
    if GROUND is None:
        GROUND=np.zeros((4000,4000),dtype=np.float32)
        for t in TILES:
            with rasterio.open(CACHE/(t+'.tif')) as ds:
                assert ds.width==ds.height==2000
                j=int(round(2947000-ds.bounds.top))*2
                i=int(round(ds.bounds.left-587000))*2
                GROUND[j:j+2000,i:i+2000]=ds.read(1)
        assert np.isfinite(GROUND).all()
        assert abs(float(height(np.array([0.]),np.array([0.]))[0])-Z0)<.1
    return GROUND

def height(x,y):
    u,v=CS.transform(LON+x/DX,LAT+y/DY)
    return ndi.map_coordinates(dem(),[(2947000-v)*2-.5,(u-587000)*2-.5],order=1,mode='nearest')

def ground():
    for name,source,edge,quality in [
        ('approach',(4096,4096),(3000,3000),72),
        ('local',(3800,3800),(2592,2592),76),
        ('site',(4096,4096),(3584,3584),82),
        ('road',(2800,3600),(2016,2592),84),
    ]:
        # Encode the same geographic rectangle at a device-friendly resolution.
        with Image.open(CACHE/(name+'.jpg')) as img:
            assert img.size==source
            img.resize(edge,Image.Resampling.LANCZOS).save(DATA/(name+'.webp'),quality=quality,method=5)
    # Integer centimetres relative to the site. Spacing ranges from about
    # 1.1 x 1.4 m at the road to 87.5 m for the regional backdrop.
    for name,extent,size in [('district',DIST,321),('local',LOCAL,321),('site',SITE,257),('road',ROAD,257)]:
        x0,y0,x1,y1=extent
        if name=='district':
            with rasterio.open(CACHE/(name+'.tif')) as ds:
                assert ds.crs.to_epsg()==4326
                expected=[LON+x0/DX,LAT+y0/DY,LON+x1/DX,LAT+y1/DY]
                assert np.allclose(ds.bounds,expected,atol=1e-8,rtol=0)
                a=ds.read(1)
                a=ndi.gaussian_filter(a,1.15)
                y,x=np.meshgrid(np.linspace(-.5,ds.height-.5,size),np.linspace(-.5,ds.width-.5,size), indexing='ij')
                ground=ndi.map_coordinates(a,[y,x],order=1,mode='nearest')
        else:
            x,y=np.meshgrid(np.linspace(x0,x1,size),np.linspace(y1,y0,size))
            ground=height(x,y)
        assert np.isfinite(ground).all() and ground.min()>-20 and ground.max()<180
        print(name,ground.shape,'NAVD88 range',float(ground.min()),float(ground.max()),flush=True)
        np.round((ground-Z0)*100).astype('<i2').tofile(DATA/(name+'.bin'))

def first_pass(t,preview=False,origin=(587000,2947000),quadrants=None):
    for quadrant,(name,a,b,blocks,h) in enumerate(segments(t)):
        if quadrants is not None and quadrant not in quadrants: continue
        path=CACHE/name
        if preview and not path.exists(): continue
        assert preview or path.stat().st_size==b-a
        data=path.read_bytes()
        record=h.vlrs[1].record_data
        n=lazrs.LazVlr(record).chunk_size()
        start=0
        for i in range(0,len(blocks),10):
            chunk=[(n,size) for _,size in blocks[i:i+10]]
            stop=start+sum(size for _,size in chunk)
            if preview and stop>len(data):break
            dest=bytearray(n*len(chunk)*h.point_format.size)
            lazrs.decompress_points_with_chunk_table(data[start:stop],record,dest,chunk)
            p=laspy.PackedPointRecord.from_buffer(dest,h.point_format)
            ix=np.floor(p.X*h.scales[0]+h.offsets[0]-origin[0]).astype('int32')
            iy=np.floor(origin[1]-h.offsets[1]-p.Y*h.scales[1]).astype('int32')
            c=np.asarray(p.classification)
            good=(c!=7)&(c!=18)&(np.asarray(p.withheld)==0)
            z=(p.Z*h.scales[2]+h.offsets[2]).astype('float32')
            yield (iy[good].clip(0,1999),ix[good].clip(0,1999),z[good],c[good])
            start=stop

def cloud(preview=False):
    # Highest non-noise return for each 1 m cell. Multiple returns and overlapping
    # acquisitions are combined in a single surface before calculating height.
    top=np.zeros((2000,2000),dtype='float32')
    water=np.zeros_like(top,dtype='uint8')
    count=0
    for tile in TILES:
        for iy,ix,z,c in first_pass(tile,preview):
            count+=len(z)
            np.maximum.at(top,(iy,ix),z)
            water[iy[c==9],ix[c==9]]=1
        print('LAZ',tile,count,flush=True)
    floor=dem().reshape(2000,2,2000,2).mean(axis=(1,3))
    nDSM=np.clip(top-floor,0,45)
    print('Coverage',float((top>0).mean()),'classified water',int(water.sum()),flush=True)
    for line in (top>0).reshape(20,100,20,100).mean(axis=(1,3)):
        print(''.join(' ░▒▓█'[round(x*4)] for x in line))
    np.savez(CACHE/'surface.npz',top=top,floor=floor,water=water)
    return top,floor,water

if __name__=='__main__':
    if '--ground' in sys.argv: ground()
    if '--cloud' in sys.argv: cloud('--preview' in sys.argv)

