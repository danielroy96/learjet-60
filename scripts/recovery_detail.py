"""Palm Beach County 2026 orthophoto windows for comparing possible landing sites.
Only the source JPEGs are written. Their centre is the approximate registered
map dot. Groups 6 and 7 fit in one frame.
"""
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from urllib.parse import urlencode
import json
import subprocess
from PIL import Image

def fetch(url):
    return subprocess.check_output(['curl','--fail','--silent','--show-error',
        '--retry','2','--max-time','90','--max-filesize','5000000',url])

base=Path('public')
source='https://gis.pbcgov.org/image/rest/services/Aerialphotgraphy_2026_WebMercator/ImageServer'
reg=json.loads((base/'data/recovery-check.json').read_text())
lat,lon=reg['origin']
def load(g,name,half,size):
    filename=base/'maps'/f"{name}-{g['id']}.jpg"
    if filename.exists():return
    e,n=g['eastM'],g['northM']
    bounds=[lon+(e-half)/99584,lat+(n-half)/110798,lon+(e+half)/99584,lat+(n+half)/110798]
    params=dict(bbox=','.join(map(str,bounds)),bboxSR=4326,imageSR=4326,adjustAspectRatio='false',
               size=f'{size},{size}',format='jpg',interpolation='RSP_BilinearInterpolation',
               compressionQuality=85,f='json')
    for attempt in range(4):
        try:
            meta=json.loads(fetch(source+'/exportImage?'+urlencode(params,safe=',')))
            if 'width' not in meta:continue
            assert meta.get('width')==size and meta['height']==size,meta
            assert all(abs(meta['extent'][k]-v)<1e-9 for k,v in zip(['xmin','ymin','xmax','ymax'],bounds))
            assert meta['href'].startswith('https://gis.pbcgov.org/image/')
            jpeg=fetch(meta['href'])
            if jpeg.startswith(b'\xff\xd8\xff'):break
        except (subprocess.CalledProcessError,json.JSONDecodeError):
            pass
    else:
        raise RuntimeError(f'No valid county image returned for {filename}')
    with Image.open(BytesIO(jpeg)) as im:
        assert im.format=='JPEG' and im.size==(size,size)
        im.verify()
    filename.write_bytes(jpeg)
    print(filename,len(jpeg),sha256(jpeg).hexdigest(),flush=True)

if __name__=='__main__':
    for g in reg['groups']:
        if g['id']==7:continue
        load(g,'county',250,2000)
        if g['id']!=8:
            load(g,'context',800,1600)
