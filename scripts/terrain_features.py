"""Combine footprint polygons, ground and airborne returns. No incident imagery is used."""
import collections
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
import shapely
from shapely.geometry import box, Polygon
from shapely.geometry.polygon import orient
from terrain import CACHE, TILES, Z0, LOCAL, SITE, CS, LAT, LON, DX, DY, DATA, local, cloud

W,S,E,N=LOCAL
GRID=(N-S,E-W)
TRANS=from_origin(W,N,1,1)
SIZE=box(W+3,S+3,E-3,N-3)

def localize(grid):
    xx,yy=np.meshgrid(np.arange(W,E)+.5,N-.5-np.arange(N-S))
    u,v=CS.transform(LON+xx/DX,LAT+yy/DY)
    ij=(2947000-v-.5,u-587000-.5)
    def interp(name,order=1):
        return ndi.map_coordinates(grid[name],ij,order=order,mode='nearest')
    floor=interp('floor')
    top=interp('top',0)
    return floor,top

def county():
    records={}
    for key in sorted(CACHE.glob('blocks-*.json')):
        data=json.loads(key.read_text())
        if data.get('exceededTransferLimit'):continue
        for feature in data['features']:
            records[feature['attributes']['OBJECTID']]=feature
    assert len(records)>1000
    return extract_shapes(records)


def extract_shapes(records, size=SIZE, center=(0, 0)):
    shapes=[]
    for oid,f in sorted(records.items()):
        kind=f['attributes']['TYPE']
        if kind=='BUILDING INTERIOR COURTYARD':continue
        poly=None
        for coords in f['geometry']['rings']:
            geom=shapely.make_valid(Polygon(np.array([local(lon,lat) for lon,lat in coords])-center))
            poly=geom if poly is None else poly.symmetric_difference(geom)
        for piece in shapely.get_parts(poly):
            if piece.geom_type!='Polygon' or piece.area<12 or not size.contains(piece):continue
            shapes.append((piece.simplify(.23),int(kind=='HOUSE TRAILER'),oid))
    return shapes

def align(polys,top,floor):
    # Compare survey and outline alignment at one-metre pixels. Print offsets
    # for inspection. We do not adjust the published geographic frame.
    points=rasterize([(g,1) for g,k,i in polys],out_shape=GRID,transform=TRANS).astype(bool)
    edge=ndi.binary_dilation(points,iterations=3)^ndi.binary_erosion(points,iterations=3)
    y,x=np.where(edge)
    y,x=y[::7].clip(5,1794),x[::7].clip(5,1794)
    obs=points[y,x]
    print('Alignment fractions, rows and columns -3 through +3 m')
    for dz in range(-3,4):
        vals=[]
        for dx in range(-3,4):
            field=top[y+dz,x+dx]
            good=field>0
            high=(field-floor[y+dz,x+dx])>2.2
            vals.append(round(float((obs[good]==high[good]).mean()),3))
        print(vals)

def buildings(polys,top,floor,bounds=LOCAL):
    west,south,east,north=bounds
    if not len(polys):
        return [],np.zeros_like(floor,dtype=bool)
    labels=rasterize([(g,i+1) for i,(g,k,oid) in enumerate(polys)],
                     out_shape=floor.shape,transform=from_origin(west,north,1,1))
    footprint=labels>0
    rejected=collections.Counter()
    pitch=ndi.median_filter(top,size=3)
    raw=[]
    for index,sl in enumerate(ndi.find_objects(labels)):
        if sl is None:continue
        poly,kind,oid=polys[index]
        mask=labels[sl]==index+1
        f=floor[sl][mask]
        points=top[sl][mask]
        if np.mean(points>0)<.5:
            rejected['coverage']+=1
            continue
        keep=points>f+1.85
        if keep.mean()<.56:
            rejected['absent']+=1
            continue
        p20,p40,p55,p80=np.percentile(points[keep],[20,40,55,80])
        if p20>np.median(f)+(4.8 if kind else 23) or p80-p20>(4.3 if kind else 7.5):
            rejected['ambiguous']+=1
            continue
        # A facade follows the county outline. Interior roof vertices sample the
        # measured returns, trimmed at vegetation and rooftop-equipment outliers.
        poly=orient(poly,sign=1.0)
        cx,cy=poly.centroid.coords[0]
        core=SITE[0]-40<cx<SITE[2]+40 and SITE[1]-30<cy<SITE[3]+30
        spacing=3 if core else 5
        outline=poly.segmentize(7 if core else 11)
        rings=[np.asarray(ring.coords)[:-1] for ring in (outline.exterior,*outline.interiors)]
        edge=np.vstack(rings)
        edgeN=len(edge)
        if len(edge)<3:continue
        x0,y0,x1,y1=outline.bounds
        if kind or p80-p20<.42:
            base=p20 if kind else p40
            verts=edge
        else:
            xx,yy=np.meshgrid(np.arange(x0+spacing*.6,x1,spacing),np.arange(y0+spacing*.6,y1,spacing))
            accept=shapely.contains_xy(poly.buffer(-1.0),xx,yy)
            verts=np.vstack([edge,np.column_stack([xx[accept],yy[accept]])])
            base=max(p20,p40-.8)
        ht=np.full(len(verts),base,dtype=float)
        mid=verts[edgeN:]
        if len(mid):
            xi=np.floor(mid[:,0]-west).astype(int)
            yi=np.floor(north-mid[:,1]).astype(int)
            ht[edgeN:]=np.clip(pitch[yi,xi],base,min(p80+.15,p40+2.3))
        tris=Delaunay(verts).simplices
        centers=verts[tris].mean(axis=1)
        tris=tris[shapely.contains_xy(poly,*centers.T)]
        assert len(tris)>0
        raw.append((rings,verts,ht,tris,np.percentile(f,10)-.28,kind))
    print('Survey-supported footprints',len(raw),'of',len(polys),'excluded',rejected,flush=True)
    print('Mesh',sum(len(e[1]) for e in raw),'vertices',sum(len(e[3]) for e in raw),'roof triangles')
    return raw,footprint

def encode_roofs(raw):
    blocks=[np.array([len(raw)],dtype='<i2')]
    for rings,verts,ht,tris,bottom,kind in raw:
        blocks.append(np.array([len(rings),len(verts),len(tris),round((bottom-Z0)*100),kind,*[len(ring) for ring in rings]],dtype='<i2'))
        blocks.append(np.round(np.column_stack([verts[:,0]*10,(ht-Z0)*100,-verts[:,1]*10])).astype('<i2'))
        blocks.append(tris.astype('<i2'))
    return b''.join(b.tobytes() for b in blocks)

def plants(footprint,top,floor,bounds=LOCAL,photo=CACHE/'local.jpg',margin=2):
    west,south,east,north=bounds
    h=np.maximum(top-floor,0)
    a=np.asarray(Image.open(photo).resize(floor.shape[::-1],Image.Resampling.BOX),dtype='float32')
    # Trees, small roof overhangs and cars can return similar heights. Require
    # broad vertical support away from mapped buildings, plus canopy colour.
    r,g,b=a.transpose(2,0,1)
    green=(g>r*.92)&(g>b*.95)&(g>22)&(g<163)&((g-r>1.5)|(g-b>10))
    score=ndi.uniform_filter(green.astype('float32'),size=5)
    outside=~ndi.binary_dilation(footprint,iterations=1)
    trees=outside&(h>2.7)&(h<30)&((score>.28)|((score>.12)&(h>7)))
    surface=ndi.gaussian_filter(h*trees,.92)
    maxima=ndi.maximum_filter(surface,7)
    # Tall, isolated returns (including utility poles along the roadway)
    # can be mistaken for narrow crowns. Require five elevated cells in a
    # 5 m square and keep the crown centres outside building setbacks.
    support=ndi.uniform_filter((outside&(h>2.7)).astype('float32'),size=5)
    seeds=(surface==maxima)&(surface>2.8)&outside&(support>4.5/25)
    distance=ndi.distance_transform_edt(trees)
    clearance=ndi.distance_transform_edt(~footprint)
    y,x=np.where(seeds)
    k=np.maximum(surface[y,x],ndi.maximum_filter(h*trees,3)[y,x]*.99)
    radius=np.clip(.9*distance[y,x]+.5,1.25,np.minimum(5.6,k*.62))
    # Avoid pushing the lobe geometry through roof meshes at close range.
    radius=np.minimum(radius,(clearance[y,x]-.55)/1.16)
    # Exclude maxima too close to the boundary for neighbourhood sampling.
    edge=np.minimum.reduce([x,y,east-west-x,north-south-y])
    keep=(k<28)&(edge>margin)&(radius>.88)
    tree=np.column_stack([10*(x+west+.5),100*(floor[y,x]-Z0),10*(y-north+.5),10*k,10*radius])[keep]
    print('Canopy clusters',len(tree),'crown height percentiles',np.percentile(k,[1,25,50,75,99]).round(1),flush=True)
    return np.round(tree).astype('<i2').tobytes()

if __name__=='__main__':
    if '--refresh' in sys.argv:
        cloud('--preview' in sys.argv)
    with np.load(CACHE/'surface.npz') as surfaces:
        floor,top=localize(surfaces)
    polys=county()
    align(polys,top,floor)
    models,mask=buildings(polys,top,floor)
    base=CACHE if '--preview' in sys.argv else DATA
    (base/'buildings.bin').write_bytes(encode_roofs(models))
    (base/'plants.bin').write_bytes(plants(mask,top,floor))

