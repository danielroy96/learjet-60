"""Read NOAA MRMS archives for the final route. Run from the repository root."""
import gzip
import hashlib
import json
import re
import sys
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import eccodes as ec
import numpy as np

from fetch import root

CACHE=root/'ljmrms'
CACHE.mkdir(exist_ok=True)
DATA=Path('public/data')
BASE='https://noaa-mrms-pds.s3.amazonaws.com/'
DATE='20261101'
levels=[k/4 for k in range(2,12)]+[k/2 for k in range(6,18)]+list(range(9,20))
heightKeys=[f'MergedReflectivityQC_{z:05.2f}' for z in levels]
echoKeys=[f'EchoTop_{v}_00.50' for v in (18,30,50)]
products=echoKeys+heightKeys


def download(name,key,expected=None):
    path=CACHE/name
    if not path.exists() or (expected and path.stat().st_size!=expected):
        b=subprocess.check_output(['curl','--silent','--show-error','--fail','--retry','3',
            '--max-filesize','6000000','--max-time','100',BASE+key])
        assert b and (not expected or len(b)==expected)
        path.write_bytes(b)
    return path


def files(product):
    prefix=f'CONUS/{product}/{DATE}/MRMS_{product}_{DATE}-17'
    listing=download(product+'.xml','?list-type=2&prefix='+prefix).read_text()
    assert '<IsTruncated>false</IsTruncated>' in listing
    result=[]
    for entry in re.findall('<Contents>(.*?)</Contents>',listing,re.S):
        key=re.search('<Key>(.*?)</Key>',entry)[1]
        assert key.startswith(prefix)
        second=re.search(r'-(\d{6})[.]grib2[.]gz$',key)[1]
        if '173800'<=second<'175200':
            size=int(re.search('<Size>(.*?)</Size>',entry)[1])
            result.append((key.split('/')[-1],key,size))
    return result


def inspect(entry):
    b=gzip.decompress(download(*entry).read_bytes())
    m=ec.codes_new_from_message(b)
    keys='discipline parameterCategory parameterNumber name units gridType dataDate hour minute second typeOfLevel level Ni Nj iDirectionIncrementInDegrees jDirectionIncrementInDegrees latitudeOfFirstGridPointInDegrees longitudeOfFirstGridPointInDegrees iScansNegatively jScansPositively jPointsAreConsecutive bitmapPresent decimalScaleFactor packingType'.split()
    print(entry[0],{k:ec.codes_get(m,k) for k in keys},flush=True)
    ec.codes_release(m)


# 153 × 110 native cells on the same geographic extent as the original weather overlay.
# Constant-altitude grids precede the 3 echo-top maps in the binary.
W,H=153,110
WEST,NORTH=-81.35,27.16
LEFT,TOP=4865,2784
OUT=Path('public/mrms')


def read_entry(entry,key):
    p=download(*entry)
    body=p.read_bytes()
    b=gzip.decompress(body)
    assert b[:4]==b'GRIB' and int.from_bytes(b[8:16],'big')==len(b)
    m=ec.codes_new_from_message(b)
    value=lambda name:ec.codes_get(m,name)
    try:
        assert value('discipline')==209 and value('dataDate')==int(DATE)
        assert value('gridType')=='regular_ll' and value('Ni')==7000 and value('Nj')==3500
        assert value('latitudeOfFirstGridPointInDegrees')==54.995
        assert value('longitudeOfFirstGridPointInDegrees')==230.005
        assert value('iDirectionIncrementInDegrees')==value('jDirectionIncrementInDegrees')==.01
        assert value('scanningMode')==0 and not value('bitmapPresent')
        assert value('typeOfLevel')=='heightAboveSea'
        hour,minute,second=[value(k) for k in ['hour','minute','second']]
        assert p.name.endswith(f'-{hour:02}{minute:02}{second:02}.grib2.gz')
        assert value('level')==round(1000*float(key.split('_')[-1]))
        kind=value('parameterCategory'),value('parameterNumber')
        raw=ec.codes_get_array(m,'values').reshape((3500,7000))
        a=raw[TOP:TOP+H,LEFT:LEFT+W].copy()
        if key in heightKeys:
            assert kind==(9,0)
            assert np.all((a==-999)|(a==-99)|((a>=-40)&(a<=100)))
            scale=10
        else:
            assert kind==(3,44+echoKeys.index(key))
            assert np.all((a==-1)|(a==-3)|((a>=0)&(a<=24)))
            scale=1000
        packed=np.rint(a*scale).astype('<i2')
        assert abs(packed/scale-a).max()<.00001
        return packed,hour*3600+minute*60+second,hashlib.sha256(body).hexdigest()
    finally:
        ec.codes_release(m)


def write_archive(listing):
    OUT.mkdir(exist_ok=True)
    assert all(len(rows)==7 for rows in listing.values())
    frames=[]
    files=[]
    for i in range(7):
        blocks=[]
        times=[]
        for key in heightKeys+echoKeys:
            entry=listing[key][i]
            cells,t,digest=read_entry(entry,key)
            blocks.append(cells)
            times.append(t)
            files.append((entry[1],entry[2],digest))
        assert max(times)-min(times)<=5
        cube=np.stack(blocks)
        raw=cube.tobytes()
        assert len(raw)==2*len(products)*W*H
        encoded=gzip.compress(raw,compresslevel=9,mtime=0)
        name='volume-'+hashlib.sha256(raw).hexdigest()[:16]+'.bin'
        (OUT/name).write_bytes(encoded)
        frames.append(dict(file=name,t=min(times),times=times))
        print(name,len(encoded),min(times),max(times),cube[:,45,114].tolist(),flush=True)
    (OUT/'sources.json').write_text(json.dumps(dict(base=BASE,columns=['object','bytes','sha256'],files=files),separators=(',',':')))
    metadata=dict(width=W,height=H,west=WEST,north=NORTH,step=.01,
        levels=levels,thresholds=[18,30,50],frames=frames)
    (DATA/'mrms.json').write_text(json.dumps(metadata,separators=(',',':')))


if __name__=='__main__':
    with ThreadPoolExecutor(max_workers=4) as pool:
        listing=dict(zip(products,pool.map(files,products)))
        inputs=[p for v in listing.values() for p in v]
        print(len(inputs),'files',sum(p[-1] for p in inputs)/1e6,'MB')
        for name,items in listing.items():
            print(name,len(items),[p[0][-15:-9] for p in items],flush=True)
        if '--sample' in sys.argv:
            for name in (products[0],heightKeys[0],heightKeys[-9]):
                inspect(listing[name][-2])
        if '--download' in sys.argv:
            for i,p in enumerate(pool.map(lambda entry:download(*entry),inputs)):
                print(i+1,p,flush=True)
    if len(sys.argv)==1 or '--build' in sys.argv:
        write_archive(listing)

