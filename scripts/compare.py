"""Compare archived positions to the public FR24 granular CSV, without rehosting that CSV."""
import csv, math, datetime as dt, statistics as stats, json
from fetch import *
data=json.loads(Path('public/data/a9ab17.json').read_text())
granular=list(csv.DictReader(path('gr').open()))
def time(r):return dt.datetime.fromisoformat(r['Timestamp']).timestamp()-data['timestamp']
samples=[(time(r),float(r['latitude']),float(r['longitude'])) for r in granular if r['latitude'] and r['longitude']]
# match decoded positions, not velocity or pressure fields that come in separate messages
def match(start,end):
    deltas=[];n=0;errors=[]
    for p in data['trace']:
        if not start<=p[0]<end:continue
        n+=1
        subset=[v for v in samples if abs(v[0]-p[0])<1]
        if not subset: continue
        def d(v):return math.hypot((v[1]-p[1])*110800,(v[2]-p[2])*111320*math.cos(math.radians(p[1])))
        v=min(subset,key=d)
        errors.append(d(v))
        if d(v)<=2:deltas.append(p[0]-v[0])
    return [n,len(errors),len(deltas),round(stats.median(deltas),3),round(stats.median(errors),2)]
report={'rows':len(granular),'positions':len(samples),'full':match(56231,64173),'final':match(64080,64173),'bins':[match(i,i+10) for i in range(64080,64171,10)]}
print(report)
Path('public/data/comparison.json').write_text(json.dumps(report))
