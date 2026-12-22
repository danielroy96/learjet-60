# An alternative that fits an early elevator release

**The recovery sites cannot establish that the elevator separated late.** A pair of gliding pieces can reach both sites after release at the highest geometric fix, given suitable balance, direction and wind. We have no measurements showing that these particular fragments could sustain such a glide. The [original comparison](fragment-method.md) favours a later release for freely tumbling pieces with little sustained lift. The two calculations answer different questions.

[Explore this test](https://learjet60.danroy.uk/#view=analysis&section=glide) or [play the 15-second example](https://learjet60.danroy.uk/#view=fragments&release=1&run=glide15&showAll=0&speed=1).

A [second comparison](glide-duration.md) fits the other parameters again at shorter durations. With the same hourly winds, both early groups can reach the 500 m circles with up to 165 s of lift. The sensitivity tests below keep the fitted directions and lift ratios fixed when they shorten the glide.

## What we changed

The [structural notes](control-surfaces.md) describe lead-alloy weights near the elevator tips. Their presence in the recovered material is unknown. [Li, Goodwill, Wang and Ristroph, *Journal of Fluid Mechanics*, 2022](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B) show that simple weighted plates can tumble, flutter, glide or dive as their balance changes. Their experimental plates do not represent the actual fractures. We use that work as a reason to test sustained gliding.

The previous side-force test projects a fixed horizontal vector onto a plane perpendicular to the relative velocity. The effective lift weakens as the relative velocity turns toward that vector. Here, a piece instead settles into a glide with a **constant lift-to-drag ratio** and a **fixed vertical plane in the air**. This is a deliberately favourable assumption for sustained travel. The calculation has no feedback from the target and never steers toward it.

For a horizontal unit vector **h** pointing toward a chosen true bearing, resolve air-relative velocity into its component *u* along **h** and its upward component *w*. Let **k** be the upward unit vector. For nonzero projected speed, add to the original drag and gravity a lift acceleration of

```
(lift/drag) × |drag acceleration| × (−w h + u k) / √(u² + w²)
```

The direction is perpendicular to the air-relative velocity. Lift therefore does no work relative to the air. Sideways motion is damped by drag. There is no lift for a vanishing projected speed. In still air a [steady glide](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/glide-angle/) travels horizontally by L/D times the height lost. The solver integrates accelerations. It does not force that slope during transients or impose a ground track. Piece orientations in the viewer are illustrations. The assumed moment balance, roll stability and a persistent direction have no direct observational support.

## Search and results

We released both groups at 17:48:14.95 UTC. They inherited the jet’s motion and spent 0, 15 or 60 s under drag and gravity before the lift term was enabled. Both groups must use the same azimuth and lift-to-drag ratio. Each has its own β (mass per drag area). We tested every 5° of azimuth, L/D from 0.05 to 2.00 in steps of 0.05, and the 77 original β values. That gives 221,760 trajectories per delay in each weather field, 1,330,560 total. We excluded trajectories that left the atmospheric grid or had no valid landing. Counts are in the [base](../public/data/glide-check.json) and [radar-adjusted](../public/data/glide-weather.json) files.

At each direction and ratio choose each group’s closest landing by varying β. Then choose the pair minimising the larger horizontal miss. All six best common directions in this grid were toward 130° true. The two values in each pair give site 1 and site 5 in that order.

| Wind field | Delay | L/D | β, kg/m² | Duration under lift, s | Landing misses, m |
|---|---:|---:|---:|---:|---:|
| HRRR | 0 s | 1.15 | 11.90 / 131.40 | 1,169 / 371 | 406 / 338 |
| HRRR | 15 s | 1.15 | 11.90 / 222.20 | 1,137 / 256 | 139 / 117 |
| HRRR | 60 s | 1.75 | 8.82 / 83.76 | 1,887 / 509 | 982 / 1,079 |
| Radar adjustment | 0 s | 1.50 | 23.39 / 90.29 | 1,076 / 562 | 32 / 295 |
| Radar adjustment | 15 s | 1.75 | 21.69 / 66.87 | 1,275 / 719 | 108 / 53 |
| Radar adjustment | 60 s | 2.00 | 34.03 / 239.52 | 1,032 / 284 | 1,138 / 1,806 |

These settings were selected **after looking at the targets**. They add degrees of freedom. For comparison, the later shared release under drag and gravity misses by 142 and 138 m. The difference is smaller than the radii of the [original map dots](recovery-map.md). Neither the size of the misses nor their difference supplies odds for either explanation. The [radar adjustment](wind-check.md) is a regional sensitivity calculation. A delay is time before gliding, not a delay in separation. The assumed early release remains the same in every row.

## How fragile is that explanation?

Holding the fitted parameters of the 15 s HRRR example fixed gives the following [sensitivity results](../public/data/glide-sensitivity.json).

- Rotate the assumed direction to 125° and the misses rise to 1,223 and 1,116 m. At 135° they are 956 and 958 m.
- End the glide after 120 s and the misses grow to 8,281 and 4,800 m. In this test the two pieces still fall with the same drag, but no further lift.
- Replace the wind with the radar-adjusted field and the misses grow to 5,408 and 1,259 m. Repeating the full search in the adjusted field restores a close fit at different parameters, as shown in the table.

These tests vary a single assumption at a time. A broken surface might rotate, lose lift, or begin gliding again. Nothing in the findings establishes the real centre of mass, β, lift-to-drag ratio or orientation history. Photographs of each section, retained balance weights, measured masses and fracture boundaries would help constrain those choices. An earlier crack, jam or loss of control effectiveness could also precede complete detachment.

## Validation and reproduction

The solver reproduced 144 constant-density steady glides with horizontal errors below 0.001 m. Halving the step on the three selected pairs changed the predicted miss by less than 0.01 m. The original 160 trajectories were re-integrated with the updated solver and agreed with the stored endpoints to within 0.08 m. This tests the numerical implementation, with no implication that the physical assumptions have that accuracy.

After the [base calculations](fragment-method.md#numerical-checks-and-reproduction) and [radar wind profiles](wind-check.md), run from the repository root.

```sh
python scripts/glide_check.py
python scripts/glide_sensitivity.py
python scripts/glide_check.py --radar
npm test
```
