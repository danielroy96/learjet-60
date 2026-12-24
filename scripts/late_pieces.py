"""Do the last three pieces keep their release times if the jet descended more slowly? See docs/late-pieces.md.

Run from the project root with LJ_CACHE holding the prepared atmosphere, launches and responses.
  python scripts/late_pieces.py
"""
import json
import subprocess
import sys
import types
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

try:
    import eccodes  # noqa: F401
except ImportError:  # only needed to read raw weather files, which this does not do
    sys.modules["eccodes"] = types.ModuleType("eccodes")
import numpy as np

import shared_release as S

OUT = Path("public/data/late-pieces.json")
FROM, CONTACT, CENTRE = 64164.0, 64173.15, 8.4  # s, s, m above site at contact
LATE = (5, 6, 7)


def paths(rows):
    """Launch states from FROM on, with the descent replaced by a steady one."""
    late = rows[:, 0] >= FROM
    t = rows[late, 0]
    out = {"as published": rows}
    slope, start = np.polyfit(np.r_[t, CONTACT], np.r_[rows[late, 3], CENTRE], 1)
    for name, down, height in (("steady line", -slope, start + slope * t), ("283 m/s to contact", 283.0, CENTRE + 283.0 * (CONTACT - t))):
        new = rows.copy()
        new[late, 3], new[late, 6] = height, -down
        out[name] = new
    return out


def shifts():
    """How far each landing point moves when only the launch state changes."""
    import drift
    rows = np.loadtxt(S.CACHE / "lj-launches")
    pick = S.TIMES >= FROM
    base, out, info = None, {}, {}
    for name, table in paths(rows).items():
        q = np.column_stack([S.TIMES[pick]] + [np.interp(S.TIMES[pick], table[:, 0], table[:, k]) for k in range(1, 7)])
        cases = np.zeros((len(q) * len(S.BETA), 7))
        cases[:, 0] = np.tile(S.BETA, len(q))
        land = drift.invoke(np.repeat(q, len(S.BETA), axis=0), cases)[:, :2].reshape(len(q), len(S.BETA), 2)
        base = land if base is None else base
        full = np.zeros((len(S.TIMES), len(S.BETA), 2))
        full[pick] = np.nan_to_num(land - base)
        out[name] = full
        moved = np.linalg.norm(land - base, axis=2)[:, S.BETA < 60]
        info[name] = dict(down=round(float(-np.median(q[:, 6])), 1), moved=np.round(np.nanpercentile(moved, [50, 95, 100]), 1).tolist(),
                          height_change=np.round([np.min(q[:, 3] - np.interp(q[:, 0], rows[:, 0], rows[:, 3])), np.max(q[:, 3] - np.interp(q[:, 0], rows[:, 0], rows[:, 3]))], 0).tolist())
    return out, info


def fit(job):
    name, shift, seed = job
    r = S.load()
    r["base"] = r["base"] + shift
    return name, S.chain(S.Problem(r, S.targets()), seed, 1500, 300)


def pressure(times, downs):
    """Dynamic pressure in kPa and Mach from the site's own atmosphere and horizontal speed."""
    code = """
        import {readFileSync} from 'node:fs'
        import {derive} from './src/data.js'
        import {performanceAt} from './src/performance.js'
        const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json')),d={rows:derive(read('a9ab17').trace),air:read('air')}
        const [times,downs]=JSON.parse(process.argv[1])
        console.log(JSON.stringify(times.map(t=>{const p=performanceAt(d,t)
          return [[p.q,p.mach],...downs.map(w=>{const v=Math.hypot(p.horizontal,-w-p.up);return [.5*p.density*v*v/1000,v/Math.sqrt(1.4*287.05*p.temp)]})]})))
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code, json.dumps([list(map(float, times)), downs])]))


def main():
    began = perf_counter()
    moved, info = shifts()
    jobs = [(k, v, s) for k, v in moved.items() for s in (1, 2, 3)]
    with Pool(6) as pool:
        got = pool.map(fit, jobs, 1)
    out = {"from": FROM, "contact": CONTACT, "cases": {}}
    for name in moved:
        s = S.summary(S.Problem(S.load(), S.targets()), [r for k, r in got if k == name])
        out["cases"][name] = info[name] | {k: s[k] for k in ("first", "last", "pieces", "best", "agree")}
        print(name, info[name], "first", s["first"], *[(i + 1, s["pieces"][str(i + 1)]) for i in LATE], "best", s["best"], "agree", s["agree"], flush=True)
    # Pressure at the middle and ends of each piece's range, with the descent from two cameras.
    downs = [279.0, 283.0, 293.0]
    out["pressure"] = {}
    for i in LATE:
        spans = out["cases"]["283 m/s to contact"]["pieces"][str(i + 1)]
        rows = np.array(pressure(spans, downs))
        out["pressure"][str(i + 1)] = dict(times=spans, five_second=rows[:, 0].round(3).tolist(), slower=rows[:, 1:].round(3).tolist(), downs=downs)
        print(i + 1, spans, "five-second", rows[:, 0].round(2).tolist(), "slower", rows[:, 1:, 0].round(1).tolist())
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")


if __name__ == "__main__":
    main()
