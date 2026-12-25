# N722BD · Lift and drag during the upset

[Interactive study](https://learjet60.danroy.uk/#view=analysis&section=lift&utc=1) · November 1, 2026 · UTC on the [archive time base](time-check.md)

## Finding

Lift per unit of dynamic pressure began to fall at about 17:48:12 and reached roughly 26% of its level-flight value at 17:48:31. The decline took about 14 s from 90% to 40%. During its first 18 s, thrust and drag were nearly equal. Lift then recovered to about 68% by 17:48:43 and fell again as the airplane rolled right.

Three conclusions follow, all limited by the assumptions below.

- A deep, lasting stall is unlikely to explain the first loss. It would have added drag that the speed record does not show. A brief or mild stall at the start cannot be excluded.
- The airplane did not pitch over at once. A sudden failure remains possible only if the airplane responded to it slowly, over roughly 15 s. Losing its [pitch stability](slow-change.md#a-sudden-loss-of-pitch-stability) would do that.
- A gust acting alone would need the vertical wind to fall by about 40 m/s (8,000 ft/min) to come close to the record. That is a change from the start of the interval, so it could run from rising to sinking air. This model also omits pitch stability. The [pitch model](pitch-model.md) includes it and finds no gust that fits alone.

The result does not identify a cause. Trim movement, a control input, ice, growing damage or a combination could each reduce lift over that time.

## Method

[`scripts/lift_history.py`](../scripts/lift_history.py) reads positions, geometric height, groundspeed, track and geometric rate from the [open archive](../public/data/a9ab17.json). It omits rates at the encoding limit and velocities repeated from the previous record.

**Motion.** Each axis is smoothed separately with a Kalman filter and a Rauch–Tung–Striebel pass. The state holds position, velocity and acceleration, driven by white jerk. The jerk intensity and both noise levels maximize the likelihood of the reports.

**Specific force.** With velocity relative to the air $\mathbf u$ and unit vector $\mathbf e=\mathbf u/\lVert\mathbf u\rVert$,

$$
\mathbf f=\frac{\mathbf a}{g_0}+\hat{\mathbf z},\qquad
f_\parallel=\mathbf f\cdot\mathbf e,\qquad
n=\lVert\mathbf f-f_\parallel\mathbf e\rVert .
$$

$f_\parallel$ is thrust minus drag divided by weight. $n$ is the load normal to the air path. Wind, density and temperature come from the [HRRR analysis](airspeed.md).

**Lift ratio.** Weight cancels when the normal load per unit dynamic pressure is compared with level flight at FL350 between 17:46:30 and 17:47:40:

$$
R(t)=\frac{n(t)/q(t)}{\overline{n/q}}=\frac{C_L(t)}{C_{L,\text{level}}} .
$$

The ratio assumes constant weight, and that force normal to the path is lift. Thrust and body side force also contribute. $R$ is a magnitude, so it cannot show negative lift directly.

**Uncertainty.** The 5th to 95th percentiles use 1,500 draws from the smoothed motion. Each draw adds wind errors of 6 m/s per horizontal axis and 3 m/s vertically, and a density error of 1%. Those standard deviations are assumptions.

## Results

| UTC | Lift ratio | 5th–95th percentile | Load normal to path |
|---|---:|---:|---:|
| 17:48:14.0 | 0.77 | 0.66–0.90 | 0.82 g |
| 17:48:31.0 · lowest | 0.26 | 0.19–0.33 | 0.35 g |
| 17:48:43.0 · recovered | 0.68 | 0.61–0.74 | 1.30 g |
| 17:49:03.0 · bank report | 0.48 | 0.43–0.53 | 1.35 g |
| 17:49:15.0 · second low | 0.20 | 0.17–0.23 | 0.78 g |

**Drag.** Mean $f_\parallel$ from 17:48:14 to 17:48:32 was +0.02 g (0.00 to +0.04). Thrust slightly exceeded drag. A single half-second value is much less certain, about ±0.1 g, and brief peaks should not be read as thrust changes. The average excludes neither reduced thrust with low drag nor high thrust with moderately raised drag. Net drag rose sharply after 17:48:34 as estimated Mach passed about 0.85. A drag rise is expected there. Its size also depends on thrust, which is unknown.

**Mach.** The decline began near Mach 0.74 and most of it occurred below Mach 0.80. The [published limit](control-surfaces.md#which-speed-limit-applies) near this level is Mach 0.81. An overspeed did not start the loss of lift.

**Recovery of lift.** Something raised the angle of attack again after 17:48:31. Remaining pitch control, trim, stability or changing airflow could each do that. It is not proof of a control input.

**Second loss.** The fastest second decline was centered at about 17:49:05. The [drag-only elevator model](fragment-method.md) places both groups within 500 m for shared releases from 17:49:07.75 to 17:49:11.25. The loss of lift therefore comes about 3 to 6 s before those times. We noticed the match after examining the data. The elevator model also rests on the same flight track. It does not date the separation.

## Can the smoothing create a gradual decline?

We flew two known histories past the real report times and added delay, rounding and position noise. One dropped lift from 100% to 27% instantly. The other did so over 18 s.

| Case | Recovered time from 90% to 40% |
|---|---:|
| Instant drop | 3.5 s |
| 18 s ramp | 12.5 s |
| Flight record | 14.0 s |

A drop completed in a second or two would have looked much faster than the record.

## Upset models

Each model flies a point mass in a vertical plane from 17:48:10 to 17:48:33. Lift, thrust, drag, start time and small errors in the starting state were refitted for every case. The misfit sums squared errors in height, groundspeed and vertical rate, scaled by 12 m, 1.0 m/s and 2.5 m/s. We chose those scales. Lower is better, and **the numbers are not probabilities**.

| Model | Misfit, first version | Misfit, corrected |
|---|---:|---:|
| Lift falls steadily for 25 s | 21 | 28 |
| Vertical wind falling by 40 m/s | 31 | 36 |
| Sudden loss with a 15 s response (the upper limit tested) | 29 | 37 |
| Sudden loss, drag +100% of cruise | 50 | 52 |
| Sudden loss, drag +50% of cruise | 52 | 58 |
| Sudden loss with a 1 s response | 71 | 83 |
| Vertical wind falling by 30 m/s | 89 | 96 |
| Sudden loss, drag +200% of cruise | 270 | 226 |
| Vertical wind falling by 20 m/s | 401 | 409 |
| Sudden loss, drag +400% of cruise | 1,373 | 1,253 |
| Vertical wind falling by 10 m/s | 1,310 | 1,315 |

**Correction, December 25, 2026.** The first version of these models left out one effect. When the wind along the path changes, the airspeed changes with it for a moment. The tailwind falls by 1.2 m/s in this interval. We corrected the equations and ran every fit again. The conclusions did not change. The measured lift and drag above never used these equations.

The best case has one more adjustable value than the sudden loss with a fixed response. The order of the leading three could change with different error scales. A [later study](combined-upset.md) tests combinations. In this simple model, 20 m/s of sinking air with lift falling to 59% fits better than a loss to 20% alone. That trade disappears in the [pitch model](pitch-model.md), where the aircraft can turn into the gust. The added drag of a stalled Learjet 60 is not public. The percentages are test values.

## Second receiver network

We repeated the smoothing on ADS-B Exchange’s [separate archive](additional-records.md). From 17:48:10 onward the two lift ratios differed by a median of 0.005 and at most 0.075. The networks can receive the same transmissions, so an error in the aircraft’s own data would affect both. Only these differences are published here.

## Limits

- No attitude, angle of attack, control position, thrust or weight was recorded in public data.
- An actual vertical gust would change both the airspeed vector and the inferred lift. The atmospheric model has almost no vertical wind here.
- The interval, reference period and models were chosen after studying the accident. They do not form an independent test.
- The analysis says nothing about whether recovery was possible or about the crew’s actions.

Run from the project root with NumPy and SciPy:

```sh
python3 scripts/lift_history.py
```

[Results](../public/data/lift-history.json) · [Interface](../src/controls/analysis/LiftStudy.vue) · [Tests](../tests/lift-history.test.js)
