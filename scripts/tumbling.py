"""Tune the falling-section model to published drops of tumbling plates. See docs/tumbling.md.

  python scripts/tumbling.py            under a minute; writes public/data/tumbling.json, which section_fall.py reads
  python scripts/tumbling.py --release  refit all eight pieces as if every one tumbled steadily (needs LJ_CACHE)
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import numpy as np
from scipy.optimize import differential_evolution
from scipy.spatial.transform import Rotation as R

import section_fall as F

OUT = Path("public/data/tumbling.json")
# Wang, Hu, Xu & Wu (2013), J. Fluid Mech. 733, tables 3 and 4. By length over width: speed along the path over
# the speed at a drag coefficient of 1, turns per width traveled, and lift over drag. Card, 0.525 kg/m2, in still air.
LONG = np.array([2, 3, 4, 6, 8, 10.0])
WANG = {
    "tuned": dict(chord=0.04, inertia=9.2, speed=[.837, .825, .809, .780, .746, .724], turns=[.163, .183, .197, .214, .229, .241], glide=[.67, .89, 1.07, 1.24, 1.40, 1.49]),
    "held out": dict(chord=0.03, inertia=12.3, speed=[.870, .863, .864, .822, .794, .786], turns=[.154, .173, .181, .196, .207, .211], glide=[.60, .83, .97, 1.14, 1.23, 1.28]),
}
# Dupleich (1941), read from Wang et al., figure 3: length over width, drag over lift, sinking speed.
DUPLEICH = [(0.8, 1.97, .79), (0.9, 1.80, .77), (1.0, 1.66, .745), (1.6, 1.15, .615), (2.0, 1.00, .553), (2.5, .87, .50), (3.0, .75, .44),
            (2.0, 1.15, .65), (2.3, 1.00, .585), (2.6, .90, .545), (3.0, .84, .51), (3.0, .97, .61), (4.0, .78, .52), (5.0, .65, .43)]
RHO, CARD = 1.21, 0.525
NAMES = ("lag", "damp", "spin", "drive", "tip")
BOUNDS = [(0, 3), (.05, 1.5), (0, 3), (0, 1), (.4, 1.5)]
OLD = (1.0, .5, 0.0, 0.0, .7)
KEEP = 1.0  # accept settings whose mean squared miss is within this much of the best


def cards(theta, chord, long):
    lag, damp, spin, drive, tip = theta
    b = F.plate(len(long), 1.0, chord, 1.0, lag=lag, damp=damp, spin=spin, drive=drive, tip=tip, cd0=0.05)
    b[:, 3] = long * chord
    b[:, 1] = chord * b[:, 3]
    b[:, 0] = CARD * b[:, 1]
    b[:, 6], b[:, 7] = b[:, 0] * b[:, 3] ** 2 / 12, b[:, 0] * chord**2 / 12
    return b


def release(angle, tilt=None, rng=None):
    """Dropped from rest with the width `angle` degrees from vertical, as in the experiment."""
    n = len(angle)
    q = R.from_rotvec(np.c_[np.zeros(n), np.radians(90 - np.asarray(angle)), np.zeros(n)])
    if tilt:
        q = q * R.from_rotvec(np.c_[rng.normal(0, np.radians(tilt), n), np.zeros(n), rng.normal(0, np.radians(tilt), n)])
    s = np.zeros((n, 13))
    s[:, 2], s[:, 5], s[:, 6:10] = 1e6, -0.01, q.as_quat()[:, [3, 0, 1, 2]]
    return s


def steady(theta, w, m=6):
    """Speed, turns and glide once the motion has settled, each the middle of three release angles."""
    long = np.repeat(LONG[:m], 3)
    o = F.fall(cards(theta, w["chord"], long), release(np.tile([5, 10, 15], m)), limit=6.0, fixed=RHO)
    v = np.hypot(o[:, 3], o[:, 5])
    r = np.column_stack([v / np.sqrt(2 * CARD * 9.80665 / RHO), o[:, 7] * w["chord"] / 2 / np.pi / v, o[:, 5] / o[:, 3]])
    return np.median(r.reshape(m, 3, 3), 1)


def miss(theta, w=WANG["tuned"], m=3):
    """Mean squared miss for plates 2-4 times as long as wide, as ours are. Units: 5% speed, 10% turns, 15% glide."""
    r = steady(theta, w, m)
    d = [np.log(np.maximum(r[:, i], .005) / np.array(w[k][:m])) / u for i, (k, u) in enumerate([("speed", .05), ("turns", .1), ("glide", .15)])]
    return float(np.minimum(np.nan_to_num(np.array(d), nan=20) ** 2, 400).mean())


def three_meters(theta, height=3.0, n=100):
    """Share of slightly tilted cards still tumbling with a level axis over the lower half of the drop."""
    out = {}
    for long in (2, 4):
        rng = np.random.default_rng(3)
        s = release(rng.normal(10, 1, n), 3.0, rng)
        s[:, 2] = height
        o = F.fall(cards(theta, 0.04, np.full(n, float(long))), s, limit=100.0)
        tip = o[:, 7] * 0.02 / np.hypot(o[:, 3], o[:, 5])
        out[str(long)] = round(float(((tip > .25) & (o[:, 5] / o[:, 3] > .4)).mean()), 2)
    return out


def sinking():
    """Drag coefficient on face area that gives the published sinking speed, against length over width."""
    rows = [[a, 1 / (v * np.sin(np.arctan(1 / g))) ** 2, g] for w in WANG.values() for a, v, g in zip(LONG, w["speed"], w["glide"])]
    rows += [[a, 1 / v**2, 1 / t] for a, t, v in DUPLEICH]
    a = np.array(rows)
    a = a[a[:, 0] <= 5]
    x = np.log(a[:, 0])
    drag, glide = np.polyfit(x, np.log(a[:, 1]), 1), np.polyfit(x, np.log(a[:, 2]), 1)
    return dict(points=np.round(a, 2).tolist(), drag=np.round(drag, 3).tolist(), glide=np.round(glide, 3).tolist(),
                scatter=round(float(np.std(np.log(a[:, 1]) - np.polyval(drag, x))), 3))


# Fixed before the refit. Bare Learjet sheet of 1.8-2.8 kg/m2 at the published sinking speeds gives roughly
# 0.6-1.5 kg/m2 of drag area. Pieces with frames, core or fittings are heavier, so the typical value reaches 10.
LIGHT = {"every piece light": {"middle": (1.0, 10.0)}, "every piece light, wide sideways travel": {"middle": (1.0, 10.0), "side": 0.3}}


def fit(job):
    import shared_release as S
    name, seed = job
    return name, S.chain(S.Problem(S.load(), S.targets(), **LIGHT[name]), seed, 900, 180)


def fit_release_times():
    import shared_release as S
    with Pool(4) as pool:
        got = pool.map(fit, [(k, s) for k in LIGHT for s in (1, 2)], 1)
    out = {}
    for name, change in LIGHT.items():
        s = S.summary(S.Problem(S.load(), S.targets(), **change), [r for k, r in got if k == name])
        out[name] = {k: s[k] for k in ("first", "last", "pieces", "beta", "best", "agree")}
        print(name, s["first"], s["last"], s["best"], s["agree"], [v[1] for v in s["beta"].values()])
    return out


if __name__ == "__main__" and "--release" in sys.argv:
    file = json.loads(OUT.read_text())
    OUT.write_text(json.dumps(file | {"release": fit_release_times()}, separators=(",", ":")) + "\n")
elif __name__ == "__main__":
    began = perf_counter()
    best = differential_evolution(miss, BOUNDS, popsize=10, maxiter=30, seed=1, tol=1e-4, polish=False)
    rng, kept, tried = np.random.default_rng(5), [best.x.tolist()], 0
    width = np.array([b - a for a, b in BOUNDS])
    while len(kept) < 40 and tried < 1500:
        tried += 1
        t = np.clip(np.array(kept[rng.integers(len(kept))]) + rng.normal(0, .06, 5) * width, *np.array(BOUNDS).T)
        if miss(t) < best.fun + KEEP and min(three_meters(t, n=40).values()) >= .9:
            kept.append(t.tolist())
    print("kept", len(kept), "of", tried)
    r3 = lambda v: np.round(v, 3).tolist()  # noqa: E731
    out = dict(names=NAMES, best=r3(best.x), kept=r3(kept), sinking=sinking(), fits={})
    for name, theta in (("before", OLD), ("tuned", best.x)):
        out["fits"][name] = {k: dict(miss=round(miss(theta, w), 2), result=np.round(steady(theta, w), 2).tolist()) for k, w in WANG.items()}
        out["fits"][name]["three_meters"] = three_meters(theta)
        out["fits"][name]["twelve_meters"] = three_meters(theta, 12.0)
        print(name, json.dumps(out["fits"][name]))
    print("held-out miss of kept settings", np.round(np.percentile([miss(t, WANG["held out"]) for t in kept], [5, 50, 95]), 2))
    print("range", dict(zip(NAMES, np.round(np.percentile(kept, [0, 50, 100], axis=0).T, 2).tolist())))
    print({k: v for k, v in out["sinking"].items() if k != "points"})
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
