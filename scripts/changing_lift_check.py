"""Check glides whose lift changes, in shared_glide.cpp, against a separate integration. See docs/release-spread.md."""
import numpy as np
from scipy.integrate import solve_ivp
import shared_glide as G

RHO, g = 1.0, 9.80665


def path(start, row, ends, lifts, tilt=None, slowest=None):
    """Landing point in still air of constant density, integrated separately for each part.

    With a tilt, lift follows the motion and leans right, as long as the piece keeps moving sideways."""
    beta, bearing, _, wait, glide = row
    ahead = np.array([np.sin(np.radians(bearing)), np.cos(np.radians(bearing)), 0])
    t, y, stop = 0.0, np.array(start[1:]), wait + glide
    cuts = [(wait, 0.0)] + [(min(wait + e, stop), r) for e, r in zip(ends[:-1], lifts[:-1]) if wait + e - 1e-9 < stop]
    if cuts[-1][0] < stop:
        cuts.append((stop, lifts[len(cuts) - 1]))
    ground = lambda t, y: y[2]  # noqa: E731
    ground.terminal, ground.direction = True, -1
    for end, ratio in [*cuts, (1e5, 0.0)]:
        def rate(t, y, ratio=ratio):
            u = y[3:]
            to = ahead if tilt is None else np.array([u[0], u[1], 0]) / np.hypot(u[0], u[1])
            speed, along = np.linalg.norm(u), u @ to
            normal = np.array([*(-u[2] * to[:2]), along]) / max(np.hypot(u[2], along), 1e-12)
            if tilt is not None:
                normal = normal * np.cos(np.radians(tilt)) + np.array([to[1], -to[0], 0]) * np.sin(np.radians(tilt))
            return np.r_[u, [0, 0, -g] + RHO * speed / (2 * beta) * (normal * ratio * speed - u)]
        if end <= t:
            continue
        r = solve_ivp(rate, (t, end), y, method="DOP853", rtol=1e-9, atol=1e-6, events=ground)
        t, y = r.t[-1], r.y[:, -1]
        if slowest is not None:
            slowest.append(np.hypot(r.y[3], r.y[4]).min())
        if r.t_events[0].size:
            return y[:2]


def main():
    from local_air import releases
    run, rng, n = G.solver(), np.random.default_rng(1), 60
    still = np.zeros_like(G.weather())
    still[..., 3] = RHO
    rows = np.column_stack([300 ** rng.random(n), rng.uniform(0, 360, n), rng.uniform(0.1, 2, n), rng.uniform(0, 30, n), np.exp(rng.uniform(np.log(60), np.log(1800), n))])
    ends, lifts = G.changes(rows[:, 2], rng)
    start = np.column_stack([np.full(n, 64000.0), np.zeros((n, 2)), np.full(n, 6000.0), rng.uniform(-150, 150, (n, 2)), rng.uniform(-80, 0, n)])
    want = np.array([path(*v) for v in zip(start, rows, ends, lifts)])
    miss = np.linalg.norm(run.change(start, rows, ends, lifts, still, 0.0, 0.5)[:, :2] - want, axis=1)
    out = {"separate_m": np.round(np.percentile(miss, [50, 90, 100]), 2).tolist()}
    # Turning as well. A piece with no lift soon falls straight down and has no heading here, so every part keeps some.
    k = 30
    some, tilts = np.maximum(lifts[:k], 0.4), rng.uniform(-10, 10, k)
    fast = np.column_stack([rows[:k, 0], np.zeros(k), np.maximum(rows[:k, 2], 0.4), np.zeros(k), np.full(k, 1e5)])
    some[:, 0] = fast[:, 2]
    # Start at a steady glide. A much faster piece would loop over, and has no heading at the top.
    down, course = np.arctan2(1, fast[:, 2]), rng.uniform(0, 2 * np.pi, k)
    speed = np.sqrt(2 * fast[:, 0] * g * np.sin(down) / RHO)
    calm = start[:k].copy()
    calm[:, 4:] = (speed * np.array([np.cos(down) * np.sin(course), np.cos(down) * np.cos(course), -np.sin(down)])).T
    slow = [[] for _ in range(k)]
    want = np.array([path(*v) for v in zip(calm, fast, ends[:k], some, tilts, slow)])
    miss = np.linalg.norm(run.both(calm, fast, tilts, ends[:k], some, still, 0.0, 0.5)[0][:, :2] - want, axis=1)
    # Below 2 m/s sideways the solver holds the last heading, on purpose, so those cases differ.
    steady = np.array([min(v) for v in slow]) >= 2
    out["turning_too_m"], out["turning_cases"] = np.round(np.percentile(miss[steady], [50, 90, 100]), 2).tolist(), int(steady.sum())
    # An L/D that never changes gives exactly the plain glide.
    launch, same = releases(rng.choice([64095.0, 64109, 64129], n)), np.repeat(rows[:, 2:3], G.PARTS, 1)
    a, b = run.change(launch, rows, 1e9 + ends, same, G.weather(), 0.3), run(launch, rows, G.weather(), 0.3)
    out["constant_m"] = float(np.abs(a[:, :2] - b[:, :2]).max())
    a, b = (run.change(launch, rows, ends, lifts, G.weather(), 0.0, s)[:, :2] for s in (1.0, 0.25))
    out["steps_m"] = np.round(np.percentile(np.linalg.norm(a - b, axis=1), [50, 90, 100]), 2).tolist()
    a, b = run.both(launch, rows, np.linspace(-10, 10, n), 1e9 + ends, same, G.weather(), 0.3), run.turn(launch, rows, np.linspace(-10, 10, n), G.weather(), 0.3)
    out["constant_turn_m"] = float(np.abs(a[0][:, :2] - b[0][:, :2]).max())
    print(out)
    assert out["separate_m"][2] < 10 and max(out["constant_m"], out["constant_turn_m"]) < 1e-6 and out["turning_too_m"][2] < 10 and out["turning_cases"] > 20
    return out


if __name__ == "__main__":
    main()
