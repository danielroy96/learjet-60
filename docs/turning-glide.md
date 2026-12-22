# Turning trajectories and the time of elevator separation

Independent engineering study · N722BD · 1 November 2026 · Times in UTC on the [archive clock](time-check.md)

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=turning) · [Early release in 3D](https://n722bd.danroy.uk/#view=fragments&run=turnGlide&piece=5&cam=follow&showAll=0&longFall=1&t=64212) · [Later release in 3D](https://learjet60.danroy.uk/#view=fragments&run=turnLater&piece=5&cam=follow&showAll=0&longFall=1&t=64208)

## Inspect a specific instant

Drag the clock or select an event on the map. Choose **Group 1** or **Group 5** under **At this time in 3D** to open the paused position. Browser Back restores the comparison. For example, [the end of lift in the later case](https://learjet60.danroy.uk/#view=analysis&section=turning&turnCase=turnLater&turningView=height&turningAt=64224.5&utc=1) is at 17:50:24.50 UTC on the archive clock. **Replay from release** starts the animation before the chosen release.

The share control preserves the selected case, clock, map projection, wind field, tilt and release scan settings. The wind and tilt controls below the replay affect the separate sensitivity comparison. They do not change the four precomputed replays.

## Assessment

**The recovery sites favor separation during the descent if the fragments sustained little directional lift.** In the hourly wind analysis, with each glide limited to 60 seconds, only three of the 29 tested release times brought both elevator groups within 500 m. All three were during the descent. Increasing the permitted duration and allowing small tilts of the lift vector produced close fits at every tested time, including a release while the aircraft was climbing.

The [comparison across three wind fields](wind-envelope.md) holds the assumed physical properties of each group fixed and varies the initial tumbling interval. The largest error was sensitive to wind, lift duration and map registration. In that test none of the seven short-glide examples met the 500 m criterion across all three fields.

The timing preference is conditional and confidence is low. The result depends on how the pieces moved through the air. The calculations cannot establish what happened to pitch control, whether the descent caused the fractures or whether earlier damage contributed to the descent.

The [NTSB preliminary report, Figure 4 and pp. 6–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies a middle section of the left elevator at site 1 and two outboard pieces together at site 5. It gives no masses, measured flight paths or separation times for those pieces. We represent the two outboard pieces by one trajectory. The [map markers](recovery-map.md) are approximate. The 500 m criterion is an illustrative comparison distance. It has no assigned probability.

## Matched release calculations

The [earlier glide study](glide-duration.md) specified the bearing of a vertical plane in which lift acted. In this model the plane turns with the fragment’s velocity relative to the local airmass. A constant tilt angle rotates the lift direction about that velocity. The forward calculation receives no bearing, turn rate or recovery coordinates. We used the recovery locations **after integration** to select the aerodynamic parameters.

Two launch times were used for direct comparison in three wind fields. The geometric high occurred at 17:48:14.95. The later time, 17:49:09.50, had already been chosen to minimize the larger residual in the [baseline gravity and drag search](hypotheses.md). That selection favors the later case. Each time uses the same grid of fragment properties, lift directions and durations.

Each cell below gives the horizontal miss in metres for group 1 / group 5. Both groups receive the aircraft velocity at the selected time. Gliding, if any, begins after 15 s. A shorter glide or no glide remains available under every duration limit. The final row admits continuous lift from the end of the 15 s delay to first ground contact in addition to all shorter trials.

| Maximum lift time | High, hourly analysis | Later, hourly analysis | High, radar adjustment | Later, radar adjustment | High, forecast | Later, forecast |
|---|---:|---:|---:|---:|---:|---:|
| 0 s | 7,014 / 12,480 | 144 / 1,160 | 7,888 / 13,357 | 157 / 1,709 | 7,295 / 12,746 | 965 / 1,274 |
| 60 s | 2,773 / 8,247 | 144 / 6 | 3,752 / 9,244 | 157 / 7 | 3,062 / 8,530 | 965 / 5 |
| 120 s | 76 / 4,784 | 144 / 6 | 491 / 5,984 | 157 / 7 | 148 / 5,094 | 965 / 4 |
| 165 s | 32 / 2,417 | 144 / 6 | 157 / 3,785 | 157 / 7 | 59 / 2,754 | 811 / 475 |
| 240 s | 234 / 236 | 144 / 6 | 215 / 810 | 157 / 7 | 154 / 139 | 227 / 331 |
| 360 s | 74 / 206 | 93 / 57 | 215 / 217 | 157 / 7 | 154 / 139 | 198 / 152 |
| All trials | 74 / 206 | 93 / 57 | 215 / 217 | 157 / 7 | 154 / 139 | 198 / 152 |

For the hourly analysis, the first qualifying pair at the high used 165 and 240 s of lift at lift-to-drag ratios of 3.5 and 3.0. The later pair used no lift for the middle section and 60 s of lift at a ratio of 0.6 for the outboard group. The [17 UTC forecast](forecast.md) gave the same first qualifying duration limit for both releases. The [radar adjustment](wind-check.md) changes the horizontal wind profile. It supplies no measurements of the falling pieces.

The drag-only row differs from the baseline. Here the maximum mass per face area of 32 kg/m² limits the tumbling ballistic coefficient to approximately 105 kg/m². The earlier baseline admitted 300 kg/m² and reached that bound for the outer pieces. Both assumptions concern unknown properties. The present limit is a sensitivity test and does not establish an upper bound for a piece retaining a balance weight.

## Time of release

The 29 times are 17:48:13.34, 14.95 and 16.99, every 2.5 s from 17:48:20 through 17:49:20, and the later fitted time 17:49:09.50. The first fix follows a [12.44 s gap](climb.md) in the open archive. Below, a match requires both groups to fall within 500 m after fitting the permitted parameters in the hourly analysis. These are counts over unevenly spaced samples. Intervening times can give different results.

| Limit | Shared tilt | Zero tilt | Independently chosen tilts | First tested match, shared tilt |
|---|---:|---:|---:|---|
| 0 s | 0 | 0 | 0 | None |
| 60 s | 3 | 3 | 3 | 17:49:07.50 |
| 120 s | 11 | 3 | 11 | 17:48:45.00 |
| 165 s | 18 | 3 | 18 | 17:48:30.00 |
| 240 s | 25 | 3 | 25 | 17:48:13.34 |
| 360 s | 28 | 3 | 28 | 17:48:13.34 |
| All trials | 29 | 3 | 29 | 17:48:13.34 |

At 60 s, the three qualifying samples were 17:49:07.50, 09.50 and 10.00. The middle sample was included deliberately. The same three qualified when the tilt was constrained to zero even with the longer glides. Zero tilt still allows lift.

**Earlier climb check.** At 17:48:00.90, before the observation gap, the [open archive](../public/data/a9ab17.json) gave a geometric rate of +1,344 ft/min. Using this rate at release, the larger miss was 1,790 m with at most 240 s of lift. Allowing gliding to contact gave misses of 218 and 345 m after 216 and 302 s of lift, with 1.50° tilt and the outboard glide coefficient at the search ceiling. The 5 s geometric-height slope gave a larger miss of 344 m in the corresponding fit. The reported-rate check avoids using the interpolated height within the gap to estimate vertical speed. Replacing the height slope by the reported rate at 17:48:13.34, 14.95 and 16.99 also left the first qualifying duration limit unchanged at 240 s.

## Simulated paths

The three early 3D replays use the same masses, angles of attack and release time. Both groups glide from 15 s to contact. The later replay uses the shorter fitted glide described above. Displayed fragment rotation during the transition is illustrative. The force law changes at the specified boundary.

| Early replay, both pieces | Middle miss | Outboard miss |
|---|---:|---:|
| 1.75° right tilt, fitted | 249 m | 227 m |
| Zero tilt | 3,509 m | 7,171 m |
| 2.00° right tilt | 797 m | 823 m |

The fitted solution used mass per face area of 15 and 25 kg/m², incidence of 0.831° and 1.472°, and lift-to-drag ratios of 0.75 and 1.30, respectively. The glides lasted about 234 and 272 s. The continuous-glide example is a separate constraint from the duration table.

**Without refitting**, applying the radar adjustment to the 1.75° case increased the misses to 1,408 and 1,573 m. The forecast gave 1,134 and 827 m. In the original winds, increasing both incidence angles by 0.1° gave 966 and 642 m. Decreasing them by 0.1° gave 852 and 1,034 m. These are local perturbations of a selected fit. The selection and the test use the same sites.

## Physical model

Use east, north and up coordinates in metres relative to the impact site. Let $\mathbf v$ denote ground velocity, $\mathbf w$ the interpolated wind, $\mathbf u=\mathbf v-\mathbf w$, $V=\lVert\mathbf u\rVert$ and $h=\sqrt{u_E^2+u_N^2}$. Velocities are in m/s. Let $\hat{\mathbf z}$ point upward. The right and upward normals to the air-relative path are

$$
\hat{\mathbf r}=\frac{(u_N,-u_E,0)}{h},\qquad
\hat{\mathbf n}=\hat{\mathbf r}\times\frac{\mathbf u}{V}.
$$

For lift tilt $\phi$, density $\rho$, mass per face area $\sigma=m/A$ and ballistic coefficient $\beta=\sigma/C_D$, the point-mass equation is

$$
\frac{\mathrm d\mathbf v}{\mathrm dt}=-g\,\hat{\mathbf z}+
\frac{\rho V^2}{2\beta}\left[-\frac{\mathbf u}{V}
+\frac{C_L}{C_D}\left(\hat{\mathbf n}\cos\phi+\hat{\mathbf r}\sin\phi\right)\right].
$$

Here $g=9.80665$ m/s². Lift is perpendicular to $\mathbf u$, while drag opposes $\mathbf u$. Positive tilt gives a rightward component. The model neglects interactions between fragments, initial separation velocity, compressibility corrections and feedback on the airplane.

- During tumbling, set $C_L=0$ and use an effective $C_D=0.75(4/\pi^2)$ referred to face area. This adapts the wider thin-plate example in the [FAA Flight Safety Analysis Handbook, Tables 6-3 and 6-4](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104). We hold this approximation fixed even where speed would warrant different coefficients.
- During the glide, the same incidence determines both coefficients using [Li et al., equations 5.1, 5.2, 5.4 and 5.6](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B). We use the [existing plate grid](plate-glide.md), retaining angles through 14°, $\sigma$ from 1 to 32 kg/m² and $\beta$ no greater than 300 kg/m². The laboratory plate force model has not been validated for these irregular, potentially rotating fragments.
- For the two early incidences the model places the center of pressure at 20.2% and 20.4% of chord from the leading edge. For an ideal plate in steady planar glide, the effective center of weight must coincide with that pressure center under the assumptions of [Pomerenk and Ristroph, equation 5.3](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/aerodynamic-equilibria-and-flight-stability-of-plates-at-intermediate-reynolds-numbers/AF2C977896CFFD86B7B70039963C8948). With negligible buoyancy this constrains the center of mass. No equivalent balance or stability condition has been demonstrated for the three-dimensional turning solution. A constant incidence and tilt are imposed.

## Search and numerical checks

For each release, the [solver](../scripts/turning_glide.cpp) tested 484 combinations of loading and incidence, 49 tilts from −6° to +6° at 0.25° increments, and six nonzero lift durations. An additional 161 mass loadings were tested without lift. That gives 142,457 trajectories per release and wind field, including redundant trajectories if two durations both exceed time to first contact. The 29-time comparison alone involved 4,131,253 trials.

With horizontal residual $d_i$ for group $i$, the [selection](../scripts/turning_glide.py) minimizes $\max(d_1,d_5)$. Within each tilt and duration allowance each group may select a different loading, angle and actual glide duration. Where tied, prefer the smaller sum of residuals, then the smaller absolute tilt. The first screen uses a fourth-order Runge–Kutta method with wind and density evaluated near each step midpoint. The four best candidates for each group, tilt and duration are recomputed with the step scale divided by eight. The winning pair is recomputed with the initial scale divided by sixteen.

**Unresolved trajectories.** The glide plane becomes undefined for vertical air-relative motion. Stop a glide if $h<0.25$ m/s. Other exclusions include leaving the weather grid, reaching the ground before the prescribed glide or failing to land by 19 UTC. Of 4,131,253 trials, 1,203,120 lacked an admissible endpoint at the initial screening resolution. These exclusions do not indicate physical impossibility.

The later 60 s fit had a minimum air-relative horizontal speed of 1.48 m/s for the outboard group. The direction at lift onset is sensitive to wind when the horizontal component is small. Repeating the first screen at half the step size and imposing additional minimum values of $h$ during lift gives the following counts. Nonlifting controls remain eligible.

| Minimum horizontal speed | 60 s | 120 s | 165 s | 240 s | 360 s | All trials |
|---|---:|---:|---:|---:|---:|---:|
| 0.25 m/s | 3 | 11 | 18 | 25 | 28 | 29 |
| 2 m/s | 3 | 9 | 17 | 25 | 27 | 27 |
| 5 m/s | 3 | 7 | 15 | 25 | 25 | 25 |
| 10 m/s | 0 | 4 | 11 | 18 | 18 | 18 |

These thresholds illustrate sensitivity. They are not known physical cutoffs. In the fully refined comparison, halving every step scale changed the larger or smaller reported miss by at most 0.01 m over 231 paired results. At 17:48:22.50 the number of unavailable initial trials changed from 18,228 to 27,342. No 500 m classification changed. The search is discrete and cannot exclude a better unsampled result.

A constant-density, still-air descending helix provides a check of the force direction and sign. For descent angle $\gamma$ below horizontal, the steady solution satisfies

$$
\tan\gamma=\frac{C_D}{C_L\cos\phi},\qquad
V^2=\frac{2\beta g\sin\gamma}{\rho},\qquad
\dot\chi=\frac{g\tan\phi}{V}.
$$

The maximum error in either horizontal coordinate was below 0.6 mm over 45 such cases. The [independent DOP853 integration](../scripts/plate_replay.py) used to generate the four paired replays evaluated local air inside each step. Its landing positions agreed with the refined calculations within 0.003 m using the same input parameters. The [rendering tests](../tests/turningGlide.test.js) also compare the force direction inferred from positions with the stored air-relative velocity and the illustrated orientation. Numerical precision does not describe the accuracy of the physical assumptions.

## Reproduction

Use the cached [hourly atmosphere and 17 UTC forecast](glide-duration.md) and the project Python environment. Run from the repository root. The finer search is optional.

~~~sh
python scripts/turning_glide.py
python scripts/turning_check.py
python scripts/separation.py
python scripts/release_fixes.py
node --test tests/turningGlide.test.js
~~~

[Data and trajectories](../public/data/turning-glide.json) · [Matched single-section release and later division](elevator-split.md) · [Assessment of the accident sequence](hypotheses.md)
