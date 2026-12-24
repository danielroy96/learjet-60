"""Fetch geographically registered county JPEG and USGS terrain windows.
The JPEG bytes are kept as published. Convert the separate USGS elevation
grid from metres to signed centimetres relative to the model origin.
Run with --publish after checking every response. Add --new to fetch and
publish only frames that the manifest does not list yet.
"""
import argparse
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import subprocess
import time
from urllib.parse import urlencode
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
import rasterio
from terrain_fetch import CACHE, DEP, ORTHO, geo

FRAMES=json.loads(Path('src/surveyFrames.json').read_text())
GRID=257
PIXELS=513
Z0=5.18
OUTPUT=Path('public/terrain')

def retrieve(url,limit):
    return subprocess.check_output(['curl','--fail','--silent','--show-error','--location','--max-redirs','3','--proto','=https',
        '--retry','4','--retry-delay','6','--max-time','90','--max-filesize',str(limit),url])

def obtain(name,fmt,extent,pixels):
    path=CACHE/f'flight-{name}.{fmt}'
    service=ORTHO if fmt=='jpg' else DEP
    options=dict(bbox=','.join(map(str,extent)),bboxSR=4326,imageSR=4326,
        adjustAspectRatio='false',size=f'{pixels},{pixels}',format=fmt,
        interpolation='RSP_BilinearInterpolation')
    if fmt=='jpg':
        options.update(f='json',compressionQuality=79)
    else:
        options.update(f='image',pixelType='F32',renderingRule=json.dumps({'rasterFunction':'None'}))
    query=service+'/exportImage?'+urlencode(options,safe=',')
    if not path.exists():
        url=query
        if fmt=='jpg':
            for retry in range(4):
                if retry:time.sleep(2**retry)
                data=json.loads(retrieve(query,125000))
                if 'width' in data:break
            if data.get('width')!=pixels or data.get('height')!=pixels:
                raise RuntimeError(f'{name} invalid response {str(data)[:300]}')
            assert all(abs(data['extent'][k]-v)<1e-9 for k,v in zip(['xmin','ymin','xmax','ymax'],extent))
            url=data['href']
            assert url.startswith('https://gis.pbcgov.org/image/')
        blob=retrieve(url,12000000)
        if fmt=='jpg':
            with Image.open(BytesIO(blob)) as im:
                assert im.size==(pixels,pixels) and im.format=='JPEG'
                im.verify()
        else:
            assert blob[:2] in (b'II',b'MM'),blob[:240]
        path.write_bytes(blob)
    return path,query

def heights(path,box):
    with rasterio.open(path) as ds:
        assert ds.width==ds.height==PIXELS and ds.crs.to_epsg()==4326
        assert np.allclose(ds.bounds,box,atol=1.e-8,rtol=0),ds.bounds
        h=ds.read(1,masked=True)
        assert not np.ma.getmaskarray(h).any() and np.isfinite(h).all()
        assert -20<float(h.min())<float(h.max())<180
        # Anti-alias before sampling at roughly two source pixels per vertex.
        smooth=gaussian_filter(np.asarray(h,dtype=np.float64),.8)
        t=np.linspace(-.5,ds.width-.5,GRID)
        y,x=np.meshgrid(t,t,indexing='ij')
        return map_coordinates(smooth,[y,x],order=1,mode='nearest')

def build(row,publish,photos_only=False):
    name,e,n,size=row
    half=size/2
    box=[*geo(e-half,n-half),*geo(e+half,n+half)]
    print(name,box,flush=True)
    photo,ortho=obtain(name,'jpg',box,size)
    if photos_only:return
    raster,dep=obtain(name,'tiff',box,PIXELS)
    h=heights(raster,box)
    grid=np.round((h-Z0)*100).astype('<i2')
    raw=photo.read_bytes()
    with Image.open(BytesIO(raw)) as im:
        assert im.size==(size,size) and im.format=='JPEG'
        im.load()
    print(f'{len(raw):,} bytes. Ground min {h.min():.2f} m, max {h.max():.2f} m',flush=True)
    if publish:
        (OUTPUT/f'flight-{name}.jpg').write_bytes(raw)
        grid.tofile(OUTPUT/f'flight-{name}.bin')
    return dict(name=name,east=e,north=n,side=size,width=size,bounds=box,
                image=ortho,elevation=dep,imageSha256=sha256(raw).hexdigest(),
                elevationSha256=sha256(raster.read_bytes()).hexdigest(),
                gridSha256=sha256(grid.tobytes()).hexdigest(),
                minM=round(float(h.min()),2),maxM=round(float(h.max()),2))

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--publish',action='store_true')
    ap.add_argument('--new',action='store_true')
    ap.add_argument('--photos-only',action='store_true')
    ap.add_argument('--frame',choices=[a[0] for a in FRAMES])
    args=ap.parse_args()
    if args.publish and (args.frame or args.photos_only):ap.error('Publish all the frames together')
    target=Path('public/data/flight-survey.json')
    kept={r['name']:r for r in json.loads(target.read_text())['frames']} if args.new else {}
    rows=[kept.get(a[0]) or build(a,args.publish,args.photos_only) for a in FRAMES if not args.frame or args.frame==a[0]]
    if args.publish:
        manifest=dict(groundSource='USGS 3DEP',photoSource='Palm Beach County GIS 2026',originM=Z0,
                      elevationPixels=PIXELS,gridVertices=GRID,frames=rows)
        target.write_text(json.dumps(manifest,indent=2)+'\n')
