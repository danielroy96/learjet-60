"""Clear the parked cars, sun shadows and tree crowns from the ground photographs.

The aerial survey shows the ground on a sunny morning. The impact is drawn under
thick cloud, with modelled cars and trees standing on that ground. This script
fills what the photograph could not see, or should not show twice, from the same
kind of surface close by. It also writes how far each point lies from the edge
between paving and grass, so that the renderer can draw that edge sharply.

Run from the repository root after scripts/terrain_fetch.py. See docs/terrain.md.
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

from terrain import CS, DATA, DX, DY, LAT, LON, height
from terrain_fetch import CACHE

PLAN = Path('src/streetPlan.json')
# West, north, east, south in metres, photograph, size of the clean photograph,
# size of the edge map and the reach of its distances in metres.
FRAMES = {
    'road': ((-130, -170, 150, 190), 'road.jpg', (2016, 2592), (1400, 1800), 1.),
    'site': ((-540, -350, 160, 350), 'site.jpg', (1792, 1792), (2048, 2048), 1.6),
}


class Frame:
    def __init__(self, name):
        self.box, photo, self.size, self.mask, self.reach = FRAMES[name]
        self.photo = Image.open(CACHE/photo).convert('RGB')
        self.w, self.h = self.photo.size
        self.scale = self.w/(self.box[2]-self.box[0])

    def fill(self, shapes, grow=0.):
        """Cells inside any of the polygons, grown by some metres."""
        image = Image.new('L', (self.w, self.h))
        draw = ImageDraw.Draw(image)
        for shape in shapes:
            draw.polygon([((x-self.box[0])*self.scale-.5, (z-self.box[1])*self.scale-.5) for x, z in shape], fill=1)
        cells = np.asarray(image) > 0
        return self.grow(cells, grow) if grow else cells

    def grow(self, cells, metres):
        return ndi.distance_transform_edt(~cells) <= metres*self.scale

    def blur(self, field, metres):
        return ndi.gaussian_filter(field.astype('f4'), metres*self.scale)


def outlines():
    """Plan outlines of the modelled roofs."""
    raw = np.frombuffer((DATA/'buildings.bin').read_bytes(), '<i2').astype(int)
    at, out = 1, []
    for _ in range(raw[0]):
        rings, points, triangles = raw[at:at+3]
        at += 5
        first = raw[at]
        at += rings
        out.append(raw[at:at+3*points].reshape(-1, 3)[:first, [0, 2]]*.1)
        at += 3*points+3*triangles
    return out


def raised(frame):
    """Ground hidden below something over two metres high in the laser survey."""
    data = np.load(CACHE/'roofs-main.npz')
    west, north, east, south = frame.box
    x, z = np.meshgrid(np.arange(west+.25, east, .5), np.arange(north+.25, south, .5))
    u, v = CS.transform(LON+x/DX, LAT-z/DY)
    i, j = np.floor((u-data['origin'][0])/.5).astype(int), np.floor((data['origin'][1]-v)/.5).astype(int)
    tall = data['crown'][j, i]-height(x, -z) > 2
    # Drop the overhead wires, which are one or two cells wide.
    tall = ndi.binary_opening(tall, np.ones((3, 3)))
    grid = Image.fromarray(tall.astype('u1')*255).resize((frame.w, frame.h), Image.BILINEAR)
    return np.asarray(grid) > 90


def spread(values, weight):
    """Fill cells without weight from the nearest ones that have it, at the finest scale that reaches."""
    if min(weight.shape) < 4 or weight.min() > .999:
        total = max(1e-6, float(weight.sum()))
        mean = (values*weight[..., None]).sum((0, 1))/total
        return np.where(weight[..., None] > 1e-3, values, mean)
    h, w = weight.shape
    pad = ((0, h % 2), (0, w % 2))
    k = np.pad(weight, pad)
    c = np.pad(values*weight[..., None], (*pad, (0, 0)))
    def halve(a):
        return a[::2, ::2]+a[1::2, ::2]+a[::2, 1::2]+a[1::2, 1::2]
    sums = halve(k)
    small = spread(halve(c)/np.maximum(sums, 1e-6)[..., None], np.minimum(1, sums))
    up = np.stack([ndi.zoom(small[..., b], 2, order=1, grid_mode=True, mode='nearest')[:h, :w] for b in range(values.shape[2])], -1)
    return values*weight[..., None]+up*(1-weight[..., None])


def typical(frame, field, sure, percent):
    """A percentile of the visible field within about three metres."""
    step = max(1, round(.4*frame.scale))
    h, w = field.shape[0]//step*step, field.shape[1]//step*step
    cells = lambda a: a[:h, :w].reshape(h//step, step, w//step, step).mean((1, 3))
    weight = cells(sure.astype('f4'))
    small = cells(np.where(sure, field, 0))/np.maximum(weight, 1e-6)
    small = spread(small[..., None], np.minimum(1, weight*3))[..., 0]
    small = ndi.gaussian_filter(ndi.percentile_filter(small, percent, size=17), 2)
    grid = Image.fromarray(small.astype('f4'), 'F').resize((field.shape[1], field.shape[0]), Image.BILINEAR)
    return np.asarray(grid)


def car_outline(car, margin=.35):
    x, z, yaw, _, length, width = car[:6]
    t = np.radians(yaw)
    c, s = np.cos(t), np.sin(t)
    a, b = width/2+margin, length/2+margin
    return [(x+c*u+s*v, z+s*u-c*v) for u, v in ((-a, -b), (-a, b), (a, b), (a, -b))]


def clean(name):
    frame, plan = Frame(name), json.loads(PLAN.read_text())
    image = np.asarray(frame.photo).astype('f4')/255
    value = image @ np.array([.299, .587, .114], 'f4')
    r, g, b = np.moveaxis(image, 2, 0)
    water = frame.fill(plan['water'])
    # The canal keeps its banks and its water.
    west, north, east, south = frame.box
    z = north+(np.arange(frame.h)+.5)/frame.scale
    x = west+(np.arange(frame.w)+.5)/frame.scale
    canal = np.abs(z[:, None]+34.5-.037*x[None]) < 5.5
    # The sports ground west of the homes has no cars and few shadows.
    kept = water | canal | frame.fill(plan['keep'])

    soft = frame.blur(value, .12)
    shadow = (soft < .30) & (frame.blur(b-r, .12) > .012) | (soft < .13)
    shadow = frame.grow(ndi.binary_opening(shadow, iterations=1), .45)
    cars = frame.fill([car_outline(c) for c in plan['parked']+plan['trailers']+plan['traffic']+plan['distant']])
    roofs = frame.fill(outlines(), .9)
    hidden = (shadow | cars | roofs | frame.grow(raised(frame), .7)) & ~kept

    # Grass and bare soil are greener or browner than paving of any age.
    green = frame.blur(g-.5*(r+b), .2)
    brown = frame.blur(r-b, .2)
    grass = (green > .022) | (brown > .115) & (soft < .68)
    seen = ~hidden
    share = spread(grass.astype('f4')[..., None], seen.astype('f4'))[..., 0]
    share[seen] = grass[seen]
    for key, level in (('paved', 0.), ('lawn', 1.)):
        share[frame.fill(plan[key]) & hidden] = level
    share[frame.fill(plan['beds'])] = 1
    offset = x[None]+.036*z[:, None]
    share[(offset > -5.1) & (offset < 26.9)] = 0
    lawn = frame.blur(share, .22) > .5
    beds = frame.fill(plan['beds'])
    # Round off the ragged edges that shadows leave. The traced beds stay as they are.
    # A quarter of a metre is fine enough here, and the outline is blurred again later.
    step = max(1, round(frame.scale/4))
    coarse = np.asarray(Image.fromarray(lawn.astype('u1')*255).resize((frame.w//step, frame.h//step), Image.BOX)) > 127
    def kernel(cells, metres):
        inner = ndi.distance_transform_edt(cells) > metres*frame.scale/step
        return ndi.distance_transform_edt(~inner) <= metres*frame.scale/step
    coarse = ~kernel(~kernel(coarse, .8), .8)
    lawn = np.asarray(Image.fromarray(coarse.astype('u1')*255).resize((frame.w, frame.h), Image.BICUBIC)) > 127
    lawn |= beds
    # Beside a bed, only a real verge counts as grass.
    fringe = lawn & ~beds & ~frame.fill(plan['lawn'])
    labels, count = ndi.label(fringe)
    sizes = np.bincount(labels.ravel(), minlength=count+1)
    small = sizes < 16*frame.scale**2
    small[0] = False
    lawn &= ~small[labels]
    # Between the homes most of the ground is hidden, so the streets and driveways
    # are traced and the rest is yard. The canal banks are ground cover throughout.
    wet = water | (np.abs(z[:, None]+34.5-.037*x[None]) < 2.8)
    def traced(region, paving, cars=()):
        nonlocal lawn
        inside = frame.fill(plan[region]) & ~wet
        paved = frame.fill(plan[paving]) | frame.fill([car_outline(c, .55) for c in cars])
        paved = frame.blur(paved, .45) > .5
        lawn = np.where(inside, ~paved, lawn)
    traced('yards', 'drives', plan['parked'])
    traced('banks', 'tracks')
    # Remove specks smaller than a few square metres from both sides.
    for wanted in (True, False):
        labels, count = ndi.label(lawn == wanted)
        sizes = np.bincount(labels.ravel(), minlength=count+1)
        small = sizes < 5*frame.scale**2
        small[0] = False
        lawn ^= small[labels] & ~beds

    out = image.copy()
    for kind in (True, False):
        here = lawn == kind
        # Compare each point with the typical tone within a few metres. What stands
        # out is a car, a pole, a kerb stone or the edge of a shadow.
        sure = seen & (grass == kind) & here
        usual = typical(frame, value, sure, 68)
        tint = typical(frame, b-r, sure, 35)
        if kind:
            # Decking, tarpaulins, plastic and flowering trees are no colour that grass takes.
            sure &= (r-g < .09) & (b-g < .015) & (r-b < .27)
            sure &= (soft > usual-.075) & (soft < usual+.13) & (frame.blur(b-r, .12) < tint+.09)
        else:
            sure &= (np.abs(soft-usual) < .075) & (np.abs(frame.blur(b-r, .12)-np.minimum(tint, .02)) < .045)
        sure = ndi.binary_erosion(ndi.binary_opening(sure), iterations=max(1, round(.15*frame.scale)))
        tone = spread(image, sure.astype('f4'))
        # Neighbouring samples only. The renderer adds the finer grain.
        tone = np.stack([frame.blur(tone[..., k], .25) for k in range(3)], -1)
        weight = np.clip(ndi.distance_transform_edt(sure)/(.5*frame.scale), 0, 1)[..., None]
        mixed = image*weight+tone*(1-weight)
        out[here] = mixed[here]
    # The traced stall lines are drawn sharply. Take out their blurred copies.
    lots = frame.fill(plan['lots']) & ~lawn
    # A third of the resolution is enough for a filter this wide.
    step = max(1, round(frame.scale/3.3))
    small = np.asarray(Image.fromarray((out*255).astype('u1')).resize((frame.w//step, frame.h//step), Image.BOX))
    size = max(3, round(.8*frame.scale/step) | 1)
    small = np.stack([ndi.gaussian_filter(ndi.percentile_filter(small[..., k], 40, size=size).astype('f4'), .9) for k in range(3)], -1)
    flat = np.stack([np.asarray(Image.fromarray(small[..., k], 'F').resize((frame.w, frame.h), Image.BILINEAR)) for k in range(3)], -1)/255
    edge = np.clip(frame.blur(lots, .3), 0, 1)[..., None]
    out = out*(1-edge)+flat*edge
    # Grass that was only seen in shade comes out grey. Give it a little green.
    pale = np.clip(.034-(out[..., 1]-.5*(out[..., 0]+out[..., 2])), 0, .03)*lawn*(out[..., 0]-out[..., 2] < .115)
    pale = frame.blur(pale, .4)
    out += pale[..., None]*np.array([-.45, .5, -.9], 'f4')
    # Paving is grey. What colour is left there comes from awnings and cars.
    grey = (out @ np.array([.299, .587, .114], 'f4'))[..., None]*np.array([1.006, 1., .985], 'f4')
    vivid = np.clip((out.max(2)-out.min(2)-.05)/.07, 0, 1)*~lawn*(x[None] > -200)
    out = out*(1-vivid[..., None])+grey*vivid[..., None]
    out[kept] = image[kept]
    pixels = Image.fromarray((np.clip(out, 0, 1)*255+.5).astype('u1'))
    pixels.resize(frame.size, Image.LANCZOS).save(DATA/f'{name}-clean.webp', quality=80, method=6)

    # Signed distance to the edge of the grass, positive on the grass.
    away = ndi.distance_transform_edt(lawn)-ndi.distance_transform_edt(~lawn)
    away = frame.blur(away/frame.scale, .12)
    level = np.clip(away/frame.reach*127+128, 1, 255)
    edges = Image.fromarray(level.astype('f4'), 'F').resize(frame.mask, Image.BILINEAR)
    gray = np.asarray(edges).round().astype('u1')
    Image.fromarray(np.stack([gray]*3, -1)).save(DATA/f'{name}-edges.webp', lossless=True, method=6)
    print(name, 'hidden %.0f%%' % (100*hidden.mean()), 'grass %.0f%%' % (100*lawn.mean()), flush=True)


if __name__ == '__main__':
    names = [a for a in sys.argv[1:] if a in FRAMES] or list(FRAMES)
    with ProcessPoolExecutor(2) as pool:
        list(pool.map(clean, names))
