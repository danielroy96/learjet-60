"""What could a failed spring in the elevator linkage do to pitch stability and balance?

Separates a spring from air loads in Bombardier's Learjet 55 pull forces, then scales it to the start of the upset.
See docs/tail-damage.md. The fits to the flight path are cases in slow_change.py.
  python scripts/elevator_spring.py
"""
import json
import numpy as np
import lift_history as lift
import pitch_model as pitch
from tail_damage import EVENTS, TAIL, REACH

OUT = lift.DATA / "elevator-spring.json"
N = 200_000
# Assumed ranges. Fixed before the fits to the flight path.
GROWTH = (-10, 10)   # %, how far the effect of trim may change by 10 kPa. Bending lowers it and Mach raises it
RATIO = (0.5, 3.0)   # deg of elevator the spring asks for per deg of stabilizer
MODEL_60 = (0.5, 2)  # strength of the Learjet 60 spring over that of the Learjet 55
POWER = (0.85, 1.35)  # tail moment per rad of elevator. From pitch_model.py
AWAY = (0, 4)        # deg of stabilizer between cruise and the setting where the spring pulls neither way
START = 64092.0      # 17:48:12


def q(v, places=2):
    return [round(float(x), places) for x in np.percentile(v, [5, 50, 95])]


def spring(growth=0.0, noise=0.0):
    """Pounds at the column per degree of trim: the part that grows with dynamic pressure, and the part that does not."""
    a = pitch.LEARJET_55
    dyn = 0.5 * 1.225 * (np.array(a["speeds"]) * lift.KNOT) ** 2
    i, p, pull = np.array([(i, p, f) for i, row in a["pull"].items() for p, f in zip(dyn, row)]).T
    m = np.stack([p, p * i * (1 + growth / 100 * p / 1e4), np.ones_like(p), i, p**2], 1)
    fit = np.linalg.lstsq(m, pull + noise, rcond=None)[0]
    return fit[1], fit[3], float(np.sqrt(np.mean((pull - m @ fit) ** 2)))


def main():
    rng = np.random.default_rng(8)
    u = lambda r: rng.uniform(*r, N)  # noqa: E731
    grid = np.linspace(*GROWTH, 21)
    air, force = np.array([spring(g)[:2] for g in grid]).T
    flight = json.loads((lift.DATA / "lift-history.json").read_text())
    rows = np.array([[r[0], r[flight["fields"].index("q_kpa")]] for r in flight["series"]], float)
    dynamic = 1000 * float(np.interp(START, *rows.T))
    growth = u(GROWTH)
    air, force = -np.interp(growth, grid, air) * (1 + growth / 100 * dynamic / 1e4), np.clip(-np.interp(growth, grid, force), 0, None)
    tail, power, free = u(TAIL), u(POWER), u(EVENTS["both elevators floating freely"])
    per_elevator = tail / power                # deg of elevator that balance one deg of stabilizer
    floats = free * per_elevator               # deg of elevator float per deg of flow angle at the tail
    aero = air * dynamic / np.clip(per_elevator - floats, 0.3, None)  # lb at the column per deg of elevator
    firm = force * u(MODEL_60) / u(RATIO)
    share = free * firm / (aero + firm)        # the spring's part of the float it prevents
    push = force * u(MODEL_60) * u(AWAY) / (air * dynamic)      # deg of stabilizer
    learjet = pitch.trim_data(rng, N)
    slope = rng.uniform(*pitch.AIRFRAME["lift_slope"], N)
    angle = np.degrees(push * learjet["effect"] / slope)
    out = {"spring_lb_per_deg": {"best": round(-spring()[1], 1), "range": q(force, 1), "fit_rms_lb": {str(g): round(spring(g)[2], 3) for g in (-10, 0, 10)}},
           "dynamic_pa": round(dynamic), "air_lb_per_deg": q(air * dynamic, 0), "spring_part": q(firm / (aero + firm)),
           "share_lost": q(share, 3), "per_rad": q(share * tail * u(REACH)), "limit_share": q(free),
           "push_stabilizer_deg": q(push), "push_balance_deg": q(angle[np.isfinite(angle)])}
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
