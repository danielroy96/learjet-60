"""Compare the vertical channels and check effective timing against height changes.

See docs/research-review.md. The CSV does not identify the source of a rate.
The archive can carry older values. Equal numbers need not be independent.
"""
import csv
import json
from datetime import datetime, timezone
from hashlib import sha256

import numpy as np

import velocity_timing as V
from fetch import path

OUT = V.DATA / 'vertical-timing.json'
BLOCKS = {"fit": (64116., 64143.), "earlier": (64093.34, 64113.)}
GRID = V.GRID
ABS_LIMIT = 32500.   # ft/min. Exclude the highest codes as in lift_history.py.


def read():
    timing = V.data("velocity-timing")
    origin = datetime.fromtimestamp(V.data("a9ab17")["timestamp"], timezone.utc)
    shift = timing["receiver"]["seconds"][1]
    for file in (V.DATA / "a9ab17.json", path("gr")):
        assert sha256(file.read_bytes()).hexdigest() == timing["sha256"][file.name]
    # t / GS / track / pressure altitude / geometric height / baro rate / geometric rate
    rows = [r for r in V.data("a9ab17")["trace"] if 64075 < r[0] < 64150]
    assert all(r[6] & 12 == 0 for r in rows)
    trace = np.array([[r[k] for k in (0, 4, 5, 3, 10, 7, 11)] for r in rows], float)
    assert np.isfinite(trace).all()
    messages = []
    with path('gr').open(newline='') as f:
        for r in csv.DictReader(f):
            t = (datetime.fromisoformat(r["Timestamp"]) - origin).total_seconds() + shift
            if 64075 < t < 64150 and r['vertical_rate']:
                messages.append([t, *(float(r[k] or 'nan') for k in ('ground_speed', 'track', 'vertical_rate'))])
    msg = np.array(messages)
    assert all((np.diff(a[:, 0]) > 0).all() for a in (msg, trace))
    return timing, trace, msg


def correspondence(trace, msg, lo, hi, gs=1., trk=.1):
    # No rate value is used to decide whether horizontal signatures match.
    dt = trace[:, :1] - msg[None, :, 0]
    same = ((abs(dt) <= 1.) & (abs(trace[:, 1:2] - msg[None, :, 1]) <= gs + 1e-9)
            & (abs(V.angle(trace[:, 2:3] - msg[None, :, 2])) <= trk + 1e-9))
    unique = same & (same.sum(axis=1)[:, None] == 1) & (same.sum(axis=0)[None, :] == 1)
    in_span = (trace[:, 0] >= lo) & (trace[:, 0] <= hi)
    i, j = np.where(unique & in_span[:, None])
    a, b = trace[i, 5] == msg[j, 3], trace[i, 6] == msg[j, 3]
    return {"rows": int(in_span.sum()), "candidate": int(np.any(same[in_span], axis=1).sum()),
            "unique": len(i), "different": int((trace[i, 5] != trace[i, 6]).sum()),
            "pressure_only": int((a & ~b).sum()), "geometric_only": int((b & ~a).sum()),
            "both": int((a & b).sum()), "neither": int((~a & ~b).sum())}


def integrate(series, a, b):
    t, v = series.T
    v = v[:, None] * (V.FT / 60)
    left, right = (x[None, :] + GRID[:, None] for x in (a, b))
    assert left.min() >= t.min() and right.max() <= t.max()
    return (V.primitive(t, v, right) - V.primitive(t, v, left))[:, :, 0]


def check_integrals(series, p, q, values):
    # Trapezoids independently split at every actual message.
    t, v = series.T
    for i in (0, 58, 100, 156, 200):
        for j in range(len(p)):
            a, b = p[j] + GRID[i], q[j] + GRID[i]
            points = np.r_[a, t[(t > a) & (t < b)], b]
            direct = np.trapezoid(np.interp(points, t, v), points) * V.FT / 60
            np.testing.assert_allclose(direct, values[i, j], atol=1e-8, rtol=0)


def compare(trace, series, height, span, horizontal, guard):
    """All offsets use identical spans. Do not integrate across saturation."""
    t, rates = series.T
    report = {}
    for block, (lo, hi) in BLOCKS.items():
        rows = trace[(trace[:, 0] >= lo) & (trace[:, 0] <= hi)]
        p = rows[rows[:, 0] <= hi - span]
        q = rows[np.argmin(abs(rows[:, 0] - p[:, :1] - span), axis=1)]
        valid = []
        for a, b in zip(p[:, 0], q[:, 0]):
            i, j = np.searchsorted(t, a - 1, side='right') - 1, np.searchsorted(t, b + 1, side='left')
            valid.append(i >= 0 and j < len(t) and a < b and max(abs(rates[i:j+1])) < ABS_LIMIT
                         and (not guard or max(np.diff(t[i:j+1])) <= 3.))
        p, q = p[valid], q[valid]
        assert len(p) > 0
        diff = integrate(series, p[:, 0], q[:, 0])
        if not guard:
            check_integrals(series, p[:, 0], q[:, 0], diff)
        err = diff - (q[:, height] - p[:, height]) * V.FT
        mae = np.median(abs(err), axis=1)
        best = GRID[np.argmin(mae)]
        shift = best if block == 'fit' else report["fit"]["best_s"]
        def metrics(u):
            ix = int(np.flatnonzero(GRID == u)[0])
            return {"offset_s": float(u), "median_m": round(float(mae[ix]), 3),
                    "rms_m": round(float(np.mean(err[ix]**2)**.5), 3),
                    "better": int((abs(err[ix]) < abs(err[100])).sum())}
        report[block] = {"count": len(p), "best_s": float(best), "zero": metrics(0.),
                         "aligned": metrics(shift), "horizontal": metrics(horizontal),
                         "profile_m": mae.round(4).tolist()}
    return report


def main():
    timing, trace, msg = read()
    control = timing['windows']['3']['fit']
    ranges = dict(BLOCKS, descent=(64093.34, 64143.))
    report = {'blocks': ranges, 'grid': [float(GRID[0]), float(GRID[-1]), .01],
              'alignment_s': timing['receiver']['seconds'][1],
              'pairs': {k: correspondence(trace, msg, *limits) for k, limits in ranges.items()},
              'narrow': {k: correspondence(trace, msg, *limits, .55, .06) for k, limits in ranges.items()}}
    for key, series, height, source in (
        ('geom', trace[:, [0, 6]], 4, 'trace'),
        ('pressure', trace[:, [0, 5]], 3, 'trace'),
        ('granular', msg[:, [0, 3]], 4, 'granular'),
        ('granular_pressure', msg[:, [0, 3]], 3, 'granular'),
    ):
        report[key] = {}
        for span in (2, 3, 5, 'guard'):
            out = compare(trace, series, height, span if span != 'guard' else 3,
                          control[source]['used_s'], span == 'guard')
            report[key][str(span)] = out
            print(key, span, [(v['count'], v['best_s'], *(v[j]['median_m'] for j in ('zero', 'aligned', 'horizontal')))
                              for v in out.values()], flush=True)
    print(report['pairs'], flush=True)
    OUT.write_text(json.dumps(report, separators=(',', ':'), allow_nan=False) + '\n')


if __name__ == '__main__':
    main()
