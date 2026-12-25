"""How the release times depend on the pieces leaving in one sequence of up to 60 s. See docs/release-spread.md.

Uses the caches of shared_release.py and shared_glide.py.
  python scripts/release_spread.py            other limits, and pieces that leave outside the sequence
  python scripts/release_spread.py --glides   the same with gliding pieces
  python scripts/release_spread.py --invent   made-up early elevators: would the main estimate notice?
  python scripts/release_spread.py --early    score of each elevator release time, with and without gliding
  python scripts/release_spread.py --hidden   made-up early elevators that glided for minutes
  python scripts/release_spread.py --near     many more of those around 17:48:49
  python scripts/release_spread.py --curving  the same with glides that turn
  python scripts/release_spread.py --changing the same with lift that changes on the way down
  python scripts/release_spread.py --both     glides that turn and change lift at once, in new sets
  python scripts/release_spread.py --allowed turning    fits that let the elevator glides turn, change their lift, or both
"""
import argparse
import json
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter

import shared_release as S
import numpy as np

OUT = Path("public/data/release-spread.json")
ELEVATOR, REST, LATE = [0, 4], [1, 2, 3], [5, 6, 7]
TWO = {"apart": [ELEVATOR]}
LONG = [*S.LENGTHS[S.LENGTHS <= 60], 70, 80, 90, 100, 110]
CASES = {
    "main": {},
    **{f"up to {n} s": {"longest": float(n)} for n in (10, 20, 30, 40)},
    "up to 110 s": {"longest": 110.0, "lengths": LONG},
    "short favored": {"longest": 110.0, "lengths": LONG, "even_in_log": True},
    **{f"exactly {n} s": {"longest": float(n), "lengths": [n]} for n in (10, 20, 30, 40, 60, 80, 100)},
    "separate times": {"longest": "separate"},
    **{f"group {i + 1} apart": {"apart": [[i]]} for i in range(8)},
    "elevator apart": TWO,
    "elevator apart, each alone": {"apart": [[0], [4]]},
    "last three apart": {"apart": [LATE]},
    "three sequences": {"apart": [ELEVATOR, LATE]},
    "elevator apart, HRRR wind": {**TWO, "wind": "hrrr"},
    "elevator apart, side force 0.3": {**TWO, "side": 0.3},
    "elevator apart, wide drag": {**TWO, "scatter": (0.6, 1.2)},
    "weights": {"weights": True},
    "elevator apart, weights": {**TWO, "weights": True},
}
# Cases with other physical assumptions are compared with one sequence under the same assumptions.
AGAINST = {"elevator apart, HRRR wind": {"wind": "hrrr"}, "elevator apart, side force 0.3": {"side": 0.3},
           "elevator apart, wide drag": {"scatter": (0.6, 1.2)}, "elevator apart, weights": {"weights": True}}
GLIDES = {f"{way}, {name}": ({"bearing": "ahead"} if way == "ahead" else {}, change) for way in ("any direction", "ahead")
          for name, change in (("one sequence", {}), ("elevator apart", TWO), ("elevator apart, each alone", {"apart": [[0], [4]]}))}


def prepare():
    """Drag weights of the two elevator groups, worked out once because it takes a minute."""
    import elevator_mass as E
    drag = E.simulated(E.weights()[1])["simulated, lead kept"]
    np.savez(S.CACHE / "spread-drag.npz", **{f"p{k}": np.array(v) for k, v in drag.items()})


def problem(change, goals=None):
    change = dict(change)
    if change.pop("weights", False):
        from elevator_mass import SIDES
        with np.load(S.CACHE / "spread-drag.npz") as f:
            change |= dict(drag={int(k[1:]): f[k] for k in f.files}, sides=SIDES["simulated, lead kept"])
    return S.Problem(S.load(), S.targets() if goals is None else goals, **change)


def fit(job):
    name, seed, steps = job
    return name, S.chain(problem(CASES[name]), seed, steps, steps // 5)


def against(job):
    """Compare a case with one sequence of up to 60 s, once for each chain."""
    name, runs, base = job
    p, q = problem(CASES[name]), problem(AGAINST.get(name, {}))
    if base is None:
        base = [S.chain(q, s, 500, 100) for s in (1, 11)]
    thin = lambda x: x[:: max(1, len(x) // 100), -p.dim:]  # noqa: E731
    return name, [S.ratio(p, q, thin(a), thin(b)) for a, b in zip(runs, base)]


def report(p, runs, held=False):
    n = len(p.keep)
    t = np.concatenate(runs)[:, :n]
    q = lambda v: np.round(np.percentile(v, [5, 50, 95]), 2).tolist()  # noqa: E731
    first = [r[:, :n].min(1) for r in runs]
    return dict(first=q(t.min(1)), last=q(t.max(1)), length=q(np.ptp(t, axis=1)), elevator=q(t[:, ELEVATOR].min(1)), others=q(t[:, REST + LATE].min(1)),
                pieces={str(i + 1): q(t[:, i]) for i in range(n)},
                agree=round(float(np.sqrt(1 + np.var([f.mean() for f in first], ddof=1) / np.mean([f.var() for f in first]))), 3))


def clock(v):
    return " ".join(f"{int(a) // 3600}:{int(a) % 3600 // 60:02d}:{a % 60:04.1f}" for a in v)


def fits(pool, steps):
    got = {}
    for name, x in pool.imap_unordered(fit, [(k, s, steps) for s in (1, 11) for k in CASES], 1):
        got.setdefault(name, []).append(x)
    out = {k: report(problem(CASES[k]), got[k]) for k in CASES}
    for name, r in pool.imap_unordered(against, [(k, got[k], None if k in AGAINST else got["main"]) for k in CASES if k not in ("main", "weights")], 1):
        out[name]["against"] = np.round(r, 2).tolist()
    for k, v in out.items():
        print(f"{k:32s} first {clock(v['first'])} | elevator {clock(v['elevator'])} | last {clock(v['last'][1:2])} | against {v.get('against')} agree {v['agree']}", flush=True)
    return out


def glide(job):
    import shared_glide as G
    name, seed, steps = job
    way, change = GLIDES[name]
    return name, G.chain(G.Glides(S.load(), G.load(), S.targets(), way, **change), seed, steps, steps // 5)


def glide_ratio(job):
    import shared_glide as G
    name, runs, base = job
    way, change = GLIDES[name]
    p, q = (G.Glides(S.load(), G.load(), S.targets(), way, **c) for c in (change, {}))
    thin = lambda x: x[:: max(1, len(x) // 80), -p.dim:]  # noqa: E731
    return name, [S.ratio(p, q, thin(a), thin(b)) for a, b in zip(runs, base)]


def glides(pool, steps):
    got = {}
    for name, x in pool.imap_unordered(glide, [(k, s, steps) for s in (1, 11) for k in GLIDES], 1):
        got.setdefault(name, []).append(x)
    p = problem({})
    out = {k: report(p, got[k]) for k in GLIDES}
    jobs = [(k, got[k], got[k.split(",")[0] + ", one sequence"]) for k in GLIDES if "one sequence" not in k]
    for name, r in pool.imap_unordered(glide_ratio, jobs, 1):
        out[name]["against"] = np.round(r, 2).tolist()
    for k, v in out.items():
        print(f"{k:42s} first {clock(v['first'])} | elevator {clock(v['elevator'])} | last {clock(v['last'][1:2])} | against {v.get('against')} agree {v['agree']}", flush=True)
    return out


EARLY = [64095, 64109, 64119, 64129, 64143, 64152]


def invented(job):
    """The elevator leaves at a chosen time and the rest late. Fit both ways."""
    when, seed, steps = job
    rng = np.random.default_rng(7000 + seed)
    r, p = S.load(), problem({})
    times = np.empty(8)
    times[ELEVATOR] = when + np.sort(rng.uniform(0, 3, 2))
    times[REST + LATE] = np.sort(rng.uniform(64152, 64172, 6))
    goals, _ = S.invent(p, r, rng, times)
    out = {"when": when}
    chains = {}
    for name in ("main", "elevator apart"):
        q = problem(CASES[name], goals)
        chains[name] = x = S.chain(q, seed, steps, steps // 5)
        t = x[:, :8]
        out[name] = [np.round(np.percentile(v, [5, 50, 95]), 2).tolist() for v in (t[:, ELEVATOR].min(1), t.min(1))]
    z = [chains[k][::4, -p.dim:] for k in ("elevator apart", "main")]
    out["against"] = round(S.ratio(problem(TWO, goals), problem({}, goals), *z), 2)
    return out


def invent(pool, sets, steps):
    rows = pool.map(invented, [(w, 100 * k + s, steps) for k, w in enumerate(EARLY) for s in range(sets)], 1)
    out = {}
    for w in EARLY:
        r = [v for v in rows if v["when"] == w]
        line = {"sets": len(r), "against": sorted(v["against"] for v in r)}
        for name in ("main", "elevator apart"):
            a = np.array([v[name][0] for v in r])
            line[name] = dict(inside=int(((a[:, 0] <= w + 3) & (a[:, 2] >= w)).sum()), middle=np.round(np.percentile(a[:, 1], [0, 50, 100]), 1).tolist(),
                              after_overspeed=int((a[:, 0] > 64119).sum()))
        out[str(w)] = line
        print(clock([w]), line, flush=True)
    return out


# Only the elevator groups may glide here. "long" makes them glide for two minutes or more, or until landing.
WHO = {"who": [1, 5]}
MODES = {
    "no glide": None,
    "any direction": WHO,
    "ahead": {**WHO, "bearing": "ahead"},
    "long glides ahead": {**WHO, "bearing": "ahead", "weight": 1.0, "glide": (120.0, 1800.0)},
    "ahead, weights": {**WHO, "bearing": "ahead"},
}
# As "ahead", but every glide curves away, or its lift changes on the way down. Each has its own simulated glides.
VARIED = {"turning": "shared-turning", "changing": "shared-changing", "both": "shared-both"}
MARKS = [64095, 64102, 64109, 64119, 64129, 64136, 64143, 64148, 64152, 64156]


def gliding(mode, change, goals=None):
    glide, change = MODES["ahead" if mode in VARIED else mode], dict(change)
    if "weights" in mode:
        change |= dict(drag=(q := problem({"weights": True})).o["drag"], sides=q.o["sides"])
    if glide is None:
        return problem(change, goals)
    import shared_glide as G
    return G.Glides(S.load(), G.load(VARIED.get(mode, "shared-glides")), S.targets() if goals is None else goals, glide, **change)


def early(job):
    """One mode with the elevator pinned to within 3 s of a time, against one sequence with no gliding."""
    mode, when, seed, steps = job
    q = gliding("no glide", {})
    p = q if when is None else gliding(mode, {**TWO, "apart_when": (when - 3, when + 3)})
    x = S.chain(p, seed, steps, steps // 5, draws=False)[::3]
    # No simulated fall in reach of the sites leaves the score at its floor.
    return mode, when, seed, x[:, -p.dim:] if x[:, 0].max() > -300 else None


def early_ratio(job):
    mode, when, x, base = job
    if x is None:
        return mode, when, None
    p, q = gliding(mode, {**TWO, "apart_when": (when - 3, when + 3)}), gliding("no glide", {})
    return mode, when, S.ratio(p, q, x, base)


def earlier(pool, steps, modes=tuple(MODES)):
    jobs = [("no glide", None, s, steps) for s in (1, 11)] + [(m, w, s, steps) for m in modes for w in MARKS for s in (1, 11)]
    got = pool.map(early, jobs, 1)
    base = {s: x for _, w, s, x in got if w is None}
    rows = pool.map(early_ratio, [(m, w, x, base[s]) for m, w, s, x in got if w is not None], 1)
    out = {"times": MARKS, "score": {m: [[v if v is None else round(v, 2) for a, b, v in rows if (a, b) == (m, w)] for w in MARKS] for m in modes}}
    for m, v in out["score"].items():
        a = np.array(v, float)
        print(f"{m:20s}", np.round(a.mean(1), 1), "largest gap between runs", round(float(np.nanmax(np.ptp(a, axis=1))), 2), flush=True)
    return out


HIDDEN = [64095, 64109, 64119, 64129]
# Added after the first 48 sets, where the margin was thinnest. Times and number of sets were fixed before running.
NEAR = [64124, 64129, 64134]


def long_glides(when, seed, kind=None):
    """Landing points when both elevator groups glide ahead for at least two minutes and nothing else glides.

    When turning, each group leans by its own small angle and curves away. When changing, its L/D changes in steps.
    Everything else is drawn as before."""
    import shared_glide as G
    from local_air import releases
    rng = np.random.default_rng(9000 + seed)
    r, p = S.load(), problem({})
    times = np.empty(8)
    times[ELEVATOR] = when + np.sort(rng.uniform(0, 3, 2))
    times[REST + LATE] = np.sort(rng.uniform(64152, 64172, 6))
    state = rng.bit_generator.state
    goals, _ = S.invent(p, r, rng, times)
    # The same shared wind and typical drag, drawn again in the order used by S.invent.
    again = np.random.default_rng()
    again.bit_generator.state = state
    mid, wide = again.uniform(*np.log10(S.MAIN["middle"])), again.uniform(*S.MAIN["scatter"])
    count = 0
    while count < 8:
        count += 1 <= 10 ** again.normal(mid, wide) <= S.MAIN["cap"]
    k = len(S.NODES)
    zE, zN, up = again.normal(size=k), again.normal(size=k), again.normal() * S.MAIN["rise"]
    held, bends = [], []
    for i in ELEVATOR:
        extra = np.random.default_rng([seed, i])
        launch = releases(np.array([times[i]]))
        while True:
            b = 10 ** rng.normal(mid, wide)
            if not 1 <= b <= 300:
                continue
            track = np.degrees(np.arctan2(launch[0, 4], launch[0, 5]))
            row = [b, (track + G.AHEAD * rng.normal()) % 360, rng.uniform(*G.GLIDE["ratio"]), rng.uniform(*G.GLIDE["wait"]), np.exp(rng.uniform(*np.log((120, 1800))))]
            e, n = (p.root @ z + rng.normal(0, S.MAIN["own"]) for z in (zE, zN))
            if kind == "turning":
                tilt = float(np.exp(extra.uniform(*np.log(TILT))) * extra.choice([-1, 1]))
                z, turned = (v[0] for v in RUN.turn(launch, [row], [tilt], G.weather(e, n), up, 0.5))
            elif kind == "both":
                tilt = float(np.exp(extra.uniform(*np.log(TILT))) * extra.choice([-1, 1]))
                ends, lifts = G.changes([row[2]], extra)
                z, turned = (v[0] for v in RUN.both(launch, [row], [tilt], ends, lifts, G.weather(e, n), up, 0.5))
            elif kind == "changing":
                ends, lifts = G.changes([row[2]], extra)
                z = RUN.change(launch, [row], ends, lifts, G.weather(e, n), up)[0]
            else:
                z = RUN(launch, [row], G.weather(e, n), up)[0]
            if np.isfinite(z[0]) and z[3] >= 120:
                break
        goals[i] = z[:2] + rng.normal(0, S.MAIN["side"] * launch[0, 3], 2) + rng.normal(0, S.MAIN["place"], 2)
        held.append(round(float(z[3])))
        if kind == "turning":
            bends.append([round(tilt, 2), round(float(turned))])
        elif kind:
            # L/D at first, its mean over the glide, and the share of the glide with no lift.
            share = np.diff(np.minimum(np.r_[0, ends[0, :-1], np.inf], z[3])) / z[3]
            bends.append([round(float(v), 2) for v in (row[2], share @ lifts[0], share @ (lifts[0] == 0))])
            if kind == "both":
                bends[-1] += [round(tilt, 2), round(float(turned))]
    return (goals, held, bends) if kind else (goals, held)


def hidden(job):
    when, seed, goals, held, steps, modes = job
    out = {"when": when, "held": held}
    for mode in modes:
        chains = []
        for change in ({}, TWO):
            p = gliding(mode, change, goals)
            # Some made-up glides land where this version has no way to reach. It cannot explain them at all.
            rng = np.random.default_rng(seed)
            if max(p.score(rng.normal(size=p.dim)) for _ in range(20)) < -300:
                chains.append((p, None, None))
                continue
            x = S.chain(p, seed, steps, steps // 5)
            t = x[:, :8][:, ELEVATOR].min(1)
            chains.append((p, x[::3, -p.dim:], np.round(np.percentile(t, [5, 50, 95]), 2).tolist()))
        (q, zq, one), (p, zp, apart) = chains
        out[mode] = {"one": one, "apart": apart, "gain": round(S.ratio(p, q, zp, zq), 2) if one and apart else None}
    return out


def hide(pool, sets, steps):
    global RUN
    import shared_glide as G
    RUN = G.solver()
    both = ("no glide", "ahead")
    jobs = [(None, 1, S.targets(), None, steps, both), (None, 11, S.targets(), None, steps, both)]
    jobs += [(w, 100 * k + s, *long_glides(w, 100 * k + s), steps, both) for k, w in enumerate(HIDDEN) for s in range(sets)]
    rows = []
    for v in pool.imap(hidden, jobs, 1):
        rows.append(v)
        print(len(rows), v, flush=True)
    return rows


def nearby(pool, sets, steps):
    """More early glides at a few times, then longer runs of the real sites and of the closest sets."""
    global RUN
    import shared_glide as G
    RUN = G.solver()
    made = [(w, 1000 * (k + 1) + s, *long_glides(w, 1000 * (k + 1) + s), steps, ("ahead",)) for k, w in enumerate(NEAR) for s in range(sets)]
    rows = pool.map(hidden, made, 1)
    gain = [v["ahead"]["gain"] for v in rows]
    again = sorted((k for k in range(len(rows)) if gain[k] is not None), key=lambda k: gain[k])[:12]
    long = [(None, s, S.targets(), None, 4 * steps, ("ahead",)) for s in (21, 31, 41, 51)]
    long += [(made[k][0], 5000 + n, *made[k][2:4], 4 * steps, ("ahead",)) for k in again for n in (1, 2)]
    checked = pool.map(hidden, long, 1)
    for n, k in enumerate(again):
        rows[k]["longer"] = [v["ahead"] for v in checked[4 + 2 * n:6 + 2 * n]]
    out = {"real": [v["ahead"] for v in checked[:4]], "sets": [{k: q for k, q in v.items()} | {"seed": m[1]} for v, m in zip(rows, made)]}
    print("real sites", out["real"])
    for w in NEAR:
        g = sorted(v["ahead"]["gain"] if v["ahead"]["gain"] is not None else 99 for v in rows if v["when"] == w)
        inside = [sum(bool(v["ahead"][k]) and v["ahead"][k][0] <= w + 3 and v["ahead"][k][2] >= w for v in rows if v["when"] == w) for k in ("one", "apart")]
        print(clock([w]), "gains", g, "inside, one sequence and apart", inside)
    for k in again:
        print(rows[k], flush=True)
    return out


# Fixed before running. Lean of the lift in degrees, evenly spread in its logarithm, to either side.
TILT = (0.1, 10.0)
LOOKS = 0.4  # a gain this small looks like the real sites, as in the straight test
CURVED = {64095: (0, 24), 64109: (100, 24), 64124: (1000, 40), 64129: (2000, 40), 64134: (3000, 40)}  # time: first seed, sets


def curving(pool, steps):
    """The straight tests again with turning glides, using the same winds, drags and other pieces."""
    global RUN
    import shared_glide as G
    RUN = G.solver()
    made = [(w, seed + s, long_glides(w, seed + s, "turning")) for w, (seed, n) in CURVED.items() for s in range(n)]
    print("made", len(made), flush=True)
    rows = []
    for v in pool.imap(hidden, [(w, s, goals, held, steps, ("ahead",)) for w, s, (goals, held, _) in made], 1):
        rows.append(v)
        if len(rows) % 20 == 0:
            print(len(rows), flush=True)
    for v, (_, s, (_, _, bends)) in zip(rows, made):
        v |= {"seed": s, "bends": bends}
    # A short run can be off by a few tenths, so every set anywhere near the limit is run again for longer.
    again = [k for k, v in enumerate(rows) if v["ahead"]["gain"] is not None and v["ahead"]["gain"] < 1.5]
    both = ("ahead", "any direction")
    long = [(None, s, S.targets(), None, 6 * steps, both) for s in (21, 31)]
    long += [(made[k][0], 5000 + made[k][1], *made[k][2][:2], 6 * steps, both) for k in again]
    checked = pool.map(hidden, long, 1)
    for k, v in zip(again, checked[2:]):
        rows[k]["longer"] = {m: v[m] for m in both}
    print("real sites", checked[:2])
    for k in again:
        print(rows[k], flush=True)
    for w in CURVED:
        r = [v for v in rows if v["when"] == w]
        g = sorted(v.get("longer", v)["ahead"]["gain"] if v["ahead"]["gain"] is not None else 99 for v in r)
        print(clock([w]), len(r), "look like the real sites", sum(x <= LOOKS for x in g), "gains", g)
    return {"real": [{m: v[m] for m in both} for v in checked[:2]], "sets": rows}


# New sets for the last test, so that its count does not lean on the earlier ones. Fixed before running.
FRESH = {64095: (5000, 24), 64109: (5100, 24), 64124: (6000, 40), 64129: (7000, 40), 64134: (8000, 40)}


def changing(pool, steps, kind="changing"):
    """The straight tests again with lift that changes, using the same winds, drags and other pieces.

    With "both", the glides also turn, and every set is new."""
    global RUN
    import shared_glide as G
    RUN = G.solver()
    made = [(w, seed + s, *long_glides(w, seed + s, kind)) for w, (seed, n) in (FRESH if kind == "both" else CURVED).items() for s in range(n)]
    rows = []
    for v in pool.imap(hidden, [(w, s, goals, held, steps, ("ahead",)) for w, s, goals, held, _ in made], 1):
        rows.append(v)
        if len(rows) % 20 == 0:
            print(len(rows), flush=True)
    for v, m in zip(rows, made):
        v |= {"seed": m[1], "lift": m[4]}
    closest(pool, rows, steps, kind, "ahead")
    summary(rows, "ahead")
    return {"sets": rows}


def summary(rows, mode):
    for w in CURVED:
        r = [v for v in rows if v["when"] == w]
        g = [99 if v[mode]["gain"] is None else np.mean([q["gain"] for q in v["longer"]]) if "longer" in v else v[mode]["gain"] for v in r]
        inside = [sum(bool(v[mode][k]) and v[mode][k][0] <= w + 3 and v[mode][k][2] >= w for v in r) for k in ("one", "apart")]
        print(clock([w]), len(r), "look like the real sites", sum(x <= LOOKS for x in g), "range held it", inside, "gains", np.round(np.sort(g), 2).tolist(), flush=True)


def closest(pool, sets, steps, kind, mode):
    """Two longer runs of every set near the limit, because a short run can be off by a few tenths."""
    near = [v for v in sets if v[mode]["gain"] is not None and v[mode]["gain"] < 1.5]
    jobs = []
    for v in near:
        goals, held, _ = long_glides(v["when"], v["seed"], kind)
        jobs += [(v["when"], 7000 * n + v["seed"], goals, held, 6 * steps, (mode,)) for n in (1, 2)]
    runs = pool.map(hidden, jobs, 1)
    for k, v in enumerate(near):
        v["longer"] = [r[mode] for r in runs[2 * k:2 * k + 2]]
        print(v, flush=True)


def allowed(pool, steps, kind):
    """Fits that let the elevator glides turn, or change their lift: the real sites at each release time, then some of the sets."""
    global RUN
    import shared_glide as G
    if not (S.CACHE / f"{VARIED[kind]}.npz").exists():
        G.prepare_changing() if kind == "changing" else (G.prepare_turning if kind == "turning" else G.prepare_both)(TILT)
    out = earlier(pool, 200, (kind,))
    RUN = G.solver()
    jobs = [(None, s, S.targets(), None, 6 * steps, (kind,)) for s in (21, 31)]
    seeds = []
    for w, (seed, n) in (FRESH if kind == "both" else CURVED).items():
        for s in range(n // 2):
            goals, held, _ = long_glides(w, seed + s, kind)
            jobs.append((w, seed + s, goals, held, 2 * steps, (kind,)))
            seeds.append(seed + s)
    rows = pool.map(hidden, jobs, 1)
    print("real sites", rows[:2])
    sets = [{**v, "seed": s} for v, s in zip(rows[2:], seeds)]
    closest(pool, sets, steps, kind, kind)
    summary(sets, kind)
    return out | {"real": [v[kind] for v in rows[:2]], "sets": sets}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--glides", action="store_true")
    parser.add_argument("--invent", type=int, nargs="?", const=12, default=0)
    parser.add_argument("--early", action="store_true")
    parser.add_argument("--hidden", type=int, nargs="?", const=12, default=0)
    parser.add_argument("--near", type=int, nargs="?", const=40, default=0)
    parser.add_argument("--curving", action="store_true")
    parser.add_argument("--changing", action="store_true")
    parser.add_argument("--both", action="store_true")
    parser.add_argument("--allowed", choices=tuple(VARIED))
    parser.add_argument("--steps", type=int, default=700)
    parser.add_argument("--workers", type=int, default=9)
    args = parser.parse_args()
    began = perf_counter()
    if not (args.invent or args.glides or args.hidden or args.near or args.curving or args.changing or args.both or args.allowed) and (args.early is False or not (S.CACHE / "spread-drag.npz").exists()):
        prepare()
    with Pool(args.workers) as pool:
        if args.invent:
            key, value = "invented", invent(pool, args.invent, args.steps)
        elif args.early:
            key, value = "early", earlier(pool, args.steps)
        elif args.allowed:
            key, value = {"turning": "allowed", "changing": "changing_allowed", "both": "both_allowed"}[args.allowed], allowed(pool, args.steps, args.allowed)
        elif args.both:
            key, value = "both", changing(pool, args.steps, "both")
        elif args.changing:
            key, value = "changing", changing(pool, args.steps)
        elif args.curving:
            key, value = "curving", curving(pool, args.steps)
        elif args.near:
            key, value = "near", nearby(pool, args.near, args.steps)
        elif args.hidden:
            key, value = "hidden", hide(pool, args.hidden, args.steps)
        elif args.glides:
            key, value = "glides", glides(pool, args.steps)
        else:
            key, value = "cases", fits(pool, args.steps)
    file = json.loads(OUT.read_text()) if OUT.exists() else {}
    OUT.write_text(json.dumps(file | {key: value}, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
