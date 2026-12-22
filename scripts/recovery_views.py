"""Get matching north-up NAIP context for the two elevator map details.

Each image covers exactly 1,000 by 757.14 m on the display's local grid.
Keep the source JPEG untouched. Validate georeferencing before publishing.
"""
import io
import json
from pathlib import Path
import subprocess
from urllib.parse import urlencode

from PIL import Image

def request(url):
    return subprocess.check_output(['curl','--fail','--silent','--show-error',
        '--max-time','60','--retry','2','--max-filesize','3000000',url])

root=Path('public')
data=json.loads((root/'data/recovery-check.json').read_text())
lat,lon=data['origin']
service='https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer'
for group in data['groups']:
    if group['id'] not in (1,5):
        continue
    e,n=group['eastM'],group['northM']
    h=500*530/700
    bbox=[lon+(e-500)/99584,lat+(n-h)/110798,lon+(e+500)/99584,lat+(n+h)/110798]
    opts=dict(bbox=','.join(map(str,bbox)),bboxSR=4326,imageSR=4326,adjustAspectRatio='false',
              size='1400,1060',format='jpg',compressionQuality=85,f='json')
    meta=json.loads(request(service+'/exportImage?'+urlencode(opts,safe=',')))
    assert meta.get('width')==1400 and meta.get('height')==1060,meta
    assert all(abs(meta['extent'][k]-a)<1e-8 for k,a in zip(('xmin','ymin','xmax','ymax'),bbox)),meta
    assert meta['href'].startswith('https://imagery.nationalmap.gov/'),meta['href']
    jpeg=request(meta['href'])
    with Image.open(io.BytesIO(jpeg)) as im:
        assert im.format=='JPEG' and im.size==(1400,1060)
        im.verify()
    name=root/'maps'/f"recovery-{group['id']}.jpg"
    print(name,len(jpeg))
    name.write_bytes(jpeg)
