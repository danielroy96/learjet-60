"""Read the parked cars beyond the site photograph from the half-metre one.

The rows of bays are traced by hand. Along each, the photograph decides where a car
stands and what colour it is. Private driveways are left out, where a car cannot be
told from a shed or a shadow. The cars become the `outer` list in src/streetPlan.json.
public/terrain/local-cars.webp holds the paving that covers their flat images.

Run from the repository root after scripts/terrain_fetch.py. See docs/terrain.md.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

from street_surface import DATA, car_outline, outlines, spread
from terrain import CACHE

WEST, NORTH, SIZE = -1200, -900, 1800
# First and last bay centre of each row, east and south of the impact in metres.
ROWS = [
    # Shopping plaza
    (-196, -784.5, -163, -783), (-206, -777.7, -163, -777), (-147, -782, -112, -781), (-147, -774.5, -112, -774), (-90, -779, -40, -778.5),
    (-91, -773.5, -40, -773), (-93, -760.6, -77, -760.4), (-204, -764, -164, -763.5), (-209, -758, -164, -757.5), (-211, -744.6, -165, -744),
    (-212, -738.2, -165, -738), (-127, -742.5, -114, -742.3), (-127, -736, -114, -736), (-205, -723.6, -167, -723), (-198, -717.9, -165, -717),
    (-151, -720, -131, -718.5), (-183, -703, -163, -702.5), (-154, -697.6, -109, -697), (-56, -693.5, -36, -693.5), (-152, -683.7, -114, -683.3),
    (-150, -677.8, -120, -677.6), (-92, -677, -76, -677), (-152, -665, -125, -664.4), (-147, -658.2, -116, -658), (-148, -644.4, -140, -644.2),
    (-153, -638.6, -127, -638), (-154, -625, -129, -624.6), (-152, -618.5, -130, -618.2), (-154, -605, -126, -604.6), (-154, -598.4, -127, -598),
    (-150, -585.2, -130, -584.8), (-156, -579.4, -130, -579), (-156, -565, -135, -564.6), (-188, -561.5, -177, -561.5), (-110, -556, -110, -550),
    # High school
    (-693, 39, -693, 52), (-687, 37, -687, 54), (-695, 59, -695, 83), (-688.5, 57, -688.5, 84), (-673, 37, -673, 54), (-667.4, 37, -667.4, 54),
    (-673.7, 59, -673.7, 85), (-668.4, 59, -668.4, 85), (-653.5, 39, -653.5, 55), (-648, 38, -648, 55), (-655, 59, -655, 85), (-649, 59, -649, 85),
    (-634, 37, -634, 46), (-634.5, 60, -634.5, 85), (-656, 106, -656, 121), (-596, 103, -596, 131), (-611, 111, -611, 126), (-620.2, 167, -620.2, 184),
    (-614, 172, -614, 181), (-600, 164, -600, 200), (-594.4, 164, -594.4, 191), (-580.4, 165, -580.4, 210), (-575, 165, -575, 228),
    (-563.5, 230, -563.5, 262), (-553, 222, -553, 240), (-554.4, 252, -554.4, 276), (-547, 170, -547, 187),
    # Shops and offices to the south-west
    (-616, 335, -603, 335.4), (-630, 351, -573, 352.5), (-656, 282, -656, 297), (-771.7, 272, -771.7, 304), (-766, 252, -746, 252), (-784.4, 273, -784.4, 281),
    (-703, 258.4, -690, 258.6),
    # Apartments north of the canal
    (-763, -438, -710, -437), (-705, -443, -689, -443), (-765, -411.2, -692, -410.8), (-688, -425, -688, -421), (-739, -362, -688, -361.4),
    (-744, -337, -681, -336), (-749.5, -355, -749.5, -344), (-742, -287.5, -690, -286.5), (-742, -262.5, -695, -261.6), (-747.7, -284, -747.7, -267),
    (-751, -214.4, -691, -213.6), (-757, -188.6, -709, -187.8), (-652.7, -173, -652.7, -142), (-653, -134, -653, -112), (-627, -169, -627, -142),
    (-628, -134, -628, -112), (-574, -167, -574, -140), (-575, -132, -575, -112), (-549.4, -170, -549.4, -140), (-551, -132, -551, -112),
    (-645, -282, -645, -232), (-752.7, -132, -752.7, -112), (-747, -138.7, -704, -138), (-543, -290, -543, -286), (-587, -479, -529, -478.6),
    (-616, -430.8, -544, -429.6), (-613, -405.8, -543, -404), (-624, -355.4, -544, -353.8), (-625, -332.8, -546, -331.4), (-445, -491, -411, -490.4),
    (-463, -467.6, -411, -466.8), (-460, -416, -412, -415.4), (-478, -392.4, -419, -391.4), (-407, -411, -407, -397),
    # Apartments to the north-west
    (-1154, -858.6, -1120, -858.2), (-1115, -858.2, -1081, -857.6), (-1153, -835, -1121, -834.8), (-1119, -834.6, -1097, -833.4), (-1159.3, -850, -1159.3, -844),
    (-1076.7, -853, -1076.7, -828), (-1027.7, -873, -1027.7, -845), (-1028.5, -837, -1029, -809), (-1003, -873, -1003, -845), (-1003.4, -837, -1003.4, -812),
    (-1155, -783, -1103, -782), (-1157, -759.6, -1107, -758), (-1161.3, -777, -1161.3, -766), (-1157, -709.4, -1104, -708), (-1163, -703, -1163, -694),
    (-1157, -685, -1105, -684), (-1160, -634.6, -1107, -633.4), (-1160, -609.4, -1112, -608.8), (-1166, -621, -1166, -616), (-1162, -559.4, -1115, -558.6),
    (-1163, -535.4, -1109, -534.6), (-1168, -553, -1168, -540), (-1175, -484, -1120, -482.8), (-1034, -650.4, -965, -648), (-1037, -626.4, -970, -624.6),
    (-1039.6, -645, -1039.6, -634), (-1031, -578.8, -973, -577.6), (-1035, -554, -969, -552.8), (-1042, -571, -1042, -561), (-1036, -506, -979, -504.4),
    (-1044, -503, -1044, -485), (-973, -501, -973, -482), (-1031, -481.4, -978, -480.6), (-889, -687.2, -846, -686.4), (-902, -663.8, -850, -662.6),
    (-901, -613.6, -850, -613), (-903, -590, -849, -588), (-844, -608, -844, -592), (-904, -540, -847, -538.4), (-903, -514, -863, -512.6),
    (-847, -534, -847, -512), (-909, -851, -871, -850.6), (-853, -850.4, -815, -849.8), (-949, -837.8, -872, -835), (-873, -835, -799, -832.4),
    (-895, -763.4, -827, -762), (-897, -738.6, -828, -737.4), (-820.7, -757, -820.7, -742), (-980, -762, -973, -761.6),
    # Apartments to the west
    (-1120, -381.4, -1021, -378.8), (-1134, -357.4, -1020, -353.6), (-1013.7, -375, -1013.7, -360), (-1133, -305.8, -1038, -304), (-1120, -281, -1038, -277.6),
    (-1031, -296, -1031, -286), (-1130.6, -214, -1131.4, -180), (-1106.7, -212, -1107.4, -178), (-1132.6, -159, -1133, -130), (-1108, -158, -1108.6, -130),
    (-1056.7, -211, -1057.2, -177), (-1057.6, -155, -1058, -123), (-1032.6, -211, -1033.2, -177), (-1034, -155, -1034.6, -123), (-983.7, -242, -984.4, -226),
    (-984.3, -203, -984.8, -186),
    # East side and the junction to the south
    (60, -636.7, 108, -636), (67, -622.7, 110, -622.7), (52.3, -606, 52.3, -597), (52, -574, 51.4, -538), (66.3, -609, 66.3, -594), (122.3, -619, 121, -571),
    (108, -607, 108, -594), (72, -594.7, 104, -594), (66, -562, 118, -562), (-101.5, 378.3, -80, 379.4), (-98, 385, -80, 385.6), (-73.8, 379, -73.8, 388),
    (-73.4, 393, -73.4, 404), (-67.5, 381, -67.5, 385), (-67.5, 395, -67.5, 404), (-58, 382, -42, 382), (-58, 387.4, -44, 387.6), (-94, 401.8, -76, 401.8),
    (-58, 403, -44, 403), (-25, 388, -25, 405), (-148, 376, -109, 376), (103.8, 414, 103.8, 433),
]


def read(least=.125):
    photo = np.asarray(Image.open(CACHE/'local.jpg').convert('RGB')).astype('f4')/255
    k = photo.shape[0]/SIZE
    draw = np.random.default_rng(8)

    def patch(x, z, turn, long, wide):
        c, s = np.cos(turn), np.sin(turn)
        u, w = np.meshgrid(np.linspace(-wide/2, wide/2, 7), np.linspace(-long/2, long/2, 13))
        px, pz = (x+c*u+s*w-WEST)*k-.5, (z+s*u-c*w-NORTH)*k-.5
        i, j = np.floor(px).astype(int), np.floor(pz).astype(int)
        a, b = (px-i)[..., None], (pz-j)[..., None]
        return ((photo[j, i]*(1-a)+photo[j, i+1]*a)*(1-b)+(photo[j+1, i]*(1-a)+photo[j+1, i+1]*a)*b).reshape(-1, 3)
    cars, tried = [], []
    for x0, z0, x1, z1 in ROWS:
        run = np.hypot(x1-x0, z1-z0)
        along = np.arctan2(z1-z0, x1-x0)
        n = int(run/.25)+1
        spots, score = [], np.zeros(n)
        for q in range(n):
            t = q/max(1, n-1)
            x, z = x0+(x1-x0)*t, z0+(z1-z0)*t
            p = patch(x, z, along, 3.8, 1.3)
            light = p @ [.299, .587, .114]
            red, green, blue = p.T
            # Bright glass-and-metal contrast along the body, or a strong colour. A
            # shaded or empty bay is even from end to end, and shaded asphalt is blue.
            strong = np.where((red > blue+.04) | (light > .42), p.max(1)-p.min(1)-.06, 0)
            score[q] = light.std()+.6*np.clip(strong, 0, 1).mean()
            # Planted islands and the paths across them are green or sandy.
            if ((green > blue+.07) & (red < green+.10)).mean() > .3:
                score[q] = 0
            spots.append((x, z, p, light))
        taken = []
        for q in np.argsort(-score):
            if score[q] < least:
                break
            if all(abs(q-o) >= 9.6 for o in taken):
                taken.append(q)
        for q in range(0, n, 11):
            tried.append((spots[q][0], spots[q][1], np.degrees(along), 0))
        for q in taken:
            x, z, p, light = spots[q]
            tone = np.median(p[light >= np.percentile(light, 55)], 0)
            if tone[1] > tone[0]+.03 and tone[1] > tone[2]+.03:
                continue
            # Rows meet at some corners, where two could claim the same car.
            if any(np.hypot(x-c[0], z-c[1]) < 2.3 for c in cars):
                continue
            if tone.mean() < .24:
                tone = np.array([.17, .18, .2])+draw.uniform(0, .06)
            kind = draw.random()
            size = (4.62, 1.86, 1.5) if kind < .5 else (4.8, 1.92, 1.72) if kind < .85 else (5.6, 1.98, 1.86)
            turn = round((np.degrees(along)+(180 if draw.random() < .4 else 0)+draw.uniform(-1.5, 1.5)) % 360)
            cars.append([round(float(x), 1), round(float(z), 1), turn, ''.join('%02x' % int(255*np.clip(v, 0, 1)) for v in tone), *size])
            tried.append((x, z, np.degrees(along), 1))
    return cars, tried


def cover(cars):
    """Paving over each car and the shadow beside it, and nothing elsewhere."""
    size = 1800
    photo = Image.open(CACHE/'local.jpg').convert('RGB').resize((size, size), Image.LANCZOS)
    image = np.asarray(photo).astype('f4')/255

    def fill(shapes):
        mask = Image.new('L', (size*2, size*2))
        draw = ImageDraw.Draw(mask)
        for shape in shapes:
            draw.polygon([((x-WEST)*2, (z-NORTH)*2) for x, z in shape], fill=255)
        return np.asarray(mask.resize((size, size), Image.BOX))/255
    body = fill([car_outline(c, .5) for c in cars])
    value = image @ np.array([.299, .587, .114], 'f4')
    # The sun stood in the south-east, so shadows lie up to three metres north-west.
    near = ndi.distance_transform_edt(body < .3) < 3.2
    dark = near & (value < ndi.percentile_filter(value, 60, size=15)-.07)
    mask = np.clip(body+ndi.gaussian_filter(dark.astype('f4'), .6), 0, 1)
    roofs = fill(outlines()) > .1
    mask[roofs] = 0
    r, g, b = np.moveaxis(image, 2, 0)
    paving = (mask < .02) & ~roofs & (g-.5*(r+b) < .02) & (r-b < .09)
    usual = ndi.percentile_filter(value, 45, size=21)
    paving &= np.abs(value-usual) < .09
    tone = spread(image, paving.astype('f4'))
    tone = np.stack([ndi.gaussian_filter(tone[..., k], .8) for k in range(3)], -1)
    alpha = np.clip(ndi.gaussian_filter(np.maximum(mask, ndi.grey_dilation(mask, 3)*.9), .5)*1.25, 0, 1)
    pixels = (np.dstack([np.clip(tone, 0, 1), alpha])*255+.5).astype('u1')
    # Constant colour where nothing shows keeps the file small.
    pixels[ndi.maximum_filter(alpha, 9) == 0] = (150, 150, 148, 0)
    Image.fromarray(pixels, 'RGBA').save(DATA/'local-cars.webp', quality=82, method=6, exact=True)


if __name__ == '__main__':
    cars, tried = read()
    cover(cars)
    path = Path('src/streetPlan.json')
    text = path.read_text()
    plan = json.loads(text)
    plan['outer'] = cars
    line = lambda v: json.dumps(v, separators=(',', ':'))
    path.write_text('{\n'+',\n'.join(' "%s": [\n  %s\n ]' % (k, ',\n  '.join(map(line, v))) for k, v in plan.items())+'\n}\n')
    print(len(cars), 'cars')
    if '--show' in sys.argv:
        Path(sys.argv[-1]).write_text(json.dumps([[float(v) for v in t] for t in tried]))
