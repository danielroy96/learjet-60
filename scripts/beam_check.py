"""Compare two independent NOAA weather-radar views of the N722BD route.

Run from the repository root. Raw volumes use the same LJ_CACHE as fetch.py.
Only precipitation reflectivity is sampled. This is not aircraft surveillance.
"""
from collections import Counter
from datetime import date
import hashlib
import json
from pathlib import Path

import numpy as np
from metpy.io import Level2File
from pyproj import Geod
from scipy.spatial import cKDTree

from fetch import get

DATA = Path('public/data')
S3 = 'https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01'
VOLUMES = {
    'KAMX': ['173507', '174032', '174548', '175104'],
    'KMLB': ['173454', '174131', '174835', '175513'],
}
REUSE = {'173507': 'early', '174032': 'prior', '174548': 'radar'}
EVENTS = {'earlier': 64077., 'crest': 64094.95, 'descent': 64096.99, 'maximumRate': 64145.39}
T0, END = 63600, 64172.75
TIMES = np.r_[np.arange(T0, int(END)+1), END, list(EVENTS.values())]
ROWS = len(TIMES)-len(EVENTS)
COLUMNS = ['centerFt','lowFt','highFt','dbz','rayUtc','tiltDeg','rangeKm',
           'minDbz','maxDbz','volumeIndex','coverage']
RADIUS = 6371. * 4 / 3
BEAM = .95
LOCAL_KM = 3.
GEOID_FT = 93.
DAY = (date(2026, 11, 1) - date(1970, 1, 1)).days + 1


class WeatherVolume(Level2File):
    # MetPy normally maps both codes 0 and 1 to NaN. Retain their distinction
    # for quality reporting, with neither interpreted as a dBZ measurement.
    RANGE_FOLD = -np.inf


def flag(value):
    if np.isneginf(value):
        return 'folded'
    return 'valid' if np.isfinite(value) else 'missing'


def route():
    track = json.loads((DATA/'a9ab17.json').read_text())['trace']
    records = np.array([[p[0], p[1], p[2], p[10]] for p in track if p[0] >= T0-60], dtype=float)
    t = records[:, 0]
    assert np.isfinite(records).all() and np.all(np.diff(t)>0) and t[0] < T0 and t[-1] == END
    final_five = records[t >= END-300]
    assert final_five[final_five[:, 3].argmax(), 0] == EVENTS['crest']
    lat, lon, geo = [np.interp(TIMES, t, col) for col in records[:, 1:].T]
    return lat, lon, geo + GEOID_FT


def project(ground, degrees, antenna_m, radius=RADIUS):
    """Beam height at target ground range and slant range to that point."""
    elev = np.deg2rad(degrees)
    arc = ground/radius
    slant = radius*np.sin(arc)/np.cos(elev+arc)
    h = (radius*np.cos(elev)/np.cos(elev+arc)-radius)*1000+antenna_m
    return h/.3048, slant


def gate_distance(slant, elev_deg, az_error, target_km):
    """Horizontal separation of a gate centre from the target in radar coordinates."""
    elev = np.deg2rad(elev_deg)
    ground = RADIUS*np.arctan2(slant*np.cos(elev), RADIUS+slant*np.sin(elev))
    return np.hypot(ground*np.cos(np.deg2rad(az_error))-target_km,
                    ground*np.sin(np.deg2rad(az_error)))


def finite(value, digits=1):
    return round(float(value), digits) if np.isfinite(value) else None


def neighborhood(z, meta, i, gate, elev, error, ground):
    """Same-sweep reflectivity at gate centres within 3 km in plan."""
    # Bound the search from the closest track position. Add an extra ray
    # and two gates per end for rounding.
    step = 360/len(z)
    side = int(np.ceil(np.rad2deg(np.arcsin(LOCAL_KM/ground.min()))/step))+1
    width = int(np.ceil(LOCAL_KM/meta.gate_width))+2
    rays = (i[:, None]+np.arange(-side, side+1)) % len(z)
    gates = gate[:, None, None]+np.arange(-width, width+1)
    slant = meta.first_gate+meta.gate_width*gates
    offset = gate_distance(slant, elev[rays, None], error[np.arange(len(i))[:, None],rays,None],
                           ground[:, None, None])
    near = (offset <= LOCAL_KM) & (gates>=0) & (gates<meta.num_gates)
    samples = z[rays[:,:,None], gates.clip(0,meta.num_gates-1)]
    valid = near & np.isfinite(samples)
    lo = np.min(samples, axis=(1,2), where=valid, initial=np.inf)
    hi = np.max(samples, axis=(1,2), where=valid, initial=-np.inf)
    return lo, hi, np.sum(valid, axis=(1,2)), np.sum(near, axis=(1,2))


def sweep_rows(rays, cut, number, volume, site, candidates):
    """Read the nearest radial and range gate for each route position."""
    if cut.waveform == 'Contig. Doppler with Ambiguity Res.':
        # Second half of a low split cut. Use its primary surveillance scan.
        return
    az = np.array([r.header.az_angle for r in rays])
    assert all(r.header.date == DAY and r.header.spot_blanking is None for r in rays)
    assert len(az) in (360,720) and len(az)*rays[0].header.az_spacing==360
    meta = rays[0].moments[b'REF'][0]
    assert (meta.gate_width,meta.first_gate,meta.data_size,meta.scale,meta.offset)==(.25,2.125,8,2.,66.)
    for r in rays:
        other = r.moments[b'REF'][0]
        assert (meta.gate_width, meta.first_gate, meta.num_gates) == (
            other.gate_width, other.first_gate, other.num_gates)
    elev = np.array([r.header.el_angle for r in rays])
    ground, bearing, altitude = site
    error = (az[None,:]-bearing[:,None]+180)%360-180
    i = cKDTree(az[:,None],boxsize=360).query(bearing[:,None])[1]
    center, slant = project(ground, elev[i], altitude)
    low, _ = project(ground, elev[i]-BEAM/2, altitude)
    high, _ = project(ground, elev[i]+BEAM/2, altitude)
    gate = np.rint((slant-meta.first_gate)/meta.gate_width).astype(int)
    in_range = (gate>=0)&(gate<meta.num_gates)
    if not np.any(in_range):
        return
    z = np.stack([r.moments[b'REF'][1] for r in rays])
    lo, hi, support, total = neighborhood(z,meta,i,gate,elev,error,ground)
    residual = error[np.arange(len(TIMES)),i]
    assert np.all(np.abs(residual) <= .65*rays[0].header.az_spacing)
    gate_center = meta.first_gate+gate*meta.gate_width
    offset = gate_distance(gate_center, elev[i], residual, ground)
    for j in np.where(in_range)[0]:
        ray, k = rays[i[j]], gate[j]
        rho = ray.moments.get(b'RHO')
        rho_value, rho_flag = None, 'unavailable'
        if rho and rho[0].first_gate == meta.first_gate and rho[0].gate_width == meta.gate_width:
            if k < rho[0].num_gates:
                rho_value = finite(rho[1][k],3)
                rho_flag = flag(rho[1][k])
        # Keep a local transect in the event diagnostics. Adjacent rays are
        # compared at the same slant gate. Four gates span one kilometre.
        adjacent = None
        if j>=ROWS:
            adjacent = [finite(z[row%len(z),col]) if 0<=col<meta.num_gates else None
                        for row,col in [(i[j]-1,k),(i[j]+1,k),(i[j],k-4),(i[j],k+4)]]
        candidates[j].append(dict(
            center=center[j], low=low[j], high=high[j], volume=volume, sweep=number,
            nominal=cut.el_angle, tilt=ray.header.el_angle, ground=ground[j],
            dbz=finite(z[i[j],k]), rayUtc=ray.header.time_ms/1000,
            minDbz=finite(lo[j]), maxDbz=finite(hi[j]), valid=int(support[j]), total=int(total[j]),
            gate=int(k), radial=int(i[j]), rayAz=ray.header.az_angle, azError=residual[j],
            offset=offset[j], slant=gate_center[j], rho=rho_value, rhoFlag=rho_flag,
            status=flag(z[i[j],k]), neighbors=adjacent,
            unambiguous=ray.radial_consts.unamb_range, waveform=cut.waveform))


def choices(profiles, altitude):
    """Prefer real vertical overlap. If none, keep the nearest nominal tilt as context."""
    if not profiles:
        return [], 'unavailable'
    eligible = [p for p in profiles if p['low']<=altitude<=p['high']]
    if eligible:
        return eligible, 'inside'
    status = ('below' if altitude < min(p['low'] for p in profiles) else
              'above' if altitude > max(p['high'] for p in profiles) else 'gap')
    closest = min(profiles,key=lambda p:abs(p['center']-altitude))
    return [p for p in profiles if p['nominal']==closest['nominal']], status


def encode(p, status):
    if p is None:
        return [None]*10+['unavailable']
    return [round(p['center']),round(p['low']),round(p['high']),p['dbz'],p['rayUtc'],
            finite(p['tilt'],3),finite(p['ground'],2),p['minDbz'],p['maxDbz'],p['volume'],status]


def diagnostic(p, status, t, antenna, altitude):
    if not p:
        return None
    out = dict(zip(COLUMNS,encode(p,status)))
    # Angular distance between the selected radial axis and the flight
    # position. A vertical interval alone ignores azimuth binning.
    arc = p['ground']/RADIUS
    r = RADIUS+(altitude*.3048-antenna)/1000
    target = np.arctan2(r*np.cos(arc)-RADIUS, r*np.sin(arc))
    axis = np.deg2rad(p['tilt'])
    cosine = (np.sin(axis)*np.sin(target)+np.cos(axis)*np.cos(target)*np.cos(np.deg2rad(p['azError'])))
    separation = np.rad2deg(np.arccos(np.clip(cosine,-1,1)))
    out.update(dtSeconds=round(p['rayUtc']-float(t),3),sweepIndex=p['sweep'],radialIndex=p['radial'],
               gateIndex=p['gate'],gateSlantKm=finite(p['slant'],3),rayAzDeg=finite(p['rayAz'],4),
               azErrorDeg=finite(p['azError'],4),horizontalOffsetKm=finite(p['offset'],3),
               unambiguousRangeKm=p['unambiguous'],waveform=p['waveform'],rhoHV=p['rho'],
               validLocal=p['valid'],totalLocal=p['total'], angularOffsetDeg=finite(separation,4),
               refStatus=p['status'],rhoStatus=p['rhoFlag'],neighborDbz=p['neighbors'],
               refractionTestFt=[round(project(p['ground'],p['tilt'],antenna,6371*k)[0])
                                 for k in [1.2,1.5]])
    return out


def process(station, lat, lon, heights, events):
    candidates = [[] for _ in TIMES]
    volumes = []
    site = None
    for index, stamp in enumerate(VOLUMES[station]):
        identifier = f'{station}20261101_{stamp}_V06'
        url = f'{S3}/{station}/{identifier}'
        alias = REUSE.get(stamp) if station=='KAMX' else None
        path = get(alias or f'{station}-{stamp}', url)
        print(identifier, flush=True)
        f = WeatherVolume(path)
        assert f.vol_hdr.stid.decode()==station and f.vol_hdr.date==DAY
        v = f.sweeps[0][0].vol_consts
        coord = (v.lat,v.lon,v.site_amsl+v.feedhorn_agl)
        if site is None:
            site = coord
            az, _, r = Geod(ellps='WGS84').inv(np.full_like(lon,v.lon),np.full_like(lat,v.lat),lon,lat)
            metrics = (r/1000,az%360,site[2])
        assert coord==site and len(f.sweeps)==len(f.vcp_info.els)
        volumes.append(dict(id=identifier, url=url, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                            start=f.sweeps[0][0].header.time_ms/1000,end=f.sweeps[-1][-1].header.time_ms/1000,
                            vcp=v.vcp, sweeps=len(f.sweeps)))
        for number,(rays,cut) in enumerate(zip(f.sweeps,f.vcp_info.els)):
            sweep_rows(rays,cut,number,index,metrics,candidates)
        del f
    rows = []
    chosen = []
    for j,(t,h,beams) in enumerate(zip(TIMES,heights,candidates)):
        eligible, status = choices(beams,h)
        ordered = sorted(eligible,key=lambda p:(abs(p['rayUtc']-t),abs(p['center']-h)))
        best = ordered[0] if ordered else None
        if j<ROWS:
            rows.append(encode(best,status))
            chosen.append(best)
        else:
            name = list(EVENTS)[j-ROWS]
            before = next((p for p in ordered if p['rayUtc']<=t),None)
            after = next((p for p in ordered if p['rayUtc']>=t),None)
            event = events[name]
            event[station] = dict(
                selected=diagnostic(best,status,t,site[2],h),
                before=diagnostic(before,status,t,site[2],h),after=diagnostic(after,status,t,site[2],h),
                profile=[encode(p,choices([p],h)[1]) for p in beams if best and p['volume']==best['volume']])
    if station=='KAMX':
        cross_check(candidates)
    counts = Counter(row[-1] for row in rows)
    missing = sum(row[3] is None for row in rows)
    assert len(rows)==574 and all(p is not None for p in chosen)
    print(station,counts,'missing central gates',missing,flush=True)
    return dict(lat=site[0],lon=site[1],antennaM=site[2],volumes=volumes,rows=rows,
                coverageCounts=dict(counts),missingDbz=missing,
                refStatusCounts=dict(Counter(p['status'] for p in chosen)),
                rhoStatusCounts=dict(Counter(p['rhoFlag'] for p in chosen)))


def cross_check(candidates):
    # Check the original published section, including the 20-second difference
    # between index 477 (17:47:57) and index 497 (17:48:17).
    section = json.loads((DATA/'section.json').read_text())
    for j,column in enumerate(section):
        main = [p for p in candidates[j] if p['volume']==2 and p['sweep'] in (0,2,4,6,7,8,11,12)]
        assert len(main)==8
        for p,(h,z,t) in zip(main,column):
            expected = -100 if p['dbz'] is None else round(p['dbz']*2)
            assert (round(p['center']),expected,round(p['rayUtc']*10))==(h,z,t), (j,p,h,z,t)
    assert section[477][7]==[39187,51,641690] and section[497][7]==[39189,57,641691]


def main():
    lat, lon, heights = route()
    events = {key:dict(t=t,lat=finite(lat[j],6),lon=finite(lon[j],6),altitudeFt=round(heights[j]))
              for j,(key,t) in enumerate(EVENTS.items(),start=ROWS)}
    result = dict(t0=T0,step=1,end=END,columns=COLUMNS,beamDeg=BEAM,
                  neighborhoodKm=LOCAL_KM,geoidFt=GEOID_FT,events=events)
    for station in VOLUMES:
        result[station] = process(station,lat,lon,heights,events)
    (DATA/'beam-check.json').write_text(json.dumps(result,separators=(',',':'),allow_nan=False)+'\n')


if __name__=='__main__':
    main()
