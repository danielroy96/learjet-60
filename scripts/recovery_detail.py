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
for g in reg['groups']:
    if g['id']==7:continue
    filename=base/'maps'/f"county-{g['id']}.jpg"
    if filename.exists():continue
    e,n=g['eastM'],g['northM']
    bounds=[lon+(e-250)/99584,lat+(n-250)/110798,lon+(e+250)/99584,lat+(n+250)/110798]
    params=dict(bbox=','.join(map(str,bounds)),bboxSR=4326,imageSR=4326,adjustAspectRatio='false',
               size='2000,2000',format='jpg',interpolation='RSP_BilinearInterpolation',
               compressionQuality=85,f='json')
    for attempt in range(4):
        try:
            meta=json.loads(fetch(source+'/exportImage?'+urlencode(params,safe=',')))
            if 'width' not in meta:continue
            assert meta.get('width')==2000 and meta['height']==2000,meta
            assert all(abs(meta['extent'][k]-v)<1e-9 for k,v in zip(['xmin','ymin','xmax','ymax'],bounds))
            assert meta['href'].startswith('https://gis.pbcgov.org/image/')
            jpeg=fetch(meta['href'])
            if jpeg.startswith(b'\xff\xd8\xff'):break
        except (subprocess.CalledProcessError,json.JSONDecodeError):
            pass
    else:
        raise RuntimeError(f'No valid county image returned for {filename}')
    with Image.open(BytesIO(jpeg)) as im:
        assert im.format=='JPEG' and im.size==(2000,2000)
        im.verify()
    filename.write_bytes(jpeg)
    print(filename,len(jpeg),sha256(jpeg).hexdigest(),flush=True)
