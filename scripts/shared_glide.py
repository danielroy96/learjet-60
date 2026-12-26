"""Eight-piece release estimate when pieces may glide. See docs/shared-release.md.

Uses the caches of shared_release.py (run that with --responses first).
  python scripts/shared_glide.py --prepare   simulate glides and check the solver
  python scripts/shared_glide.py             estimates for each glide limit
  python scripts/shared_glide.py --recover 24
"""
import argparse
import ctypes as ct
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import shared_release as S
import numpy as np
from scipy.stats import norm, qmc

CACHE, NODES = S.CACHE, S.NODES
GTIMES = np.r_[np.arange(64060, 64110, 3.0), np.arange(64110, 64172, 2.0), 64172.75]
SAMPLES = 16384
AHEAD = 25.0  # degrees
BINS = 32  # drag values are grouped before the shared drag weights are applied
# Fixed before any release time was computed.
GLIDE = {
    "weight": 0.5,             # weight on gliding for each piece allowed to glide
    "who": list(range(1, 9)),
    "ratio": (0.1, 2.0),       # lift over drag, uniform
    "wait": (0.0, 30.0),       # s after release, uniform
    "bearing": "any",          # or "ahead": within about 25 degrees of the aircraft's track at release (added later)
    "glide": (10.0, 1800.0),   # s of lift, evenly spread in its logarithm, or until landing
}


def solver():
    lib = CACHE / "lj-shared-glide.so"
    subprocess.run(["c++", "-std=c++17", "-shared", "-fPIC", "-O3", "scripts/shared_glide.cpp", "-o", str(lib)], check=True)
    library = ct.CDLL(str(lib.resolve()))
    native, turning, changing = library.glide_response, library.turning_response, library.changing_response
    p = ct.c_void_p
    native.argtypes = [p, p, p, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p]
    turning.argtypes = [p, p, p, p, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p, p]
    changing.argtypes = [p, p, p, p, p, ct.c_int, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p]
    both = library.both_response
    both.argtypes = [p, p, p, p, p, p, ct.c_int, ct.c_int, ct.c_double, p, ct.c_int, ct.c_double, p, p]
    native.restype = turning.restype = changing.restype = both.restype = None

    def run(launch, tests, volume, up=0.0, scale=1.0):
        launch, tests = (np.ascontiguousarray(a, float) for a in (launch, tests))
        volume = np.ascontiguousarray(volume, "<f4")
        out = np.empty((len(launch), 4 + len(NODES)))

        def part(sl):
            native(volume.ctypes.data, launch[sl].ctypes.data, tests[sl].ctypes.data, len(out[sl]), up,
                   NODES.ctypes.data, len(NODES), scale, out[sl].ctypes.data)
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(part, [slice(i, i + 512) for i in range(0, len(out), 512)]))
        return out

    def turn(launch, tests, tilts, volume, up=0.0, scale=1.0):
        """Glides whose lift follows the airflow and leans right by a tilt in degrees. The bearing is used only while a piece has almost no horizontal airspeed."""
        launch, tests, tilts = (np.ascontiguousarray(a, float) for a in (launch, tests, tilts))
        volume = np.ascontiguousarray(volume, "<f4")
        out, turned = np.empty((len(launch), 4 + len(NODES))), np.full(len(launch), np.nan)

        def part(sl):
            turning(volume.ctypes.data, launch[sl].ctypes.data, tests[sl].ctypes.data, tilts[sl].ctypes.data, len(out[sl]), up,
                    NODES.ctypes.data, len(NODES), scale, out[sl].ctypes.data, turned[sl].ctypes.data)
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(part, [slice(i, i + 512) for i in range(0, len(out), 512)]))
        return out, turned

    def change(launch, tests, ends, lifts, volume, up=0.0, scale=1.0):
        """Straight glides whose L/D changes in steps, from changes(). The L/D column only has to be above zero."""
        launch, tests, ends, lifts = (np.ascontiguousarray(a, float) for a in (launch, tests, ends, lifts))
        volume = np.ascontiguousarray(volume, "<f4")
        out = np.empty((len(launch), 4 + len(NODES)))

        def part(sl):
            changing(volume.ctypes.data, launch[sl].ctypes.data, tests[sl].ctypes.data, ends[sl].ctypes.data, lifts[sl].ctypes.data,
                     ends.shape[1], len(out[sl]), up, NODES.ctypes.data, len(NODES), scale, out[sl].ctypes.data)
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(part, [slice(i, i + 512) for i in range(0, len(out), 512)]))
        return out

    def together(launch, tests, tilts, ends, lifts, volume, up=0.0, scale=1.0):
        """Glides that turn, as in turn(), while their L/D changes, as in change()."""
        launch, tests, tilts, ends, lifts = (np.ascontiguousarray(a, float) for a in (launch, tests, tilts, ends, lifts))
        volume = np.ascontiguousarray(volume, "<f4")
        out, turned = np.empty((len(launch), 4 + len(NODES))), np.full(len(launch), np.nan)

        def part(sl):
            both(volume.ctypes.data, launch[sl].ctypes.data, tests[sl].ctypes.data, tilts[sl].ctypes.data, ends[sl].ctypes.data, lifts[sl].ctypes.data,
                 ends.shape[1], len(out[sl]), up, NODES.ctypes.data, len(NODES), scale, out[sl].ctypes.data, turned[sl].ctypes.data)
        with ThreadPoolExecutor(8) as pool:
            list(pool.map(part, [slice(i, i + 512) for i in range(0, len(out), 512)]))
        return out, turned
    run.turn, run.change, run.both = turn, change, together
    return run


def weather(east=None, north=None):
    """HRRR plus the mean radar difference, plus any extra error at the nodes."""
    c = S.radar()
    z = np.arange(141) * 100.0
    v = S.volumes().reshape(3, 36, 44, 141, 4).copy()
    v[..., 0] += np.interp(z, NODES, c[:, 0] + (0 if east is None else east)).astype("f4")
    v[..., 1] += np.interp(z, NODES, c[:, 1] + (0 if north is None else north)).astype("f4")
    return v


def draws():
    """Drag, bearing, L/D, wait and glide length. The same set serves every release time."""
    u = qmc.Sobol(6, seed=7).random(SAMPLES)
    a, b = np.log(GLIDE["glide"])
    # The second column is a bearing for half the samples and an offset from the track for the rest.
    # A separate dimension makes the split. Using odd and even rows would tie it to the bearing.
    side = np.where(u[:, 5] < 0.5, 1000 + AHEAD * norm.ppf(np.clip(u[:, 1], 1e-4, 1 - 1e-4)), 360 * u[:, 1])
    return np.column_stack([300 ** u[:, 0], side, np.interp(u[:, 2], [0, 1], GLIDE["ratio"]),
                            np.interp(u[:, 3], [0, 1], GLIDE["wait"]), np.exp(a + (b - a) * u[:, 4])])


def bearings(tests, launch):
    """True bearing of each glide plane at each release time, and its offset from the aircraft's track."""
    track = np.degrees(np.arctan2(launch[:, 4], launch[:, 5]))[:, None]
    b = tests[None, :, 1]
    true = np.where(b > 500, track + b - 1000, b)
    true, offset = true % 360, (true - track + 180) % 360 - 180
    near = np.exp(-0.5 * (offset / AHEAD) ** 2) / (AHEAD * np.sqrt(2 * np.pi))
    for top in (near, 1 / 360):
        w = top / (0.5 * near + 0.5 / 360)
        for angle, want in ((true, np.full(4, 0.25)), (offset, None)):
            if top is near and angle is true:
                continue
            h = np.array([np.histogram(a, 4, (0, 360) if angle is true else (-180, 180), weights=np.broadcast_to(q, a.shape))[0] / np.broadcast_to(q, a.shape).sum()
                          for a, q in zip(angle, w if np.ndim(w) else [w] * len(angle))])
            want = np.array([0, 0.5, 0.5, 0]) if top is near else np.full(4, 0.25)
            assert np.abs(h - want).max() < 0.03, "Glide directions are not covered evenly."
    return true, offset


def prepare(*, velocity_lead=0.):
    from local_air import releases
    run = solver()
    tests = draws()
    starts = releases(GTIMES, velocity_lead=velocity_lead)
    launch = np.repeat(starts, SAMPLES, axis=0)
    every = np.tile(tests, (len(GTIMES), 1))
    true, offset = bearings(tests, starts)
    every[:, 1] = true.ravel()
    base = weather()
    began = perf_counter()
    mid = run(launch, every, base)
    print(f"{len(every)} glides in {perf_counter() - began:.0f} s, {np.isnan(mid[:, 0]).mean():.1%} left the grid or did not land", flush=True)
    up = (run(launch, every, base, 1.0)[:, :2] - run(launch, every, base, -1.0)[:, :2]) / 2
    shape = (len(GTIMES), SAMPLES, -1)
    height = starts[:, 3]
    np.savez(CACHE / "shared-glides.npz", land=mid[:, :2].reshape(shape).astype("f4"), held=mid[:, 3].reshape(shape)[..., 0].astype("f4"),
             nodes=mid[:, 4:].reshape(shape).astype("f4"), up=up.reshape(shape).astype("f4"), tests=tests, height=height, offset=offset.astype("f4"))
    # Checks on a random subset.
    rng = np.random.default_rng(3)
    pick = rng.choice(len(every), 4000, replace=False)
    fine = run(launch[pick], every[pick], base, scale=0.25)
    checks = {"step": np.linalg.norm(fine[:, :2] - mid[pick, :2], axis=1)}
    import drift
    plain = every[pick].copy()
    plain[:, 2] = 0
    cases = np.zeros((len(pick), 7))
    cases[:, 0] = plain[:, 0]
    checks["drag_only"] = np.linalg.norm(run(launch[pick], plain, base)[:, :2] - drift.invoke(launch[pick], cases, volume=base.ravel())[:, :2], axis=1)
    # The published examples from docs/glide.md and docs/glide-duration.md, in the HRRR wind.
    known = np.array([[300, 126, 0.5, 15, 165], [300, 134, 1.75, 15, 165], [11.9, 130, 1.15, 15, 3000], [222.2, 130, 1.15, 15, 3000.0]])
    z = run(np.repeat(releases(np.array([64094.95])), 4, axis=0), known, S.volumes())[:, :2]
    published = np.linalg.norm(z - S.targets()[[0, 4, 0, 4]], axis=1)
    assert np.abs(published - [466, 493, 139, 117]).max() < 2
    miss = []
    cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / 2500) ** 2) * 9 + 1e-6 * np.eye(len(NODES))
    for _ in range(4):
        e, n = rng.multivariate_normal(np.zeros(len(NODES)), cov, 2)
        full = run(launch[pick], every[pick], weather(e, n))[:, :2]
        miss.append(np.linalg.norm(full - mid[pick, :2] - np.column_stack([mid[pick, 4:] @ e, mid[pick, 4:] @ n]), axis=1))
    checks["wind_response"] = np.concatenate(miss)
    out = {k: dict(zip(("median", "p90", "p99"), np.round(np.nanpercentile(v, [50, 90, 99]), 1).tolist())) for k, v in checks.items()}
    out["published_examples_m"] = published.round().tolist()
    out["glides"] = len(every)
    print(out)
    return out


# Fixed before running. How long each L/D lasts, evenly spread in its logarithm, and how often a part has no lift.
PART, STALLED, PARTS = (10.0, 120.0), 0.25, 80


def changes(first, rng):
    """End times and L/D of each part of a glide. The first keeps the L/D given, the rest are drawn afresh."""
    size = (len(first), PARTS)
    ends = np.cumsum(np.exp(rng.uniform(*np.log(PART), size)), axis=1)
    lifts = np.where(rng.random(size) < STALLED, 0, rng.uniform(*GLIDE["ratio"], size))
    lifts[:, 0] = first
    return ends, lifts


def prepare_changing():
    """The same glides, with L/D changing on the way down."""
    from local_air import releases
    run, tests, rng = solver(), draws(), np.random.default_rng(13)
    launch, every = np.repeat(releases(GTIMES), SAMPLES, axis=0), np.tile(tests, (len(GTIMES), 1))
    ends, lifts = (np.tile(v, (len(GTIMES), 1)) for v in changes(tests[:, 2], rng))
    true, offset = bearings(tests, releases(GTIMES))
    every[:, 1] = true.ravel()
    base, shape = weather(), (len(GTIMES), SAMPLES, -1)
    mid = run.change(launch, every, ends, lifts, base)
    up = (run.change(launch, every, ends, lifts, base, 1.0)[:, :2] - run.change(launch, every, ends, lifts, base, -1.0)[:, :2]) / 2
    np.savez(CACHE / "shared-changing.npz", land=mid[:, :2].reshape(shape).astype("f4"), held=mid[:, 3].reshape(shape)[..., 0].astype("f4"),
             nodes=mid[:, 4:].reshape(shape).astype("f4"), up=up.reshape(shape).astype("f4"), tests=tests, height=releases(GTIMES)[:, 3], offset=offset.astype("f4"))
    pick = rng.choice(len(every), 4000, replace=False)
    cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / 2500) ** 2) * 9 + 1e-6 * np.eye(len(NODES))
    miss = []
    for _ in range(3):
        e, n = rng.multivariate_normal(np.zeros(len(NODES)), cov, 2)
        full = run.change(launch[pick], every[pick], ends[pick], lifts[pick], weather(e, n))
        miss.append(np.linalg.norm(full[:, :2] - mid[pick, :2] - np.column_stack([mid[pick, 4:] @ e, mid[pick, 4:] @ n]), axis=1))
    out = np.round(np.nanpercentile(np.concatenate(miss), [50, 90, 99])).tolist()
    print("wind response error, m, 50/90/99%", out, "did not land", round(float(np.isnan(mid[:, 0]).mean()), 4), flush=True)
    return out


def prepare_both(lean, *, velocity_lead=0.):
    """The same glides, turning and changing lift at once, with fresh leans and lifts."""
    from local_air import releases
    run, tests, rng = solver(), draws(), np.random.default_rng(14)
    starts = releases(GTIMES, velocity_lead=velocity_lead)
    launch, every = np.repeat(starts, SAMPLES, axis=0), np.tile(tests, (len(GTIMES), 1))
    tilts = np.tile(np.exp(rng.uniform(*np.log(lean), SAMPLES)) * rng.choice([-1, 1], SAMPLES), len(GTIMES))
    ends, lifts = (np.tile(v, (len(GTIMES), 1)) for v in changes(tests[:, 2], rng))
    true, offset = bearings(tests, starts)
    every[:, 1] = true.ravel()
    base, shape = weather(), (len(GTIMES), SAMPLES, -1)
    mid = run.both(launch, every, tilts, ends, lifts, base)[0]
    up = (run.both(launch, every, tilts, ends, lifts, base, 1.0)[0][:, :2] - run.both(launch, every, tilts, ends, lifts, base, -1.0)[0][:, :2]) / 2
    np.savez(CACHE / "shared-both.npz", land=mid[:, :2].reshape(shape).astype("f4"), held=mid[:, 3].reshape(shape)[..., 0].astype("f4"),
             nodes=mid[:, 4:].reshape(shape).astype("f4"), up=up.reshape(shape).astype("f4"), tests=tests, height=releases(GTIMES)[:, 3], offset=offset.astype("f4"))
    pick = rng.choice(len(every), 4000, replace=False)
    cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / 2500) ** 2) * 9 + 1e-6 * np.eye(len(NODES))
    miss = []
    for _ in range(3):
        e, n = rng.multivariate_normal(np.zeros(len(NODES)), cov, 2)
        full = run.both(launch[pick], every[pick], tilts[pick], ends[pick], lifts[pick], weather(e, n))[0]
        miss.append(np.linalg.norm(full[:, :2] - mid[pick, :2] - np.column_stack([mid[pick, 4:] @ e, mid[pick, 4:] @ n]), axis=1))
    out = np.round(np.nanpercentile(np.concatenate(miss), [50, 90, 99])).tolist()
    print("wind response error, m, 50/90/99%", out, "did not land", round(float(np.isnan(mid[:, 0]).mean()), 4), flush=True)
    return out


def prepare_turning(lean):
    """The same glides, each curving away with a small lean in degrees (smallest and largest, either side)."""
    from local_air import releases
    run, tests, rng = solver(), draws(), np.random.default_rng(12)
    tilt = np.exp(rng.uniform(*np.log(lean), SAMPLES)) * rng.choice([-1, 1], SAMPLES)
    launch = np.repeat(releases(GTIMES), SAMPLES, axis=0)
    every, tilts = np.tile(tests, (len(GTIMES), 1)), np.tile(tilt, len(GTIMES))
    true, offset = bearings(tests, releases(GTIMES))
    every[:, 1] = true.ravel()
    base, shape = weather(), (len(GTIMES), SAMPLES, -1)
    mid = run.turn(launch, every, tilts, base)[0]
    up = (run.turn(launch, every, tilts, base, 1.0)[0][:, :2] - run.turn(launch, every, tilts, base, -1.0)[0][:, :2]) / 2
    np.savez(CACHE / "shared-turning.npz", land=mid[:, :2].reshape(shape).astype("f4"), held=mid[:, 3].reshape(shape)[..., 0].astype("f4"),
             nodes=mid[:, 4:].reshape(shape).astype("f4"), up=up.reshape(shape).astype("f4"), tests=tests, height=releases(GTIMES)[:, 3], offset=offset.astype("f4"))
    # A wind change also bends the path, which the quick response leaves out. See how much that matters.
    pick = rng.choice(len(every), 4000, replace=False)
    cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / 2500) ** 2) * 9 + 1e-6 * np.eye(len(NODES))
    miss = {"turning": [], "straight": []}
    plain = run(launch[pick], every[pick], base)
    for _ in range(3):
        e, n = rng.multivariate_normal(np.zeros(len(NODES)), cov, 2)
        v = weather(e, n)
        for name, full, was in (("turning", run.turn(launch[pick], every[pick], tilts[pick], v)[0], mid[pick]), ("straight", run(launch[pick], every[pick], v), plain)):
            miss[name].append(np.linalg.norm(full[:, :2] - was[:, :2] - np.column_stack([was[:, 4:] @ e, was[:, 4:] @ n]), axis=1))
    out = {k: np.round(np.nanpercentile(np.concatenate(v), [50, 90, 99])).tolist() for k, v in miss.items()}
    print("wind response error, m, 50/90/99%", out, flush=True)
    return out


class Glides(S.Problem):
    """The drag-only problem with a second way to land: a glide."""

    def __init__(self, r, g, goals, glide=None, **change):
        super().__init__(r, goals, **change)
        self.g = k = GLIDE | (glide or {})
        t = g["tests"]
        ok = (t[:, 4] <= k["glide"][1]) & (t[:, 2] >= k["ratio"][0]) & (t[:, 2] <= k["ratio"][1])
        o = self.o
        low, high = np.log10(o["middle"])
        group = np.minimum((np.log(t[ok, 0]) / np.log(300) * BINS).astype(int), BINS - 1)
        x = (np.arange(BINS) + 0.5) / BINS * np.log10(300)
        w = np.stack([np.exp(-0.5 * ((x - (low + (high - low) * m)) / (o["scatter"][0] + (o["scatter"][1] - o["scatter"][0]) * v)) ** 2)
                      for m in S.MIDDLES for v in S.SCATTERS], 1)
        w /= (w * np.bincount(group, minlength=BINS)[:, None]).sum(0)
        # A piece with its own drag weights uses them for its glides too.
        own = lambda m: np.repeat((v := np.interp(x, *o["drag"][m], left=0, right=0))[:, None] / (v @ np.bincount(group, minlength=BINS)), w.shape[1], 1)  # noqa: E731
        self.gw = [own(m) if m in o["drag"] else w for m in self.keep]
        nodes, up = g["nodes"][:, ok], g["up"][:, ok]
        land = g["land"][:, ok]
        # The simulated wind includes the radar shift. Take it out when another centre is wanted.
        shift = self.centre - S.radar()
        land = land + np.stack([nodes @ shift[:, 0], nodes @ shift[:, 1]], 2)
        sd2 = (nodes.sum(2) * o["own"]) ** 2 + (o["side"] * g["height"][:, None]) ** 2 + o["place"] ** 2
        shared = nodes @ self.root
        reach = sd2 + (shared**2).sum(2) + (up**2).sum(2) * o["rise"] ** 2
        # Half the samples were drawn near the track, so weight them back to the wanted spread.
        off = g["offset"][:, ok]
        near = np.exp(-0.5 * (off / AHEAD) ** 2) / (AHEAD * np.sqrt(2 * np.pi))
        turn = np.log((near if k["bearing"] == "ahead" else 1 / 360) / (0.5 * near + 0.5 / 360) + 1e-30)
        # Weights that carry a release time on the glide grid to the fine grid.
        pos = np.clip(np.interp(self.t, GTIMES, np.arange(len(GTIMES))), 0, len(GTIMES) - 1)
        i = np.minimum(pos.astype(int), len(GTIMES) - 2)
        self.i, self.f = i, pos - i
        held, ratio, beta = g["held"][:, ok], t[ok, 2], t[ok, 0]
        self.glides = []
        for m in self.keep:
            if m + 1 not in k["who"]:
                self.glides.append(None)
                continue
            d = land - goals[m]
            row, col = np.nonzero(np.nan_to_num((d**2).sum(2) / reach, nan=99) - 2 * turn < 16)
            order = np.lexsort((group[col], row))
            row, col = row[order], col[order]
            slot = row * BINS + group[col]
            sd = np.sqrt(sd2[row, col])
            starts = np.flatnonzero(np.r_[True, np.diff(slot) > 0])
            self.glides.append(dict(d=(d[row, col] / sd[:, None]).astype("f4"), s=(shared[row, col] / sd[:, None]).astype("f4"),
                                    u=(up[row, col] * o["rise"] / sd[:, None]).astype("f4"), norm=(-2 * np.log(sd) + turn[row, col]).astype("f4"),
                                    group=group[col], slot=slot[starts], starts=starts, cell=row,
                                    held=held[row, col], ratio=ratio[col], beta=beta[col]))

    def cell(self, p, z):
        n = len(NODES)
        z = z.astype("f4")
        x = p["d"][:, 0] + p["s"] @ z[:n] + p["u"][:, 0] * z[-1]
        y = p["d"][:, 1] + p["s"] @ z[n:2 * n] + p["u"][:, 1] * z[-1]
        return np.exp(p["norm"] - 0.5 * (x * x + y * y))

    def by_time(self, z):
        plain = super().by_time(z)
        self.plain = plain.copy()
        share = self.g["weight"]
        for m, p in enumerate(self.glides):
            if p is None:
                continue
            c = np.zeros(len(GTIMES) * BINS)
            if len(p["cell"]):
                c[p["slot"]] = np.add.reduceat(self.cell(p, z), p["starts"])
            c = c.reshape(-1, BINS) @ self.gw[m]
            fine = c[self.i] * (1 - self.f[:, None]) + c[self.i + 1] * self.f[:, None]
            plain[m] = (1 - share) * plain[m] + share * fine
        return plain

    def draw(self, z, rng):
        like, first, end, combo = self.pick(z, rng)
        times, held = [], []
        for m, g in enumerate(self.glides):
            a, b = first[m], end[m]
            q = like[m, a:b + 1, combo] * self.step[a:b + 1]
            k = a + rng.choice(len(q), p=q / q.sum())
            times.append(self.t[k])
            if g is None or rng.random() < (1 - self.g["weight"]) * self.plain[m, k, combo] / like[m, k, combo]:
                held.append(0.0)
                continue
            row = self.i[k] + (rng.random() < self.f[k])
            use = np.flatnonzero(g["cell"] == row)
            c = self.cell(g, z)[use] * self.gw[m][g["group"][use], combo] if len(use) else np.zeros(0)
            held.append(float(g["held"][use[rng.choice(len(use), p=c / c.sum())]]) if c.sum() > 0 else np.nan)
        return times, np.array(held) + 0.001


def limit(seconds, **more):
    return {"glide": {"glide": (10.0, seconds), **more}}


AHEAD_ONLY = {"bearing": "ahead"}
CASES = {
    "no glide": {"glide": {"weight": 0.0}},
    **{f"up to {n} s": limit(float(n)) for n in (60, 180, 300)}, "any length": {},
    **{f"ahead, up to {n} s": limit(float(n), **AHEAD_ONLY) for n in (60, 180)}, "ahead": {"glide": AHEAD_ONLY},
    "ahead, every piece": {"glide": {"weight": 1.0, **AHEAD_ONLY}},
    "ahead, elevator only": {"glide": {"who": [1, 5], **AHEAD_ONLY}},
    "ahead, L/D up to 1": {"glide": {"ratio": (0.1, 1.0), **AHEAD_ONLY}},
    "ahead, HRRR wind": {"wind": "hrrr", "glide": AHEAD_ONLY},
    "ahead, wide drag": {"scatter": (0.6, 1.2), "glide": AHEAD_ONLY},
    "separate times": {"longest": "separate"},
    "ahead, separate times": {"longest": "separate", "glide": AHEAD_ONLY},
}


def load(name="shared-glides"):
    with np.load(CACHE / f"{name}.npz") as f:
        return {k: f[k] for k in f.files}


def chain(p, seed, steps, warm):
    # Same sampler. Glide seconds take the place of the drag column (stored as logs there).
    x = S.chain(p, seed, steps, warm)
    n = len(p.keep)
    x[:, n:2 * n] = 10 ** x[:, n:2 * n]
    return x


def summary(p, runs):
    n = len(p.keep)
    x = np.concatenate(runs)
    q = lambda v: np.round(np.nanpercentile(v, [5, 50, 95]), 2).tolist()  # noqa: E731
    t, held = x[:, :n], np.where(x[:, n:2 * n] < 0.01, 0, x[:, n:2 * n])
    start = [r[:, :n].min(1) for r in runs]
    first = t.argmin(1)
    lead = held[np.arange(len(t)), first]
    early = t.min(1) < 64119
    out = {"first": q(t.min(1)), "last": q(t.max(1)), "length": q(np.ptp(t, axis=1)),
           "pieces": {str(i + 1): q(t[:, m]) for m, i in enumerate(p.keep)},
           "gliding_share": {str(i + 1): round(float((held[:, m] > 0).mean()), 2) for m, i in enumerate(p.keep)},
           "first_before_overspeed": round(float(early.mean()), 3),
           "first_piece": {str(p.keep[k] + 1): round(float((first == k).mean()), 2) for k in range(n)},
           "agree": round(float(np.sqrt(1 + np.var([f.mean() for f in start], ddof=1) / np.mean([f.var() for f in start]))), 3) if len(runs) > 1 else None}
    if early.sum() >= 20:
        out["first_piece_lift_if_early"] = q(lead[early])
    return out


def work(job):
    name, seed, steps = job
    c = dict(CASES[name])
    p = Glides(S.load(), load(), S.targets(), **c)
    return name, chain(p, seed, steps, steps // 5)


def invented(job):
    """Sequences with gliding pieces, flown through the full solver, then refitted."""
    seed, steps = job
    from local_air import releases
    rng = np.random.default_rng(500 + seed)
    p = Glides(S.load(), load(), S.targets())
    length = rng.uniform(1, 60)
    start = rng.uniform(64062, 64172.75 - length)
    times = np.sort(rng.uniform(start, start + length, 8))
    mid, wide = rng.uniform(*np.log10(S.MAIN["middle"])), rng.uniform(*S.MAIN["scatter"])
    e, n = (p.root @ rng.normal(size=len(NODES)) for _ in range(2))
    rise, run, goals, lift = rng.normal() * S.MAIN["rise"], solver(), [], []
    for t in times:
        while True:
            b = 10 ** rng.normal(mid, wide)
            if not 1 <= b <= 300:
                continue
            glides = rng.random() < 0.5
            row = [b, rng.uniform(0, 360), rng.uniform(*GLIDE["ratio"]) if glides else 0, rng.uniform(*GLIDE["wait"]), np.exp(rng.uniform(*np.log(GLIDE["glide"])))]
            oe, on = rng.normal(0, S.MAIN["own"], 2)
            launch = releases(np.array([t]))
            z = run(launch, [row], weather(e + oe, n + on), rise)[0]
            if np.isfinite(z[0]):
                break
        goals.append(z[:2] + rng.normal(0, S.MAIN["side"] * launch[0, 3], 2) + rng.normal(0, S.MAIN["place"], 2))
        lift.append(float(z[3]))
    p = Glides(S.load(), load(), np.array(goals))
    s = summary(p, [chain(p, seed, steps, steps // 5)])
    s["truth"] = {"first": float(times[0]), "last": float(times[-1]), "pieces": times.tolist(), "held": lift}
    return s


MARKS = [64081, 64095, 64109, 64119, 64129, 64143, 64148, 64152, 64156]
DENSE = 65536
HEAVY = {"middle": (30.0, 300.0), "scatter": (0.15, 0.6)}


def dense():
    """Many more glides at a few release times, for the two elevator groups."""
    global SAMPLES
    from local_air import releases
    keep, SAMPLES = SAMPLES, DENSE
    tests = draws()
    SAMPLES = keep
    launch = releases(np.array(MARKS, float))
    true, offset = bearings(tests, launch)
    each = np.repeat(launch, DENSE, axis=0)
    every = np.tile(tests, (len(MARKS), 1))
    every[:, 1] = true.ravel()
    run, base = solver(), weather()
    plain = every.reshape(len(MARKS), DENSE, 5)[:, :2048].copy()
    plain[..., 0], plain[..., 2] = 300 ** ((np.arange(2048) + 0.5) / 2048), 0
    out = {"tests": tests, "offset": offset, "height": launch[:, 3], "plain_beta": plain[0, :, 0]}
    for name, at, rows in (("", each, every), ("plain_", np.repeat(launch, 2048, axis=0), plain.reshape(-1, 5))):
        shape = (len(MARKS), -1)
        z = run(at, rows, base)
        out[name + "land"] = z[:, :2].reshape(*shape, 2).astype("f4") if name else z[:, :2].reshape(len(MARKS), DENSE, 2).astype("f4")
        out[name + "nodes"] = z[:, 4:].reshape(len(MARKS), -1, len(NODES)).astype("f4")
        up = (run(at, rows, base, 1.0)[:, :2] - run(at, rows, base, -1.0)[:, :2]) / 2
        out[name + "up"] = up.reshape(len(MARKS), -1, 2).astype("f4")
        if not name:
            out["held"] = z[:, 3].reshape(len(MARKS), DENSE).astype("f4")
    np.savez(CACHE / "shared-dense.npz", **out)


def reach():
    """Share of random glides that land within 1 km of each elevator site with no extra wind error."""
    with np.load(CACHE / "shared-dense.npz") as f:
        g = {q: f[q] for q in f.files}
    t, out = g["tests"], {}
    for k, mark in enumerate(MARKS):
        near = np.exp(-0.5 * (g["offset"][k] / AHEAD) ** 2) / (AHEAD * np.sqrt(2 * np.pi))
        row = {}
        for way, top in (("any", 1 / 360), ("ahead", near)):
            w = top / (0.5 * near + 0.5 / 360)
            for m, site in ((1, 0), (5, 4)):
                d = np.linalg.norm(g["land"][k] - S.targets()[site], axis=1)
                row[f"{way} {m}"] = [round(float((w * (d < 1000)).sum() / w.sum()), 5), round(float(np.nanmin(d))),
                                     round(float(np.min(g["held"][k][d < 1000], initial=np.inf))) if (d < 1000).any() else None]
        for m, site in ((1, 0), (5, 4)):
            d = np.linalg.norm(g["plain_land"][k] - S.targets()[site], axis=1)
            row[f"plain {m}"] = [round(float((d < 1000).mean()), 5), round(float(np.nanmin(d))), 0]
        out[str(mark)] = row
    return out


def elevators(job):
    """Both elevator groups alone, leaving at one instant: average score at one time over the shared wind error."""
    label, glide, change, k = job
    with np.load(CACHE / "shared-dense.npz") as f:
        g = {q: f[q] for q in f.files}
    o, c = S.MAIN | change, GLIDE | {"weight": 0.5} | glide
    goals = S.targets()[[0, 4]]
    root = np.linalg.cholesky(np.exp(-0.5 * ((NODES[:, None] - NODES) / o["depth"]) ** 2) * o["spread"] ** 2 + 1e-6 * np.eye(len(NODES)))
    low, high = np.log10(o["middle"])

    def drag(beta, m):
        x = np.log10(beta)
        if m in o["drag"]:
            v = np.interp(x, *o["drag"][m], left=0, right=0)
            return np.repeat((v / v.sum())[:, None], len(S.MIDDLES) * len(S.SCATTERS), 1)
        w = np.stack([np.exp(-0.5 * ((x - (low + (high - low) * m)) / (o["scatter"][0] + (o["scatter"][1] - o["scatter"][0]) * v)) ** 2) for m in S.MIDDLES for v in S.SCATTERS], 1)
        return w / w.sum(0)

    t = g["tests"]
    ok = t[:, 4] <= c["glide"][1]
    near = np.exp(-0.5 * (g["offset"][k][ok] / AHEAD) ** 2) / (AHEAD * np.sqrt(2 * np.pi))
    turn = (near if c["bearing"] == "ahead" else 1 / 360) / (0.5 * near + 0.5 / 360)
    sets = [(g["land"][k][ok], g["nodes"][k][ok], g["up"][k][ok], g["held"][k][ok]),
            (g["plain_land"][k], g["plain_nodes"][k], g["plain_up"][k], np.zeros(2048))]
    land, nodes, up, held = (np.concatenate(a) for a in zip(*sets))
    weights = [np.concatenate([c["weight"] * drag(t[ok, 0], m) * turn[:, None], (1 - c["weight"]) * drag(g["plain_beta"], m)]) for m in (0, 4)]
    good = np.isfinite(land[:, 0])
    land, nodes, up, held = (a[good] for a in (land, nodes, up, held))
    sd = np.sqrt((nodes.sum(1) * o["own"]) ** 2 + (o["side"] * g["height"][k]) ** 2 + o["place"] ** 2)
    shared, up = nodes @ root / sd[:, None], up * o["rise"] / sd[:, None]
    n = len(NODES)
    cells = []
    for goal, w in zip(goals, weights):
        w = w[good]
        d = (land - goal) / sd[:, None]
        # Keep the best-placed glides once the likely wind error is allowed for.
        reach = (d**2).sum(1) / (1 + (shared**2).sum(1) + (up**2).sum(1)) - 2 * np.log(w.max(1) + 1e-30) + 4 * np.log(sd)
        real = np.flatnonzero(w.max(1) > 1e-12)
        use = real[np.argsort(reach[real])[:6000]]
        # Each glide's largest weight goes into its score, so unlikely glides cannot set the scale.
        most = w[use].max(1)
        cells.append((d[use], shared[use], up[use], w[use] / most[:, None], np.log(most) - 2 * np.log(sd[use]), held[use]))

    def each(z):
        out = []
        for d, a, u, q, m, _ in cells:
            x = d[:, 0] + a @ z[:n] + u[:, 0] * z[-1]
            y = d[:, 1] + a @ z[n:2 * n] + u[:, 1] * z[-1]
            v = m - 0.5 * (x * x + y * y)
            out.append((v, v.max(), q))
        return out

    def score(z):
        total = 0
        for v, top, q in each(z):
            total = total + top + np.log(np.exp(v - top) @ q + 1e-300)
        return np.logaddexp.reduce(total)

    # Sample winds, move the sampler to where the score is, repeat.
    rng = np.random.default_rng(20 + k)
    dim = 2 * n + 1
    mean, spread = np.zeros(dim), np.ones(dim)
    for step in range(9):
        z = mean + spread * 1.15 * rng.normal(size=(400 if step < 8 else 2500, dim))
        s = np.array([score(q) for q in z])
        w_ = s - 0.5 * (z**2).sum(1) + 0.5 * (((z - mean) / (spread * 1.15)) ** 2).sum(1) + np.log(spread * 1.15).sum()
        soft = min(1.0, 0.15 * (step + 1)) if step < 8 else 1.0
        e = np.exp(soft * (w_ - w_.max()))
        if step < 8:
            mean = (e[:, None] * z).sum(0) / e.sum()
            spread = np.clip(np.sqrt((e[:, None] * (z - mean) ** 2).sum(0) / e.sum() + 0.03), 0.3, 1.2)
    value = w_.max() + np.log(e.mean())
    # Seconds of lift behind the score, for each group, at the most typical winds.
    lift = []
    pick = rng.choice(len(z), 300, p=e / e.sum())
    for m in range(2):
        got = []
        for q in z[pick]:
            v, top, a = each(q)[m]
            r = np.exp(v - top) * a.sum(1)
            got.append(cells[m][5][rng.choice(len(r), p=r / r.sum())])
        lift.append(np.round(np.percentile(got, [5, 50, 95])).tolist())
    return label, MARKS[k], round(float(value), 1), int(e.sum() ** 2 / (e**2).sum()), lift


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--prepare", action="store_true")
    parser.add_argument("--recover", type=int, default=0)
    parser.add_argument("--elevators", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--steps", type=int, default=450)
    parser.add_argument("--chains", type=int, default=2)
    parser.add_argument("--workers", type=int, default=8)
    parser.add_argument("--output", type=Path, default=S.DATA / "shared-glide.json")
    args = parser.parse_args()
    began = perf_counter()
    stored = json.loads(args.output.read_text()) if args.output.exists() else {}
    clock = lambda v: " ".join(f"{int(a) // 3600}:{int(a) % 3600 // 60:02d}:{a % 60:04.1f}" for a in v)  # noqa: E731
    if args.prepare:
        stored["checks"] = prepare()
    elif args.elevators:
        dense()
        print(f"dense glides {perf_counter() - began:.0f} s", flush=True)
        ways = {"no glide": ({"weight": 0.0}, {}), "no glide, heavy": ({"weight": 0.0}, HEAVY)}
        for n in (60, 180, 300, 1800):
            ways[f"any, up to {n} s"] = {"glide": (10.0, float(n))}, {}
        for n in (180, 1800):
            ways[f"ahead, up to {n} s"] = {"glide": (10.0, float(n)), "bearing": "ahead"}, {}
            ways[f"any, up to {n} s, heavy"] = {"glide": (10.0, float(n))}, HEAVY
            ways[f"ahead, up to {n} s, heavy"] = {"glide": (10.0, float(n)), "bearing": "ahead"}, HEAVY
        jobs = [(label, *v, k) for label, v in ways.items() for k in range(len(MARKS))]
        with Pool(args.workers) as pool:
            res = pool.map(elevators, jobs, chunksize=1)
        print("score below the best time, at", clock(MARKS))
        stored["elevators"] = {"times": MARKS, "reach": reach(), "cases": {}}
        for label in ways:
            r = [q for q in res if q[0] == label]
            v = np.array([q[2] for q in r])
            stored["elevators"]["cases"][label] = {"score": v.tolist(), "winds": [q[3] for q in r], "lift": [q[4] for q in r]}
            print(f"{label:26s}", (v - v.max()).round(1), "best", v.max(), "winds", [q[3] for q in r], "lift at crest", r[1][4], flush=True)
    elif args.recover:
        with Pool(args.workers) as pool:
            res = pool.map(invented, [(k, args.steps) for k in range(args.recover)], chunksize=1)
        hit = {k: sum(s[k][0] <= s["truth"][k] <= s[k][2] for s in res) for k in ("first", "last")}
        each = sum(s["pieces"][str(i + 1)][0] <= s["truth"]["pieces"][i] <= s["pieces"][str(i + 1)][2] for s in res for i in range(8))
        stored["recovered"] = {"trials": len(res), "inside": hit, "pieces_inside": int(each), "pieces": 8 * len(res),
                               "typical_width": {k: float(np.median([s[k][2] - s[k][0] for s in res])) for k in hit}}
        print(stored["recovered"])
    else:
        names = [k for k in CASES if not args.only or k in args.only.split(";")]
        jobs = [(k, 1 + 10 * c, args.steps) for k in names for c in range(args.chains)]
        with Pool(args.workers) as pool:
            res = pool.map(work, jobs, chunksize=1)
        cases = stored.get("cases", {})
        r, g = S.load(), load()
        for k in names:
            p = Glides(r, g, S.targets(), **CASES[k])
            s = cases[k] = summary(p, [x for name, x in res if name == k])
            print(f"{k:26s} first {clock(s['first'])} | last {clock(s['last'])} | early {s['first_before_overspeed']} lift {s.get('first_piece_lift_if_early')} agree {s['agree']}", flush=True)
            print("    gliding", s["gliding_share"], "first", s["first_piece"])
        stored["cases"] = {k: cases[k] for k in CASES if k in cases}
        stored["assumptions"] = GLIDE
    args.output.write_text(json.dumps(stored, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")


if __name__ == "__main__":
    main()
