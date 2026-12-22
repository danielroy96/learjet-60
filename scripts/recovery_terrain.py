"""Render-independent survey meshes for the outlying recovery frames."""
import json
from pathlib import Path
import sys

import numpy as np
import rasterio
from PIL import Image
from shapely.geometry import Polygon
from scipy import ndimage as ndi
from shapely.geometry import box

from recovery_terrain_fetch import FRAMES, GROUPS, coverage
from terrain import CACHE, CS, DATA, DX, DY, LAT, LON, Z0, first_pass, height
from terrain_features import buildings, encode_roofs, extract_shapes, plants

BOUNDS = (-250,-250,250,250)


def tiles_for(ident):
    x,y = FRAMES[ident]
    e,n = CS.transform(LON+x/DX, LAT+y/DY)
    return [t for t in coverage() if abs(e-500500-int(t[:2])*1000)<754 and abs(n-2900500-int(t[3:5])*1000)<754]


def patch(ident):
    tiles = tiles_for(ident)
    west = min(500000+int(t[:2])*1000 for t in tiles)
    north = max(2901000+int(t[3:5])*1000 for t in tiles)
    ground = np.full((4000,4000),np.nan,dtype='float32')
    for t in tiles:
        with rasterio.open(CACHE/(t+'.tif')) as ds:
            assert ds.width==ds.height==2000 and ds.res==(.5,.5)
            j = int(round(north-ds.bounds.top))*2
            i = int(round(ds.bounds.left-west))*2
            assert i in (0,2000) and j in (0,2000)
            ground[j:j+2000,i:i+2000]=ds.read(1)

    x0,y0 = FRAMES[ident]
    def coords(x,y):
        u,v=CS.transform(LON+(x+x0)/DX,LAT+(y+y0)/DY)
        return np.stack([north-v,u-west])

    def base(x,y):
        grid = coords(x,y)*2-.5
        if grid.ndim==1:
            grid=grid[:,None]
        result=ndi.map_coordinates(ground,grid,order=1,mode='nearest')
        assert np.isfinite(result).all() and result.min()>-15 and result.max()<40
        return result

    return (west,north),coords,base


def make_elevations():
    metadata = {}
    for ident, (x,y) in [*FRAMES.items(),(8,(0,0))]:
        sample = height if ident==8 else patch(ident)[2]
        if ident!=8:
            # 2 m grid. Original cells are 0.5 m. Heights in cm relative to the
            # impact point, positive upward. Each row runs west to east.
            xx,yy=np.meshgrid(np.linspace(-250,250,251),np.linspace(250,-250,251))
            ground = sample(xx,yy)
            np.round((ground-Z0)*100).astype('<i2').tofile(DATA/f'group-{ident}.bin')
        for g in GROUPS:
            if g['id']!=ident and not (ident==6 and g['id']==7):
                continue
            dx = g['eastM']-x
            dy = g['northM']-y
            xx,yy=np.meshgrid(np.arange(-35,35.25,.5),np.arange(-35,35.25,.5))
            ring = sample(dx+xx,dy+yy)
            inside=ring[xx**2+yy**2<=35**2]
            z=sample(np.array([dx],dtype=float),np.array([dy],dtype=float))[0]
            metadata[g['id']] = dict(frame=ident,height=round(float(z),2),
                                     low=round(float(inside.min()),2),high=round(float(inside.max()),2))
            print(g['id'],metadata[g['id']])
    assert list(metadata)==list(range(1,9))
    Path('public/data/recovery-height.json').write_text(json.dumps(dict(datum='NAVD88',site=Z0,
        radius=35,locations=metadata),separators=(',',':')))


def large_roofs(photo, top, floor):
    # At frame 1 the 2026 orthophoto and 2025 survey both resolve four
    # structures missing in the county footprint layer. Crop the four
    # panels along their common local alignment and check both sources.
    light = np.array(Image.open(photo).convert('L'))
    assert light.shape == (2000,2000)
    h = (top-floor).repeat(4,axis=0).repeat(4,axis=1)
    y,x = np.nonzero((light>175)&(h>6)&(h<19))
    u,v = (x+.5)/4-250,250-(y+.5)/4
    slope = .008
    east,north = u+slope*v,v-slope*u
    boxes = [(-176,39,177,110),(-175,-69,176,25),(-160,-172,0,-90),(2,-175,175,-85)]
    out=[]
    for i,(w,s,e,n) in enumerate(boxes):
        mask=(east>w)&(east<e)&(north>s)&(north<n)
        lo,hi=np.percentile(h[y[mask],x[mask]],[10,90])
        assert hi-lo < .5 and lo > 9
        left,right=np.percentile(east[mask],[.5,99.5])
        bottom,upper=np.percentile(north[mask],[.5,99.5])
        rect=np.array([[left,bottom],[right,bottom],[right,upper],[left,upper]])
        poly=Polygon(rect@np.array([[1,slope],[-slope,1]])/(1+slope**2))
        assert mask.sum()/16 > .73*poly.area and poly.area>6000
        out.append((poly,0,-1-i))
    return out


def make_objects(ident):
    center = FRAMES[ident]
    origin,coords,sample = patch(ident)
    xx,yy=np.meshgrid(np.arange(-250,250)+.5,249.5-np.arange(500))
    floor = sample(xx,yy)
    top=np.zeros((2000,2000),dtype='float32')
    for t in tiles_for(ident):
        for iy,ix,z,_ in first_pass(t,origin=origin,quadrants=coverage()[t]):
            np.maximum.at(top,(iy,ix),z)
    top=ndi.map_coordinates(top,coords(xx,yy)-.5,order=0,mode='nearest')
    count=int((top[50:-50,50:-50]>0).sum())
    print('Frame',ident,'occupied cells in central 400 m square',count,'of 160000')
    features=json.loads((CACHE/f'recovery-blocks-{ident}.json').read_text())['features']
    records={f['attributes']['OBJECTID']:f for f in features}
    polygons=extract_shapes(records,box(-201,-201,201,201),center)
    photo=Path(f'public/maps/county-{ident}.jpg')
    if ident==1:
        assert not polygons
        polygons=large_roofs(photo,top,floor)
    models,mask=buildings(polygons,top,floor,BOUNDS)
    if ident==1:
        assert len(models)==4
        models=[(*m[:-1],2) for m in models]
    # Keep overhanging roof returns from clipped buildings out of the tree model.
    vegetation=plants(mask,top,floor,BOUNDS,photo,margin=60)
    roofs=encode_roofs(models)
    (DATA/f'group-{ident}-buildings.bin').write_bytes(roofs)
    (DATA/f'group-{ident}-plants.bin').write_bytes(vegetation)


if __name__=='__main__':
    if '--cloud' in sys.argv:
        for frame in FRAMES:
            if len(sys.argv)<3 or str(frame) in sys.argv[2:]:
                make_objects(frame)
    else:
        make_elevations()
