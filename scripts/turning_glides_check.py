"""Check the turning glides in shared_glide.cpp against a steady helix and against straight glides. See docs/release-spread.md."""
import numpy as np
import shared_glide as G

RHO, HEIGHT, g = 1.0, 9000.0, 9.80665


def main():
    run = G.solver()
    still = np.zeros_like(G.weather())
    still[..., 3] = RHO
    rows, tilts, start, want = [], [], [], []
    for beta in (5.0, 20.0, 80.0):
        for ratio in (0.5, 1.0, 2.0):
            for tilt in (-20.0, -5.0, 0.0, 1.0, 10.0):
                lean = np.radians(tilt)
                down = np.arctan2(1, ratio * np.cos(lean))
                speed = np.sqrt(2 * beta * g * np.sin(down) / RHO)
                rate = g * np.tan(lean) / speed
                flat, fall = speed * np.cos(down), speed * np.sin(down)
                time = HEIGHT / fall
                rows.append([beta, 0, ratio, 0, 1e5])
                tilts.append(tilt)
                start.append([64000, 0, 0, HEIGHT, 0, flat, -fall])
                a = rate * time
                at = (flat * time * np.array([0, 1]) if rate == 0 else flat / rate * np.array([1 - np.cos(a), np.sin(a)]))
                want.append([*at, 64000 + time, np.degrees(a)])
    want, start = np.array(want), np.array(start)
    z, turned = run.turn(start, rows, tilts, still)
    miss = np.linalg.norm(z[:, :2] - want[:, :2], axis=1)
    out = dict(helix_m=float(miss.max()), helix_s=float(np.abs(z[:, 2] - want[:, 2]).max()), helix_turn_deg=float(np.abs(turned - want[:, 3]).max()))
    # With no tilt and no wind, lift that follows the airflow is the same as lift fixed along the track.
    rng = np.random.default_rng(1)
    rows = np.column_stack([300 ** rng.random(200), np.zeros(200), rng.uniform(0.1, 2, 200), rng.uniform(0, 30, 200), rng.uniform(120, 1800, 200)])
    launch = np.tile([64000, 0, 0, HEIGHT, 0, 200, -20.0], (200, 1))
    out["straight_m"] = float(np.abs(run.turn(launch, rows, np.zeros(200), still)[0][:, :2] - run(launch, rows, still)[:, :2]).max())
    # Smaller steps in the real weather.
    from local_air import releases
    launch, tilts = releases(rng.choice([64095.0, 64109, 64129], 200)), rng.uniform(-20, 20, 200)
    a, b = (run.turn(launch, rows, tilts, G.weather(), 0.0, s)[0][:, :2] for s in (1.0, 0.25))
    out["steps_m"] = np.round(np.nanpercentile(np.linalg.norm(a - b, axis=1), [50, 95]), 2).tolist()
    out["did_not_land"] = int(np.isnan(a[:, 0]).sum())
    print({k: round(v, 4) if isinstance(v, float) else v for k, v in out.items()})
    assert out["helix_m"] < 1 and out["helix_turn_deg"] < 1 and out["straight_m"] < 1
    return out


if __name__ == "__main__":
    main()
