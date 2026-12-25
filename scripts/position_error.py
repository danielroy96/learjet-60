"""How far wrong would the plotted recovery sites have to be to change the release times? See docs/position-error.md.

Uses the caches of shared_release.py and changes only the eight target points.
  python scripts/position_error.py            every case below
  python scripts/position_error.py --repeat   the cases that set the limits again, with other random numbers
"""
import argparse
import json
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import shared_release as S
import numpy as np

OUT = Path("public/data/position-error.json")
OVERSPEED = 64119.0
WAYS = {"N": 0, "NE": 45, "E": 90, "SE": 135, "S": 180, "SW": 225, "W": 270, "NW": 315}
# All fixed before running. Distances in m, stretch as a factor about the impact point, turns in degrees clockwise.
SHIFT = (500, 1000, 2000, 3000, 4000, 6000)
STRETCH = (0.8, 0.9, 0.95, 1.05, 1.1, 1.2)
TURN = (-20, -10, -5, -2, 2, 5, 10, 20)
ONE = (500, 1000, 2000)  # one site at a time, in four directions


def cases():
    out = {"main": ("main",)}
    out |= {f"shift {d} {w}": ("shift", d, w) for w in WAYS for d in SHIFT}
    out |= {f"stretch {k}": ("stretch", k) for k in STRETCH}
    out |= {f"turn {a}": ("turn", a) for a in TURN}
    out |= {f"site {i} {d} {w}": ("site", i, d, w) for i in range(1, 9) for w in ("N", "E", "S", "W") for d in ONE}
    return out


def step(distance, way):
    a = np.radians(WAYS[way])
    return distance * np.array([np.sin(a), np.cos(a)])


def moved(case):
    """The eight sites, east and north of the impact point, with one kind of error added."""
    g, kind = S.targets(), case[0]
    if kind == "shift":
        g = g + step(*case[1:])
    elif kind == "stretch":
        g = g * case[1]
    elif kind == "turn":
        a = np.radians(case[1])
        g = np.column_stack([g[:, 0] * np.cos(a) + g[:, 1] * np.sin(a), g[:, 1] * np.cos(a) - g[:, 0] * np.sin(a)])
    elif kind == "site":
        g[case[1] - 1] += step(*case[2:])
    return g


def begin(steps):
    """The plotted sites, fitted once in each worker, to compare every case against."""
    global DATA, PLAIN, BASE
    DATA = S.load()
    PLAIN = S.Problem(DATA, S.targets())
    BASE = S.chain(PLAIN, 91, steps, steps // 5, draws=False)[::2, -PLAIN.dim:]


def fit(job):
    name, seeds, steps = job
    p = S.Problem(DATA, moved(cases()[name]))
    rng = np.random.default_rng(0)
    if max(p.score(rng.normal(size=p.dim) * 0.7) for _ in range(20)) < -400:
        return name, {"case": cases()[name], "first": None}  # no simulated fall comes near one of the sites
    runs = [S.chain(p, s, steps, steps // 5) for s in seeds]
    s = S.summary(p, runs)
    # The two fits must favor similar winds for the comparison of scores to work. Checked after the first run.
    alike = s["wind_strain"] <= 1.5
    return name, {"case": cases()[name], "first": s["first"], "last": s["last"], "agree": s["agree"], "strain": s["wind_strain"],
                  "each": [np.round(np.percentile(x[:, :8].min(1), [5, 50, 95]), 2).tolist() for x in runs],
                  "fit": round(S.ratio(p, PLAIN, np.concatenate(runs)[::4, -p.dim:], BASE), 1) if alike else None}


def clock(t):
    t = int(round(t))
    return f"{t // 3600}:{t % 3600 // 60:02d}:{t % 60:02d}"


def run(names, seeds, steps, workers):
    out = {}
    with Pool(workers, begin, (steps,)) as pool:
        for name, v in pool.imap_unordered(fit, [(k, seeds, steps) for k in names], 1):
            out[name] = v
            print(f"{name:18s}", "no fit" if v["first"] is None else f"first {' '.join(map(clock, v['first']))} fit {v['fit']} strain {v['strain']} agree {v['agree']}", flush=True)
    return out


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repeat", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--steps", type=int, default=200)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    began = perf_counter()
    file = json.loads(args.output.read_text()) if args.output.exists() else {"cases": {}}
    if args.repeat:
        names = [k for k, v in file["cases"].items() if v["first"] and (k == "main" or v["case"][0] in ("shift", "site"))
                 and (k == "main" or abs(abs(v["first"][1] - file["cases"]["main"]["first"][1]) - 5) < 1 or abs(v["first"][0] - OVERSPEED) < 3)]
        file["repeat"] = run(names, (101, 111), args.steps, args.workers)
    else:
        names = [k for k in cases() if not args.only or k in args.only.split(",")]
        got = file["cases"] | run(names, (1, 11), args.steps, args.workers)
        file["cases"] = {k: got[k] for k in cases() if k in got}
        file["sites"] = S.targets().tolist()
    args.output.write_text(json.dumps(file, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")


if __name__ == "__main__":
    main()
