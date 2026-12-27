"""Small-incidence response of an isolated tail. See docs/tail-plan.md."""
import argparse
import json
from pathlib import Path
import numpy as np

OUT = Path('public/data/tail-plan.json')
S = 24.57                           # wing reference area (m²), pitch_model.py
MAC = 80.09 * .0254
X0 = (365.085 - 12.77) * .0254     # from nose, FAA A10CE rev 69, p. 26
SPAN = 4.48
CG = np.array([.05, .15, .25])
MACH = [0., .5, .74]
# x from nose (positive aft), y from centre (positive starboard), z up.
# BCA 1995 p. 5 raster, height 6400. Crop (2450,2170), centre y=321.
# x from crop coordinates to metres. Nose x=460 and aft edge x=2776.
DX = 17.9 / (2776 - 460)


def x_m(x):
    return DX * (2450 + x - 460)


def solve(y, le, te, nc, mach=0., cosine=False, height=None, split=False, qref=None, roll_span=None):
    """Horseshoes in a uniform stream. Each row is a strip with two y stations."""
    beta = np.sqrt(1. - mach**2)
    f = np.linspace(0., 1., nc + 1)
    if cosine:
        f = .5 - .5 * np.cos(np.pi * f)
    df = np.diff(f)
    x = le[:, :, None] + (te - le)[:, :, None] * (f[:-1] + .25 * df)
    control = x + .5 * (te - le)[:, :, None] * df
    # Prandtl–Glauert. Stretch x, including sweep, but apply the physical
    # moment arms and area. V = 1. Unit derivative of the incidence in radians.
    xa, xb = x[:, 0].ravel() / beta, x[:, 1].ravel() / beta
    ya, yb = (np.repeat(z, nc) for z in y.T)
    xp, yp = control.mean(axis=1).ravel() / beta, .5 * (ya + yb)
    z = np.repeat(height, nc) if height is not None else np.zeros_like(xp)
    a = np.empty((len(ya), len(ya)))
    for start in range(0, len(ya), 96):
        rows = slice(start, start + 96)
        ax, ay = xp[rows, None] - xa, yp[rows, None] - ya
        bx, by = xp[rows, None] - xb, yp[rows, None] - yb
        dz2 = (z[rows, None] - z) ** 2
        ra, rb = np.sqrt(ax*ax + ay*ay + dz2), np.sqrt(bx*bx + by*by + dz2)
        # Bound segment from A to B and semi-infinite legs aft from B, into A.
        segment = (ax * by - ay * bx) * (ra + rb) / (ra * rb * (ra * rb + ax * bx + ay * by + dz2))
        legs = (1. + bx / rb) * by / (by*by + dz2) - (1. + ax / ra) * ay / (ay*ay + dz2)
        a[rows] = (segment + legs) / (4 * np.pi)
    rhs = np.ones((len(ya), 1))
    if split:
        assert height is not None
        rhs = np.column_stack([rhs, z > 0])
    if qref is not None:
        # Quasi-steady unit pitch rate q*c/(2V). Aft points move downward.
        rhs = np.column_stack([rhs, 2*(xp*beta - qref)/MAC])
    if roll_span is not None:
        # Positive right roll lowers the starboard wing, increasing its
        # effective incidence. Unit p*b/(2*V) at the reference span.
        rhs = np.column_stack([rhs,2*yp/roll_span])
    gamma = np.linalg.solve(a, -rhs)
    assert np.max(np.abs(a @ gamma + rhs)) < 1e-8
    arm = x.mean(axis=1).ravel()
    area = np.sum(np.diff(y, axis=1).ravel() * (te - le).mean(axis=1))
    def load(g):
        lift = 2 * g * (yb - ya)
        return area, lift.sum(), (lift @ arm), lift.reshape(-1, nc).sum(axis=1)
    return [load(g) for g in gamma.T] if split or roll_span is not None else load(gamma[:, 0])


def rectangle(n, nc):
    y = np.linspace(-2, 2, 2*n+1)
    y = np.array([y[:-1], y[1:]]).T
    area, lift, moment, strips = solve(y, y*0, 1+y*0, nc)
    assert np.allclose(strips, strips[::-1])
    return lift / area, moment / lift


def tail(kind, n, scale=1., mirror=False, station=None):
    # The seam from y=13 to 249 px, the tip balance and the (narrow) root
    # close-out are approximated by stations at .05 and .90 of the semispan.
    assert n % 20 == 0
    edges = np.arange(-n, n + 1) / n
    if station is not None:
        # Place the break on a panel boundary. Redistribute the inner
        # elevator panels on both sides and preserve the tip and root seams.
        assert .05 < station < .90
        join=round(station*n)/n
        assert .05 < join < .90
        edges=np.sign(edges)*np.interp(abs(edges),[0.,.05,join,.90,1.],[0.,.05,station,.90,1.])
    y = np.array([edges[:-1], edges[1:]]).T
    s = np.abs(y)
    mid = y.mean(axis=1)
    left = mid > 0 if mirror else mid < 0
    le, te = 52 + 167*s, 267 + 59*s
    hinge = np.where(np.abs(mid[:, None]) < .90, 202 + 98*s, 259 + 70*(s-.90))
    move = left & (np.abs(mid) >= .05)
    if kind == 'half':
        keep = ~left
        y, le, te = y[keep], le[keep], te[keep]
    elif kind != 'intact':
        if kind == 'outer':
            move &= np.abs(mid) >= (.30 if station is None else station)
        elif kind == 'plain':
            hinge = 202 + 98*s
        else:
            assert kind == 'elevator'
        te[move] -= scale * (te[move] - hinge[move])
    assert np.all(te > le)
    return y * SPAN/2, x_m(le), x_m(te)


def wing(n):
    # Idealized wing through the centreline. Crop (1425,1650), see text.
    eta = np.arange(-n, n + 1) / n
    y = np.array([eta[:-1], eta[1:]]).T
    span, front, rear = np.array([[0, 12, 450], [104, 75, 450], [211, 141, 450],
                                  [387, 195, 445], [576, 256, 453], [731, 306, 461],
                                  [747, 310, 460]]).T
    a = np.interp(np.abs(y)*747, span, front)
    b = np.interp(np.abs(y)*747, span, rear)
    return y * 747*SPAN/552, (1425-460+a)*DX, (1425-460+b)*DX


def panel(kind, n, nc, mach, scale=1., cosine=False, mirror=False, gap=None, split=False, qref=None, station=None, roll_span=None):
    if kind == 'wing':
        return solve(*wing(n), nc, mach, cosine)
    t = tail(kind, n, scale, mirror, station)
    if gap is None:
        return solve(*t, nc, mach, cosine)
    w = wing(n)
    z = np.repeat([0., gap], [len(w[0]), len(t[0])])
    return solve(*(np.vstack(pair) for pair in zip(w, t, strict=True)), nc, mach, cosine, z, split, qref, roll_span)


def response(solution):
    area, lift, moment, _ = solution
    # Positive magnitudes denote restoring slopes per radian of incidence.
    # 'slope' uses each surface's area. Moments always use the wing reference.
    return dict(area=area, slope=lift/area, center=moment/lift,
                magnitude=(moment-lift*(X0+CG*MAC))/(S*MAC))


# One elevator, different assumed boundaries, and controls.
CONFIGS = {'outer': ('outer', 1.), 'short': ('elevator', .85), 'plain': ('plain', 1.),
           'elevator': ('elevator', 1.), 'deep': ('elevator', 1.15), 'half': ('half', 1.)}
PROBES = [(.32, -.02), (.32, -.10), (.48, -.02), (.48, -.10)]


def coupled(m=.74, h=3.1, n=60, nc=6, cosine=False, configs=CONFIGS):
    def calc(kind, scale=1., mirror=False):
        return panel(kind, n, nc, m, scale=scale, cosine=cosine, mirror=mirror, gap=h, split=True)
    wing_only = panel('wing', n, nc, m, cosine=cosine)
    intact = calc('intact')
    u, r = response(wing_only), response(intact[0])
    base = r['magnitude'] - u['magnitude']
    # Additional tail setting is independent of the incidence of the whole aircraft.
    # Solve for settings which produce specified whole-aircraft and local tail CL.
    tail_area = r['area']-u['area']
    load = np.array([[s[1]/S for s in intact], [s[3][2*n:].sum()/tail_area for s in intact]])
    angles = np.linalg.solve(load, np.array(PROBES).T)
    assert np.max(np.abs(load @ angles - np.array(PROBES).T)) < 1e-8
    out = {}
    for tag, (kind, scale) in configs.items():
        cut = calc(kind, scale)
        delta = np.array([response(a)['magnitude'] - response(b)['magnitude']
                          for a, b in zip(intact, cut, strict=True)])
        # Impact of the change at fixed incidence, including the wing response.
        offset = delta.T @ angles
        out[tag] = dict(loss=delta[0], share=delta[0]/base, offset=offset,
                        area=r['area'] - cut[0][0])
        if tag == 'elevator' and m == .74 and h == 3.1:
            flipped = calc(kind, scale, mirror=True)
            np.testing.assert_allclose(response(cut[0])['magnitude'], response(flipped[0])['magnitude'],
                                       atol=1e-8)
            np.testing.assert_allclose(cut[0][3][2*n:], flipped[0][3][:2*n-1:-1], atol=1e-8)
    return dict(mach=m, gap=h, n=n, nc=nc, cosine=cosine, wing_area=u['area'], tail_area=tail_area,
                slope=intact[0][1]/S, tail=base, cases=out)


def isolated(m, n=60, nc=6):
    r, d = (response(panel(k, n, nc, m)) for k in ('intact','elevator'))
    loss = r['magnitude'] - d['magnitude']
    return dict(mach=m, slope=r['slope'], center=r['center'], tail=r['magnitude'],
                loss=loss, share=loss/r['magnitude'])


def generate():
    # DeYoung, NASA SP-405, Table 6, planform lattice. N per semispan.
    reference = [4.4904, 4.1267, 3.9629]
    cases = [rectangle(n, 1) for n in (1, 2, 3)]
    np.testing.assert_allclose(np.array(cases)[:, 0], reference, atol=.00005, rtol=0)
    np.testing.assert_allclose(np.array(cases)[:, 1], .25)
    rows = [coupled(m, h) for m in MACH for h in (2.6, 3.1, 3.6)]
    check = []
    for n, nc in ((20, 2), (40, 4), (60, 6), (80, 8), (100, 10)):
        for cosine in (False, True) if nc > 2 else (False,):
            s = coupled(n=n, nc=nc, cosine=cosine, configs={'elevator': CONFIGS['elevator']})
            v = s['cases']['elevator']
            check.append([n, nc, int(cosine), v['loss'][1], v['share'][1]])
            print('grid', *check[-1], flush=True)
    assert np.ptp(np.array(check)[-4:, 3]) < .02
    def bounds(items):
        a = np.array(items)
        return [a.min(), a.max()]
    show = [entry for entry in rows if entry['mach'] == .74]
    labs = ['short', 'elevator', 'deep']
    corner = [item['cases'][k] for item in show for k in labs]
    corners = {field: bounds([c[field] for c in corner]) for field in ('loss', 'share', 'offset', 'area')}
    print('at M .74', corners)
    return dict(cg=CG, probes=PROBES, rect=cases, grid=check, cases=rows,
                isolated=[isolated(m) for m in MACH], corners=corners)


def clean(x):
    if isinstance(x, dict):
        return {k: clean(y) for k, y in x.items()}
    if isinstance(x, (list, tuple, np.ndarray)):
        return [clean(y) for y in x]
    if isinstance(x, (float, np.floating)):
        return round(float(x), 7)
    return x


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    data = clean(generate())
    if args.check:
        assert data == json.loads(OUT.read_text())
        print('All tail calculations reproduced.')
    else:
        OUT.write_text(json.dumps(data, allow_nan=False, separators=(',', ':'))+'\n')
