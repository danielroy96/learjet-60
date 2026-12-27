"""How heavy is each left elevator section? See docs/elevator-mass.md.

  python scripts/elevator_mass.py            weights and mass per drag area
  python scripts/elevator_mass.py --release sequence   refit all eight groups with them (needs LJ_CACHE)
  python scripts/elevator_mass.py --release alone      the two elevator groups by themselves, with glides

Add --simulated to use the falls from scripts/section_fall.py instead of the assumed shares.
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

OUT = Path("public/data/elevator-mass.json")
N = 200_000
# Outline of a Learjet 60 left elevator, part 2434000-177, in pixels of the first photo at
# baspartsales.com/products/2434000-177-learjet-60-elevator-assembly-lh (shown 1211 wide).
# Each edge is given at the inboard end, the horn's inboard side and the tip.
INNER, HORN, TIP = 145.0, 1003.0, 1097.0
TRAIL = lambda x: np.interp(x, [155, 1130], [342, 398])  # noqa: E731
LEAD = lambda x: np.interp(x, [134, 1003], [537, 487])  # noqa: E731
FRONT = 581.0
NOTCH = (437, 500)  # middle hinge
SPAN = 2.1  # m, scaled from the plan view in docs/control-surfaces.md


def dimensions(rng, n=N):
    """Draw geometry and assumed masses once, in a reproducible order."""
    u = lambda a, b: rng.uniform(a, b, n)  # noqa: E731
    scale = u(0.95, 1.05) * SPAN / (TIP - INNER)       # m per pixel along the span
    chord = scale * u(1.0, 1.25)                       # the camera looks down at an angle
    hinge = u(0.03, 0.06)                              # m, hinge line behind the leading edge
    total = u(7.5, 11.0)                               # kg; dealers list 20-24 lb, possibly packed
    fittings = u(0.5, 1.5)                             # kg of hinges and crank, taken as on the hinge line
    over = u(0.0, 0.3)                                 # kg m nose-heavy; the Learjet 35 limit is 0.12
    front = u(0.0, 1.0)                                # extra skin and spar mass forward, as a share
    reach = (FRONT - LEAD(HORN + 45)) * chord + hinge - u(0.02, 0.06)
    a, b = u(0.10, 0.40), u(0.50, 0.90)
    return scale, chord, hinge, total, fittings, over, front, reach, a, b


def draw(rng, n=N, turn=False, torn=0.0, indices=None):
    """Section masses in kg and areas in m2 for random but consistent elevators."""
    # Preserve the original random stream. Limit the 400-strip matrices to
    # 4,096 columns at a time instead of allocating 200,000 columns for each.
    cols = dimensions(rng, n)
    if indices is not None:
        cols=tuple(col[indices] for col in cols)
        n=len(indices)
    batches = [_geometry(*(v[i:i+4096] for v in cols), turn, torn) for i in range(0, n, 4096)]
    return _join(batches)


def _join(batch):
    if isinstance(batch[0], dict):
        return {k: _join([v[k] for v in batch]) for k in batch[0]}
    if isinstance(batch[0], tuple):
        return tuple(_join(items) for items in zip(*batch, strict=True))
    return np.concatenate(batch)


def _geometry(scale, chord, hinge, total, fittings, over, front, reach, a, b, turn, torn):
    n = len(chord)
    x = np.linspace(INNER, TIP, 400)
    dx = x[1] - x[0]
    c = (LEAD(x) - TRAIL(x))[:, None] * chord          # m, chord without the horn
    horn = np.where(x > HORN, FRONT - LEAD(x), 0)[:, None] * chord
    width = dx * scale
    # Shell mass per area, with the forward third heavier by `front`.
    strip = (c * (1 + front / 3) + horn * (1 + front)) * width
    arm = c**2 / 2 - hinge * c + front * (c**2 / 18 - hinge * c / 3) - (1 + front) * (horn**2 / 2 + hinge * horn)
    moment = (arm * width).sum(0)
    # total = shell + fittings + weight, and weight x reach = shell moment + over
    k = moment / strip.sum(0)
    weight = ((total - fittings) * k + over) / (reach + k)
    shell = total - fittings - weight
    dens = shell / strip.sum(0)
    area = ((c + horn) * width).sum(0)
    # Cuts across the span. The report gives no fracture positions.
    s = ((x - INNER) / (TIP - INNER))[:, None]
    piece = lambda m: ((strip * m).sum(0) * dens, ((c + horn) * width * m).sum(0))  # noqa: E731
    mid, out = piece((s >= a) & (s < b)), piece(s >= b)
    mid = mid[0] + fittings * 0.25, mid[1]
    out = out[0] + fittings * 0.25, out[1]
    # Balance point against the quarter-chord line, where lift on a thin section acts at small angles.
    # Positive means that the balance point is ahead, so the section tends to hold itself edge-on.
    def margin(m, extra=0.0):
        lift = (((-hinge - horn + (c + horn) / 4) * (c + horn) * m).sum(0)) / ((c + horn) * m).sum(0)
        body = (arm * width * m).sum(0) * dens
        weigh = (strip * m).sum(0) * dens + fittings * 0.25 + extra
        return (lift - (body - extra * reach) / weigh) / (((c + horn) * m).sum(0) / m.sum(0))
    hold = {"middle": margin((s >= a) & (s < b)), "outboard": margin(s >= b), "outboard_loaded": margin(s >= b, weight)}
    if turn:
        # Mass, area and inertia of each section about its own balance point, for scripts/section_fall.py.
        place = ((x - INNER)[:, None] * scale)            # m outboard of the inboard end
        # `torn` removes that share of the chord from the trailing edge.
        edges = [(hinge - c / 3, hinge, 1 + front), (np.minimum(hinge - c * (1 - torn), hinge - c / 3), hinge - c / 3, np.ones(n)), (np.full_like(c, 0) + hinge, hinge + horn, 1 + front)]

        def lamina(m, lead, together=False):
            sums = np.zeros((6, n))                       # mass, x, y, xx, yy, xy; x ahead of the hinge
            for p, q, d in edges:
                k = [(d * dens * width * (q**j - p**j) / j * m) for j in (1, 2, 3)]
                sums += np.array([k[0].sum(0), k[1].sum(0), (k[0] * place).sum(0), k[2].sum(0), (k[0] * place**2).sum(0), (k[1] * place).sum(0)])
            face = [((q - p) * width * m, (q * q - p * p) / 2 * width * m) for p, q, _ in edges]
            size = sum(f[0].sum(0) for f in face)
            cx, cy = sum(f[1].sum(0) for f in face) / size, sum((f[0] * place).sum(0) for f in face) / size
            long = (m * width).sum(0)
            if together:
                # Keep both original point masses in place before the split.
                hinges=[(fittings*.25, 0., parts[key]["cy"]) for key in ("middle","outboard")]
            else:
                hinges=[(fittings*.25, 0., cy)]
            for mass, px, py in hinges + ([(weight, reach, (HORN + 45 - INNER) * scale)] if lead else []):
                sums += np.array([mass, mass * px, mass * py, mass * px**2, mass * py**2, mass * px * py])
            M, gx, gy = sums[0], sums[1] / sums[0], sums[2] / sums[0]
            result=dict(m=M, A=size, c=size / long, b=long, dx=gx - cx, dy=gy - cy, Ixx=sums[4] - M * gy**2,
                        Iyy=sums[3] - M * gx**2, Ixy=-(sums[5] - M * gx * gy))
            if turn=="assembly":
                result.update(gx=gx,gy=gy,cx=cx,cy=cy)
            return result
        parts={"middle": lamina((s >= a) & (s < b), False), "outboard": lamina(s >= b, False), "outboard_loaded": lamina(s >= b, True)}
        if turn=="assembly":
            parts.update(bare=lamina(s>=a,False,True),loaded=lamina(s>=a,True,True))
        return parts
    return dict(hold=hold, total=total, weight=weight, reach=reach, area=area, shell=shell / area, middle=mid, outboard=out,
                outboard_loaded=(out[0] + weight, out[1]))


def drag_area(rng, n=N):
    """Drag coefficient on face area for three ways of falling."""
    return {"tumbling": rng.uniform(0.75, 0.92, n) * 4 / np.pi**2 * rng.uniform(0.8, 1.25, n),
            "broadside": rng.uniform(1.1, 1.4, n), "edge-on": np.exp(rng.uniform(np.log(0.015), np.log(0.1), n))}


def block(rng, n=N):
    """Mass of the visible lead from its size in a photo of 2434000-151 without its tip cover."""
    u = lambda a, b: rng.uniform(a, b, n)  # noqa: E731
    wide = u(0.12, 0.17)
    main = wide * u(0.03, 0.06) * u(0.025, 0.045)
    nose = wide * u(0.02, 0.05) * u(0.02, 0.035) * (rng.random(n) < 0.7)  # grey nose piece, probably lead
    return (main + nose) * 11_000 + u(0.1, 0.5)


def weights():
    rng = np.random.default_rng(4)
    d, cd = draw(rng), drag_area(rng)
    q = lambda v, k=2: np.round(np.percentile(v, [5, 50, 95]), k).tolist()  # noqa: E731
    out = {"assembly": q(d["total"], 1), "area": q(d["area"]), "balance_weight": q(d["weight"], 1), "weight_arm": q(d["reach"]),
           "block_from_photo": q(block(rng), 1), "shell_per_area": q(d["shell"], 1), "sections": {}}
    beta = {}
    for name in ("middle", "outboard", "outboard_loaded"):
        m, s = d[name]
        beta[name] = {k: m / s / v for k, v in cd.items()}
        out["sections"][name] = {"mass": q(m, 1), "area": q(s), "per_area": q(m / s, 1), "margin": q(d["hold"][name]),
                                 "beta": {k: q(v, 1) for k, v in beta[name].items()}}
    return out, beta


# How each piece may fall, as shares of tumbling, broadside and edge-on. Fixed before the refit.
# Without the weight a section balances well behind its nose, so it should rarely hold edge-on.
BARE = (0.45, 0.45, 0.10)
NOSE_HEAVY = (0.45, 0.10, 0.45)
FALLS = {
    "as before": {},
    "weight kept": {0: ("middle", BARE), 4: ("outboard_loaded", NOSE_HEAVY)},
    "weight kept, tumbling": {0: ("middle", BARE), 4: ("outboard_loaded", (1, 0, 0))},
    "weight kept, edge-on": {0: ("middle", BARE), 4: ("outboard_loaded", (0, 0, 1))},
    "weight lost": {0: ("middle", BARE), 4: ("outboard", BARE)},
    # Added after the first results, as the case most favorable to an early release.
    "both edge-on": {0: ("middle", (0, 0, 1)), 4: ("outboard_loaded", (0, 0, 1))},
}


def priors(beta):
    """Smoothed drag weights for the release model."""
    edges = np.linspace(0, 3.2, 65)
    x = (edges[1:] + edges[:-1]) / 2
    out = {}
    for case, rows in FALLS.items():
        out[case] = {}
        for piece, (name, mix) in rows.items():
            y = sum(share * np.histogram(np.log10(beta[name][way]), edges, density=True)[0]
                    for share, way in zip(mix, ("tumbling", "broadside", "edge-on")))
            out[case][piece] = (x, y)
    return out


SIMULATED = Path("public/data/section-fall.json")
# Fixed before the refit. The simulated spread is widened by SPREAD in log10. Each section has an edge-on
# share, a share for steady end-over-end tumbling at the published sinking speed (docs/tumbling.md), and a
# side force as a share of drag. We found no measured share of long falls
# spent in steady tumbling, so the main case gives it half.
# "allowance" keeps a 10% edge-on share for the middle section.
SPREAD = 0.15
CASES = {
    "simulated, lead kept": {0: ("middle", 0.0, 0.5, 0.3), 4: ("outboard_loaded", 0.0, 0.0, 0.1)},
    "simulated, lead kept, allowance": {0: ("middle", 0.1, 0.5, 0.3), 4: ("outboard_loaded", 0.0, 0.0, 0.1)},
    "simulated, lead kept, wobbling": {0: ("middle", 0.0, 0.0, 0.1), 4: ("outboard_loaded", 0.0, 0.0, 0.1)},
    "simulated, lead kept, steady": {0: ("middle", 0.0, 1.0, 0.3), 4: ("outboard_loaded", 0.0, 0.0, 0.1)},
    "simulated, lead kept, steady and straight": {0: ("middle", 0.0, 1.0, 0.6), 4: ("outboard_loaded", 0.0, 0.0, 0.1)},
    "simulated, lead lost": {0: ("middle", 0.0, 0.5, 0.3), 4: ("outboard", 0.0, 0.5, 0.3)},
}
SIDES = {case: {piece: row[3] for piece, row in rows.items()} for case, rows in CASES.items()}


def simulated(beta):
    """Drag weights from the simulated falls."""
    edges = np.linspace(0, 3.2, 65)
    x = (edges[1:] + edges[:-1]) / 2
    blur = np.exp(-0.5 * ((x[:, None] - x) / SPREAD) ** 2)
    file = json.loads(SIMULATED.read_text())
    steps, level = file["log10_steps"], file["steady"]
    norm = lambda y: y / (y.sum() * (x[1] - x[0]))  # noqa: E731
    out = {}
    for case, rows in CASES.items():
        out[case] = {}
        for piece, (name, extra, even, _) in rows.items():
            edge = norm(np.histogram(np.log10(beta[name]["edge-on"]), edges)[0].astype(float))
            y = (1 - even) * norm(blur @ np.array(steps[name], float))
            if even:
                y = y + even * norm(blur @ np.array(level[name]["log10_steps"], float))
            out[case][piece] = (x, (1 - extra) * y + extra * edge)
    return out


GLIDES = {"no glide": {"weight": 0.0}, "any direction": {}, "ahead": {"bearing": "ahead"}}
SEQUENCES = {"sequence": {}, "one instant": {"longest": 0}, "separate times": {"longest": "separate"}}


def refit(job):
    import shared_release as S
    case, way, drag, seed, steps = job
    p = S.Problem(S.load(), S.targets(), drag=drag, sides=SIDES.get(case, {}), **SEQUENCES[way])
    return case, way, S.chain(p, seed, steps, steps // 5)


def alone(job):
    import shared_glide as G
    label, glide, drag, k = job
    return G.elevators((label, glide, {"drag": drag}, k))


def clock(t):
    return f"{int(t) // 3600}:{int(t) % 3600 // 60:02d}:{t % 60:04.1f}"


def sequences(drag, steps, workers):
    import shared_release as S
    jobs = [(c, w, drag[c], 1 + 10 * s, steps) for w in SEQUENCES for c in drag if w == "sequence" or c in ("weight kept", "weight lost", "simulated, lead kept")
            for s in range(2)]
    with Pool(workers) as pool:
        got = pool.map(refit, jobs, 1)
    out = {}
    for c, w in dict.fromkeys(j[:2] for j in jobs):
        s = S.summary(S.Problem(S.load(), S.targets(), drag=drag[c], sides=SIDES.get(c, {}), **SEQUENCES[w]), [r for p, q, r in got if (p, q) == (c, w)])
        out[f"{c} | {w}"] = {k: s[k] for k in ("first", "last", "pieces", "beta", "outboard_minus_middle_elevator", "best", "agree")}
        print(f"{c + ' | ' + w:40s} first", *map(clock, s["first"]), "| middle", *map(clock, s["pieces"]["1"]), "| outboard", *map(clock, s["pieces"]["5"]),
              "| kg/m2", s["beta"]["1"], s["beta"]["5"], "best", s["best"], "agree", s["agree"], flush=True)
    return out


def elevator_alone(drag, workers):
    import shared_glide as G
    pairs = [(f"{c} | {g}", GLIDES[g], drag[c], k) for c in drag for g in GLIDES for k in range(len(G.MARKS))]
    with Pool(workers) as pool:
        got = pool.map(alone, pairs, 1)
    out = {"times": G.MARKS, "cases": {}}
    for label in dict.fromkeys(p[0] for p in pairs):
        r = [q for q in got if q[0] == label]
        out["cases"][label] = {"score": [q[2] for q in r], "winds": [q[3] for q in r], "lift": [q[4] for q in r]}
        v = np.array([q[2] for q in r])
        print(f"{label:40s}", (v - v.max()).round(1), "best", v.max(), "winds", min(q[3] for q in r), flush=True)
    return out


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", choices=["sequence", "alone"])
    parser.add_argument("--simulated", action="store_true")
    parser.add_argument("--steps", type=int, default=300)
    parser.add_argument("--workers", type=int, default=4)
    args = parser.parse_args()
    began = perf_counter()
    stored, beta = weights()
    drag = simulated(beta) if args.simulated else priors(beta)
    if args.release == "sequence":
        stored = sequences(drag, args.steps, args.workers)
    elif args.release == "alone":
        stored = elevator_alone(drag, args.workers)
    else:
        print(json.dumps(stored, indent=1))
    # Read just before writing, because the two refits can run side by side.
    out = SIMULATED if args.simulated else OUT
    file = json.loads(out.read_text()) if out.exists() else {}
    file[args.release or "weights"] = stored
    out.write_text(json.dumps(file, separators=(",", ":")) + "\n")
    print(f"{perf_counter() - began:.0f} s")
