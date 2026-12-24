"""Give the modelled buildings roof planes fitted to the full laser survey.

Outlines, base heights and building kinds stay as terrain_features.py and
recovery_terrain.py wrote them. Each roof becomes flat, hipped or gabled when such a
shape matches the returns, and otherwise a surface through the returns.

    python scripts/roof_shapes.py main           # neighbourhood
    python scripts/roof_shapes.py 2 3 4 5 6      # recovery frames
    add --check to report without writing
    add --school to outline the high school first, which the county layer omits

It also widens canopy clusters that stand inside a broad crown, which would
otherwise be drawn as palms, and drops any that stand on a new roof or are one of
the floodlight masts in src/floodlights.json.
"""
import json
from pathlib import Path
import sys
import warnings

import laspy
import lazrs
import numpy as np
from rasterio.features import rasterize, shapes
from rasterio.transform import from_origin
import shapely
from scipy import ndimage as ndi
from scipy.spatial import Delaunay
from shapely.geometry import Polygon
from shapely.geometry.polygon import orient

from terrain import CACHE, CS, DATA, DX, DY, LAT, LOCAL, LON, TILES, Z0
from terrain_fetch import segments

CELL = .5


def returns(tile):
    """East and north in UTM metres, height, and whether it is a pulse's last return."""
    with laspy.open(CACHE/(tile+'.laz')) as src:
        for p in src.chunk_iterator(4_000_000):
            c = np.asarray(p.classification)
            keep = (c != 7) & (c != 18) & (c != 9) & (np.asarray(p.withheld) == 0)
            last = np.asarray(p.return_number) == np.asarray(p.number_of_returns)
            yield np.asarray(p.x)[keep], np.asarray(p.y)[keep], np.asarray(p.z)[keep].astype('float32'), last[keep]


def sampled(tile):
    """The same, from the point blocks that recovery_terrain_fetch.py selected."""
    from recovery_terrain_fetch import coverage
    for quadrant, (name, _, _, blocks, h) in enumerate(segments(tile)):
        if quadrant not in coverage()[tile]:
            continue
        data = (CACHE/name).read_bytes()
        record = h.vlrs[1].record_data
        n, start = lazrs.LazVlr(record).chunk_size(), 0
        for i in range(0, len(blocks), 10):
            chunk = [(n, size) for _, size in blocks[i:i+10]]
            stop = start+sum(size for _, size in chunk)
            dest = bytearray(n*len(chunk)*h.point_format.size)
            lazrs.decompress_points_with_chunk_table(data[start:stop], record, dest, chunk)
            start = stop
            p = laspy.PackedPointRecord.from_buffer(dest, h.point_format)
            c = np.asarray(p.classification)
            keep = (c != 7) & (c != 18) & (c != 9) & (np.asarray(p.withheld) == 0)
            last = np.asarray(p.return_number) == np.asarray(p.number_of_returns)
            yield (p.X[keep]*h.scales[0]+h.offsets[0], p.Y[keep]*h.scales[1]+h.offsets[1],
                   (p.Z[keep]*h.scales[2]+h.offsets[2]).astype('float32'), last[keep])


def surface(name, tiles, parts):
    """Highest last return, and highest return, in each half-metre cell of a UTM square."""
    path = CACHE/f'roofs-{name}.npz'
    if path.exists():
        with np.load(path) as saved:
            return saved['top'], saved['crown'], tuple(saved['origin'])
    west = min(int(t[:2])*1000+500000 for t in tiles)
    north = max(int(t[3:5])*1000+2901000 for t in tiles)
    top, crown = np.zeros((2, 4000, 4000), dtype='float32')
    count = 0
    for tile in tiles:
        for e, n, z, last in parts(tile):
            i = np.floor((e-west)/CELL).astype('int32')
            j = np.floor((north-n)/CELL).astype('int32')
            ok = (i >= 0) & (i < 4000) & (j >= 0) & (j < 4000)
            np.maximum.at(crown, (j[ok], i[ok]), z[ok])
            ok &= last
            np.maximum.at(top, (j[ok], i[ok]), z[ok])
            count += int(ok.sum())
        print(tile, f'{count:,} last returns', flush=True)
    np.savez(path, top=top, crown=crown, origin=(west, north))
    return top, crown, (west, north)


def read(path):
    """The records of a building file: rings, base height and kind."""
    a = np.fromfile(path, '<i2').astype(int)
    at, out = 1, []
    for _ in range(a[0]):
        rings, points, triangles, bottom, kind = a[at:at+5]
        at += 5
        sizes = a[at:at+rings]
        at += rings
        xyz = a[at:at+3*points].reshape(-1, 3)
        at += 3*points+3*triangles
        plan = np.column_stack([xyz[:, 0]*.1, -xyz[:, 2]*.1])
        starts = np.cumsum([0, *sizes])
        poly = Polygon(plan[:sizes[0]], [plan[starts[i]:starts[i+1]] for i in range(1, rings)])
        out.append((poly, bottom*.01+Z0, int(kind), float(np.median(xyz[:sizes.sum(), 1]))*.01+Z0))
    assert at == len(a)
    return out


def edges(poly):
    for ring in (poly.exterior, *poly.interiors):
        c = np.asarray(ring.coords)
        yield from zip(c[:-1], c[1:])


def distance(points, a, b):
    d = b-a
    t = np.clip(((points-a)@d)/(d@d), 0, 1)
    return np.hypot(*(points-a-t[:, None]*d).T)


def line_fit(run, z):
    """Eave height and slope of z against the distance from the eaves, ignoring outliers."""
    keep = np.ones(len(z), bool)
    for _ in range(6):
        if keep.sum() < 8 or np.ptp(run[keep]) < .8:
            return None
        slope, eave = np.polyfit(run[keep], z[keep], 1)
        miss = z-eave-slope*run
        keep = np.abs(miss-np.median(miss)) < max(.25, 2.2*np.median(np.abs(miss-np.median(miss))))
    return eave, slope


def score(miss):
    # Vents, air conditioners and branches affect a few cells only.
    return float(np.sort(np.abs(miss))[:max(1, int(.86*len(miss)))].mean())


def fit(poly, points, z):
    """The simplest of a flat, hipped or gabled roof that matches the returns."""
    level = float(np.median(z))
    best = (score(z-level), 'flat', lambda p: np.full(len(p), level))
    sides = [(a, b) for a, b in edges(poly) if np.hypot(*(b-a)) > .6]
    if len(sides) > 26:
        return best
    runs = np.stack([distance(points, a, b) for a, b in sides])

    def attempt(eaves):
        if sum(eaves) < 2:
            return None
        got = line_fit(runs[eaves].min(axis=0), z)
        if not got or not .05 < got[1] < .95:
            return None
        return score(z-got[0]-got[1]*runs[eaves].min(axis=0)), got

    eaves = np.ones(len(sides), bool)
    found = attempt(eaves)
    for _ in range(4):
        changed = False
        for k in np.argsort([np.hypot(*(b-a)) for a, b in sides]):
            trial = eaves.copy()
            trial[k] = not trial[k]
            got = attempt(trial)
            if got and (not found or got[0] < found[0]*.97-.002):
                eaves, found, changed = trial, got, True
        if not changed:
            break
    if found and found[0] < best[0]*.72-.015:
        kept = [s for s, on in zip(sides, eaves) if on]
        eave, slope = found[1]
        best = (found[0], 'hipped' if eaves.all() else 'gabled',
                lambda p: eave+slope*np.min([distance(p, a, b) for a, b in kept], axis=0))
    return best


def triangulate(poly, height, step, tolerance, most):
    """Add the worst-fitting grid point until every point is within the tolerance."""
    rings = [np.asarray(r.coords)[:-1] for r in (poly.exterior, *poly.interiors)]
    edge = np.vstack(rings)
    x0, y0, x1, y1 = poly.bounds
    xx, yy = np.meshgrid(np.arange(x0+step/2, x1, step), np.arange(y0+step/2, y1, step))
    inside = shapely.contains_xy(poly.buffer(-.18), xx, yy)
    grid = np.column_stack([xx[inside], yy[inside]])
    verts, ht = edge, height(edge)
    goal = height(grid) if len(grid) else np.zeros(0)
    while True:
        tri = Delaunay(verts)
        if not len(grid) or len(verts)-len(edge) >= most:
            break
        s = tri.find_simplex(grid)
        m = tri.transform[s]
        b = np.einsum('ijk,ik->ij', m[:, :2], grid-m[:, 2])
        w = np.column_stack([b, 1-b.sum(axis=1)])
        miss = np.abs((ht[tri.simplices[s]]*w).sum(axis=1)-goal)
        miss[(s < 0) | ~np.isfinite(miss)] = 0
        # Several far apart points at a time.
        new = []
        for k in np.argsort(-miss)[:60]:
            if miss[k] < tolerance or len(new) == 6:
                break
            if all(np.hypot(*(grid[k]-grid[j])) > 2.5 for j in new):
                new.append(k)
        if not new:
            break
        verts = np.vstack([verts, grid[new]])
        ht = np.concatenate([ht, goal[new]])
    tris = tri.simplices
    mid = verts[tris].mean(axis=1)
    return rings, verts, ht, tris[shapely.contains_xy(poly, *mid.T)]


def sections(poly, points, z, error):
    """Cut an outline where its roof steps up or down, and fit each part."""
    ring = np.array(poly.minimum_rotated_rectangle.exterior.coords)
    sides = np.diff(ring[:3], axis=0)
    best = None
    for side in sides:
        if np.hypot(*side) < 5:
            continue
        along = side/np.hypot(*side)
        t = points@along
        grid = np.arange(t.min()+1.75, t.max()-1.75, .25)
        step = []
        for c in grid:
            a, b = z[(t > c-1.75) & (t < c-.3)], z[(t > c+.3) & (t < c+1.75)]
            step.append(abs(np.median(b)-np.median(a)) if min(len(a), len(b)) > 6 else 0)
        step, cuts = np.array(step), []
        while len(step) and step.max() > .7 and len(cuts) < 3:
            # The change is equally large for a short way around the wall.
            k = int(np.argmax(step))
            near = np.abs(grid-grid[k]) < 1.6
            cuts.append(float(np.average(grid[near], weights=step[near]**4)))
            step[np.abs(grid-cuts[-1]) < 2.5] = 0
        if not cuts:
            continue
        across, parts = np.array([-along[1], along[0]]), []
        bounds = [t.min()-9, *sorted(cuts), t.max()+9]
        for low, high in zip(bounds, bounds[1:]):
            strip = shapely.Polygon([along*q+across*w for q, w in ((low, -1e5), (high, -1e5), (high, 1e5), (low, 1e5))])
            # The survey origin is near, so the strip always spans the outline.
            for piece in shapely.get_parts(poly.intersection(strip)):
                inside = shapely.contains_xy(piece.buffer(-.4), *points.T) if piece.geom_type == 'Polygon' else np.zeros(1)
                if piece.area > 9 and inside.sum() >= 12:
                    parts.append((orient(piece, sign=1.), *fit(piece, points[inside], z[inside]), int(inside.sum())))
        if len(parts) < 2 or sum(p[0].area for p in parts) < .94*poly.area:
            continue
        total = float(np.average([p[1] for p in parts], weights=[p[4] for p in parts]))
        if total < .55*error and (best is None or total < best[0]):
            best = total, parts
    return best


def rebuild(records, top, origin, centre=(0, 0)):
    out, kinds, misses = [], {}, []
    for poly, bottom, kind, old in records:
        poly = orient(poly.simplify(.12), sign=1.)
        x0, y0, x1, y1 = poly.bounds
        xx, yy = np.meshgrid(np.arange(x0+.25, x1, CELL), np.arange(y0+.25, y1, CELL))
        u, v = CS.transform(LON+(xx+centre[0])/DX, LAT+(yy+centre[1])/DY)
        i, j = np.floor((u-origin[0])/CELL).astype(int), np.floor((origin[1]-v)/CELL).astype(int)
        field = top[j.clip(0, 3999), i.clip(0, 3999)]
        solid = (field > bottom+1.9) & (field < bottom+32) & (np.abs(field-old) < max(4., .5*(old-bottom)))
        inside = shapely.contains_xy(poly.buffer(-.45), xx, yy)
        use = solid & inside
        name = 'old'
        # A branch above a small roof can have set the earlier height. Take the
        # lowest level that a good share of the last returns agree on.
        if poly.area < 130 and old-bottom > 4.6:
            low = np.sort(field[inside & (field > bottom+2.1) & (field < bottom+32)])
            if len(low) > 12:
                k = max(1, int(.3*len(low)))
                spread = low[k:]-low[:-k]
                k0 = int(np.argmax(spread < .6)) if (spread < .6).any() else None
                level = float(np.median(low[k0:k0+k])) if k0 is not None else float(np.percentile(low, 20))
                if level < old-1.2:
                    print('lowered', [round(float(q)) for q in poly.bounds], round(old-bottom, 1), 'to', round(level-bottom, 1))
                    old = level
                    solid = np.abs(field-old) < .9
                    use = solid & inside
        if use.sum() >= 12:
            # A median over 1.5 m removes vents and single branches.
            masked = np.where(solid, field, np.nan)
            smooth = local_median(masked)
            use &= np.isfinite(smooth)
        if use.sum() >= 12:
            points, z = np.column_stack([xx[use], yy[use]]), smooth[use]
            error, name, shape = fit(poly, points, z)
            found = sections(poly, points, z, error) if kind == 0 and error > .2 and 60 < poly.area < 900 else None
            if found and poly.area < 130 and z.max()-bottom > 9:
                found = None
            if found:
                for part, miss, name, shape, _ in found[1]:
                    out.append((*triangulate(part, shape, .4, .09, 0 if name == 'flat' else 14), bottom, kind))
                    kinds[name] = kinds.get(name, 0)+1
                kinds['stepped'] = kinds.get('stepped', 0)+1
                misses.append(found[0])
                continue
            if kind == 2:
                name, shape = 'flat', lambda p, h=float(np.median(z)): np.full(len(p), h)
            elif error > .24 and np.ptp(np.percentile(z, [6, 94])) > .45 and use.sum() > 40:
                name = 'surface'
                shape = sampler(xx, yy, smooth, use, poly)
            misses.append(error)
        else:
            shape = lambda p, h=old: np.full(len(p), h)
        most = 0 if name in ('flat', 'old') else 14 if poly.area < 160 else 22 if poly.area < 700 else 60
        fine = name == 'surface'
        record = triangulate(poly, shape, 1. if fine else .4, .28 if fine else .09, most)
        # Tiny outlines this tall mostly lie under tree crowns, and so do somewhat
        # larger ones without any regular shape. Keep those with a level layer at
        # the height of a shed or a single storey, and leave out the others.
        peak = max(float(shape(np.array(poly.exterior.coords)[:, :2]).max()), float(z.max()) if use.sum() >= 12 else 0)-bottom
        if kind == 0 and (poly.area < 60 and peak > 6.9 or poly.area < 130 and fine and peak > 9):
            found = np.sort(field[shapely.contains_xy(poly.buffer(.1), xx, yy)]-bottom)
            low = found[(found > 2.1) & (found < 4.9)]
            count = [((low >= q) & (low < q+1)).sum() for q in low]
            if len(low) and max(count) >= .25*len(found):
                start = low[int(np.argmax(count))]
                level = float(np.median(low[(low >= start) & (low < start+1)]))+bottom
                print('kept', [round(float(q)) for q in poly.bounds], round(level-bottom, 1), 'm high')
                out.append((*triangulate(poly, lambda p, h=level: np.full(len(p), h), .4, .09, 0), bottom, kind))
                kinds['flat'] = kinds.get('flat', 0)+1
                continue
            print('dropped', [round(float(q)) for q in poly.bounds], round(poly.area), 'm2,', round(peak, 1), 'm high')
            continue
        out.append((*record, bottom, kind))
        kinds[name] = kinds.get(name, 0)+1
    print(len(out), kinds, 'median miss', round(float(np.median(misses)), 3), 'vertices', sum(len(r[1]) for r in out))
    return out


def local_median(masked):
    pad = np.pad(masked, 1, constant_values=np.nan)
    stack = np.stack([pad[1+a:pad.shape[0]-1+a, 1+b:pad.shape[1]-1+b] for a in (-1, 0, 1) for b in (-1, 0, 1)])
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        return np.nanmedian(stack, axis=0)


def sampler(xx, yy, smooth, use, poly):
    # Extend the field to the outline from the nearest supported cell.
    rows, cols = ndi.distance_transform_edt(~use, return_distances=False, return_indices=True)
    filled = ndi.gaussian_filter(smooth[rows, cols], .7)
    x0, y0 = xx[0, 0], yy[0, 0]
    return lambda p: ndi.map_coordinates(filled, [(p[:, 1]-y0)/CELL, (p[:, 0]-x0)/CELL], order=1, mode='nearest')


def encode(raw):
    blocks = [np.array([len(raw)], dtype='<i2')]
    for rings, verts, ht, tris, bottom, kind in raw:
        blocks.append(np.array([len(rings), len(verts), len(tris), round((bottom-Z0)*100), kind, *map(len, rings)], dtype='<i2'))
        blocks.append(np.round(np.column_stack([verts[:, 0]*10, (ht-Z0)*100, -verts[:, 1]*10])).astype('<i2'))
        blocks.append(tris.astype('<i2'))
    return b''.join(b.tobytes() for b in blocks)


# The school grounds, west, south, east, north in metres from the reference point.
SCHOOL = (-655, -330, -250, 45)


def square_up(poly):
    """Straighten an outline whose walls run north-south and east-west."""
    c = np.asarray(poly.simplify(1.).exterior.coords)[:-1]
    d = np.roll(c, -1, axis=0)-c
    flat = np.abs(d[:, 0]) >= np.abs(d[:, 1])
    if flat.all() or not flat.any():
        return None
    first = next(i for i in range(len(c)) if flat[i] != flat[i-1])
    runs = []
    for k in range(len(c)):
        i = (first+k) % len(c)
        length, middle = np.hypot(*d[i]), c[i]+d[i]/2
        if not runs or runs[-1][0] != flat[i]:
            runs.append([flat[i], 0, 0])
        runs[-1][1] += length
        runs[-1][2] += length*middle[1 if flat[i] else 0]
    # Take out jogs around rooftop equipment by joining the walls either side.
    step = 3.2 if poly.area > 500 else 1.4
    while len(runs) > 4:
        i = min(range(len(runs)), key=lambda k: runs[k][1])
        if runs[i][1] >= step:
            break
        a, b = runs[i-1], runs[(i+1) % len(runs)]
        a[1], a[2] = a[1]+b[1], a[2]+b[2]
        gone = {i, (i+1) % len(runs)}
        runs = [r for k, r in enumerate(runs) if k not in gone]
    at = [total/length for _, length, total in runs]
    corners = [(at[i-1], at[i]) if runs[i][0] else (at[i], at[i-1]) for i in range(len(runs))]
    out = Polygon(corners)
    if len(corners) < 4 or not out.is_valid or out.symmetric_difference(poly).area > .16*poly.area:
        return None
    return out


def unmapped(records, top, origin):
    """Smooth raised surfaces that no county outline covers, one record per roof level."""
    west, south, east, north = SCHOOL
    xx, yy = np.meshgrid(np.arange(west+.25, east, CELL), np.arange(north-.25, south, -CELL))
    u, v = CS.transform(LON+xx/DX, LAT+yy/DY)
    field = top[np.floor((origin[1]-v)/CELL).astype(int), np.floor((u-origin[0])/CELL).astype(int)]
    field = local_median(np.where(field > 0, field, np.nan))
    n = 321
    ground = np.fromfile(DATA/'local.bin', '<i2').reshape(n, n)*.01+Z0
    floor = ndi.map_coordinates(ground, [(LOCAL[3]-yy)/(LOCAL[3]-LOCAL[1])*(n-1), (xx-LOCAL[0])/(LOCAL[2]-LOCAL[0])*(n-1)], order=1)
    place = from_origin(west, north, CELL, CELL)
    known = rasterize([(r[0].buffer(1.5), 1) for r in records], out_shape=field.shape, transform=place).astype(bool)
    field = np.where(np.isfinite(field), field, floor)
    rough = ndi.maximum_filter(field, 3)-ndi.minimum_filter(field, 3)
    # Within a roof neighbouring cells differ by centimetres. Walls between
    # levels and tree crowns do not pass.
    smooth = (field-floor > 2.3) & ~known & (rough < .62)
    smooth = ndi.binary_opening(smooth, np.ones((5, 5)))
    labels, count = ndi.label(smooth)
    # Rows of rooftop units can split a roof. Join level parts of one height
    # across cells that rise above them, which open ground never does.
    sizes = ndi.sum_labels(smooth, labels, np.arange(count+1))
    levels = ndi.median(field, labels, np.arange(count+1))
    for i in np.argsort(-sizes):
        if i == 0 or sizes[i]*CELL**2 < 300 or not (labels == i).any():
            continue
        same = np.isin(labels, np.flatnonzero((np.abs(levels-levels[i]) < .12) & (sizes*CELL**2 > 40)))
        raised = ndi.binary_closing(same, np.ones((21, 21))) & (field > levels[i]-.3) & (field < levels[i]+4) & ((labels == 0) | same)
        joined, _ = ndi.label(same | raised)
        part = joined == np.bincount(joined[labels == i]).argmax()
        labels[part & ((labels == 0) | same)] = i
    out = []
    for i, where in enumerate(ndi.find_objects(labels), 1):
        if where is None:
            continue
        cells = labels[where] == i
        if cells.sum()*CELL**2 < 40:
            continue
        # Put back the rim that the wall test removed, and close vents.
        pad = np.pad(cells, 6)
        pad = ndi.binary_closing(pad, np.ones((9, 9) if cells.sum() > 1600 else (5, 5)))
        pad = ndi.binary_dilation(ndi.binary_fill_holes(pad) if cells.sum() < 24000 else pad, np.ones((3, 3)))
        corner = from_origin(west+(where[1].start-6)*CELL, north-(where[0].start-6)*CELL, CELL, CELL)
        for g, value in shapes(pad.astype('uint8'), transform=corner):
            poly = shapely.make_valid(shapely.geometry.shape(g)) if value else None
            if poly is None or poly.geom_type != 'Polygon' or poly.area < 40:
                continue
            z, h = field[where][cells], (field-floor)[where][cells]
            # Crowns that passed so far still scatter about their best plane. So does
        # a pyramid roof, whose neighbouring cells nevertheless agree closely.
            a = np.column_stack([xx[where][cells], yy[where][cells], np.ones(len(z))])
            a[:, :2] -= a[:, :2].mean(axis=0)
            if score(z-a@np.linalg.lstsq(a, z, rcond=None)[0]) > .3 and poly.area > 220 and np.median(np.abs(ndi.laplace(field)[where][cells])) > .06:
                continue
            clean = square_up(poly)
            if clean is None:
                print('left out', [round(float(q)) for q in poly.bounds], round(poly.area), 'm2')
                continue
            for other in out:
                clean = clean.difference(other[0].buffer(.02))
            for piece in shapely.get_parts(clean):
                if piece.geom_type == 'Polygon' and piece.area > 40:
                    low = float(np.percentile(floor[where][cells], 10))-.28
                    kind = 1 if piece.area < 330 and np.median(h) < 4.6 else 4
                    out.append((piece.simplify(.3), low, kind, float(np.median(z))))
    out.sort(key=lambda r: -r[0].area)
    for poly, low, kind, z in out:
        print('school', [round(float(q)) for q in poly.bounds], round(poly.area), 'm2,', round(z-low, 1), 'm high, kind', kind)
    return out


def canopy(path, crown, origin, centre, roofs, masts):
    """Give clusters in a broad crown its measured width, up to 5.6 m."""
    a = np.fromfile(path, '<i2').reshape(-1, 5)
    east, south, height, radius = a[:, 0]*.1, a[:, 2]*.1, a[:, 3]*.1, a[:, 4]*.1
    ground = a[:, 1]*.01+Z0
    reach = np.arange(-6, 6.1, .5)
    dx, dy = (q.ravel() for q in np.meshgrid(reach, reach))
    away = np.hypot(dx, dy)
    keep, widened, out = np.ones(len(a), bool), 0, a.copy()
    tree = shapely.STRtree(roofs) if roofs else None
    for k in range(len(a)):
        x, y = east[k], -south[k]
        if tree is not None and len(tree.query(shapely.Point(x, y).buffer(radius[k]*.4), 'intersects')):
            keep[k] = False
            continue
        if any(np.hypot(x-m[0], y+m[1]) < 1.2 for m in masts):
            keep[k] = False
            continue
        if height[k] <= radius[k]*4.3:
            continue
        u, v = CS.transform(LON+(x+dx+centre[0])/DX, LAT+(y+dy+centre[1])/DY)
        z = crown[np.floor((origin[1]-v)/CELL).astype(int).clip(0, 3999), np.floor((u-origin[0])/CELL).astype(int).clip(0, 3999)]
        leafy = z-ground[k] > .55*height[k]
        # The crown reaches as far as most cells at that distance are leafy.
        wide = 0
        for r in np.arange(1, 6.1, .5):
            ring = (away > r-.5) & (away <= r)
            if leafy[ring].mean() < .6:
                break
            wide = r
        if wide > radius[k]*1.35 and wide >= 3:
            out[k, 4] = round(min(5.6, max(wide, height[k]/4.25))*10)
            widened += 1
    print(path.name, len(a), 'clusters,', widened, 'widened,', int((~keep).sum()), 'dropped')
    return out[keep].astype('<i2').tobytes()


if __name__ == '__main__':
    for name in [a for a in sys.argv[1:] if a[0] != '-']:
        if name == 'main':
            path, centre = DATA/'buildings.bin', (0, 0)
            top, crown, origin = surface(name, TILES, returns)
        else:
            from recovery_terrain import tiles_for
            from recovery_terrain_fetch import FRAMES
            path, centre = DATA/f'group-{name}-buildings.bin', FRAMES[int(name)]
            top, crown, origin = surface(name, tiles_for(int(name)), sampled)
        records, new = read(path), []
        if name == 'main' and '--school' in sys.argv:
            new = unmapped(records, top, origin)
            records += new
        data = encode(rebuild(records, top, origin, centre))
        print(path.name, path.stat().st_size, '->', len(data))
        plants = DATA/path.name.replace('buildings', 'plants')
        masts = json.loads(Path('src/floodlights.json').read_text()) if name == 'main' else []
        trees = canopy(plants, crown, origin, centre, [r[0] for r in new], masts)
        if '--check' not in sys.argv:
            path.write_bytes(data)
            plants.write_bytes(trees)
