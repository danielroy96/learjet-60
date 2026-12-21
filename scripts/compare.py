"""Independent receiver comparisons to public FR24 granular data. Only aggregates are exported."""
from bisect import bisect_left
import csv, math, datetime as dt, statistics as stats, json
from pathlib import Path
from fetch import path

data=json.loads(Path('public/data/a9ab17.json').read_text())
granular=list(csv.DictReader(path('gr').open()))
def time(r):
    return (dt.datetime.fromisoformat(r['Timestamp'])-
            dt.datetime.fromtimestamp(data['timestamp'],dt.timezone.utc)).total_seconds()
rows=[(time(r),r) for r in granular]
assert all(a[0]<=b[0] for a,b in zip(rows,rows[1:]))
samples=[(t,float(r['latitude']),float(r['longitude'])) for t,r in rows if r['latitude'] and r['longitude']]
ts=[s[0] for s in samples]
trace=[r for r in data['trace'] if r[0]>=56231.33]
ticks=[r[0] for r in trace]

def distance(a,b):
    return math.hypot((a[1]-b[1])*110800,(a[2]-b[2])*111320*math.cos(math.radians(b[1])))

# Match decoded positions. Velocity and pressure fields arrive asynchronously.
def match(start,end):
    deltas=[];n=0;errors=[]
    for p in trace:
        if not start<=p[0]<end:continue
        n+=1
        subset=[v for v in samples[bisect_left(ts,p[0]-1):bisect_left(ts,p[0]+1)] if abs(v[0]-p[0])<1]
        if not subset: continue
        v=min(subset,key=lambda v:distance(v,p))
        errors.append(distance(v,p))
        if errors[-1]<=2:deltas.append(p[0]-v[0])
    return [n,len(errors),len(deltas),round(stats.median(deltas),3),round(stats.median(errors),2)]

def stats_for(column,start,end):
    values=[float(r[column]) for t,r in rows if start<=t<end and r[column]]
    return dict(n=len(values),lo=min(values),hi=max(values)) if values else None

def interval(a,b):
    return dict(start=a,end=b,rate=stats_for('vertical_rate',a,b),pressure=stats_for('altitude',a,b))

def intermediate(start,end,delay):
    # Exclude positions close to either endpoint after aligning the clocks.
    # Duplicates and near-duplicates may remain. Do not interpret as truth.
    errors=[];spans=[]
    for p in samples:
        if not start<=p[0]<end:continue
        t=p[0]+delay
        i=bisect_left(ticks,t)
        if i==0 or i>=len(ticks):continue
        a,b=trace[i-1:i+1]
        if min(t-a[0],b[0]-t)<.20:continue
        span=b[0]-a[0]
        f=(t-a[0])/span
        predicted=[t]+[a[j]+(b[j]-a[j])*f for j in (1,2)]
        errors.append(distance(predicted,p));spans.append(span)
    if not errors:return None
    return dict(n=len(errors),shift=delay,median=round(stats.median(errors),1),
        p95=round(sorted(errors)[math.ceil(len(errors)*.95)-1],1),maximum=round(max(errors),1),
        longest=round(max(spans),2))

def coverage(start,end):
    match_stats=match(start,end)
    return dict(start=start,end=end,matches=match_stats,
        interpolated=intermediate(start,end,match_stats[3]))

last_height=next(float(r['altitude']) for t,r in reversed(rows) if r['altitude'])
repeated=[t for t,r in rows if t>=64140 and r['altitude'] and float(r['altitude'])==last_height]
report={'plateau':dict(altitude=last_height,count=len(repeated),first=round(repeated[0],3),last=round(repeated[-1],3)),
    'rows':len(rows),'positions':len(samples),'full':match(56231,64173),'final':match(64080,64173),
    'bins':[match(i,i+10) for i in range(64080,64171,10)],
    'excursions':[interval(a,b) for a,b in [(63849,63969),(63969,64029),(64029,64080)]],
    'pressure':stats_for('altitude',63849,64080),
    'last':{k:round(next(t for t,r in reversed(rows) if r[k]),3) for k in ['latitude','altitude','vertical_rate','ground_speed','track']},
    'coverage':[coverage(a,64173) for a in (56231.33,62100,63872.75,64080)]}
print(json.dumps(report,indent=1))
Path('public/data/comparison.json').write_text(json.dumps(report,separators=(',',':'),allow_nan=False))

