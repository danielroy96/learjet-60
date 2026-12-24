"""Find the colours of each modelled roof, without the trees and shadows over it.

The photographs show crowns, sun shadows and blurred plant on many roofs. Most roofs
have one or two colours of their own, which this takes from what lies in the sun.
public/terrain/roof-tones.bin has eight bytes for each building of buildings.bin:
two colours (red, green, blue), the direction of the longest wall in degrees and a spare.

Run from the repository root after scripts/roof_shapes.py. See docs/terrain.md.
"""
import numpy as np
from PIL import Image, ImageDraw

from street_surface import DATA
from terrain import CACHE

FRAMES = [('road', (-130, -170, 150, 190), 'road.jpg'), ('site', (-540, -350, 160, 350), 'site.jpg'), ('local', (-1200, -900, 600, 900), 'local.jpg')]


def buildings():
    """Outline, height of each corner and base, in metres."""
    raw = np.frombuffer((DATA/'buildings.bin').read_bytes(), '<i2').astype(int)
    at = 1
    for _ in range(raw[0]):
        rings, points, triangles, base = raw[at:at+4]
        at += 5
        first = raw[at]
        at += rings
        ring = raw[at:at+3*points].reshape(-1, 3)[:first]
        yield ring[:, [0, 2]]*.1, ring[:, 1]*.01, base*.01
        at += 3*points+3*triangles


def tones(pixels):
    """One or two colours in the sun."""
    light = pixels @ np.array([.299, .587, .114])
    r, g, b = pixels.T
    leaf = (g > b+.06) & (g > r-.015) | (g-.5*(r+b) > .05) & (b < g-.02)
    shade = (light < .33) & (b > r-.005) | (light < .16)
    lit = ~leaf & ~shade
    if lit.mean() < .1:
        # A dark roof, or one wholly in the shade.
        lit = ~leaf if (~leaf).mean() > .15 else np.ones(len(pixels), bool)
    p, v = pixels[lit], light[lit]
    centre = np.stack([np.median(p[v <= np.percentile(v, 30)], 0), np.median(p[v >= np.percentile(v, 70)], 0)])
    for _ in range(12):
        near = np.argmin(((p[:, None]-centre[None])**2).sum(2), 1)
        centre = np.stack([np.median(p[near == k], 0) if (near == k).any() else centre[k] for k in (0, 1)])
    share = np.array([(near == k).mean() for k in (0, 1)])
    main, other = np.argsort(-share)
    blue = centre[:, 2]-centre[:, 0]
    level = centre @ np.array([.299, .587, .114])
    apart = np.linalg.norm(centre[0]-centre[1]) > .11
    # The dimmer and bluer of the two is the shadow of a tree or a wall.
    if apart and level[0] < level[1]-.05 and blue[0] > blue[1]+.045 and share[1] > .12:
        return centre[1], centre[1]
    if not apart or share[other] < .2:
        return centre[main], centre[main]
    return centre[main], centre[other]


if __name__ == '__main__':
    photos = {name: np.asarray(Image.open(CACHE/file).convert('RGB')).astype('f4')/255 for name, _, file in FRAMES}
    out = []
    for ring, top, base in buildings():
        x, z = ring[0]
        # The same lean of the high school as in src/terrain.js.
        if -660 < x < -250 and -45 < z < 330:
            ring = ring-np.stack([(.30-.24*x*.001)*(top-base-.28), np.zeros(len(top))], 1)
        low, high = ring.min(0), ring.max(0)
        for name, (w, n, e, s), _ in FRAMES:
            if low[0] >= w and low[1] >= n and high[0] <= e and high[1] <= s or name == 'local':
                break
        photo = photos[name]
        k = photo.shape[1]/(e-w)
        a = np.maximum(0, np.floor((low-[w, n])*k).astype(int)-1)
        b = np.minimum([photo.shape[1], photo.shape[0]], np.ceil((high-[w, n])*k).astype(int)+2)
        mask = Image.new('L', tuple(int(v) for v in np.maximum(1, b-a)))
        line = [tuple(((p-[w, n])*k-a).tolist()) for p in ring]
        draw = ImageDraw.Draw(mask)
        draw.polygon(line, fill=255)
        inner = mask.copy()
        # Leave out the edge, where the walls and the ground show.
        ImageDraw.Draw(inner).line(line+line[:1], fill=0, width=max(1, round(1.2*k)))
        crop = photo[a[1]:b[1], a[0]:b[0]]
        inside = np.asarray(inner) > 0
        if inside.sum() < 12:
            inside = np.asarray(mask) > 0
        pixels = crop[inside] if inside.any() else crop.reshape(-1, 3)
        if not len(pixels):
            pixels = np.full((1, 3), .62)
        first, second = tones(pixels[::max(1, len(pixels)//6000)])
        step = np.roll(ring, -1, 0)-ring
        far = step[np.argmax(np.hypot(*step.T))]
        turn = round(np.degrees(np.arctan2(far[1], far[0]))) % 180
        out.append([*np.round(first*255), *np.round(second*255), turn, 0])
    np.array(out, 'u1').tofile(DATA/'roof-tones.bin')
    print(len(out), 'roofs')
