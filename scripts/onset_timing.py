"""Sensitivity of the initial pitch fits to timing and sampling of velocity.

Requires the granular CSV at $LJ_CACHE/lj-gr. Exports aggregate results only.
Retain all limits, starts and seeds from slow_change.py. See the protocol in
docs/research-review.md and discussion in docs/onset-timing.md.
"""
import argparse
import csv
from datetime import datetime, timezone
from hashlib import sha256
import json
from multiprocessing import Pool
from time import perf_counter

import slow_change as S
import numpy as np
from fetch import path

DATA = S.lift.DATA
OUT = DATA / "onset-timing.json"
CASES = (
    "trim run, slow rate",
    "one sudden change, any size",
    "left elevator lost from neutral",
    "two stages, any size",
    "three stages, any size",
    "sudden loss of pitch stability",
    "left elevator lost, stability -0.40 before",
    "left elevator lost, stability -0.64 before",
    "wind-tunnel elevator loss, stability -0.40 before",
)
MODES = ("rows", "horizontal", "both", "messages", "messages_advanced")


def read(start=S.T0):
    """Retain the actual timestamps of messages, rather than resampling them."""
    timing = json.loads((DATA / "velocity-timing.json").read_text())
    shift = timing["receiver"]["seconds"][1]
    origin = datetime.fromtimestamp(json.loads((DATA / "a9ab17.json").read_text())["timestamp"], timezone.utc)
    assert sha256(path("gr").read_bytes()).hexdigest() == timing["sha256"]["lj-gr"]
    speed, rate = [], []
    with path("gr").open(newline="") as f:
        for r in csv.DictReader(f):
            t = (datetime.fromisoformat(r["Timestamp"]) - origin).total_seconds() + shift
            if not start <= t <= S.T1 + 1:
                continue
            if r["ground_speed"]:
                speed.append((t, float(r["ground_speed"]) * S.lift.KNOT))
            if r["vertical_rate"]:
                rate.append((t, float(r["vertical_rate"]) * S.lift.FT / 60))
    return timing, np.array(speed), np.array(rate)


class Schedule(S.Flight):
    """Index the original solver at the time applicable to each channel."""
    def __init__(self, base, mode, inputs, *, start=S.T0, score_from=S.T0, state=None, step=S.STEP):
        timing, speed, rate = inputs
        fit = timing["windows"]["3"]["fit"]
        before, extra = fit["trace"]["used_s"], fit["granular"]["used_s"]
        n = len(base.t)
        self.channels = [(base.t, base.seen[:, 0])]
        if mode in ("messages", "messages_advanced"):
            for a in (speed, rate):
                t = a[:, 0] - (extra if mode == "messages_advanced" else 0.)
                good = (t >= score_from) & (t <= S.T1)
                self.channels.append((t[good], a[good, 1]))
        else:
            self.channels += [(base.t - (before if mode != "rows" else 0.), base.seen[:, 1]),
                              (base.t - (before if mode == "both" else 0.), base.seen[:, 2])]
        # Track has negligible weight in these longitudinal fits. Keep its
        # original inputs in every case, including the unshifted control.
        self.channels.append((base.t, base.seen[:, 3]))
        grid = np.unique(np.concatenate([a for a, _ in self.channels]))
        assert grid[0] >= start and grid[-1] <= S.T1
        obs, w = np.zeros((len(grid), 4)), np.zeros((len(grid), 4))
        for k, (t, values) in enumerate(self.channels):
            assert np.all(np.diff(t) > 0) and np.isfinite(values).all()
            ix = np.searchsorted(grid, t)
            obs[ix, k] = values
            w[ix, k] = np.sqrt(n / len(t))
        # Equal nominal total weight does not imply independent observations.
        np.testing.assert_allclose((w * w).sum(axis=0), n)
        self.weight = w.ravel()
        super().__init__(grid, obs, base.state if state is None else state, base.air, start=start, step=step)

    def call(self, p, path=False, rough=None, side=0.):
        r = super().call(p, path=path, rough=rough, side=side)
        return r if path else r * self.weight


def check(base, inputs):
    # Compare against independent linear interpolation at each timestamp.
    raw = json.loads(S.OUT.read_text())["mechanism_p"]
    p = np.array([raw[k + " | full help"] for k in CASES])
    traj = base.call(p, path=True)[:, :, :3]
    checks = {}
    for mode in MODES:
        f = Schedule(base, mode, inputs)
        y = f.call(p)
        if mode == "rows":
            np.testing.assert_array_equal(y, base.call(p))
        cost = (y.reshape((len(p), -1, 4))[:, :, :3]**2).sum(axis=1)
        delta = []
        for k, (t, obs) in enumerate(f.channels[:3]):
            pred = np.stack([np.interp(t, f.times, path[:, k]) for path in traj])
            manual = np.mean(((pred - obs) / S.SIGMA[k])**2, axis=1) * len(base.t)
            delta.append(float(abs(manual - cost[:, k]).max()))
            np.testing.assert_allclose(manual, cost[:, k], atol=1e-5, rtol=1e-6)
        checks[mode] = {"count": [len(t) for t, _ in f.channels[:3]],
                        "max_cost_difference": max(delta)}
        print(mode, checks[mode], flush=True)
    return checks


def run(job):
    mode, name = job
    f = Schedule(S.real(), mode, INPUTS)
    given, output = [], {}
    for way in S.WAYS:
        case = S.HELP[way] | S.CASES[name]
        r = f.fit(case, given=given)
        given = [r["all"]]
        output[way] = S.describe(f, r, case)
    return mode, name, output


def begin(inputs):
    global INPUTS
    INPUTS = inputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--workers", type=int, default=2)
    args = parser.parse_args()
    inputs = read()
    checks = check(S.real(), inputs)
    if args.check:
        return
    start = perf_counter()
    original = {r["name"]: r for r in json.loads(S.OUT.read_text())["mechanisms"]}
    report = dict(checks=checks, bounds=[S.T0, S.T1], modes={k: {} for k in MODES})
    with Pool(args.workers, initializer=begin, initargs=(inputs,)) as pool:
        for mode, name, output in pool.imap(run, [(m, k) for m in MODES for k in CASES], chunksize=1):
            if mode == "rows":
                for way, r in output.items():
                    key = name + " | " + way
                    assert (r | {"name": key}) == original[key], (key, r, original[key])
            print(round(perf_counter() - start), mode, name, [v["misfit"] for v in output.values()], flush=True)
            report["modes"][mode][name] = output
    OUT.write_text(json.dumps(report, allow_nan=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
