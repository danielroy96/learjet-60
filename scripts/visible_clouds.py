"""Reproject NOAA GOES-19 ABI Band 2 observations onto the Weather grid.

Run from the project root. The four scientific NetCDF inputs stay in LJ_CACHE.
One grey value per output sample, with transparent pixels for unusable data.
"""
from datetime import datetime
from hashlib import sha256
import json
from pathlib import Path
import subprocess

from netCDF4 import Dataset
import numpy as np
from PIL import Image
from pyproj import Geod, Proj

from fetch import path

BASE = 'https://noaa-goes19.s3.amazonaws.com/ABI-L2-CMIPC/2026/305/17/'
SOURCES = (
    ('1736176', '1738549', '1738593', 'cb7ca6ad2132fda0c0e39b9363dd5e0c2c793e7cb5858c22ac952b57a67d06e9'),
    ('1741176', '1743549', '1743595', 'c702dc38b3b9e011e1ab339db3697b7caaca9920d9cb4567d16b70a50285a90f'),
    ('1746176', '1748549', '1748593', '874322c68ec7eed66dd1d83d0a9a8876ae3c6edcbf1713d4a27d9ddc472dc345'),
    ('1751176', '1753550', '1753592', '167542d8ee051263c4dd56bf05ae74baac59d302429fbf0bd438437619bb0f75'),
)
PUBLIC = Path('public')
WIDTH, HEIGHT = 640, 512
W, S, E, N = -81.35, 26.06, -79.82, 27.16
HEIGHTS = (0, 11400, 12000, 14000, 14700, 16000)
CURVE = dict(reflectance=[0, .45, .82, 1.30], gray=[0, 26, 238, 255])
GEOD = Geod(ellps='WGS84')


def acquire(name, expected):
    # A native 0.5 km file exceeds the shared small-file downloader's size limit.
    target = path(name)
    if not target.exists():
        raw = subprocess.check_output(['curl', '-fsSL', '--retry', '2', '--max-filesize',
                                       '68000000', BASE + name])
        assert sha256(raw).hexdigest() == expected
        target.write_bytes(raw)
    assert sha256(target.read_bytes()).hexdigest() == expected
    return target


def seconds(stamp, code):
    assert stamp.startswith('2026-11-01T') and stamp.endswith('Z')
    assert stamp[11:-1].replace(':', '').replace('.', '') == code
    return int(code[:2]) * 3600 + int(code[2:4]) * 60 + int(code[4:]) / 10


def geometry(f):
    g = f['goes_imager_projection']
    assert g.grid_mapping_name == 'geostationary' and g.latitude_of_projection_origin == 0
    assert g.sweep_angle_axis == 'x'
    projection = dict(a=float(g.semi_major_axis), b=float(g.semi_minor_axis),
                      h=float(g.perspective_point_height), lon0=float(g.longitude_of_projection_origin),
                      nominalLon=round(float(f['nominal_satellite_subpoint_lon'][()]), 2), sweep='x')
    assert f['CMI'].shape == f['DQF'].shape == (6000, 10000)
    for k in ('x', 'y'):
        v = f[k]
        v.set_auto_maskandscale(False)
        assert v.units == 'rad' and np.array_equal(v[:], np.arange(v.size))
    native = dict(width=f['x'].size, height=f['y'].size,
                  x0=float(f['x'].add_offset), y0=float(f['y'].add_offset),
                  dx=float(f['x'].scale_factor), dy=float(f['y'].scale_factor))
    return projection, native


def geos(p, origin):
    return Proj(proj='geos', a=p['a'], b=p['b'], h=p['h'], sweep=p['sweep'], lon_0=origin)


def apparent(p, origin, lon, lat, height):
    """Apparent ellipsoid coordinates of a point elevated above a fixed lon/lat."""
    a, b, h = p['a'], p['b'], p['h']
    e2 = 1 - (b / a)**2
    phi, delta = np.deg2rad([lat, lon - origin])
    r = a / np.sqrt(1 - e2 * np.sin(phi)**2)
    x = (r + height) * np.cos(phi) * np.cos(delta)
    y = (r + height) * np.cos(phi) * np.sin(delta)
    z = (r * (1 - e2) + height) * np.sin(phi)
    d = a + h - x
    scan_x = np.arcsin(y / np.sqrt(d*d + y*y + z*z))
    scan_y = np.arctan2(z, d)
    return geos(p, origin)(h * scan_x, h * scan_y, inverse=True)


def mapping(projection, native):
    track = json.loads((PUBLIC / 'data/a9ab17.json').read_text())['trace']
    peak = max((r for r in track if r[0] >= track[-1][0] - 300), key=lambda r: r[10])
    t, lat, lon = peak[:3]
    assert t == 64094.95 and peak[10] == 37325
    pr = geos(projection, projection['lon0'])
    h = projection['h']

    def nearest(lng, phi):
        x, y = pr(lng, phi)
        col = np.rint((x/h - native['x0']) / native['dx']).astype(int)
        row = np.rint((y/h - native['y0']) / native['dy']).astype(int)
        return col, row

    def centre(i, j):
        return pr((native['x0'] + i*native['dx']) * h,
                  (native['y0'] + j*native['dy']) * h, inverse=True)

    col, row = nearest(*np.meshgrid(np.linspace(W, E, WIDTH), np.linspace(N, S, HEIGHT)))
    assert 0 <= col.min() <= col.max() < native['width']
    assert 0 <= row.min() <= row.max() < native['height']
    # One index per distinct original ABI pixel, counting duplicates only for display.
    _, unique = np.unique(row * native['width'] + col, return_index=True)
    positions = []
    for z in HEIGHTS:
        lng, phi = apparent(projection, projection['lon0'], lon, lat, z)
        alt = apparent(projection, projection['nominalLon'], lon, lat, z)
        offset = GEOD.inv(lon, lat, lng, phi)[2]
        if not z:
            assert offset < .01
        x, y = (lng-W)/(E-W)*(WIDTH-1), (N-phi)/(N-S)*(HEIGHT-1)
        i, j = nearest(lng, phi)
        k = round(y), round(x)
        positions.append(dict(assumedM=z, lon=round(lng, 9), lat=round(phi, 9), x=round(x, 6),
                              y=round(y, 6), nativeCol=int(i), nativeRow=int(j),
                              displayNativeCol=int(col[k]), displayNativeRow=int(row[k]),
                              shiftM=round(offset, 2), slotSensitivityM=round(GEOD.inv(lng, phi, *alt)[2], 2)))
    i, j = nearest(lon, lat)
    pitch = [round(GEOD.inv(*centre(i, j), *centre(i+di, j+dj))[2], 2)
             for di, dj in [(1, 0), (0, 1)]]
    grid = dict(native=dict(**native, count=len(unique), crestSpacingM=pitch),
                crest=dict(t=t, lat=lat, lon=lon, positions=positions))
    # Count native cell centres once each. Verify every cell within the largest
    # circle appears in the display, independently of repeated raster samples.
    ii, jj = np.meshgrid(np.arange(col.min(), col.max()+1), np.arange(row.min(), row.max()+1))
    lng, phi = centre(ii, jj)
    circles = []
    for p in positions:
        dist = GEOD.inv(lng, phi, np.full_like(lng, p['lon']), np.full_like(phi, p['lat']))[2]
        assert min(dist[[0, -1], :].min(), dist[:, [0, -1]].min()) > 15000
        matched = dist[row.ravel()[unique]-row.min(), col.ravel()[unique]-col.min()]
        for radius in (5, 10, 15):
            selected = unique[matched <= radius * 1000]
            assert len(selected) == np.count_nonzero(dist <= radius * 1000)
            circles.append((p['assumedM'], radius, selected))
    return grid, col, row, unique, circles


def render(f, col, row, unique, circles, positions, src):
    cmi, dqf = f['CMI'], f['DQF']
    assert cmi.units == '1' and cmi.long_name.endswith('reflectance factor')
    assert cmi.valid_range.tolist() == [0, 4095] and cmi.sensor_band_bit_depth == 12
    assert dqf.flag_values.tolist() == list(range(5)) and dqf.flag_meanings.split()[0] == 'good_pixel_qf'
    box = np.s_[row.min():row.max()+1, col.min():col.max()+1]
    indices = (row-row.min(), col-col.min())
    flags = dqf[box].filled(255)
    quality = flags[indices]
    assert quality.max() <= 4
    valid = quality == 0
    cmi.set_auto_maskandscale(False)
    raw = cmi[box]
    assert np.all((raw[flags == 0] >= 0) & (raw[flags == 0] <= 4095))
    source = raw.astype(float) * float(cmi.scale_factor) + float(cmi.add_offset)
    reflectance = source[indices]
    # Fixed, monotone display curve for this entire sequence. Keep invalid cells transparent.
    pixels = np.zeros((HEIGHT, WIDTH, 2), dtype=np.uint8)
    pixels[valid, 0] = np.rint(np.interp(reflectance[valid], CURVE['reflectance'], CURVE['gray']))
    pixels[valid, 1] = 255
    samples, displayed = [], []
    for p in positions:
        k = round(p['y']), round(p['x'])
        # The display cell nearest the projected point can straddle a native
        # cell boundary, as it does in the 12 km example.
        u = p['nativeRow'] - row.min(), p['nativeCol'] - col.min()
        assert valid[k] and flags[u] == 0
        samples.append(round(source[u], 7))
        displayed.append(round(reflectance[k], 7))
    areas = []
    for height, radius, ids in circles:
        rf = reflectance.ravel()[ids[valid.ravel()[ids]]]
        lo, median, hi = np.percentile(rf, [10, 50, 90])
        areas.append(dict(assumedM=height, radiusKm=radius, count=len(ids), good=len(rf),
                          p10=round(lo, 5), median=round(median, 5), p90=round(hi, 5),
                          spread=round(hi-lo, 5)))
    Image.fromarray(pixels).save(PUBLIC / src, compress_level=9)
    counts = np.bincount(quality.ravel()[unique], minlength=5).tolist()
    return dict(src=src, goodNative=counts[0], nativeFlags=counts, maskedPixels=int((~valid).sum()),
                crestReflectance=samples, displayReflectance=displayed, areas=areas,
                pixelSha256=sha256(pixels.tobytes()).hexdigest())


def main():
    folder = PUBLIC / 'visible'
    folder.mkdir(exist_ok=True)
    frames = []
    day0 = (datetime(2026, 11, 1) - datetime(2000, 1, 1, 12)).total_seconds()
    for first, last, made, sha in SOURCES:
        name = (f'OR_ABI-L2-CMIPC-M6C02_G19_s2026305{first}_e2026305{last}_c2026305{made}.nc')
        with Dataset(acquire(name, sha)) as f:
            assert f.dataset_name == name and f.platform_ID == 'G19' and f.scene_id == 'CONUS'
            assert f['band_id'][:].item() == 2 and f['band_wavelength'].units == 'um'
            assert abs(f['band_wavelength'][:].item() - .64) < 1e-6
            start, end = seconds(f.time_coverage_start, first), seconds(f.time_coverage_end, last)
            created = seconds(f.date_created, made)
            assert start < end <= created and f['t'].units == 'seconds since 2000-01-01 12:00:00'
            bounds = f['time_bounds'][:] - day0
            assert np.max(abs(bounds - [start, end])) < .1
            assert abs(f['t'][()] - day0 - bounds.mean()) < .001
            if not frames:
                projection, native = geometry(f)
                grid, col, row, unique, circles = mapping(projection, native)
                flags = f['DQF'].flag_meanings.split()
            else:
                assert geometry(f) == (projection, native) and flags == f['DQF'].flag_meanings.split()
            frame = render(f, col, row, unique, circles, grid['crest']['positions'],
                           'visible/' + first[:4] + '.png')
            frames.append(dict(start=start, end=end, created=created, url=BASE + name, sha256=sha, **frame))
            print(frame['src'], frame['goodNative'], frame['maskedPixels'], flush=True)
    manifest = dict(date='2026-11-01', satellite='GOES-19', product='ABI-L2-CMIPC', band=2,
                    wavelengthUm=.64, width=WIDTH, height=HEIGHT, bbox=[W, S, E, N],
                    projection=projection, **grid, qualityFlags=flags, display=CURVE, frames=frames)
    (PUBLIC / 'data/visible-clouds.json').write_text(
        json.dumps(manifest, separators=(',', ':'), allow_nan=False) + '\n')


if __name__ == '__main__':
    main()
