"""Register Figure 4 to the archived NAIP layers. Run from the repository root.

Usage: python scripts/check_recovery.py /path/to/recov-000.jpg
Extract the original JPEG with pdfimages -f 6 -l 6 -j report.pdf recov.
Historical scale-bar and polygon readings stay fixed here for comparison.
"""
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from PIL import Image
from pyproj import Geod
from scipy import ndimage as nd, signal
from scipy.optimize import minimize

FIGURE = '0b178e6ef7b13fbc0b334e4b13685ae06a071d6c3fb3f28f8654838e4913a243'
REPORT = 'https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6'
LAT, LON = 26.632833, -80.113077
GEOD = Geod(ellps='WGS84')
R = 6378137 * np.cos(np.deg2rad(LAT))
MILE = 1609.344
MAPS = Path('public/maps')
BOUNDS = json.loads((MAPS/'bounds.json').read_text())
# USGS exportImage f=json responses, EPSG:3857. Verify the cached layer bounds.
EXTENTS = {
    'area': (-8941740.985426, 3064499.921542, -8906112.973460, 3100127.933508),
    'local': (-8919251.560829, 3076692.456801, -8917247.809995, 3078696.207636),
}
# First entry of each array is the original estimate of the impact dot.
GROUPS = np.array([[847,924],[546,275],[332,352],[558,556],[631,581],[998,737],
                   [688,864],[691,870],[825,894]], float)
FIELD = np.array([[973,1266],[509,1260],[515,1237],[554,1210],[645,1173],[741,1141],
                  [823,1103],[900,1089],[932,1099],[978,1151],[1008,1315],[1000,1336],
                  [958,1365],[900,1387],[835,1376],[674,1341],[631,1322],[540,1294],
                  [516,1281]], float)


def merc(lat):
    return np.arcsinh(np.tan(np.deg2rad(lat)))


def lat_lon(m):
    """Inverse of a local east/south Web Mercator frame scaled at LAT."""
    return np.c_[np.rad2deg(np.arctan(np.sinh(merc(LAT)-m[:,1]/R))), LON+np.rad2deg(m[:,0]/R)]


def offsets(m):
    """Dashboard coordinates in metres east and north of the reported site."""
    lat, lon = lat_lon(m).T
    return np.c_[(lon-LON)*99584, (lat-LAT)*110798]


def band(image):
    return nd.gaussian_filter(image, 1.) - nd.gaussian_filter(image, 6.)


def reference(key, window, dot, scale):
    """The one-mile/600-foot conversions only seed a local search."""
    ref = np.asarray(Image.open(MAPS/(key+'.webp')).convert('L'), dtype='f')
    w, s, e, n = BOUNDS[key]
    world = 6378137*np.array([np.deg2rad(w), merc(s), np.deg2rad(e), merc(n)])
    assert np.max(abs(world-EXTENTS[key])) < .001
    pixel = np.deg2rad(e-w)*R/ref.shape[1]
    centre = np.array([(LON-w)/(e-w)*ref.shape[1]-.5, (merc(n)-merc(LAT))/(merc(n)-merc(s))*ref.shape[0]-.5])
    left, top, right, bottom = window
    yy, xx = np.mgrid[top:bottom, left:right]
    points = centre + (np.stack([xx, yy], axis=2)-dot)*(scale/pixel)
    return band(nd.map_coordinates(ref, [points[:,:,1], points[:,:,0]], order=1))


def match(ref, patch):
    """Normalised cross-correlation with a parabolic subpixel peak estimate."""
    p = patch - patch.mean()
    h, w = p.shape

    def box(a):
        s = np.pad(a.astype(float), ((1,0),(1,0))).cumsum(axis=0).cumsum(axis=1)
        return s[h:,w:] - s[h:,:-w] - s[:-h,w:] + s[:-h,:-w]

    cov = signal.fftconvolve(ref, p[::-1,::-1], mode='valid')
    corr = cov/np.sqrt(np.maximum(box(ref*ref)-box(ref)**2/p.size, 1.)*np.sum(p*p))
    y, x = np.unravel_index(np.argmax(corr), corr.shape)
    if not (0 < x < corr.shape[1]-1 and 0 < y < corr.shape[0]-1):
        return 0., 0., 0.

    def adjust(z):
        return .5*(z[0]-z[2])/(z[0]+z[2]-2*z[1])

    dx = x + adjust(corr[y,x-1:x+2]) - (corr.shape[1]-1)/2
    dy = y + adjust(corr[y-1:y+2,x]) - (corr.shape[0]-1)/2
    return corr[y,x], dx, dy


def correspondences(image, key, dots, scale):
    window, p, d = ((4,5,1296,1010),21,18) if key == 'area' else ((470,1018,1169,1450),14,11)
    left, top, right, bottom = window
    src = band(image[top:bottom, left:right])
    ref = reference(key, window, dots[0], scale)
    rows = []
    for y in range(p+d, src.shape[0]-p-d, 2*p+1):
        for x in range(p+d, src.shape[1]-p-d, 2*p+1):
            xy = np.array([x+left, y+top])
            if key == 'area' and ((xy[0]<435 and xy[1]>635) or (xy[0]>1030 and xy[1]>925)):
                continue
            if (np.max(abs(xy-dots), axis=1) <= p+9).any():
                continue
            patch = src[y-p:y+p+1,x-p:x+p+1]
            if patch.std() < 1:
                continue
            value, dx, dy = match(ref[y-p-d:y+p+d+1,x-p-d:x+p+d+1], patch)
            if value >= .65 and max(abs(dx), abs(dy)) <= d-.2:
                rows.append([*xy, *((xy-dots[0]+[dx, dy])*scale)])
    return np.array(rows)


def project(matrix, xy):
    q = np.c_[xy, np.ones(len(xy))] @ matrix.T
    return q[:,:2]/q[:,2:]


def least(rows, model):
    x, y, u, v = rows.T
    o, z = np.ones_like(x), np.zeros_like(x)
    if model == 'similarity':
        lhs = np.r_[np.c_[x,-y,o,z], np.c_[y,x,z,o]]
        a, b, c, d = np.linalg.lstsq(lhs, np.r_[u,v], rcond=None)[0]
        return np.array([[a,-b,c],[b,a,d],[0,0,1]])
    if model == 'affine':
        return np.r_[np.linalg.lstsq(np.c_[x,y,o], np.c_[u,v], rcond=None)[0].T, [[0,0,1]]]
    lhs = np.r_[np.c_[x,y,o,z,z,z,-x*u,-y*u], np.c_[z,z,z,x,y,o,-x*v,-y*v]]
    return np.r_[np.linalg.lstsq(lhs, np.r_[u,v], rcond=None)[0], 1].reshape(3,3)


def errors(matrix, rows):
    return np.linalg.norm(project(matrix, rows[:,:2])-rows[:,2:4], axis=1)


def fit(rows, model='affine'):
    matrix = least(rows, model)
    for _ in range(4):
        e = errors(matrix, rows)
        matrix = least(rows[e < 3*np.median(e)], model)
    return matrix


def dot_centre(image, pos):
    """Maximise the average brightness drop across the inner rim of a dot."""
    x, y = pos.astype(int)
    cut = image[y-10:y+11,x-10:x+11]
    t = np.linspace(0, 2*np.pi, 96, endpoint=False)

    def objective(p):
        dx, dy, radius = p
        r = np.array([radius-1, radius+1])[:,None]
        vals = nd.map_coordinates(cut, [dy+10+np.sin(t)*r, dx+10+np.cos(t)*r], order=1)
        return -np.mean(np.sort(vals[0]-vals[1]))

    result = minimize(objective, [0.,0.,4.], method='Powell',
                      bounds=[(-2,2),(-2.1,2.1),(3,4.9)])
    assert result.success
    return pos + result.x[:2]


def tick(image, x, y):
    row = np.median(image[y-4:y+5,x-3:x+4], axis=0)
    return [np.average(np.arange(x-3, x+4), weights=np.maximum(row-55, 0)), y]


def boundary_test(rgb):
    """Search normal to the existing edges for the strongest yellow border."""
    red, green, blue = np.asarray(rgb, float).transpose(2,0,1)
    colour = nd.gaussian_filter(np.minimum(red,green)-blue, .85)
    out = []
    for a, b in zip(FIELD[1:], np.roll(FIELD[1:], -1, axis=0)):
        length = np.linalg.norm(b-a)
        step = 1/max(1, round(length/6))
        d = (b-a)/length
        normal = np.array([-d[1], d[0]])
        for p in a + np.arange(step/2, 1, step)[:,None]*(b-a):
            x, y = (p[:,None,None] + normal[:,None,None]*np.arange(-18,19)[None,:,None]
                    + d[:,None,None]*np.arange(-3,4)[None,None,:])
            q = np.median(nd.map_coordinates(colour, [y,x], order=1), axis=1)
            i = np.arange(5, len(q)-5)
            z = q[i] - .7*np.mean([q[i-k] for k in range(2,6)], axis=0)
            z -= .2*np.mean([q[i+k] for k in range(2,6)], axis=0)
            out.append(abs(int(np.argmax(z))-13))
    return dict(count=len(out), medianPx=float(np.median(out)), p95Px=float(np.percentile(out,95)),
                worstPx=int(max(out)))

def register(image, key):
    is_area = key == 'area'
    marks, scale = (GROUPS, MILE/185) if is_area else (FIELD, 182.88/148)
    count = len(marks) if is_area else 1
    rows = correspondences(image, key, marks[:count], scale)
    mask = np.arange(len(rows)) % 3 != 0
    train, test = rows[mask], rows[~mask]
    matrix = fit(train)
    dots = marks.copy()
    for i in range(count):
        dots[i] = dot_centre(image, marks[i])
    projected = project(matrix, dots)
    xy = offsets(projected)
    old = (marks-marks[0])*[scale, -scale]
    centre = np.median(train[:,:2], axis=0)
    quadrant = (train[:,0]<centre[0]).astype(int) + (train[:,1]<centre[1]).astype(int)*2
    omit = [offsets(project(fit(train[quadrant != q]), dots)) for q in range(4)]
    points = [[1075,984],[1260,984]] if is_area else [[953,1437],[1101,1437]]
    ticks = np.array([tick(image, x, y) for x, y in points])
    ends = lat_lon(project(matrix, ticks))
    _, _, bar = GEOD.inv(*ends[0][::-1], *ends[1][::-1])
    east, north = offsets(project(matrix, dots[0]+[[1,0],[0,-1]])) - xy[0]
    result = dict(training=len(train), withheld=len(test),
                  medianM=round(float(np.median(errors(matrix, test))), 2),
                  p95M={k: round(float(np.percentile(errors(fit(train,k),test),95)),2)
                        for k in ['similarity','affine','projective']},
                  maxOmissionM=round(float(np.max(np.linalg.norm(omit-xy,axis=2))),2),
                  matrix=matrix[:2].round(9).tolist(), impactPx=dots[0].round(2).tolist(),
                  impactM=xy[0].round(1).tolist(), barPx=round(float(ticks[1,0]-ticks[0,0]),2),
                  barM=round(float(bar),1), eastMPerPx=round(float(east[0]),4),
                  northMPerPx=round(float(north[1]),4),
                  northBearingDeg=round(float(np.rad2deg(np.arctan2(*north))),4))
    if not is_area:
        result['maxVertexChangeM'] = round(float(np.max(np.linalg.norm(xy-old,axis=1))),1)
        return result, xy[1:].round(1).tolist()

    groups = []
    for i in range(1, len(marks)):
        lat, lon = lat_lon(projected[[i]])[0]
        bearing, _, distance = GEOD.inv(LON, LAT, lon, lat)
        groups.append(dict(id=i, eastM=round(xy[i,0]), northM=round(xy[i,1]),
                           pixel=dots[i].round(2).tolist(), oldPixel=marks[i].astype(int).tolist(),
                           oldEastM=round(float(old[i,0]),1), oldNorthM=round(float(old[i,1]),1),
                           deltaM=round(float(np.linalg.norm(xy[i]-old[i])),1),
                           bearingDeg=round(bearing%360,1), miles=round(distance/MILE,3)))
    return result, groups


if __name__ == '__main__':
    source = Path(sys.argv[1])
    assert hashlib.sha256(source.read_bytes()).hexdigest() == FIGURE
    original = Image.open(source)
    image = np.asarray(original.convert('L'), dtype='f')
    overview, groups = register(image, 'area')
    inset, field = register(image, 'local')
    inset['outline'] = boundary_test(original)
    document = dict(report=REPORT, figureSha256=FIGURE, origin=[LAT,LON], groups=groups,
                    field=field, overview=overview, inset=inset)
    output = Path('public/data/recovery-check.json')
    output.write_text(json.dumps(document, indent=2, allow_nan=False)+'\n')
    print(output, len(groups), 'groups and', len(field), 'outline vertices')
