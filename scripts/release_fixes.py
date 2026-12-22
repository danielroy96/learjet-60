"""Compare interpolated aircraft positions at the dashboard's trial times.
Use the adsb.lol archive and the same granular CSV as scripts/compare.py.
Store differences in metres and aggregate clock statistics only. The other
archive cannot confirm whether a fragment was present at any of these times.
"""
import csv
import datetime as dt
from bisect import bisect_left
import json
import math
from pathlib import Path
from statistics import median
import subprocess

from fetch import path

DATA = Path('public/data')
START = 64080.0


def trial_times():
    code = """
        import {readFileSync} from 'node:fs'
        import {options,casesFor,withGlides} from './src/drift.js'
        const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
        const d={drift:read('drift'),'group-releases':read('group-releases'),
          'forecast-check':read('forecast-check'),
          elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}
        const times=options.flatMap(([run])=>casesFor({run},d).map(a=>a.release))
        console.log(JSON.stringify(times))
    """
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',code]))


def positions():
    trace = json.loads((DATA/'a9ab17.json').read_text())
    zero = dt.datetime.fromtimestamp(trace['timestamp'],dt.timezone.utc)
    a = [row[:3] for row in trace['trace'] if row[0]>=START]
    b = []
    with path('gr').open() as f:
        for row in csv.DictReader(f):
            if not row['latitude'] or not row['longitude']:continue
            t = (dt.datetime.fromisoformat(row['Timestamp'])-zero).total_seconds()
            if t>=START-1:
                b.append([t,float(row['latitude']),float(row['longitude'])])
    for stream in (a,b):
        assert all(p[0]<q[0] for p,q in zip(stream,stream[1:]))
    return a,b


def separation(a,b):
    return math.hypot((a[1]-b[1])*110800,(a[2]-b[2])*111320*math.cos(math.radians(b[1])))


def at(stream,t):
    i = bisect_left(stream,t,key=lambda p:p[0])
    if i<len(stream) and stream[i][0]==t:return stream[i]
    if not 0<i<len(stream):return None
    left,right = stream[i-1:i+1]
    f = (t-left[0])/(right[0]-left[0])
    return [t,*[left[k]+(right[k]-left[k])*f for k in (1,2)]]


def build():
    replay,other = positions()
    offsets = []
    for row in replay:
        group = [p for p in other if abs(p[0]-row[0])<1]
        if not group:continue
        match = min(group,key=lambda p:separation(p,row))
        if separation(match,row)<=2:
            offsets.append(row[0]-match[0])
    offsets.sort()
    n = len(offsets)
    delays = [round(v,3) for v in (
        0,offsets[math.ceil(.05*n)-1],median(offsets),offsets[math.ceil(.95*n)-1])]
    check = json.loads((DATA/'comparison.json').read_text())['final']
    assert [len(replay),n,delays[2]]==[check[0],check[2],check[3]]
    times = trial_times()
    rows = {}
    for t in sorted(set(times)):
        # Delay = replay minus granular. Move the comparison time back by
        # that amount when sampling the original granular clock.
        p = at(replay,t)
        assert p is not None
        values = [at(other,t-delay) for delay in delays]
        rows[format(t,'.2f')] = [None if v is None else round(separation(v,p),1) for v in values]
    return dict(start=START,fixes=len(replay),matches=n,delay_s=delays,
                trials=len(times),distances_m=rows)


if __name__=='__main__':
    result=build()
    print(result['fixes'],result['matches'],result['delay_s'],result['trials'],len(result['distances_m']))
    (DATA/'release-fixes.json').write_text(json.dumps(result,indent=1,allow_nan=False)+'\n')
