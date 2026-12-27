"""When did the recovered pieces leave, with every known doubt allowed at once? See docs/combined-release.md.

Uses the caches of shared_release.py, shared_glide.py and stall_drag.py.
  python scripts/combined_release.py --check     the fast score against shared_release.py
  python scripts/combined_release.py             the real sites: each doubt added, each removed, and all of them
  python scripts/combined_release.py --pins      the elevator held to each release time, all doubts allowed
  python scripts/combined_release.py --known     made-up falls drawn from the model itself
  python scripts/combined_release.py --early     made-up early elevators, with every error at once
  python scripts/combined_release.py --weights   the real sites, with the estimated weights of the elevator sections
"""
import argparse
import ctypes as ct
from functools import lru_cache
import json
import subprocess
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import shared_release as S  # first, because it limits numpy to one thread per worker
import numpy as np
import shared_glide as G

OUT = Path("public/data/combined-release.json")
NODES, K = S.NODES, len(S.NODES)
ELEVATOR, REST = [0, 4], [1, 2, 3, 5, 6, 7]

# Everything from here to EARLY was fixed before any of it was fitted to the real sites.
DOUBTS = {
    "wind": "which wind is right",
    "height": "wind error that changes faster with height",
    "side": "larger side force",
    "place": "position errors",
    "drag": "wider drag range",
    "apart": "elevator leaves apart",
    "glide": "gliding, with turning and changing lift",
    "stall": "gliding, with drag that changes too",
}
ALL = tuple(DOUBTS)
# wind: centred midway between the published radar profile and the wind measured over the fall area, each one
# standard deviation away. A second factor scales the whole radar correction, with plain HRRR at two.
MIDWAY, SCALE = 0.5, 0.5
# height: added to the 3 m/s error that stays alike over 2.5 km.
QUICK = 2.0, 1000.0  # m/s, m
# side: half the pieces keep 10% of drag and half have 30%.
SIDES = (0.10, 0.30)
# place: sites good to 300 m, with one in ten at 1,500 m. The whole map also moves, by 300 m times a factor
# whose logarithm has a spread of 0.7, so that one map in twenty has over 950 m. All in each direction.
SITE, WRONG, SHARE, MAP, TAIL = 300.0, 1500.0, 0.1, 300.0, 0.7
# drag: typical mass per drag area, kg/m2, and the spread of pieces about it, in powers of ten.
MIDDLE, SCATTER = (1.0, 50.0), (0.15, 1.0)
# glide: any piece glides with a chance of one half, roughly ahead at first. Half the glides are straight and
# steady and half turn and change lift. stall: glides whose drag changes with their lift, as in stall_drag.py.
KINDS = {"glide": ("shared-glides", "shared-both"), "stall": ("shared-stall",)}
CAP = S.MAIN["cap"]
# Glides used at each release time, for each kind. The two wider kinds of error need fewer, so they take the
# first half and the first quarter. A run of a Sobol sequence is even, but every second member is not.
SAMPLES, THIN, REACH = 4096, (1, 2, 4), 14

MARKS = [64095, 64102, 64109, 64114, 64119, 64124, 64129, 64134, 64138, 64143, 64148, 64152, 64156]
CASES = {"none": (), **{f"only {d}": (d,) for d in ALL}, **{f"without {d}": tuple(v for v in ALL if v != d) for d in ALL}, "all": ALL,
         # Added after the first results, because either kind of glide can stand in for the other.
         "without either glide": tuple(d for d in ALL if d not in KINDS)}

# Weights of the two elevator groups, from elevator_mass.py and section_fall.py. Fixed before any fit used them.
# Each group: its sections with a share, and the chance that it glides. A share of the falls is edge-on for the
# middle section only. The simulation had 5% of middle and under 1% of outboard sections gliding for long.
HALF = (("outboard_loaded", 0.5), ("outboard", 0.5))
WEIGHTS = {
    "weights": {0: ((("middle", 1.0),), 0.5), 4: (HALF, 0.5)},
    "weights, lead kept": {0: ((("middle", 1.0),), 0.5), 4: ((("outboard_loaded", 1.0),), 0.5)},
    "weights, fewer glides": {0: ((("middle", 1.0),), 0.10), 4: (HALF, 0.05)},
}


# Adds up exp(norm + inv * distance squared) over the glides of each release time and drag bin.
KERNEL = """
#include <cstdint>
#include <cstring>
static inline float power(float v) {               // exp as a power of two times a short series
  float q = (v < -80.f ? -80.f : v) * 1.44269504f;
  int32_t whole = int32_t(q - 0.5f);
  float f = (q - whole) * 0.693147181f;
  float e = 1 + f * (1 + f * (0.5f + f * (0.166666667f + f * (0.0416666667f + f * (0.00833333333f + f * 0.00138888889f)))));
  int32_t bits; std::memcpy(&bits, &e, 4); bits += whole << 23; std::memcpy(&e, &bits, 4);
  return e;
}
// The same for falls without a glide: a sloping bell curve for each kind of error, at every time and drag.
extern "C" void fall(const float* land, float x0, float y0, const float* quad, int kinds, int cells, float* out) {
  for (int i = 0; i < cells; i++) out[i] = 0;
  for (int k = 0; k < kinds; k++, quad += 4 * cells)
    for (int i = 0; i < cells; i++) {
      float x = land[2 * i] - x0, y = land[2 * i + 1] - y0;
      out[i] += power(quad[i] * x * x + quad[cells + i] * x * y + quad[2 * cells + i] * y * y + quad[3 * cells + i]);
    }
}
extern "C" void add(const float* gx, const float* gy, float x0, float y0, const int32_t* cell, const float* inv,
                    const float* norm, const int64_t* starts, int groups, int64_t cells, double* out) {
  for (int k = 0; k < groups; k++) {
    int64_t a = starts[k], b = k + 1 < groups ? starts[k + 1] : cells;
    double total = 0;
    while (a < b) {
      int n = b - a < 256 ? int(b - a) : 256;
      float v[256];
      for (int i = 0; i < n; i++) { float x = gx[cell[a + i]] - x0, y = gy[cell[a + i]] - y0; v[i] = (x * x + y * y) * inv[a + i] + norm[a + i]; }
      float sum = 0;
      for (int i = 0; i < n; i++) sum += power(v[i]);
      total += sum;
      a += n;
    }
    out[k] = total;
  }
}
"""


def kernel():
    lib = S.CACHE / "lj-combined.so"
    if not lib.exists():
        subprocess.run(["c++", "-x", "c++", "-std=c++17", "-shared", "-fPIC", "-O3", "-ffast-math", "-", "-o", str(lib)], input=KERNEL.encode(), check=True)
    code, p = ct.CDLL(str(lib.resolve())), ct.c_void_p
    code.add.argtypes, code.add.restype = [p, p, ct.c_float, ct.c_float, p, p, p, p, ct.c_int, ct.c_int64, p], None
    code.fall.argtypes, code.fall.restype = [p, ct.c_float, ct.c_float, p, ct.c_int, ct.c_int, p], None
    return code


def measured():
    """The wind measured by two radars over the fall area, less HRRR, as in wind_local.py."""
    fix, published = np.array(json.loads((S.DATA / "wind-local.json").read_text())["correction"]), S.radar()
    inside = (NODES >= fix[0, 0]) & (NODES <= fix[-1, 0])
    return np.column_stack([np.where(inside, np.interp(NODES, fix[:, 0], fix[:, k]), published[:, k - 1]) for k in (1, 2)])


def errors(doubts):
    """Centre of the shared wind, less HRRR, and its covariance: east at eight heights, then north."""
    o = S.MAIN
    alike = lambda depth: np.exp(-0.5 * ((NODES[:, None] - NODES) / depth) ** 2)  # noqa: E731
    one = alike(o["depth"]) * o["spread"] ** 2 + 1e-6 * np.eye(K)
    if "height" in doubts:
        one = one + alike(QUICK[1]) * QUICK[0] ** 2
    centre, cov = S.radar(), np.kron(np.eye(2), one)
    if "wind" in doubts:
        gap = MIDWAY * (measured() - centre)
        centre = centre + gap
        for v in (gap.T.ravel(), SCALE * S.radar().T.ravel()):
            cov = cov + np.outer(v, v)
    return centre.T.ravel(), cov


def classes(doubts):
    """Kinds of piece error: weight, side force as a share of drag, position error in m."""
    sides = [(0.5, v) for v in SIDES] if "side" in doubts else [(1.0, S.MAIN["side"])]
    if "place" not in doubts:
        return [(w, v, S.MAIN["place"]) for w, v in sides]
    usual = np.sqrt(sum(w * v * v for w, v in sides))
    return [(w * (1 - SHARE), v, SITE) for w, v in sides] + [(SHARE, usual, WRONG)]


def library(doubts):
    names = [n for d in ("glide", "stall") if d in doubts for n in KINDS[d]]
    if not names:
        return None
    each = [G.load(n) for n in names]
    n = SAMPLES
    out = {k: np.concatenate([e[k][:, :n] for e in each], 1) for k in ("land", "held", "nodes", "up", "offset")}
    return out | {"tests": np.concatenate([e["tests"][:n] for e in each]), "height": each[0]["height"], "order": np.tile(np.arange(n), len(each))}


@lru_cache(maxsize=1)
def section_inputs():
    # Both input distributions use the same fixed seed in every section.
    # They are independent of launch velocity and shared wind/map draws.
    import elevator_mass as M
    return M.draw(np.random.default_rng(4)), M.simulated(M.weights()[1])


def section(name):
    """Weights over log10 drag for a section that does not glide, and over glides by their drag and lift ratio."""
    import elevator_mass as M
    import stall_drag as D
    draws, fall = section_inputs()
    d = draws[name]
    x = np.linspace(0, 3.2, 161)
    fall = {"middle": fall["simulated, lead kept, allowance"][0], "outboard_loaded": fall["simulated, lead kept"][4], "outboard": fall["simulated, lead lost"][4]}[name]
    heavy = np.log10(d[0] / d[1])
    ratio, low, high = D.POLAR

    def glide(tests, stalls):
        """A steady glide keeps the drag of one of the two angles that give its lift ratio. A changing one starts from the falling drag."""
        b = np.log10(tests[:, 0])
        if stalls:
            return np.interp(b, *fall)
        near = lambda drag: np.exp(-0.5 * ((b + np.log10(np.interp(tests[:, 2], ratio, drag)) - heavy.mean()) ** 2) / (heavy.var() + M.SPREAD**2))  # noqa: E731
        return 0.5 * near(low) + 0.5 * near(high)
    return np.interp(x, *fall), x, glide


class Falls:
    """The model of shared_release.py with any set of doubts. One landing map serves all eight pieces."""

    def __init__(self, r, glides, goals, doubts, weights=None):
        self.doubts, self.goals = doubts, goals
        o = S.MAIN
        self.t, self.beta = S.TIMES, S.BETA[S.BETA <= CAP * 1.001]
        nt, nb = len(self.t), len(self.beta)
        self.base = np.nan_to_num(r["base"][:, :nb], nan=1e7).reshape(-1, 2).astype("f4")
        east, north = (np.stack([r[f"{c}{k}"][:, :nb] for k in range(K)], -1) for c in "en")
        self.move = np.nan_to_num(np.concatenate([east, north, r["up"][:, :nb, :, None]], -1)).reshape(-1, 2 * K + 1).astype("f4")
        self.centre, cov = errors(doubts)
        self.root = np.linalg.cholesky(cov)
        self.place = "place" in doubts
        self.dim = 2 * K + 1 + (3 if self.place else 0)
        middle, scatter = (MIDDLE, SCATTER) if "drag" in doubts else (o["middle"], o["scatter"])
        x, (low, high) = np.log10(self.beta), np.log10(middle)
        self.combos = [(low + (high - low) * m, scatter[0] + (scatter[1] - scatter[0]) * v) for m in np.linspace(0, 1, 7) for v in np.linspace(0, 1, 3)] \
            if "drag" in doubts else [(low + (high - low) * m, scatter[0] + (scatter[1] - scatter[0]) * v) for m in S.MIDDLES for v in S.SCATTERS]
        w = np.stack([np.exp(-0.5 * ((x - m) / v) ** 2) for m, v in self.combos], 1)
        self.w = (w / w.sum(0)).astype("f4")
        self.known = {}  # own drag of a piece: weights without a glide, a function for its glides, and the chance of one
        for m, (parts, chance) in (weights or {}).items():
            own = [(share, section(name)) for name, share in parts]
            v = sum(share * (q := np.interp(x, at, fall)) / q.sum() for share, (fall, at, _) in own)
            self.known[m] = np.repeat((v / v.sum())[:, None], len(self.combos), 1).astype("f4"), [(share, g) for share, (_, _, g) in own], chance
        # Each piece's own errors, for every kind of error and every cell.
        own = [np.nan_to_num(v.sum(-1)) * o["own"] for v in (east, north)]
        push = [np.nan_to_num(r[k][:, :nb]) for k in ("le", "ln")]
        self.kinds = classes(doubts)
        self.quad = []
        for share, side, place in self.kinds:
            c = sum(a[..., :, None] * a[..., None, :] for a in (*own, push[0] * side, push[1] * side)) + np.eye(2) * place**2
            i = np.linalg.inv(c).reshape(-1, 2, 2)
            self.quad.append((-0.5 * i[:, 0, 0], -i[:, 0, 1], -0.5 * i[:, 1, 1], np.log(share) - 0.5 * np.log(np.linalg.det(c)).ravel()))
        self.quad = np.ascontiguousarray(self.quad, "f4")
        self.shape = nt, nb
        self.step = np.gradient(self.t)
        self.size = np.r_[0, np.cumsum(self.step)]
        first = np.flatnonzero((self.t >= 64060) & (np.abs(self.t % 1) < 1e-6))
        lengths = S.LENGTHS[S.LENGTHS <= o["longest"]]
        rows = np.array([(k, int(np.argmin(np.abs(self.t - self.t[k] - v))), dv) for k in first for v, dv in zip(lengths, np.gradient(lengths)) if self.t[k] + v <= self.t[-1] + 0.3])
        self.a, self.b, self.much = rows[:, 0].astype(int), rows[:, 1].astype(int), rows[:, 2]
        self.pins = {m: (self.t[self.a] >= m - 3) & (self.t[self.b] <= m + 3) for m in MARKS}
        self.glides = None if glides is None else self.gliding(glides, cov, goals)

    def gliding(self, g, cov, goals):
        t = g["tests"]
        group = np.minimum((np.log(t[:, 0]) / np.log(300) * G.BINS).astype(int), G.BINS - 1)
        x = (np.arange(G.BINS) + 0.5) / G.BINS * np.log10(300)
        w = np.stack([np.exp(-0.5 * ((x - m) / v) ** 2) for m, v in self.combos], 1)
        self.gw = w / (w * np.bincount(group, minlength=G.BINS)[:, None]).sum(0)
        many = SAMPLES
        kinds = [n for d in ("glide", "stall") if d in self.doubts for n in KINDS[d]]
        special = {}
        for m, (_, parts, _) in self.known.items():
            each = [sum(share * (q := glide(t[k * many:(k + 1) * many], name in KINDS["stall"])) / q.sum() for share, glide in parts) for k, name in enumerate(kinds)]
            special[m] = np.log(np.concatenate(each) / len(each) + 1e-30)
        nodes = g["nodes"]
        shift = self.centre.reshape(2, K) - S.radar().T  # the simulated wind includes the radar profile
        land = g["land"] + np.stack([nodes @ shift[0], nodes @ shift[1]], 2).astype("f4")
        near = np.exp(-0.5 * (g["offset"] / G.AHEAD) ** 2) / (G.AHEAD * np.sqrt(2 * np.pi))
        turn = np.log(near / (0.5 * near + 0.5 / 360) + 1e-30)
        far = [((nodes @ np.linalg.cholesky(cov[s, s])) ** 2).sum(2) + g["up"][..., k] ** 2 + (MAP**2 * np.exp(2 * TAIL**2) if self.place else 0)
               for k, s in enumerate((slice(0, K), slice(K, 2 * K)))]
        wide = (nodes.sum(2) * S.MAIN["own"]) ** 2
        found = []
        for goal in goals:
            d2 = np.nan_to_num((land - goal.astype("f4")) ** 2, nan=1e12)
            rows = []
            for (share, side, place), thin in zip(self.kinds, THIN):
                v = wide + ((side * g["height"][:, None]) ** 2 + place**2)
                near = (d2[..., 0] / (v + far[0]) + d2[..., 1] / (v + far[1]) - 2 * turn < REACH) & (g["order"] < SAMPLES // thin)
                rows.append((np.flatnonzero(near), v, share * thin))
            found.append(rows)
        every = np.unique(np.concatenate([c for rows in found for c, _, _ in rows]))
        many = land.shape[1]
        self.gland, self.gnodes, self.gup = land.reshape(-1, 2)[every], nodes.reshape(-1, K)[every], g["up"].reshape(-1, 2)[every]
        self.gheld = g["held"].ravel()[every]
        time, bins = every // many, group[every % many]
        slot = (time * G.BINS + bins).astype("i4")
        pos = np.clip(np.interp(self.t, G.GTIMES, np.arange(len(G.GTIMES))), 0, len(G.GTIMES) - 1)
        self.i = np.minimum(pos.astype(int), len(G.GTIMES) - 2)
        self.f = pos - self.i
        out = []
        for m, rows in enumerate(found):
            cell = np.concatenate([np.searchsorted(every, c) for c, _, _ in rows]).astype("i4")
            inv = np.concatenate([-0.5 / v.ravel()[c] for c, v, _ in rows]).astype("f4")
            norm = np.concatenate([np.log(s) - np.log(v.ravel()[c]) + turn.ravel()[c] for c, v, s in rows]).astype("f4")
            if m in special:
                norm = norm + np.concatenate([special[m][c % len(t)] for c, _, _ in rows]).astype("f4")
            order = np.argsort(slot[cell], kind="stable")
            cell, inv, norm = cell[order], inv[order], norm[order]
            s = slot[cell]
            starts = np.flatnonzero(np.r_[True, np.diff(s) > 0]).astype("i8") if len(s) else np.zeros(0, "i8")
            out.append((cell, inv, norm, s[starts], starts))
        return out

    def parts(self, z):
        """Shared wind error with vertical motion, and the error of the whole map."""
        wind = np.r_[self.root @ z[:2 * K], z[2 * K] * S.MAIN["rise"]]
        return wind, MAP * np.exp(TAIL * z[-1]) * z[-3:-1] if self.place else np.zeros(2)

    def by_time(self, z):
        wind, moved = self.parts(z)
        n, nt = len(self.goals), len(self.t)
        land = self.base + (self.move @ np.r_[self.centre + wind[:-1], wind[-1]].astype("f4")).reshape(-1, 2)
        plain, like = np.empty((n, nt, len(self.combos))), np.empty(len(land), "f4")
        for m, goal in enumerate(self.goals):
            CODE.fall(land.ctypes.data, *(goal - moved), self.quad.ctypes.data, len(self.kinds), len(land), like.ctypes.data)
            plain[m] = like.reshape(self.shape) @ (self.known[m][0] if m in self.known else self.w)
        self.plain = plain
        if self.glides is None:
            return plain
        w = wind.astype("f4")
        gx = self.gland[:, 0] + self.gnodes @ w[:K] + self.gup[:, 0] * w[-1]
        gy = self.gland[:, 1] + self.gnodes @ w[K:2 * K] + self.gup[:, 1] * w[-1]
        self.at = gx, gy, moved
        out = np.empty_like(plain)
        for m, (cell, inv, norm, slot, starts) in enumerate(self.glides):
            c = np.zeros(len(G.GTIMES) * G.BINS)
            if len(cell):
                goal, total = self.goals[m] - moved, np.empty(len(slot))
                CODE.add(gx.ctypes.data, gy.ctypes.data, *goal, *(v.ctypes.data for v in (cell, inv, norm, starts)), len(slot), len(cell), total.ctypes.data)
                c[slot] = total
            c = c.reshape(-1, G.BINS)
            c = np.repeat(c.sum(1)[:, None], len(self.combos), 1) if m in self.known else c @ self.gw
            share = self.known[m][2] if m in self.known else 0.5
            out[m] = (1 - share) * plain[m] + share * (c[self.i] * (1 - self.f[:, None]) + c[self.i + 1] * self.f[:, None])
        return out

    def scores(self, z, names):
        """Score of each version of the release times for one set of shared errors, less its room."""
        self.like = like = self.by_time(z)
        c = np.concatenate([np.zeros((len(like), 1, like.shape[2])), np.cumsum(like * self.step[None, :, None], 1)], 1)
        each = (c[:, self.b + 1] - c[:, self.a]) / (self.size[self.b + 1] - self.size[self.a])[None, :, None]
        self.each = np.log(each + 1e-300)
        rest = lift = None
        out = []
        for name in names:
            if name == "one":
                out.append(self.add(self.each.sum(0), self.much)[1])
            elif name == "separate":
                v = np.log(c[:, -1] / self.size[-1] + 1e-300).sum(0)
                out.append(np.logaddexp.reduce(v))
            else:
                if rest is None:
                    rest, lift = self.add(self.each[REST].sum(0), self.much)[0], self.each[ELEVATOR].sum(0)
                use = slice(None) if name == "apart" else self.pins[name]
                out.append(np.logaddexp.reduce(rest + self.add(lift[use], self.much[use])[0]))
        return np.array(out)

    @staticmethod
    def add(v, weight):
        """Sum over sequences for each typical drag, then over drags."""
        top = v.max()
        s = top + np.log(weight @ np.exp(v - top) + 1e-300) - np.log(weight.sum())
        return s, np.logaddexp.reduce(s)

    def draw(self, name, rng):
        """Release times and seconds of glide behind the last call of scores()."""
        n, wins = len(self.goals), np.empty((len(self.goals), 2), int)
        every = np.arange(len(self.much))
        if name == "separate":
            v = np.log((self.like * self.step[None, :, None]).sum(1) + 1e-300).sum(0)
            combo = rng.choice(len(v), p=np.exp(v - v.max()) / np.exp(v - v.max()).sum())
            wins[:] = 0, len(self.t) - 1
        else:
            sets = [(list(range(n)), every)] if name == "one" else [(REST, every), (ELEVATOR, every if name == "apart" else np.flatnonzero(self.pins[name]))]
            tops = [self.each[who][:, use].sum(0) for who, use in sets]
            total = sum(self.add(v, self.much[use])[0] for v, (_, use) in zip(tops, sets))
            p = np.exp(total - total.max())
            combo = rng.choice(len(p), p=p / p.sum())
            for v, (who, use) in zip(tops, sets):
                q = np.exp(v[:, combo] - v[:, combo].max()) * self.much[use]
                k = use[rng.choice(len(q), p=q / q.sum())]
                wins[who] = self.a[k], self.b[k]
        times, held = np.empty(n), np.zeros(n)
        for m, (a, b) in enumerate(wins):
            q = self.like[m, a:b + 1, combo] * self.step[a:b + 1]
            k = a + rng.choice(len(q), p=q / q.sum())
            times[m] = self.t[k]
            share = self.known[m][2] if m in self.known else 0.5
            if self.glides is None or rng.random() < (1 - share) * self.plain[m, k, combo] / self.like[m, k, combo]:
                continue
            row = self.i[k] + (rng.random() < self.f[k])
            cell, inv, norm, slot, starts = self.glides[m]
            i, j = np.searchsorted(slot, [row * G.BINS, (row + 1) * G.BINS])
            if i == j:
                continue
            lo, hi = starts[i], starts[j] if j < len(starts) else len(cell)
            gx, gy, moved = self.at
            goal, use = self.goals[m] - moved, cell[lo:hi]
            c = np.exp(((gx[use] - goal[0]) ** 2 + (gy[use] - goal[1]) ** 2) * inv[lo:hi] + norm[lo:hi])
            if m not in self.known:
                c = c * np.repeat(self.gw[slot[i:j] % G.BINS, combo], np.diff(np.r_[starts[i:j], hi]))
            if c.sum() > 0:
                held[m] = self.gheld[cell[lo + rng.choice(len(c), p=c / c.sum())]]
        return times, held


def chain(p, seed, steps, name, others=(), thin=1):
    """Elliptical slice sampling of the shared errors under one version, scoring the others at each kept step."""
    rng = np.random.default_rng(seed)
    names = [name, *(v for v in others if v != name)]
    score = lambda z: p.scores(z, [name])[0]  # noqa: E731
    z = min((rng.normal(size=p.dim) * 0.7 for _ in range(30)), key=lambda q: -score(q))
    now, out = score(z), {"times": [], "held": [], "z": [], "scores": []}
    warm = steps // 5
    for k in range(steps):
        nu, bar = rng.normal(size=p.dim), now + np.log(rng.random())
        a = rng.random() * 2 * np.pi
        lo, hi = a - 2 * np.pi, a
        while True:
            new = z * np.cos(a) + nu * np.sin(a)
            s = score(new)
            if s > bar:
                z, now = new, s
                break
            lo, hi = (a, hi) if a < 0 else (lo, a)
            a = rng.uniform(lo, hi)
        if k >= warm and k % thin == 0:
            v = p.scores(z, names)
            t, h = p.draw(name, rng)
            for key, q in zip(out, (t, h, z, v)):
                out[key].append(q)
    return {k: np.array(v) for k, v in out.items()} | {"names": names}


def begin(samples=SAMPLES):
    global R, LIBS, CODE, SAMPLES
    SAMPLES = samples
    R, LIBS, CODE = S.load(), {}, kernel()


def build(doubts, goals=None, weights=None):
    kinds = tuple(d for d in ("glide", "stall") if d in doubts)
    if kinds and kinds not in LIBS:
        LIBS[kinds] = library(kinds)
    return Falls(R, LIBS.get(kinds), S.targets() if goals is None else goals, doubts, WEIGHTS.get(weights))


def clock(v):
    return " ".join(f"{int(a) // 3600}:{int(a) % 3600 // 60:02d}:{a % 60:04.1f}" for a in np.atleast_1d(v))


def span(v):
    return np.round(np.percentile(v, [5, 50, 95]), 2).tolist()


def report(runs):
    """Release times from separate chains, and how far those chains agree."""
    t = np.concatenate([r["times"] for r in runs])
    held = np.concatenate([r["held"] for r in runs])[:, ELEVATOR]
    first = [r["times"].min(1) for r in runs]
    lift = [r["times"][:, ELEVATOR].min(1) for r in runs]
    agree = lambda v: round(float(np.sqrt(1 + np.var([f.mean() for f in v], ddof=1) / np.mean([f.var() for f in v]))), 3) if len(v) > 1 else None  # noqa: E731
    out = dict(first=span(t.min(1)), elevator=span(t[:, ELEVATOR].min(1)), others=span(t[:, REST].min(1)), last=span(t.max(1)),
               pieces={str(i + 1): span(t[:, i]) for i in range(8)}, each=[[span(f), span(e)] for f, e in zip(first, lift)],
               agree=[agree(first), agree(lift)], strain=round(float(np.mean(np.concatenate([r["z"] for r in runs]) ** 2)), 2))
    early = t[:, ELEVATOR].min(1) < 64119
    if early.sum() > 30:
        k = t[early][:, ELEVATOR].argmin(1)
        out["glide_if_early"] = np.round(np.percentile(held[early][np.arange(early.sum()), k], [5, 50, 95])).tolist()
    return out


def evidence(runs):
    """Score of every version, from all the chains together. Each chain must have scored the same versions.

    This is bridge sampling between many versions at once. Versions that favor different winds are linked by the ones between them."""
    names = sorted(runs[0]["names"], key=str)
    u = np.concatenate([r["scores"][:, [r["names"].index(k) for k in names]] for r in runs])
    many = np.array([sum(len(r["scores"]) for r in runs if r["names"][0] == k) for k in names], float)
    f = np.zeros(len(names))
    for _ in range(3000):
        mix = np.logaddexp.reduce(u - f + np.log(many + 1e-300), axis=1)
        new = np.logaddexp.reduce(u - mix[:, None], axis=0)
        new -= new[0]
        done, f = np.abs(new - f).max() < 1e-6, new
        if done:
            break
    w = np.exp(u - mix[:, None] - np.logaddexp.reduce(u - mix[:, None], axis=0))
    return dict(zip(names, f)), dict(zip(names, 1 / (w**2).sum(0)))


def fit(job):
    case, name, seed, steps, others = job
    p = build(CASES.get(case, ALL), weights=case)
    return case, name, seed, chain(p, seed, steps, name, others, thin=2)


def fits(pool, steps, only=""):
    """The real sites with each set of doubts, three chains each. The score gain compares the elevator leaving apart with one sequence."""
    both, jobs, cases = ("one", "apart"), [], {k: v for k, v in CASES.items() if not only or k == only}
    also = lambda case: (*both, "separate") if case == "all" else both  # noqa: E731
    for case, d in cases.items():
        jobs += [(case, "apart" if "apart" in d else "one", s, steps, also(case)) for s in (1, 11, 21)]
    # The other version under the same errors, for the score. "without apart" and "all" supply each other's.
    jobs += [(case, "one" if "apart" in CASES[case] else "apart", s, steps // 2, also(case)) for case in cases if case not in ("without apart", "only apart") for s in (31, 41)]
    jobs += [("all", "separate", s, steps // 2, also("all")) for s in (51, 61) if "all" in cases]
    jobs.sort(key=lambda j: "glide" not in CASES[j[0]] and "stall" not in CASES[j[0]])
    got = {}
    for case, name, seed, x in pool.imap_unordered(fit, jobs, 1):
        got.setdefault((case, name), []).append(x)
        print(case, name, seed, clock(span(x["times"].min(1))), flush=True)
    out = {}
    for case, d in cases.items():
        name = "apart" if "apart" in d else "one"
        out[case] = v = report(got[case, name])
        if case not in ("without apart", "only apart"):
            f, _ = evidence(got[case, "one"] + got[case, "apart"])
            v["gain"] = round(float(f["apart"] - f["one"]), 2)
        print(f"{case:16s} first {clock(v['first'])} | elevator {clock(v['elevator'])} | last {clock(v['last'])} | gain {v.get('gain')} agree {v['agree']} strain {v['strain']}", flush=True)
    if "all" not in cases:
        return out
    out["all, separate times"] = v = report(got["all", "separate"])
    f, n = evidence(got["all", "one"] + got["all", "apart"] + got["all", "separate"])
    v["gain"] = round(float(f["separate"] - f["one"]), 2)
    print("separate", v["gain"], "draws", n, clock(out["all, separate times"]["first"]), clock(out["all, separate times"]["elevator"]))
    return out


def weighted(pool, steps):
    """The real sites with the estimated weights, freely and with the elevator held to each time."""
    out, jobs = {}, [(case, "apart", s, steps, ("one", "apart")) for case in WEIGHTS for s in (1, 11, 21)]
    jobs += [(case, "one", s, steps // 2, ("one", "apart")) for case in WEIGHTS for s in (31, 41)]
    got = {}
    for case, name, seed, x in pool.imap_unordered(fit, jobs, 1):
        got.setdefault((case, name), []).append(x)
        print(case, name, seed, clock(span(x["times"].min(1))), flush=True)
    for case in WEIGHTS:
        out[case] = v = report(got[case, "apart"])
        f, _ = evidence(got[case, "one"] + got[case, "apart"])
        v["gain"] = round(float(f["apart"] - f["one"]), 2)
        print(f"{case:24s} first {clock(v['first'])} | elevator {clock(v['elevator'])} | last {clock(v['last'])} | gain {v['gain']} agree {v['agree']} strain {v['strain']}", flush=True)
    held = {case: pins(pool, steps, case)[case] for case in WEIGHTS if case != "weights, lead kept"}
    return {"cases": out, "pins": {"times": MARKS} | held}


def pins(pool, steps, only=""):
    """The elevator held within 3 s of each time, with all doubts and with each one removed."""
    cases = ["all", *(f"without {d}" for d in ALL if d != "apart"), "without either glide"]
    cases = [c for c in cases if not only or c == only] if only not in WEIGHTS else [only]
    every = ("apart", *MARKS)
    jobs = [(case, name, s, steps if case == "all" else steps // 2, every) for case in cases for name in every for s in (1, 11)]
    got = {}
    for case, name, seed, x in pool.imap_unordered(fit, jobs, 1):
        got.setdefault((case, seed), []).append(x)
    out = {"times": MARKS}
    for case in cases:
        a, b = got[case, 1], got[case, 11]
        f, n = evidence(a + b)
        halves = [evidence(v)[0] for v in (a, b)]
        fall = lambda q: [round(float(q[m] - q["apart"]), 2) for m in MARKS]  # noqa: E731
        strain = {r["names"][0]: round(float((r["z"] ** 2).mean()), 2) for r in a}
        out[case] = dict(score=fall(f), each=[fall(q) for q in halves], draws=[round(float(n[m])) for m in MARKS], strain=[strain[m] for m in MARKS], free=strain["apart"])
        v = np.array(out[case]["score"])
        print(f"{case:16s} against free {v} | below best {(v - v.max()).round(1)} | halves differ {np.abs(np.subtract(*out[case]['each'])).max():.2f} draws {out[case]['draws']}", flush=True)
    return out


# Fixed before any set was drawn. Early sets: the elevator leaves within 3 s of a time and glides ahead for at
# least two minutes or until landing, as in release_spread.py. The other six leave from 17:49:12 to 17:49:32.
# Everything else comes from the stated spreads, all at once. The late sets show how often a release that
# is not early looks like the real sites.
EARLY = {64095: 24, 64109: 24, 64119: 24, 64124: 40, 64129: 40, 64134: 40, 64151: 24}
KNOWN = 60
LOOKS = 0.4  # the limit used in release_spread.py


class Maker:
    """Made-up landing points, flown through the full solvers with every error at once."""

    def __init__(self):
        import stall_drag as D
        self.D, self.steady, self.stalled = D, G.solver(), D.solver()
        self.p = build(ALL)

    def fall(self, t, b, wind, rise, how, rng, least):
        """Fly one piece. how is None for no glide, or steady, both or stall."""
        from local_air import releases
        launch = releases(np.array([t]))
        track = np.degrees(np.arctan2(launch[0, 4], launch[0, 5]))
        row = [b, (track + G.AHEAD * rng.normal()) % 360, rng.uniform(*G.GLIDE["ratio"]), rng.uniform(*G.GLIDE["wait"]), np.exp(rng.uniform(*np.log((least or 10.0, 1800.0))))]
        volume = G.weather(*(wind.reshape(2, K) - S.radar().T))
        if how is None:
            row[2] = 0.0
        if how in (None, "steady"):
            z = self.steady(launch, [row], volume, rise, 0.5)[0]
        elif how == "both":
            from release_spread import TILT
            tilt = float(np.exp(rng.uniform(*np.log(TILT))) * rng.choice([-1, 1]))
            z = self.steady.both(launch, [row], [tilt], *G.changes([row[2]], rng), volume, rise, 0.5)[0][0]
        else:
            ends, lifts = G.changes([row[2]], rng)
            beta = self.D.betas([b], lifts, rng.random(lifts.shape) < self.D.STEEP)
            z = self.stalled(launch, [row], ends, lifts, beta, volume, rise, 0.5)[0]
        return z, launch[0, 3]

    def __call__(self, when, seed):
        p, rng = self.p, np.random.default_rng([31, seed])
        times = np.empty(8)
        if when is None:
            for who in (REST, ELEVATOR):
                k = rng.choice(len(p.much), p=p.much / p.much.sum())
                times[who] = rng.uniform(p.t[p.a[k]], p.t[p.b[k]], len(who))
        else:
            times[ELEVATOR] = when + np.sort(rng.uniform(0, 3, 2))
            times[REST] = np.sort(rng.uniform(64152, 64172, 6))
        wind, moved = p.parts(rng.normal(size=p.dim))
        mid, wide = p.combos[rng.integers(len(p.combos))]
        goals, held = np.empty((8, 2)), []
        for i, t in enumerate(times):
            forced = when is not None and i in ELEVATOR
            while True:
                b = 10 ** rng.normal(mid, wide)
                if not 1 <= b <= CAP:
                    continue
                how = rng.choice(["steady", "both", "stall"]) if forced or rng.random() < 0.5 else None
                own = np.repeat(rng.normal(0, S.MAIN["own"], 2), K)
                z, height = self.fall(t, b, p.centre + wind[:-1] + own, wind[-1], how, rng, 120.0 if forced else None)
                if np.isfinite(z[0]) and (not forced or z[3] >= 120):
                    break
            _, side, place = p.kinds[rng.choice(len(p.kinds), p=[k[0] for k in p.kinds])]
            push = rng.normal(0, side, 2)
            if how is None:
                x, y = np.interp(t, S.TIMES, np.arange(len(S.TIMES))), np.interp(np.log(b), np.log(S.BETA), np.arange(len(S.BETA)))
                x, y = int(round(x)), int(round(y))
                shove = push[0] * R["le"][x, y] + push[1] * R["ln"][x, y]
            else:
                shove = push * height
            goals[i] = z[:2] + shove + rng.normal(0, place, 2) + moved
            held.append(0 if how is None else round(float(z[3])))
        return goals, times, held


def refit(job):
    """One set fitted as one sequence and with the elevator apart, and the score that the second gains."""
    when, seed, goals, times, held, steps = job
    p = build(ALL, goals)
    out = {"when": when, "seed": seed, "times": times.round(2).tolist(), "held": held}
    if max(p.scores(np.random.default_rng(k).normal(size=p.dim), ["apart"])[0] for k in range(20)) < -500:
        return out | {"gain": None}
    both = ("one", "apart")
    runs = [chain(p, seed + k, steps, name, both, thin=1) for k, name in enumerate(both)]
    f, _ = evidence(runs)
    out["gain"] = round(float(f["apart"] - f["one"]), 2)
    for name, r in zip(both, runs):
        t = r["times"]
        out[name] = dict(first=span(t.min(1)), elevator=span(t[:, ELEVATOR].min(1)), last=span(t.max(1)), pieces=[span(t[:, i]) for i in range(8)])
    return out


def made(sets):
    begin()
    make = Maker()
    return [(w, s, *make(w, s)) for w, s in sets]


def trials(pool, sets, steps, raw):
    """Fit every set, then run each one near the limit twice more for longer. Carries on from an unfinished run."""
    began, jobs = perf_counter(), made(sets)
    print("made", len(jobs), f"{perf_counter() - began:.0f} s", flush=True)
    rows = json.loads(raw.read_text()) if raw.exists() else []
    assert [v["seed"] for v in rows] == [j[1] for j in jobs[:len(rows)]]
    for v in pool.imap(refit, [(*j, steps) for j in jobs[len(rows):]], 1):
        rows.append(v)
        if len(rows) % 10 == 0:
            print(len(rows), f"{perf_counter() - began:.0f} s", flush=True)
            raw.write_text(json.dumps(rows))
    near = [k for k, v in enumerate(rows) if v["when"] and v["gain"] is not None and v["gain"] < 1.2]
    again = pool.map(refit, [(jobs[k][0], 100000 * n + jobs[k][1], *jobs[k][2:], 3 * steps) for k in near for n in (1, 2)], 1)
    for n, k in enumerate(near):
        rows[k]["longer"] = again[2 * n:2 * n + 2]
    raw.write_text(json.dumps(rows))
    return rows


def known(rows):
    out = {"sets": len(rows), "failed": sum(v["gain"] is None for v in rows)}
    rows = [v for v in rows if v["gain"] is not None]
    truth = {"first": lambda t: min(t), "elevator": lambda t: min(t[i] for i in ELEVATOR), "last": lambda t: max(t)}
    for name in ("one", "apart"):
        q = {k: [v[name][k] for v in rows] for k in truth}
        hit = {k: int(sum(a[0] - 0.5 <= f(v["times"]) <= a[2] + 0.5 for a, v in zip(q[k], rows))) for k, f in truth.items()}
        hit["pieces"] = int(sum(a[0] - 0.5 <= t <= a[2] + 0.5 for v in rows for a, t in zip(v[name]["pieces"], v["times"])))
        out[name] = {"inside": hit, "error": {k: round(float(np.median([abs(a[1] - f(v["times"])) for a, v in zip(q[k], rows)])), 1) for k, f in truth.items()},
                     "width": {k: round(float(np.median([a[2] - a[0] for a in q[k]])), 1) for k in truth}}
    return out


def gained(v):
    return float(np.mean([q["gain"] for q in v["longer"]])) if "longer" in v else v["gain"]


def early(rows, real):
    out = {}
    for w in sorted({v["when"] for v in rows}):
        r = [v for v in rows if v["when"] == w and v["gain"] is not None]
        g = np.array([gained(v) for v in r])
        last = lambda v: v["longer"][0] if "longer" in v else v  # noqa: E731
        inside = {n: sum(last(v)[n]["elevator"][0] <= w + 3 and last(v)[n]["elevator"][2] >= w for v in r) for n in ("one", "apart")}
        looks = [v for v, q in zip(r, g) if q <= LOOKS]
        # The full question: does the answer itself look like the real one? Its middle elevator time is then late.
        out[str(w)] = dict(sets=sum(v["when"] == w for v in rows), fitted=len(r), looks=int((g <= LOOKS).sum()), near=int((g <= real + 0.2).sum()), inside=inside,
                           missed=sum(last(v)["apart"]["elevator"][0] > w + 3 for v in looks), gains=np.round(np.sort(g), 2).tolist(),
                           middle=np.round(np.percentile([last(v)["apart"]["elevator"][1] - w for v in r], [5, 50, 95]), 1).tolist(),
                           moved=np.round([max([0] + [abs(q["gain"] - v["gain"]) for q in v.get("longer", [])]) for v in r], 2).max().tolist())
        print(clock(w), out[str(w)], flush=True)
    return out


def check():
    """The fast score against the published one, for the same shared errors."""
    begin()
    rng = np.random.default_rng(0)
    plain, one, two = build(()), S.Problem(R, S.targets()), S.Problem(R, S.targets(), apart=[ELEVATOR])
    draws = [rng.normal(size=plain.dim) * 0.7 for _ in range(20)]
    miss = [plain.scores(z, ["one", "apart"]) - [one.score(z) - one.room, two.score(z) - two.room] for z in draws]
    out = {"plain": round(float(np.abs(miss).max()), 3)}
    p, g = build(("stall",)), G.Glides(R, G.load("shared-stall"), S.targets(), {"bearing": "ahead"})
    out["glides"] = round(float(np.abs([p.scores(z, ["one"])[0] - (g.score(z) - g.room) for z in draws]).max()), 3)
    print(out)
    assert max(out.values()) < 0.3
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for k in ("check", "pins", "known", "early", "weights"):
        parser.add_argument(f"--{k}", action="store_true")
    parser.add_argument("--only", default="", help="one case, for the real sites or the pins")
    parser.add_argument("--steps", type=int, default=0)
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--sets", type=int, default=0, help="a few sets only, for a trial")
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    began = perf_counter()
    file = json.loads(args.output.read_text()) if args.output.exists() else {}
    if args.check:
        new = {"check": check()}
    else:
        kernel()
        with Pool(args.workers, begin, (2048 if args.known or args.early else SAMPLES,)) as pool:  # made-up sets need less detail
            if args.pins:
                new = {"pins": file.get("pins", {}) | pins(pool, args.steps or 300, args.only)}
            elif args.weights:
                new = {"weights": weighted(pool, args.steps or 600)}
            elif args.known:
                rows = trials(pool, [(None, 50000 + s) for s in range(args.sets or KNOWN)], args.steps or 200, S.CACHE / "combined-known.json")
                new = {"known": known(rows)}
                print(new)
            elif args.early:
                sets = [(w, 60000 + 1000 * k + s) for k, (w, n) in enumerate(EARLY.items()) for s in range(args.sets or n)]
                rows = trials(pool, sets, args.steps or 200, S.CACHE / "combined-early.json")
                new = {"early": early(rows, file["cases"]["all"]["gain"] if "cases" in file else 0.2)}
            else:
                new = {"cases": file.get("cases", {}) | fits(pool, args.steps or 600, args.only)}
    args.output.write_text(json.dumps(file | new, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
