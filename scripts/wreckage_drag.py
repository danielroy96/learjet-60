"""Is 3-30 kg/m2 a fair typical mass per drag area for wreckage? See docs/wreckage-drag.md.

  python scripts/wreckage_drag.py            compare published values
  python scripts/wreckage_drag.py --release  also refit the release times (about 90 seconds, needs LJ_CACHE)
"""
import argparse
import json
from multiprocessing import Pool
from pathlib import Path

import numpy as np

import shared_release as S

OUT = Path("public/data/wreckage-drag.json")
PSF = 0.45359237 / 0.3048**2  # kg/m2 in one lb/ft2
# China Airlines 611, ASC-AOR-05-02-001 volume 1, table 2.9-1, pp. 213-214. Piece, lb/ft2, group,
# then pounds and face area in m2 where the table gives both for one flat piece.
CI611 = [
    ("1201", 3.80, "skin", None, None), ("1281/1282", 1.75, "skin", 75, 4 * 1.7), ("2011", 2.40, "skin", None, None),
    ("738", 3.20, "skin", 399, 10 * 5), ("740/767", 2.10, "skin", None, None), ("768", 2.00, "skin", None, None), ("789", 2.00, "skin", None, None),
    ("2030", 5.00, "door", None, None), ("2034", 8.00, "door", None, None), ("640", 5.00, "door", None, None), ("723", 20.00, "door", None, None),
    ("741", 10.00, "door", 777, 5 * 4), ("751", 13.00, "door", 539, 8 * 2),
    ("870", 25.00, "floor", None, None), ("630", 15.00, "tail", None, None),
]
# Columbia, CAIB report volume II, appendix D.16, figure 2-6, p. 479. Bar heights read from the chart, to about 20.
COLUMBIA = {0.01: 80, 0.06: 20, 0.1: 505, 0.18: 115, 0.32: 630, 0.56: 1255, 1: 2520, 1.78: 2840, 3.16: 2340, 5.62: 980, 10: 1420, 17.8: 1230, 31.6: 855, 56.2: 485, 100: 125, 178: 20}
# Learjet 60 aileron sheet, 0.025-0.040 in, against the 747 skin and frame of piece 1281/1282.
SHEET = 1.77, 2.82


def compare():
    b = {k: np.array([r[1] for r in CI611 if r[2] == k]) * PSF for k in ("skin", "door")}
    every = np.array([r[1] for r in CI611]) * PSF
    size, n = np.log10(np.array(list(COLUMBIA)) * PSF), np.array(list(COLUMBIA.values()))
    # Spread each bar evenly over its quarter-decade bin.
    edge = np.r_[size - 0.125, size[-1] + 0.125]
    share = np.r_[0, np.cumsum(n)] / n.sum()
    low, mid, high = 10 ** np.interp([0.16, 0.5, 0.84], share, edge)
    cd = {r[0]: round(r[3] * 0.45359237 / r[4] / (r[1] * PSF), 2) for r in CI611 if r[3]}
    heavy = 75 * 0.45359237 / (4 * 1.7)
    thin = [b["skin"].min() * SHEET[0] / heavy, b["skin"].max() * SHEET[1] / heavy]
    r1 = lambda v: np.round(v, 1).tolist()  # noqa: E731
    lo, hi = np.log10(S.MAIN["middle"])
    return dict(ci611=dict(skin=r1([b["skin"].min(), np.median(b["skin"]), b["skin"].max()]), door=r1([b["door"].min(), np.median(b["door"]), b["door"].max()]),
                           all=r1([every.min(), np.median(every), every.max()]), spread=round(float(np.log10(every).std(ddof=1)), 2), drag=cd),
                columbia=dict(read=int(n.sum()), stated=15470, middle=r1([low, mid, high]), spread=round(float(np.log10(high / low) / 2), 2)),
                thin=r1(thin), used=dict(middle=S.MAIN["middle"], centre=round(float(10 ** ((lo + hi) / 2)), 1), scatter=S.MAIN["scatter"]))


def cases(d):
    """Fixed from the published values before any refit."""
    c, n = d["ci611"], d["columbia"]
    return {
        "747 skin pieces": {"middle": (c["skin"][0], c["skin"][2])},
        "all 747 pieces": {"middle": (c["all"][1],) * 2, "scatter": (c["spread"],) * 2},
        "Columbia fragments": {"middle": (n["middle"][1],) * 2, "scatter": (n["spread"],) * 2},
        "747 skin scaled to Learjet sheet": {"middle": tuple(d["thin"])},
    }


def fit(job):
    name, change, seed = job
    return name, S.chain(S.Problem(S.load(), S.targets(), **change), seed, 1200, 240)


def release(d):
    todo = cases(d)
    with Pool(8, maxtasksperchild=1) as pool:
        got = pool.map(fit, [(k, v, s) for k, v in todo.items() for s in (1, 2, 3)], 1)
    out = {}
    for name, change in todo.items():
        s = S.summary(S.Problem(S.load(), S.targets(), **change), [r for k, r in got if k == name])
        out[name] = {"assumed": change, **{k: s[k] for k in ("first", "last", "pieces", "beta", "best", "agree")}}
        print(f"{name:34s} first", s["first"], "last", s["last"], "best", s["best"], "agree", s["agree"], "beta", [v[1] for v in s["beta"].values()], flush=True)
    return out


if __name__ == "__main__":
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--release", action="store_true")
    new = compare()
    print(json.dumps(new, indent=1))
    if a.parse_args().release:
        new["release"] = release(new)
    file = json.loads(OUT.read_text()) if OUT.exists() else {}
    OUT.write_text(json.dumps(file | new, separators=(",", ":")) + "\n")
