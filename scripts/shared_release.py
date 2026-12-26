"""One release estimate for the eight recovery locations, with shared wind and drag errors.

Run from the project root with LJ_CACHE holding the prepared atmosphere and launches
(see docs/fragment-method.md). Method and assumptions: docs/shared-release.md.
  python scripts/shared_release.py             responses, checks and the main cases
  python scripts/shared_release.py --recover   invented sequences, refitted
"""
import argparse
import json
import os
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import numpy as np  # noqa: E402

DATA = Path("public/data")
CACHE = Path(os.getenv("LJ_CACHE", ".cache"))
GROUND = 17 * 0.3048
NODES = np.array([0, 1500, 3000, 4500, 6000, 8000, 10000, 12500.0])  # m, shared wind error
TIMES = np.r_[np.arange(64050, 64110, 1.0), np.arange(64110, 64172.76, 0.5), 64172.75]
BETA = np.geomspace(1, 1000, 73)
PUSH = 4.0  # m/s used to measure each response
SIDE = 0.15
WEIGHT = np.gradient(TIMES)

# Fixed before any release time was computed.
MAIN = {
    "wind": "radar",      # centre of the shared wind error: radar profile, or the HRRR model
    "spread": 3.0,        # m/s, each component, shared by all pieces
    "depth": 2500.0,      # m, height over which the shared error stays alike
    "rise": 1.0,          # m/s, shared vertical air motion
    "own": 1.5,           # m/s, separate for each piece
    "side": 0.10,         # steady side force as a share of drag, separate for each piece
    "place": 100.0,       # m, plotted position
    "cap": 300.0,         # kg/m2
    "middle": (3.0, 30.0),   # shared typical mass per drag area, kg/m2
    "scatter": (0.15, 0.6),  # spread of pieces about it, in powers of ten
    "longest": 60.0,      # s, first to last release
    "skip": [],
    "drag": {},           # own drag weights for a piece: index -> (log10 kg/m2, weight). See elevator_mass.py
}


def volumes():
    """HRRR atmosphere, unchanged. Shared errors are added through the responses."""
    return np.fromfile(CACHE / "lj-atmosphere", dtype="<f4")


def hat(k, z):
    e = np.zeros(len(NODES))
    e[k] = 1
    return np.interp(z, NODES, e)


def responses(*, velocity_lead=0.):
    """Landing points and how they move with each wind node, vertical wind and side force."""
    import drift
    from local_air import releases
    base = volumes()
    launch = releases(TIMES, velocity_lead=velocity_lead)
    q = np.repeat(launch, len(BETA), axis=0)
    z = np.arange(141) * 100.0

    def land(volume=base, condition=(0, 0, 0, 0, 0, 0), at=q, b=np.tile(BETA, len(TIMES))):
        cases = np.zeros((len(at), 7))
        cases[:, 0] = b
        cases[:, 1:] = condition
        return drift.invoke(at, cases, volume=volume)[:, :2]

    def shifted(east, north):
        v = base.reshape(3, 36, 44, 141, 4).copy()
        v[..., 0] += east.astype("f4")
        v[..., 1] += north.astype("f4")
        return v.ravel()

    zero = np.zeros(141)
    out = {"base": land()}
    for k in range(len(NODES)):
        e = PUSH * hat(k, z)
        out[f"e{k}"] = (land(shifted(e, zero)) - land(shifted(-e, zero))) / (2 * PUSH)
        out[f"n{k}"] = (land(shifted(zero, e)) - land(shifted(zero, -e))) / (2 * PUSH)
    later = np.load(CACHE / "lj-forecast17.npy")[..., :4].astype("<f4").ravel()
    out["forecast"] = land(later)
    out["up"] = (land(condition=(0, 0, 0, 1, 0, 0)) - land(condition=(0, 0, 0, -1, 0, 0))) / 2
    out["le"] = (land(condition=(0, 0, 0, 0, SIDE, 0)) - land(condition=(0, 0, 0, 0, -SIDE, 0))) / (2 * SIDE)
    out["ln"] = (land(condition=(0, 0, 0, 0, 0, SIDE)) - land(condition=(0, 0, 0, 0, 0, -SIDE))) / (2 * SIDE)
    shape = (len(TIMES), len(BETA), 2)
    out = {k: v.reshape(shape) for k, v in out.items()}
    # Check the straight-line response against full reruns with random wind errors.
    rng = np.random.default_rng(1)
    centre = radar()
    miss = []
    for _ in range(6):
        w = centre + rng.normal(0, 3, centre.shape)
        full = land(shifted(np.interp(z, NODES, w[:, 0]), np.interp(z, NODES, w[:, 1]))).reshape(shape)
        quick = out["base"] + sum(w[k, 0] * out[f"e{k}"] + w[k, 1] * out[f"n{k}"] for k in range(len(NODES)))
        miss.append(np.linalg.norm(full - quick, axis=2))
    miss = np.array(miss)
    out["straight"] = np.percentile(miss, [50, 95, 99.5], axis=0).max(1).max(1), np.nanpercentile(miss, [50, 90, 99])
    return out


def radar():
    """Mean radar minus HRRR at each node, east and north, from five scans."""
    rows = np.array([p["rows"] for p in json.loads((DATA / "wind-check.json").read_text())["profiles"]])
    h = rows[0, :, 0] * 0.3048 - GROUND
    d = (rows[:, :, 1:3] - rows[:, :, 3:5]).mean(0)
    h, d = np.r_[0, h], np.vstack([[0, 0], d])
    # Average over each node's neighbourhood so one level does not dominate.
    fine = np.arange(0, 12200, 100.0)
    v = np.stack([np.interp(fine, h, d[:, i]) for i in range(2)], 1)
    out = []
    for k in range(len(NODES)):
        w = hat(k, fine)
        out.append((w[:, None] * v).sum(0) / w.sum())
    out[0] = np.zeros(2)
    return np.array(out)


def targets():
    import re
    text = Path("src/data.js").read_text()
    block = text[text.index("export const parts=["):]
    return np.array([[float(a), float(b)] for a, b in re.findall(r"^ \[(-?\d+),(-?\d+),", block, re.M)][:8])


MIDDLES = np.linspace(0, 1, 5)
SCATTERS = np.linspace(0, 1, 3)
LENGTHS = np.r_[1, 2, 3, 4, 6, 8, 10, 13, 16, 20, 25, 30, 35, 40, 50, 60, 80, 100, 120.0]


class Problem:
    """Landing likelihood for one set of assumptions."""

    def __init__(self, r, goals, **change):
        self.o = o = MAIN | change
        # Finer steps in time and drag than the simulated grid.
        t = np.unique(np.r_[TIMES, np.arange(64110, 64172.8, 0.25)])
        lb = np.linspace(0, len(BETA) - 1, (len(BETA) - 1) * 2 + 1)
        ti = np.interp(t, TIMES, np.arange(len(TIMES)))
        i, j = np.minimum(ti.astype(int), len(TIMES) - 2), np.minimum(lb.astype(int), len(BETA) - 2)
        f, g = (ti - i)[:, None, None], (lb - j)[None, :, None]

        def fine(a):
            a = a[i] * (1 - f) + a[i + 1] * f
            return a[:, j] * (1 - g) + a[:, j + 1] * g

        beta = BETA[0] * (BETA[-1] / BETA[0]) ** (lb / lb[-1])
        self.t, self.beta = t, beta
        base = fine(r["forecast"] if o["wind"] == "forecast" else r["base"])
        e, n = [np.stack([fine(r[f"{c}{k}"]) for k in range(len(NODES))]) for c in "en"]
        up = fine(r["up"])
        centre = radar() if o["wind"] == "radar" else np.zeros((len(NODES), 2))
        base = base + np.tensordot(centre[:, 0], e, 1) + np.tensordot(centre[:, 1], n, 1)
        cov = np.exp(-0.5 * ((NODES[:, None] - NODES) / o["depth"]) ** 2) * o["spread"] ** 2
        root = np.linalg.cholesky(cov + 1e-6 * np.eye(len(NODES)))
        shared = np.concatenate([np.tensordot(root.T, e, 1), np.tensordot(root.T, n, 1), o["rise"] * up[None]])
        self.root, self.centre, self.dim = root, centre, len(shared)
        ownE, ownN = e.sum(0) * o["own"], n.sum(0) * o["own"]
        sideE, sideN = fine(r["le"]) * o["side"], fine(r["ln"]) * o["side"]

        def errors(side):
            """Each piece's own errors, with `side` times the usual side force."""
            cov = sum(a[..., :, None] * a[..., None, :] for a in (ownE, ownN, sideE * side, sideN * side)) + np.eye(2) * o["place"] ** 2
            reach = cov + np.einsum("ktbi,ktbj->tbij", shared, shared)
            return np.linalg.inv(cov), -0.5 * np.log(np.linalg.det(cov)), np.linalg.inv(reach)
        usual = errors(1.0)
        # Prior weight of each drag value for every shared typical value and scatter.
        low, high = np.log10(o["middle"])
        x = np.log10(beta)
        mid = low + (high - low) * MIDDLES
        wide = o["scatter"][0] + (o["scatter"][1] - o["scatter"][0]) * SCATTERS
        w = np.stack([np.exp(-0.5 * ((x - m) / v) ** 2) * (beta <= o["cap"] * 1.001) for m in mid for v in wide], 1)
        w /= w.sum(0)
        self.keep = [i for i in range(len(goals)) if i + 1 not in o["skip"]]
        self.pieces = []
        common = w
        for i in self.keep:
            w = common
            # A piece may have its own side force, as a share of drag: index -> share. See elevator_mass.py.
            inv, norm, far = errors(o["sides"][i] / o["side"]) if i in o.get("sides", {}) else usual
            if i in o["drag"]:
                w = np.interp(x, *o["drag"][i], left=0, right=0)
                w = np.repeat((w / w.sum())[:, None], common.shape[1], 1)
            d = base - goals[i]
            near = (np.einsum("tbi,tbij,tbj->tb", d, far, d) < 20) & (w.max(1) > 1e-9)
            row, col = np.nonzero(near)
            starts = np.flatnonzero(np.r_[True, np.diff(row) > 0]) if len(row) else np.array([], int)
            root_ = np.linalg.cholesky(inv[row, col])  # inv = L L'
            white = lambda a: np.einsum("cji,cj->ci", root_, a)  # noqa: E731
            self.pieces.append(dict(d=white(d[row, col]).astype("f4"), r=np.stack([white(a[row, col]) for a in shared], 2).astype("f4"),
                                    norm=norm[row, col].astype("f4"), w=w[col].astype("f4"), row=row[starts], starts=starts, cells=(row, col)))
        step = np.gradient(t)
        self.step = step
        self.size = np.r_[0, np.cumsum(step)]
        # Normally one sequence holds every piece. "apart" gives some pieces sequences of their own,
        # anywhere in the same period. A piece on its own simply has its own time. See release_spread.py.
        apart = [[self.keep.index(i) for i in g] for g in o.get("apart", [])]
        rest = [m for m in range(len(self.keep)) if not any(m in g for g in apart)]
        self.groups = [(np.array(g), *self.spans(o["longest"] if g is rest or len(g) > 1 else 0, g is not rest)) for g in [rest] + apart]
        self.wwin = self.groups[0][3]
        self.room = sum(np.log(g[3].sum()) for g in self.groups)

    def spans(self, longest, apart=False):
        """Start, end and prior weight of every sequence allowed. "apart_when" pins the separate pieces to a time."""
        t, o, last = self.t, self.o, self.t[-1]
        first = np.flatnonzero((t >= 64060) & (np.abs(t % 1) < 1e-6) if longest or o["longest"] else t >= 64060)
        if longest == 0:
            rows = [(k, k, 1.0) for k in first]
        elif longest == "separate":
            rows = [(0, len(t) - 1, last - t[0])]
        else:
            lengths = np.array(o.get("lengths", LENGTHS), float)
            lengths = lengths[lengths <= longest]
            width = np.gradient(lengths) if len(lengths) > 1 else np.ones(1)
            if o.get("even_in_log"):
                width = width / lengths
            rows = [(k, int(np.argmin(np.abs(t - t[k] - v))), dv) for k in first for v, dv in zip(lengths, width) if t[k] + v <= last + 0.3]
        a = np.array(rows)
        if apart and "apart_when" in o:
            begin, end = o["apart_when"]
            a = a[(t[a[:, 0].astype(int)] >= begin) & (t[a[:, 1].astype(int)] <= end)]
        return a[:, 0].astype(int), a[:, 1].astype(int), a[:, 2]

    def by_time(self, z):
        out = np.zeros((len(self.pieces), len(self.t), self.pieces[0]["w"].shape[1]))
        z = z.astype("f4")
        for m, p in enumerate(self.pieces):
            if len(p["d"]):
                d = p["d"] + (p["r"].reshape(-1, len(z)) @ z).reshape(-1, 2)  # flat, which is several times faster
                like = np.exp(p["norm"] - 0.5 * (d * d).sum(1))
                out[m, p["row"]] = np.add.reduceat(like[:, None] * p["w"], p["starts"], axis=0)
        return out

    def table(self, z):
        """Likelihood by time, then the log score of each sequence and typical drag, for each group of pieces."""
        like = self.by_time(z)
        c = np.concatenate([np.zeros((len(like), 1, like.shape[2])), np.cumsum(like * self.step[None, :, None], 1)], 1)
        out = []
        for who, a, b, w in self.groups:
            if (a == b).all():
                each = like[who][:, a]
            else:
                each = (c[who][:, b + 1] - c[who][:, a]) / (self.size[b + 1] - self.size[a])[None, :, None]
            out.append(np.log(each + 1e-300).sum(0) + np.log(w)[:, None])
        return like, out

    def score(self, z):
        v = self.table(z)[1]
        top = [q.max() for q in v]
        both = np.prod([np.exp(q - m).sum(0) for q, m in zip(v, top)], axis=0).sum()
        return sum(top) + np.log(both)

    def pick(self, z, rng):
        """One typical drag, and one sequence for each group, given a wind error."""
        like, v = self.table(z)
        if len(v) == 1:
            p = np.exp(v[0] - v[0].max()).ravel()
            win, combo = divmod(rng.choice(len(p), p=p / p.sum()), v[0].shape[1])
            wins = [win]
        else:
            each = [np.exp(q - q.max()) for q in v]
            p = np.prod([q.sum(0) for q in each], axis=0)
            combo = rng.choice(len(p), p=p / p.sum())
            wins = [rng.choice(len(q), p=q[:, combo] / q[:, combo].sum()) for q in each]
        a, b = np.zeros(len(like), int), np.zeros(len(like), int)
        for (who, start, end, _), win in zip(self.groups, wins):
            a[who], b[who] = start[win], end[win]
        return like, a, b, combo

    def draw(self, z, rng):
        """Release times and drag for each piece, given a wind error."""
        like, first, end, combo = self.pick(z, rng)
        times, drags = [], []
        for m, piece in enumerate(self.pieces):
            a, b = first[m], end[m]
            q = like[m, a:b + 1, combo] * self.step[a:b + 1]
            k = a + rng.choice(len(q), p=q / q.sum())
            row, col = piece["cells"]
            use = np.flatnonzero(row == k)
            d = piece["d"][use] + piece["r"][use] @ z
            c = np.exp(piece["norm"][use] - 0.5 * (d * d).sum(1)) * piece["w"][use, combo]
            drags.append(self.beta[col[rng.choice(use, p=c / c.sum())]])
            times.append(self.t[k])
        return times, drags


def chain(p, seed, steps, warm, draws=True):
    """Elliptical slice sampling of the shared wind error, then the times it implies."""
    rng = np.random.default_rng(seed)
    z = min((rng.normal(size=p.dim) * 0.7 for _ in range(30)), key=lambda q: -p.score(q))
    now, out = p.score(z), []
    for k in range(steps):
        nu, bar = rng.normal(size=p.dim), now + np.log(rng.random())
        a = rng.random() * 2 * np.pi
        lo, hi = a - 2 * np.pi, a
        while True:
            new = z * np.cos(a) + nu * np.sin(a)
            s = p.score(new)
            if s > bar:
                z, now = new, s
                break
            lo, hi = (a, hi) if a < 0 else (lo, a)
            a = rng.uniform(lo, hi)
        if k >= warm:
            t, b = p.draw(z, rng) if draws else ([], [])
            out.append(np.r_[t, np.log10(b), now, z])
    return np.array(out)


def summary(p, runs):
    n = len(p.keep)
    x = np.concatenate(runs)
    q = lambda v: np.round(np.percentile(v, [5, 50, 95]), 2).tolist()  # noqa: E731
    t = x[:, :n]
    first = [r[:, :n].min(1) for r in runs]
    mean = np.array([f.mean() for f in first])
    inside = np.mean([f.var() for f in first])
    z = x[:, 2 * n + 1:]
    k = len(NODES)
    wind = np.stack([p.centre[:, 0] + z[:, :k] @ p.root.T, p.centre[:, 1] + z[:, k:2 * k] @ p.root.T], 2)
    late = [m for m, i in enumerate(p.keep) if i >= 5]
    early = [m for m, i in enumerate(p.keep) if i < 5]
    gaps = {"late_minus_early": q(np.median(t[:, late], 1) - np.median(t[:, early], 1))}
    if 0 in p.keep and 4 in p.keep:
        gaps["outboard_minus_middle_elevator"] = q(t[:, p.keep.index(4)] - t[:, 0])
    return {**gaps, "first": q(t.min(1)), "middle": q(np.median(t, 1)), "last": q(t.max(1)), "length": q(np.ptp(t, axis=1)),
            "pieces": {str(i + 1): q(t[:, m]) for m, i in enumerate(p.keep)},
            "beta": {str(i + 1): np.round(10 ** np.percentile(x[:, n + m], [5, 50, 95]), 1).tolist() for m, i in enumerate(p.keep)},
            "wind_strain": round(float((z**2).sum(1).mean() / p.dim), 2), "best": round(float(x[:, 2 * n].max()), 1),
            "wind": np.round(np.percentile(wind, [5, 50, 95], axis=0), 1).tolist(),
            "agree": round(float(np.sqrt(1 + mean.var(ddof=1) / inside)), 3) if len(runs) > 1 else None}


CASES = {
    "main": {},
    "one instant": {"longest": 0},
    "separate times": {"longest": "separate"},
    "sequence up to 120 s": {"longest": 120.0},
    "HRRR wind": {"wind": "hrrr"},
    "17 UTC forecast": {"wind": "forecast"},
    "HRRR, wide error": {"wind": "hrrr", "spread": 6.0},
    "wind error 1.5": {"spread": 1.5},
    "wind error 6": {"spread": 6.0},
    "wind depth 1 km": {"depth": 1000.0},
    "wind depth 6 km": {"depth": 6000.0},
    "own wind 0.75": {"own": 0.75},
    "own wind 3": {"own": 3.0},
    "no side force": {"side": 0.0},
    "side force 0.3": {"side": 0.3},
    "side force 0.6": {"side": 0.6},  # beyond the straight-line range, a rough guide only
    "position 300 m": {"place": 300.0},
    "drag cap 100": {"cap": 100.0},
    "drag cap 1000": {"cap": 1000.0},
    "wide drag": {"scatter": (0.6, 1.2)},
    **{f"without {i}": {"skip": [i]} for i in range(1, 9)},
}


def load():
    with np.load(CACHE / "shared-responses.npz") as f:
        return {k: f[k] for k in f.files}


def work(job):
    name, seeds, steps, goals = job
    p = Problem(load(), goals, **CASES[name])
    return name, summary(p, [chain(p, s, steps, steps // 5) for s in seeds])


def ratio(p, q, zp, zq):
    """Log of how much better p explains the sites than q, averaged over the wind error (bridge sampling)."""
    a, b = (np.array([(p.score(v) - p.room) - (q.score(v) - q.room) for v in z]) for z in (zp, zq))
    out = 0.0
    for _ in range(200):
        out = np.log(np.mean(1 / (1 + np.exp(out - b))) / np.mean(1 / (1 + np.exp(a - out)))) + out
    return float(out)


def compare(job):
    """How much better a sequence fits than one instant."""
    label, change, steps = job
    r = load()
    many, one = Problem(r, targets(), **change), Problem(r, targets(), **{**change, "longest": 0})
    return label, round(ratio(many, one, *[chain(p, 5, steps, steps // 5)[::3, -p.dim:] for p in (many, one)]), 1)


def confirm(output, draws=60):
    """Rerun sampled answers through the full solver and compare landing points."""
    import drift
    from local_air import releases
    r = load()
    p = Problem(r, targets())
    x = chain(p, 77, 240, 60)
    rng = np.random.default_rng(2)
    z = np.arange(141) * 100.0
    miss = []
    k = len(NODES)
    for row in x[rng.choice(len(x), draws, replace=False)]:
        t, b, w = row[:8], 10 ** row[8:16], row[17:]
        e, n = p.centre[:, 0] + p.root @ w[:k], p.centre[:, 1] + p.root @ w[k:2 * k]
        up = w[-1] * MAIN["rise"]
        v = volumes().reshape(3, 36, 44, 141, 4)
        v[..., 0] += np.interp(z, NODES, e).astype("f4")
        v[..., 1] += np.interp(z, NODES, n).astype("f4")
        cases = np.zeros((8, 7))
        cases[:, 0], cases[:, 3 + 1] = b, up
        full = drift.invoke(releases(t), cases, volume=v.ravel(), precision=0.5)[:, :2]
        for m in range(8):
            i, j = np.interp(t[m], TIMES, np.arange(len(TIMES))), np.interp(np.log(b[m]), np.log(BETA), np.arange(len(BETA)))
            i0, j0 = min(int(i), len(TIMES) - 2), min(int(j), len(BETA) - 2)
            f, g = i - i0, j - j0
            at = lambda a: (a[i0, j0] * (1 - f) + a[i0 + 1, j0] * f) * (1 - g) + (a[i0, j0 + 1] * (1 - f) + a[i0 + 1, j0 + 1] * f) * g  # noqa: B023,E731
            quick = at(r["base"]) + sum(e[q] * at(r[f"e{q}"]) + n[q] * at(r[f"n{q}"]) for q in range(k)) + up * at(r["up"])
            miss.append(np.linalg.norm(full[m] - quick))
    output["solver_check_m"] = {"landings": len(miss), "median": round(float(np.median(miss)), 1), "p95": round(float(np.percentile(miss, 95)), 1), "max": round(float(np.max(miss)), 1)}
    print(output["solver_check_m"])


def invent(p, r, rng, times):
    """Landing points for made-up releases, with errors drawn from the main assumptions."""
    mid, wide = rng.uniform(*np.log10(MAIN["middle"])), rng.uniform(*MAIN["scatter"])
    drags = []
    while len(drags) < 8:
        b = 10 ** rng.normal(mid, wide)
        if 1 <= b <= MAIN["cap"]:
            drags.append(b)
    zE, zN, up = rng.normal(size=len(NODES)), rng.normal(size=len(NODES)), rng.normal() * MAIN["rise"]
    e, n = p.centre[:, 0] + p.root @ zE, p.centre[:, 1] + p.root @ zN
    goals = []
    for t, b in zip(times, drags):
        i = np.interp(t, TIMES, np.arange(len(TIMES)))
        j = np.interp(np.log(b), np.log(BETA), np.arange(len(BETA)))

        def at(a):
            i0, j0 = min(int(i), len(TIMES) - 2), min(int(j), len(BETA) - 2)
            f, g = i - i0, j - j0
            return ((a[i0, j0] * (1 - f) + a[i0 + 1, j0] * f) * (1 - g) + (a[i0, j0 + 1] * (1 - f) + a[i0 + 1, j0 + 1] * f) * g)

        oe, on = rng.normal(0, MAIN["own"], 2)
        le, ln = rng.normal(0, MAIN["side"], 2)
        goals.append(at(r["base"]) + sum((e[k] + oe) * at(r[f"e{k}"]) + (n[k] + on) * at(r[f"n{k}"]) for k in range(len(NODES)))
                     + up * at(r["up"]) + le * at(r["le"]) + ln * at(r["ln"]) + rng.normal(0, MAIN["place"], 2))
    return np.array(goals), drags


def invented(job):
    """Make a sequence from the main assumptions, then see whether its times come back."""
    seed, steps = job
    r = load()
    p = Problem(r, targets())
    rng = np.random.default_rng(1000 + seed)
    # Whole range of pieces is needed here, not only cells near the real markers.
    length = rng.uniform(1, 60)
    start = rng.uniform(64075, 64172.75 - length)
    times = np.sort(rng.uniform(start, start + length, 8))
    goals, _ = invent(p, r, rng, times)
    p = Problem(r, goals)
    s = summary(p, [chain(p, seed, steps, steps // 5)])
    s["truth"] = {"first": float(times[0]), "middle": float(np.median(times)), "last": float(times[-1]), "length": float(np.ptp(times)), "pieces": times.round(2).tolist()}
    return s


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--responses", action="store_true")
    parser.add_argument("--recover", type=int, default=0)
    parser.add_argument("--compare", action="store_true")
    parser.add_argument("--confirm", action="store_true")
    parser.add_argument("--only", default="")
    parser.add_argument("--steps", type=int, default=1500)
    parser.add_argument("--chains", type=int, default=3)
    parser.add_argument("--workers", type=int, default=6)
    parser.add_argument("--output", type=Path, default=DATA / "shared-release.json")
    args = parser.parse_args()
    began = perf_counter()
    if args.responses:
        r = responses()
        print("straight-line error, m, all cells 50/90/99%", np.round(r["straight"][1]))
        np.savez(CACHE / "shared-responses.npz", **{k: v for k, v in r.items() if k != "straight"})
    clock = lambda v: " ".join(f"{int(a) // 3600}:{int(a) % 3600 // 60:02d}:{a % 60:05.2f}" for a in v)  # noqa: E731
    stored = json.loads(args.output.read_text()) if args.output.exists() else {}
    if args.confirm:
        confirm(stored)
    elif args.compare:
        jobs = [(k, CASES[k], args.steps) for k in ("main", "HRRR wind", "wind error 6", "own wind 3", "side force 0.3", "position 300 m", "wide drag", "without 5")]
        with Pool(args.workers) as pool:
            stored["sequence_over_instant_log"] = dict(pool.map(compare, jobs, chunksize=1))
        print(stored["sequence_over_instant_log"])
    elif args.recover:
        with Pool(args.workers) as pool:
            res = pool.map(invented, [(k, args.steps) for k in range(args.recover)], chunksize=1)
        hit = {k: sum(s[k][0] <= s["truth"][k] <= s[k][2] for s in res) for k in ("first", "middle", "last", "length")}
        each = [s["pieces"][str(i + 1)][0] <= s["truth"]["pieces"][i] <= s["pieces"][str(i + 1)][2] for s in res for i in range(8)]
        off = {k: float(np.median([abs(s[k][1] - s["truth"][k]) for s in res])) for k in hit}
        stored["recovered"] = {"trials": len(res), "inside": hit, "pieces_inside": int(sum(each)), "pieces": len(each), "typical_error": off,
                               "typical_width": {k: float(np.median([s[k][2] - s[k][0] for s in res])) for k in hit}}
        print(stored["recovered"])
    elif args.only != "none":
        names = [k for k in CASES if not args.only or k in args.only.split(",")]
        jobs = [(k, [1 + 10 * c for c in range(args.chains)], args.steps, targets()) for k in names]
        cases = stored.get("cases", {})
        with Pool(args.workers) as pool:
            for name, s in pool.imap_unordered(work, jobs, chunksize=1):
                cases[name] = s
                print(f"{name:22s} first {clock(s['first'])} | last {clock(s['last'])} | length {s['length']} | strain {s['wind_strain']} best {s['best']} agree {s['agree']}", flush=True)
        stored["cases"] = {k: cases[k] for k in CASES if k in cases}
        stored["assumptions"] = MAIN
    args.output.write_text(json.dumps(stored, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")


if __name__ == "__main__":
    main()
