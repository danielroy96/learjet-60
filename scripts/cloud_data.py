"""Rebuild the 17 and 18 UTC NOAA HRRR cloud display from pressure-level analyses.

Run scripts/cloud_data.py from project root. Existing local_air.py weather inputs
in LJ_CACHE are reused. See docs/cloud-data.md for interpretation and limits.
"""

from concurrent.futures import ThreadPoolExecutor
import hashlib
import json

import eccodes as ec
import numpy as np
from netCDF4 import Dataset
from pyproj import Geod, Proj

from fetch import get, path
from hrdata import sources
from local_air import BASE, EAST, NORTH, GROUND, LAT, LON, mapped, nodes, releases, proj, x0, y0


HOURS = (17, 18)
PRESSURES = list(range(1000, 99, -25))
ALT = np.arange(0, 16001, 250)
URL = 'https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t{}z.wrfprsf00.grib2'
SPECIES = ('CLMR', 'CIMIXR', 'RWMR', 'SNMR', 'GRLE')


def jobs(hour):
    url = URL.format(hour)
    index = get('hrrr' if hour == 18 else f'hrrr{hour}', url+'.idx')
    rows = [r.split(':') for r in index.read_text().splitlines()]
    i = {(r[3],r[4]): n for n,r in enumerate(rows)}
    cache = {name: (name, source, bounds) for name, source, bounds in sources(hour)}
    for p in PRESSURES:
        level = f'{p} mb'

        def fields(a,b):
            return int(rows[i[a,level]][1]), int(rows[i[b,level]+1][1])

        # The 1000 hPa height sits away from the other fields in these files.
        if p == 1000:
            yield cache[f'local{hour}h1000']
            key = f'local{hour}v1000'
        else:
            key = f'wx{p}' if hour == 18 else f'local{hour}p{p}'
        if key in cache and path(key).exists():
            yield cache[key]
        else:
            yield f'cloud-{hour}-thermo-{p}', url, fields('TMP' if p == 1000 else 'HGT','SPFH')
        n = i['CLMR',level]
        assert tuple(r[3] for r in rows[n:n+5]) == SPECIES
        yield f'cloud-{hour}-mix-{p}', url, fields('CLMR','GRLE')


def acquire(job):
    key, url, bounds = job
    f = get(*job)
    assert f.stat().st_size == bounds[1]-bounds[0], key
    return f


def fetch():
    inputs = [job for hour in HOURS for job in jobs(hour)] + list(forecast_jobs())
    size = sum(b-a for key, _, (a,b) in inputs if not path(key).exists())
    assert size <= 400_000_000
    print('Uncached bytes', size, flush=True)
    with ThreadPoolExecutor(4) as pool:
        files = list(pool.map(acquire, inputs))
    sha = hashlib.sha256()
    for f in files:
        if '-mix-' in f.name:
            sha.update(f.read_bytes())
    return sha.hexdigest()


FORECAST_URL = URL.format(17).replace('f00.grib2','f01.grib2')
FORECAST_P = [325,300,275,250,225,200]


def forecast_jobs():
    # A forecast initialised an hour earlier tests sensitivity to the later
    # assimilation of observations. It does not enter the rendered volume.
    idx = get('clidx1', FORECAST_URL+'.idx')
    rows = [s.split(':') for s in idx.read_text().splitlines()]
    for p in FORECAST_P:
        start = next(i for i,r in enumerate(rows) if r[3:5] == ['HGT', f'{p} mb'])
        assert tuple(r[3] for r in rows[start+9:start+14]) == SPECIES
        for key,i,j in [('thermo',start,start+5),('mix',start+9,start+14)]:
            yield f'cloud-fc-{key}-{p}', FORECAST_URL, (int(rows[i][1]), int(rows[j][1]))


MIX_DIGEST = '5db40bd99e623a6dd7acf34ea1dded3c1d104b04e46783c10b50a7ee45f7aa95'
CODES = {(3,5): 'height', (0,0): 'temperature', (1,0): 'humidity',
         (1,22): 'CLMR', (1,82): 'CIMIXR', (1,24): 'RWMR', (1,25): 'SNMR', (1,32): 'GRLE'}
FACTOR = .00025
POWER = 16
TIMES = np.array([63849., 64077., 64094.95, 64096.99, 64109., 64119., 64130.,
                  64139., 64145.39, 64150., 64160., 64172.75])


def read_hour(hour, forecast=False):
    """Native pressure levels, dry air density and g/m³ for each species."""
    levels = FORECAST_P if forecast else PRESSURES
    values = {p: {} for p in levels}
    for key, _, _ in (forecast_jobs() if forecast else jobs(hour)):
        with path(key).open('rb') as stream:
            while (msg := ec.codes_grib_new_from_file(stream)) is not None:
                try:
                    def get_field(k):
                        return ec.codes_get(msg, k)

                    # CIMIXR may be unknown to older ecCodes tables. Use the
                    # GRIB2 parameter numbers and check against NOAA's index.
                    code = (get_field('parameterCategory'), get_field('parameterNumber'))
                    if code not in CODES:
                        continue
                    assert get_field('discipline') == 0 and get_field('typeOfLevel') == 'isobaricInhPa'
                    assert get_field('dataDate') == 20261101 and get_field('dataTime') == hour*100
                    assert get_field('endStep') == int(forecast) and get_field('bitmapPresent') == 0
                    assert get_field('Nx') == 1799 and get_field('Ny') == 1059
                    v = np.asarray(ec.codes_get_elements(msg, 'values', nodes.tolist()))
                    values[get_field('level')][CODES[code]] = v
                finally:
                    ec.codes_release(msg)
    result = []
    for p in levels:
        row = values[p]
        assert set(row) == set(CODES.values())
        temp, q = row['temperature'], row['humidity']
        # Density of dry air per unit volume using specific humidity and
        # virtual temperature, neglecting the volume of the particles.
        density = (1-q)*p*100/(287.05*temp*(1+.608*q))
        ratios = np.stack([row[k] for k in SPECIES])
        assert np.isfinite(ratios).all() and ratios.min() >= -1e-10
        concentrations = np.maximum(ratios,0)*density*1000
        result.append([row['height'], temp-273.15, *concentrations])
    columns = np.asarray(result)
    assert np.isfinite(columns).all() and np.all(np.diff(columns[:,0], axis=0)>0)
    print(hour, 'UTC', '+1 forecast' if forecast else 'analysis', 'peak native g/m³', columns[:,2:].max(axis=(0,2)), flush=True)
    return columns


def regular(raw):
    """North to south. Each horizontal location has its own pressure heights."""
    profiles = np.stack([[mapped(field) for field in level] for level in raw])
    result = np.empty((len(NORTH), len(ALT), len(EAST), 6))
    for j,i in np.ndindex(len(NORTH), len(EAST)):
        h = profiles[:,0,j,i]
        assert h[-1] > ALT[-1]
        for c in range(6):
            result[-1-j,:,i,c] = np.interp(ALT, h, profiles[:,c+1,j,i])
    return result


def encode(grids):
    # Separate liquid, small ice, rain, and combined snow + graupel.
    mass = np.stack([grids[...,1], grids[...,2], grids[...,3],
                     grids[...,4]+grids[...,5]], axis=-1)
    codes = np.rint(np.log2(1+mass/FACTOR)*255/POWER)
    assert codes.min() >= 0 and codes.max() <= 255
    data = codes.astype('u1').tobytes()
    assert len(data) == 2*44*65*36*4
    return data


CREST = 64094.95


def samples(columns, positions):
    """Use the four original HRRR columns, bypassing the display texture."""
    east, north, height = positions.T
    x,y = proj(LON + east/99584, LAT + north/110798)
    gx, gy = (x-x0)/3000, (y-y0)/3000
    i, j = np.floor(gx).astype(int), np.floor(gy).astype(int)
    fx, fy = gx-i, gy-j
    indices = (i+1799*j)[:,None] + [0,1,1799,1800]
    local = nodes.searchsorted(indices)
    assert np.array_equal(nodes[local], indices)
    weights = np.c_[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy]
    data = np.sum(columns[:,:,local]*weights, axis=3)
    assert (height < data[-1,0]).all()
    return np.asarray([[np.interp(z, data[:,0,k], profile) for profile in data[:,1:,k].T]
                       for k,z in enumerate(height)])


def summarize(row):
    temp, water, ice, rain, snow, graupel = row
    vals = (water, ice, rain, snow, graupel, water+rain, ice+snow+graupel)
    names = ('cloudWater','cloudIce','rain','snow','graupel','liquid','frozen')
    return dict(tempC=round(float(temp),2), **{key: round(float(x),6) for key,x in zip(names,vals)})


def diagnostics(raw, forecast):
    pos = releases(TIMES)[:,1:4].copy()
    pos[:,2] += GROUND
    by_hour = np.stack([samples(c, pos) for c in raw])
    alpha = (TIMES[:,None]-HOURS[0]*3600)/3600
    linear = (1-alpha)*by_hour[0] + alpha*by_hour[1]
    rows = [dict(t=float(t),heightM=round(z),**summarize(v)) for t,z,v in zip(TIMES,pos[:,2],linear)]
    i = int(np.where(TIMES == CREST)[0][0])
    # Two analyses sampled over three local offsets on each axis.
    offsets = np.array(np.meshgrid([-3000,0,3000], [-3000,0,3000], [-250,0,250])).reshape(3,-1).T
    around = np.vstack([samples(c, pos[i]+offsets) for c in raw])
    frozen = around[:,[2,4,5]].sum(axis=1)
    liquid = around[:,[1,3]].sum(axis=1)
    check = dict(count=len(around), frozenMin=round(float(frozen.min()),6),
                 frozenMax=round(float(frozen.max()),6), liquidMax=round(float(liquid.max()),6),
                 tempMinC=round(float(around[:,0].min()),2), tempMaxC=round(float(around[:,0].max()),2))
    crest = dict(**rows[i], analysis17=summarize(by_hour[0,i]), analysis18=summarize(by_hour[1,i]),
                 forecast18=summarize(samples(forecast,pos[[i]])[0]), forecastUrl=FORECAST_URL,
                 neighborhood=check)
    return rows, crest


GOES = 'https://noaa-goes19.s3.amazonaws.com/'
TOP_KEYS = ['ABI-L2-ACHAC/2026/305/17/OR_ABI-L2-ACHAC-M6_G19_s20263051741176_e20263051743549_c20263051745368.nc',
            'ABI-L2-ACHAC/2026/305/17/OR_ABI-L2-ACHAC-M6_G19_s20263051746176_e20263051748549_c20263051750361.nc']
PHASE_KEYS = ['ABI-L2-ACTPC/2026/305/17/OR_ABI-L2-ACTPC-M6_G19_s20263051741176_e20263051743549_c20263051744385.nc',
              'ABI-L2-ACTPC/2026/305/17/OR_ABI-L2-ACTPC-M6_G19_s20263051746176_e20263051748549_c20263051749364.nc']
GEOD = Geod(ellps='WGS84')


def viewing_angles(g, lon, lat, height):
    """Nominal ABI fixed grid angles to an elevated point at the crest."""
    a,b = g.semi_major_axis, g.semi_minor_axis
    e2 = 1-(b/a)**2
    phi, dlon = np.deg2rad([lat, lon-g.longitude_of_projection_origin])
    n = a/np.sqrt(1-e2*np.sin(phi)**2)
    x = (n+height)*np.cos(phi)*np.cos(dlon)
    y = (n+height)*np.cos(phi)*np.sin(dlon)
    z = (n*(1-e2)+height)*np.sin(phi)
    r = g.perspective_point_height+a-x
    return np.arcsin(y/np.sqrt(r*r+y*y+z*z)), np.arctan2(z,r)


def disk(f, name, lon, lat, height):
    g = f['goes_imager_projection']
    h = g.perspective_point_height
    p = Proj(proj='geos',h=h,lon_0=g.longitude_of_projection_origin,sweep='x',
             a=g.semi_major_axis,b=g.semi_minor_axis)
    x,y = viewing_angles(g, lon, lat, height)
    centre = p(x*h,y*h,inverse=True)
    shift = GEOD.inv(lon,lat,*centre)[2]
    if height == 0:
        assert shift < 1.
    # Select centres projected to the ellipsoid within 15 km. Each product
    # keeps its own native spacing. No interpolation of classifications.
    ix = np.argmin(abs(f['x'][:]-x))
    iy = np.argmin(abs(f['y'][:]-y))
    col, row = slice(ix-10,ix+11), slice(iy-10,iy+11)
    xx, yy = np.meshgrid(np.asarray(f['x'][col],float), np.asarray(f['y'][row],float))
    gx, gy = p(xx*h,yy*h,inverse=True)
    dist = GEOD.inv(np.full_like(gx,centre[0]),np.full_like(gy,centre[1]),gx,gy)[2]
    chosen = dist <= 15000
    values = f[name][row,col]
    good = chosen & (f['DQF'][row,col].filled(255)==0) & ~np.ma.getmaskarray(values)
    return np.asarray(values[good]), int(chosen.sum()), round(shift)


def satellite():
    row = releases(np.array([CREST]))[0]
    lon, lat = LON+row[1]/99584, LAT+row[2]/110798
    def seconds(s):
        assert s.startswith('2026-11-01T')
        return 3600*int(s[11:13])+60*int(s[14:16])+float(s[17:-1])
    results = []
    for top_key, phase_key in zip(TOP_KEYS, PHASE_KEYS):
        a, b = [get(key.split('/')[-1], GOES+key) for key in (top_key, phase_key)]
        with Dataset(a) as top, Dataset(b) as phase:
            assert top.time_coverage_start == phase.time_coverage_start
            assert top.time_coverage_end == phase.time_coverage_end
            assert phase['Phase'].flag_meanings.split()[4] == 'ice'
            assert top['HT'].units == 'm'
            def stats(z):
                ht, nh, shift = disk(top,'HT',lon,lat,z)
                labels, n, _ = disk(phase,'Phase',lon,lat,z)
                return dict(assumedM=z, shiftM=shift, icePixels=int((labels==4).sum()),
                            goodPixels=len(labels), totalPixels=n, topCount=len(ht), topTotal=nh,
                            topMinM=round(float(ht.min())), topMedianM=round(float(np.median(ht))),
                            topMaxM=round(float(ht.max())))
            results.append(dict(start=seconds(top.time_coverage_start), end=seconds(top.time_coverage_end),
                                topUrl=GOES+top_key, phaseUrl=GOES+phase_key,
                                lat=lat, lon=lon, radiusKm=15, **stats(0),
                                parallax=[stats(h) for h in (12000,14000,16000)]))
    return results


def build():
    digest = fetch()
    if digest != MIX_DIGEST:
        raise ValueError('Cloud mixing ratios differ from the archived fields')
    raw = [read_hour(h) for h in HOURS]
    forecast = read_hour(17, forecast=True)
    track, crest = diagnostics(raw,forecast)
    data = encode(np.stack([regular(c) for c in raw]))
    frames = [dict(t=h*3600, offset=i*len(data)//len(HOURS), url=URL.format(h),
                   index=URL.format(h)+'.idx') for i,h in enumerate(HOURS)]
    meta = dict(date='2026-11-01', file='cloud.bin', frames=frames, shape=[44,65,36],
                minKm=[-90,0,-57], stepKm=[3,.25,3], axes=['east','height MSL','south'],
                origin=[LAT,LON], pressureHpa=PRESSURES,
                encoding=dict(type='uint8 RGBA, x fastest then y then z', units='g/m³',
                              channels=['cloudWater','cloudIce','rain','snow + graupel'],
                              factor=FACTOR, power=POWER, formula='factor * (2^(power * byte/255) - 1)'),
                track=track, crest=crest, satellite=satellite(), mixSha256=MIX_DIGEST,
                sha256=hashlib.sha256(data).hexdigest())
    text = json.dumps(meta,separators=(',',':'),allow_nan=False)+'\n'
    assert len(text) + len(data) < 1_000_000
    (BASE/'cloud.bin').write_bytes(data)
    (BASE/'cloud.json').write_text(text)
    print('Volume', len(data), 'bytes', meta['sha256'])
    print('Crest', crest)


if __name__ == '__main__':
    build()
