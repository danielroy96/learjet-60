"""Fetch only the fields needed to reconstruct a time-varying local HRRR volume."""
from fetch import get, path
from concurrent.futures import ThreadPoolExecutor

HOURS = [17, 18, 19]
LEVELS = [1000, 975, 950, 925, *range(900, 300, -50), 300, 275, 250, 225, 200, 150]
def sources(hour,lead=0,include_surface=False):
    # Hour always denotes validity. Keep forecasts in their own cache.
    url = f'https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t{hour-lead:02}z.wrfprsf{lead:02}.grib2'
    prefix=f'forecast{lead}-' if lead else ''
    idx = get(prefix+('hrrr' if hour==18 else f'hrrr{hour}'), url+'.idx')
    rows = [s.split(':') for s in idx.read_text().splitlines()]
    offsets = {tuple(line[3:5]): i for i,line in enumerate(rows)}
    def job(key, start, end):
        lo = offsets[start]
        hi = offsets[end]+1
        assert hi>lo
        return prefix+key,url,(int(rows[lo][1]),int(rows[hi][1]))
    for p in LEVELS:
        level = f'{p} mb'
        if p==1000:
            yield job(f'local{hour}h1000', ('HGT',level), ('HGT',level))
            yield job(f'local{hour}v1000', ('TMP',level), ('VGRD',level))
        else:
            key=f'wx{p}' if hour==18 else f'local{hour}p{p}'
            yield job(key, ('HGT',level), ('VGRD',level))
    if include_surface:
        yield job(f'local{hour}pressure', ('PRES','surface'), ('HGT','surface'))
    yield job(f'local{hour}10m', ('UGRD','10 m above ground'), ('VGRD','10 m above ground'))

def acquire(job):
    key,url,section=job
    p=get(*job)
    assert p.stat().st_size==section[1]-section[0], key
    print(key,p.stat().st_size,flush=True)

if __name__=='__main__':
    jobs=[job for h in HOURS for job in sources(h)]
    print('HRRR byte ranges, uncached MB',round(sum(y-x for key,url,(x,y) in jobs if not path(key).exists())/1e6),flush=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(acquire, jobs))
