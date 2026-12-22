"""Local survey inputs for the six recovery frames outside the primary site."""
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import sys
from urllib.parse import urlencode

from terrain_fetch import CACHE, BLDG, DEM, LAZ, geo, get, segments
from terrain import CS

GROUPS = json.loads(Path('public/data/recovery-check.json').read_text())['groups']
# 6 and 7 are neighbouring dots on the same frame. Group 8 is already served
# by the impact-site survey. Each county photograph spans 500 m on each axis.
FRAMES = {g['id']: (g['eastM'], g['northM']) for g in GROUPS if g['id'] < 7}


def coverage():
    tiles = {}
    for ident, (x, y) in FRAMES.items():
        e, n = CS.transform(*geo(x, y))
        for u in range(int(e-254)//1000, int(e+254)//1000+1):
            for v in range(int(n-254)//1000, int(n+254)//1000+1):
                t = f'{u%100:02}0{v%100:02}0'
                frame = tiles.setdefault(t, set())
                for q in range(4):
                    dx = max(0,abs(e-u*1000-250-500*(q//2))-250)
                    dy = max(0,abs(n-v*1000-250-500*(q%2))-250)
                    # The outer rim is feathered into the regional aerial layer.
                    if dx < 213 and dy < 213:
                        frame.add(q)
    return dict(sorted(tiles.items()))


def footprints(ident):
    x,y = FRAMES[ident]
    coords = (*geo(x-250, y-250), *geo(x+250, y+250))
    query = dict(f='json', geometry=','.join(map(str,coords)), geometryType='esriGeometryEnvelope',
                 inSR=4326, spatialRel='esriSpatialRelIntersects', returnGeometry='true',
                 outSR=4326, outFields='OBJECTID,TYPE')
    result = get(f'recovery-blocks-{ident}.json', BLDG+'/query?'+urlencode(query), ('--retry','2'))
    features = json.loads(result.read_text())
    assert not features.get('exceededTransferLimit')
    print('Footprints',ident,len(features['features']),flush=True)


def terrain_input(t):
    get(t+'.tif', DEM+t+'.tif', ('--retry','2','--max-filesize','18000000'), timeout=180)


def lidar_input(t):
    if not coverage()[t]:
        return
    url=LAZ+t+'.laz'
    get(t+'.headerdata', url, ('--retry','2','-r','0-5000','-D',str(CACHE/(t+'.headers'))))
    get(t+'.tail', url, ('--retry','2','-r','-8192'))
    for i,(name,first,last,_,_) in enumerate(segments(t)):
        if i not in coverage()[t]:
            continue
        p=CACHE/name
        length=last-first
        for _ in range(3):
            n=p.stat().st_size if p.exists() else 0
            if n>=length:
                break
            try:
                get(name,url,('-r',f'{first+n}-{last-1}','--max-filesize',str(length-n)),
                    timeout=480,stream=True)
            except Exception as err:
                print(t,'retry',err,flush=True)
        assert p.stat().st_size==length,(name,p.stat().st_size,length)


if __name__=='__main__':
    tiles=coverage()
    print(tiles,sum(len(v) for v in tiles.values()),flush=True)
    if '--list' not in sys.argv:
        with ThreadPoolExecutor(4) as pool:
            if '--cloud' in sys.argv:
                list(pool.map(lidar_input, tiles))
            else:
                list(pool.map(footprints, FRAMES))
                list(pool.map(terrain_input, tiles))

