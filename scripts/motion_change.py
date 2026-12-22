"""Compare two local curve shapes at fixed times in the N722BD descent.

Run from the repository root. Put the Flightradar24 granular CSV in
$LJ_CACHE/lj-gr (default .cache/lj-gr). Only aggregate errors from that
source are exported. See docs/motion-change.md for interpretation.
"""
import csv
from datetime import datetime, timezone
import json
import os
from pathlib import Path

import numpy as np

DATA = Path("public/data")
START, END, STEP = 64126, 64154, .25
WIDTHS = (4, 6, 8)
CHANNELS = ("speed", "track", "height", "position")
COLUMNS = ["nBefore", "nAfter", "gsBefore", "gsAfter", "trackBefore", "trackAfter",
           "descentBefore", "descentAfter"] + [
    fit + key.title() for key in CHANNELS for fit in ("smooth", "joined")
]


def read(name):
    return json.loads((DATA / (name + ".json")).read_text())


def times_from_models():
    separate = {r["id"]: r["release"] for r in read("drift")["scenarios"]["main"]}
    pair = read("elevator")["pair"]

    def common(name):
        samples = pair[name]
        assert {r["id"] for r in samples} == {1, 5}
        assert len({r["release"] for r in samples}) == 1
        return samples[0]["release"]

    return dict(middle=separate[1], shared=common("latePair"),
                outboard=separate[5], early=common("earlyPair"))


def inputs():
    archive = read("a9ab17")
    zero = datetime.fromtimestamp(archive["timestamp"], timezone.utc)
    assert archive["r"] == "N722BD" and zero.isoformat() == "2026-11-01T00:00:00+00:00"
    reports = [r for r in archive["trace"] if 64080 < r[0] < 64163]
    # Groundspeed (kt), true track (deg), geometric height and local east/north (m).
    values = np.array([[r[0], r[4], r[5], r[10] * .3048,
                        (r[2] + 80.113077) * 99584, (r[1] - 26.632833) * 110798]
                       for r in reports])
    secondary = []
    cache = Path(os.environ.get("LJ_CACHE", ".cache"))
    with (cache / "lj-gr").open(newline="") as handle:
        for row in csv.DictReader(handle):
            if not row["ground_speed"] or not row["track"]:
                continue
            t = (datetime.fromisoformat(row["Timestamp"]) - zero).total_seconds()
            if 64080 < t < 64163:
                secondary.append([t, float(row["ground_speed"]), float(row["track"])])
    secondary = np.array(secondary)
    for data in (values, secondary):
        assert np.isfinite(data).all() and np.all(np.diff(data[:, 0]) > 0)
        assert np.max(np.abs(np.diff(data[:, 2]))) < 180  # No track wrap through north.
    return values, secondary


def select(series, center, width, shift=0.):
    dt = series[:, 0] + shift - center
    keep = abs(dt) <= width
    return dt[keep], series[keep, 1:]


def errors(dt, y, position=False, neighbours=False, combined=False):
    """Return held-out errors, rows by quantity, columns smooth then joined.

    The default comparison uses equal parameter counts. The optional
    combined model retains the smooth term and adds a change on top.
    Position and velocity remain continuous at the proposed split.
    """
    pos = np.maximum(dt, 0.)
    common = np.column_stack([np.ones_like(dt), dt])
    if position:
        common = np.column_stack([common, dt**2 / 2])
        extras = (dt**3 / 6, pos**2 / 2)
    else:
        extras = (dt**2 / 2, pos)
    smooth = np.column_stack([common, extras[0]])
    alternative = np.column_stack([smooth if combined else common, extras[1]])
    out = []
    for matrix in (smooth, alternative):
        residuals = []
        for i in range(len(dt)):
            keep = abs(np.arange(len(dt)) - i) > int(neighbours)
            coeff, _, rank, _ = np.linalg.lstsq(matrix[keep], y[keep], rcond=None)
            assert rank == matrix.shape[1]
            residuals.append(y[i] - matrix[i] @ coeff)
        out.append(residuals)
    return np.stack(out, axis=-1)


def rms(residuals):
    return np.sqrt(np.mean(residuals**2, axis=0))


def scores(dt, y, neighbours=False, combined=False):
    # For position combine squared east and north errors before the square root.
    velocity = rms(errors(dt, y[:, :2], neighbours=neighbours, combined=combined))
    location = rms(errors(dt, y[:, 2:], position=True, neighbours=neighbours, combined=combined))
    return np.vstack((velocity, location[0], np.hypot(location[1], location[2])))


def divided(pair):
    assert np.all(pair[:, 0] > 0.)
    return (pair[:, 1] / pair[:, 0]).round(4).tolist()


def summary(dt, y):
    # Each side gets an independent straight line for the descriptive rates.
    # They are separate from the prediction-error comparisons.
    sides = (dt < 0, dt >= 0)
    counts = [int(np.sum(mask)) for mask in sides]
    assert min(counts) >= 5
    slopes = []
    for mask in sides:
        design = np.column_stack([np.ones(np.sum(mask)), dt[mask]])
        slopes.append(np.linalg.lstsq(design, y[mask, :3], rcond=None)[0][1])
    rates = np.array(slopes).T
    rates[2] *= -1  # Geometric descent speed, positive down.
    return counts + rates.flatten().round(4).tolist() + scores(dt, y).flatten().round(4).tolist()


def synthetic(dt):
    """Unit changes on the original timestamps, with no measurement noise.

    A noiseless smooth curve must prefer smooth. A continuous curve with a
    discontinuity in speed slope or in height acceleration must prefer joined.
    Save both errors for each of the four examples.
    """
    pos = np.maximum(dt, 0.)
    speed = 425 - 8 * dt
    height = 6000 - 200 * dt - 2.5 * dt**2
    speed_trials = np.column_stack([speed + dt**2 / 2, speed + pos])
    height_trials = np.column_stack([height + dt**3 / 6, height + pos**2 / 2])
    result = np.vstack([rms(errors(dt, speed_trials)), rms(errors(dt, height_trials, position=True))])
    assert np.all(result[[0, 1, 2, 3], [0, 1, 0, 1]] < 1e-7)
    assert np.all(result[[0, 1, 2, 3], [1, 0, 1, 0]] > .01)
    return result.round(5).tolist()


def checks(series, secondary, center, shifts, early):
    lo = series[series[:, 0] < center, 0][-1]
    hi = series[series[:, 0] >= center, 0][0]
    result = {"bracket": [lo, hi]}
    for width in WIDTHS:
        dt, y = select(series, center, width)
        fr_ratios, fr_combined = [], []
        for shift in shifts:
            ft, fy = select(secondary, center, width, shift)
            assert min(sum(ft < 0), sum(ft >= 0)) >= 5
            fr_ratios.append(divided(rms(errors(ft, fy))))
            fr_combined.append(divided(rms(errors(ft, fy, combined=True))))
        check = dict(frRatios=fr_ratios, frCombinedRatios=fr_combined,
                     counts=[int(sum(dt < 0)), int(sum(dt >= 0))])
        if early:
            # A 12.44 s gap precedes the two earlier open fixes.
            assert check["counts"][0] == 2
        else:
            check.update(
                repeatedPairs=int(np.sum(np.all(np.diff(y[:, :2], axis=0) == 0, axis=1))),
                neighbourRatios=divided(scores(dt, y, neighbours=True)),
                combinedRatios=divided(scores(dt, y, combined=True)),
                neighbourCombinedRatios=divided(scores(dt, y, neighbours=True, combined=True)),
                synthetic=synthetic(dt),
            )
        result[width] = check
    return result


def main():
    series, secondary = inputs()
    times = times_from_models()
    alignment = read("comparison")["final"][3]
    shifts = [alignment, 0., round(alignment - .5, 3), round(alignment + .5, 3)]
    samples = np.arange(START, END + STEP, STEP)
    data = dict(start=START, end=END, step=STEP, widths=WIDTHS, times=times,
                channels=CHANNELS, columns=COLUMNS, frShifts=shifts,
                rows={w: [summary(*select(series, c, w)) for c in samples] for w in WIDTHS},
                checks={key: checks(series, secondary, t, shifts, key == "early")
                        for key, t in times.items()})
    (DATA / "motion-change.json").write_text(json.dumps(data, separators=(",", ":"), allow_nan=False) + "\n")


if __name__ == "__main__":
    main()
