"""How much of the tail would have to go before the nose drifted down by itself? See docs/tail-damage.md.

  python scripts/tail_damage.py
"""
import json
from pathlib import Path

import numpy as np

OUT = Path("public/data/tail-damage.json")
# Marker positions read by eye from Figure 4 of Shah (2008), NASA Langley, in pixels of an enlarged copy: lift coefficient to the
# right and pitching moment downward. These five points run from about zero lift to moderate lift, where the lines are straight.
# https://ntrs.nasa.gov/api/citations/20080034656/downloads/20080034656.pdf#page=6
FIGURE = {
    "no damage": [(496, 388), (664, 526), (842, 646), (1008, 772), (1174, 893)],
    "12.5% of the left span lost": [(492, 491), (664, 621), (836, 740), (1003, 851), (1165, 958)],
    "50% of the left span lost": [(511, 655), (677, 741), (841, 816), (1007, 888), (1170, 960)],
    "left elevator off": [(492, 491), (666, 620), (836, 738), (1006, 849), (1166, 957)],
    "left stabilizer off": [(532, 849), (697, 891), (853, 920), (1018, 955), (1172, 988)],
    "both stabilizers off": [(570, 1052), (715, 1020), (876, 970), (1030, 932), (1175, 884)],
}
READING = 3.0  # px, one standard deviation for each marker
MARGIN = 30.0  # static margin of the whole model, % of the mean chord, from Figure 5
CHECK = {"50% of the left span lost": 19.0, "left stabilizer off": 8.5}  # the same margins read from Figure 5
STEP = 2.0  # Illustrative degrees per marker. Figure 4 supplies no angle calibration.
# Second manual reading at native resolution, 548 x 443 pixels, from the upper
# left. No damage, left elevator off, both horizontal stabilizers off.
NATIVE = np.array([
    [(80, 54), (165, 129), (221, 175), (280, 215), (336, 257), (390, 296), (438, 333)],
    [(80, 95), (164, 164), (221, 206), (277, 246), (333, 283), (388, 318), (441, 347)],
    [(116, 370), (190, 350), (239, 340), (292, 324), (344, 310), (396, 293), (436, 285)],
], dtype=float)

# Learjet values, per radian of angle of attack.
TAIL, REACH = (1.8, 3.2), (0.6, 0.9)  # moment from the whole tail, and the share of the angle that reaches it, as in pitch_model.py
STARTS = {"-0.40, the weakest allowed": 0.40, "-0.64, Learjet 24": 0.64, "-1.07, similar types": 1.07, "-1.8, from Learjet 55 forces": 1.8}
LEFT = (0.02, 0.07)  # slightly unstable, the band that fits in slow_change.py
# Hypothetical shares of the change in Cm_alpha. Using the NASA margin ratio
# as a proxy assumes equal lift slopes and transfer to another airframe.
EVENTS = {
    "left elevator gone": None,
    "both elevators gone": None,
    "both elevators floating freely": (0.04, 0.25),
    "left elevator gone, right one floating": None,
    "one delta fin gone": (0.05, 0.125),
    "both delta fins gone": (0.10, 0.25),
    "center of gravity 4% of the chord aft": None,
}


def shares(rng, n=20000):
    """Share of the tail's effect on stability lost in each case, with the reading error."""
    slope = {}
    for name, points in FIGURE.items():
        p = np.array(points, float) + rng.normal(0, READING, (n, 5, 2))
        x, y = p[..., 0] - p[..., 0].mean(1, keepdims=True), p[..., 1]
        slope[name] = (x * y).sum(1) / (x * x).sum(1)
    margin = {k: MARGIN * v / slope["no damage"] for k, v in slope.items()}
    whole = MARGIN - margin["both stabilizers off"]
    return margin, {k: (MARGIN - v) / whole for k, v in margin.items() if k != "no damage"}


def crosscheck():
    """Independently read slopes, fit windows and the lift-slope assumption."""
    windows = {}
    for a, b in ((2, 6), (2, 5), (3, 6), (1, 6), (2, 7)):
        pts = NATIVE[:, a-1:b]
        slope = np.array([np.polyfit(x, y, 1)[0] for x, y in pts.transpose(0, 2, 1)])
        m = MARGIN * slope / slope[0]  # y points down on the page
        share = (m[0] - m[1]) / (m[0] - m[2])
        windows[f"{a}-{b}"] = {"margin_pct": m.round(3).tolist(), "fraction": round(float(share), 5)}
    # Illustrative transfer of the original, rounded margins. Hold the lift
    # slope for both stabilizers off fixed while varying that for one elevator.
    ratios = [0.95, 1, 1.05]
    change = [(30.0 - 27.9 * ratio) / (30.0 + 11.3) for ratio in ratios]
    return {"windows": windows, "lift_slope_ratio": ratios, "both_off_ratio": 1,
            "fraction_per_rad": np.round(change, 5).tolist()}


def main():
    rng = np.random.default_rng(8)
    q = lambda v, k=2: np.round(np.percentile(v, [5, 50, 95]), k).tolist()  # noqa: E731
    margin, lost = shares(rng)
    n = len(lost["left elevator off"])
    u = lambda r: rng.uniform(*r, n)  # noqa: E731
    tail = u(TAIL) * u(REACH)
    slope = u((5.0, 6.5))  # lift per radian
    left = np.clip(lost["left elevator off"], 0, None)
    event = {k: v and u(v) for k, v in EVENTS.items()}
    event["left elevator gone"], event["both elevators gone"] = left, 2 * left
    event["one elevator floating freely"] = event["both elevators floating freely"] / 2  # one break above the shared yoke
    event["left elevator gone, right one floating"] = left + event["both elevators floating freely"] / 2
    event["center of gravity 4% of the chord aft"] = 0.04 * slope / tail
    need = {k: (v + u(LEFT)) / tail for k, v in STARTS.items()}
    out = {"margin": {k: q(v, 1) for k, v in margin.items()}, "figure_5": CHECK, "lost": {k: q(v) for k, v in lost.items()},
           "tail_per_rad": q(tail), "need": {k: q(v) for k, v in need.items()},
           "nasa_need": q(MARGIN / (MARGIN - margin["both stabilizers off"])),
           "events": {k: {"share": q(v), "per_rad": q(v * tail)} for k, v in event.items()}}
    out["crosscheck"] = crosscheck()
    # Local vertical separation at one lift coefficient, converted to a
    # horizontal offset in marker spacings. Neither trim nor angle is labeled.
    a, b = (np.array(FIGURE[k], float) for k in ("no damage", "left elevator off"))
    level = b[-1]
    drop = level[1] - np.interp(level[0], *a.T)
    marker_shift = float(-drop / np.polyfit(*b.T, 1)[0] / np.diff(b[1:, 0]).mean())
    out["angle_example"] = {"marker_shift": round(marker_shift, 3), "assumed_deg_per_marker": STEP,
                            "shift_deg": round(marker_shift * STEP, 1)}
    OUT.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
