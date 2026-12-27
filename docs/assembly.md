# Could the recovered elevator sections have left the aircraft together?

**Independent analysis of ERA27MA026 · 27 December 2026**

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=assembly&utc=1) · [Analysis protocol](evidence-review.md#joint-flight-before-the-recovered-groups-separated) · [NTSB preliminary report, p. 6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6)

## Findings

A release near the beginning of the descent was compatible with the two elevator recovery locations **if the combined section maintained a directed glide for several minutes and then fractured**. The flight calculation could reproduce the locations by prescribing that motion. A separate calculation allowing the section to rotate freely did not reproduce the motion needed to reach both sites. Neither calculation explains a fracture during the glide.

With the same assumed masses and drag coefficients, release directly from the diving airplane about 57 s later also reproduced the two locations to within 500 m. This case required no sustained lift or subsequent division in flight. The evidence favors separation during the descent under the tested free-flight assumptions. Initial structural damage, loss of control effectiveness and final separation could have occurred at different times. A cause for the descent remains undetermined.

## Observations and assumptions

Figure 4 of the preliminary report identifies a middle section of the left elevator at location 1 and two outboard pieces at location 5. We treated the latter as one group. No public measurement located in this review established the weight, center of mass or airborne attitude of either group. We compared modeled first contact with the [mapped recovery positions](recovery-map.md). Movement after ground contact was excluded.

The early release at 17:48:09.71 UTC on November 1, 2026 comes from an [aircraft response fit](tail-load.md) with unusually weak initial pitch stability. The second early release at 17:48:14.95 was the geometric high point. All times use the public archive clock. The fitted times carry no implication of measured precision. The first fit assumed a loss of effectiveness of the entire left elevator. This trajectory calculation represents only the two recovered groups and excludes the inboard remainder. A fit to one calculation does not validate the other.

Let $m_i$ and $S_i$ denote each group's mass and face area. Both were taken from the same [construction estimate](elevator-mass.md). Each group included its own assumed hinge mass. The outboard group either retained the balance weight throughout, or lacked it from the start. No weight was discarded during a simulated division. Subscript $p$ denotes the assembly.

$$
\sigma_p = \frac{m_1 + m_5}{S_1 + S_5}, \qquad
\beta_i = \frac{m_i}{S_i C_{D,i}}, \qquad
D = \max_{i\in\{1,5\}} \left\| \mathbf{x}_{i,\mathrm{ground}} - \mathbf{x}_{i,\mathrm{site}} \right\|_2 .
$$

The positions in $D$ are horizontal coordinates in meters. The comparison distance of 500 m was retained from the [previous study](elevator-split.md). It is an exploratory scale. No survey uncertainty or probability of recovery can be inferred from it.

**Table 1. Assumed mass per area, kg/m².** Percentiles describe 200,000 hypothetical constructions. The central example is one internally consistent draw selected jointly across the five quantities and the fraction of area outboard. Lighter and heavier examples targeted the 5th and 95th percentiles with the area fraction near its median.

| Section | 5th | Median | 95th | Central example |
| --- | ---: | ---: | ---: | ---: |
| Middle | 5.69 | 7.58 | 9.92 | 7.55 |
| Outboard with weight | 14.72 | 22.24 | 38.17 | 22.09 |
| Outboard without weight | 6.30 | 8.50 | 11.41 | 8.44 |
| Combined with weight | 10.07 | 13.15 | 16.96 | 13.07 |
| Combined without weight | 5.94 | 7.83 | 10.19 | 7.88 |

The earlier example assumed a combined loading of 5.245 kg/m², below every retained-weight draw. Its values of 338 and 327 m were reproduced with that model's own inputs. The underlying 7.5–11 kg range for a complete elevator relies in part on commercial listings, possibly including packaging. Both the assumed geometry and weight distribution warrant revision when measurements become available.

## Matched comparison

**Table 2. Horizontal distance to recovery position.** Throughout this table the middle group was assigned 2.915 kg and 0.3863 m² and the outer group 5.226 kg and 0.2366 m² including a modeled 3.230 kg balance weight. After separation the assumed drag coefficients of 1.28 and 0.04 correspond to a broadside middle section and a low-drag outer group. The respective ballistic coefficients were 5.90 and 552 kg/m². The outboard value exceeds the 300 kg/m² ceiling in the original drag comparison. Both pieces fell without sustained lift after separation.

| Trial | Release, UTC | Interval to division, s | Site 1, m | Site 5, m |
| --- | --- | ---: | ---: | ---: |
| Immediate division | 17:48:09.71 | 0 | 12,727 | 10,547 |
| Previous glide settings transferred | 17:48:09.71 | 277.5 | 6,201 | 5,549 |
| Closest free-rotation example | 17:48:09.71 | 106 | 4,613 | 7,318 |
| Directed glide fitted to both sites | 17:48:09.71 | 232.0 | 378 | 378 |
| Later release, already separate | 17:49:06.50 | 0 | 414 | 435 |

The illustrated drag combination was selected **after** inspection because it permits close early and later fits with the same sections. The later release was selected by minimizing $D$ over 324 quarter-second samples from 17:48:12 through 17:49:32.75. The early glide had three adjusted variables. The later release had one. The smaller fitted distance alone cannot rank the two scenarios.

After 15 s of assumed tumbling, the fitted example imposed an angle of attack of 5.31° and a lift plane oriented 130.70° true for 217.0 s. The resultant horizontal displacement relative to the moving air, integrated from release to division, was 12.66 km. The division occurred at a modeled height of 8,490 m above the site. Dynamic pressure was 8.76 kPa at initial release and 0.73 kPa at division.

The largest calculated aerodynamic force during this prescribed glide occurred about 23.6 s after release and was 2.19 times the weight. Over the last 5 s before division the ratio ranged from 1.001 to 1.002. No increase in the computed force identified a reason for a second fracture at that time. The calculation excludes structural vibration, local bending stress, material defects and fracture growth. A load on the complete body cannot be used as a direct estimate of stress at the fracture surface.

## Prescribed glide

The calculation used the [local atmosphere](fragment-method.md), with air-relative velocity $\mathbf{u}=\mathbf{v}-\mathbf{w}(\mathbf{x},t)$, $q=\rho\|\mathbf{u}\|^2/2$ and upward unit vector $\hat{\mathbf z}$. During the glide the unit lift direction $\hat{\mathbf l}$ was perpendicular to the relative flow and a fixed horizontal transverse axis. This fixes the plane in which lift acts and does not enforce a compass track over the ground.

$$
\dot{\mathbf v}=-g\hat{\mathbf z}+
\frac{q}{\sigma_p}\left(C_L\hat{\mathbf l}-C_D\frac{\mathbf u}{\|\mathbf u\|}\right), \qquad
\frac{F_\mathrm{aero}}{m_p g}=\frac{q\sqrt{C_L^2+C_D^2}}{\sigma_p g}.
$$

The [plate comparison](plate-glide.md) describes the underlying experiments. The square-plate relationship from [Ortiz et al., equations 1a–b and Table 1](https://www.mdpi.com/1996-1073/8/4/2438) was used over 0.05° to 28°. This is an assumed analogue for a damaged section. Its applicability at the initial altitude, Mach number and shape of the actual assembly is unverified.

$$
C_L=\sin\alpha\cos\alpha\left(1.59\cos\alpha+\pi\sin\alpha\right),\qquad C_D=0.015+0.53 C_L^2.
$$

Before the glide the assumed mean drag coefficient was $C_T=0.75(4/\pi^2)$ with zero lift. No breakup impulse was applied. Each group inherited the assembly velocity. We varied angle of attack, lift-plane bearing over 360° and glide duration up to 650 s. Both release times were tested at each loading with and without the balance weight. The middle group's drag coefficient was 1.28 or $C_T$. The outboard group used 0.015, 0.04, 0.10 or $C_T$. The lift law and recovery positions were held fixed during each optimization.

**Table 3. Early release at 17:48:09.71.** The three central combinations below achieved $D \le 500$ m. Each required the high middle drag coefficient. No other central combination crossed that threshold. The same combinations passed at the geometric high.

| Balance weight | Outboard drag coefficient | Lowest D found, m | L/D at fit | Lowest D with L/D ≤ 5, m | Shortest glide found with D ≤ 500 m, s |
| --- | ---: | ---: | ---: | ---: | ---: |
| Retained | 0.015 | 372 | 5.07 | 372 | 190.4 |
| Retained | 0.040 | 378 | 5.61 | 436 | 159.9 |
| Absent | 0.015 | 385 | 5.58 | 427 | 198.6 |

The limit on lift-to-drag ratio and the shorter-duration searches were separate checks. The first allowed both angle ranges at or below a ratio of 5, bounded by 3.348° and 7.923°. The second minimized duration under two distance constraints with no such ratio limit. All durations exclude the first 15 s. These are feasible solutions found by numerical search. A shorter glide with other inputs remains possible.

### Sensitivity

For the illustrated early glide, varying just one setting raised the larger miss to 581–582 m for ±0.25° incidence, 577–594 m for ±1° in lift-plane bearing and 522–524 m for ±5 s of duration.

**Table 4. Changes from the illustrated early case.** Distances are $D$ in meters. The first column preserves its glide settings. The second refits those settings for the same two child drag coefficients. The final column gives the smallest refitted value across all 16 combinations of the balance weight and the two drag coefficients.

| Change | Fixed | Refit | All combinations |
| --- | ---: | ---: | ---: |
| None | 378 | 378 | 372 |
| Lighter example | 2,450 | 323 | 294 |
| Heavier example | 3,604 | 396 | 391 |
| Rectangular plate relationship | 2,387 | 311 | 278 |
| Minimum drag coefficient 0.03 | 1,030 | 527 | 446 |
| Minimum drag coefficient 0.06 | 2,627 | 672 | 543 |
| [Li et al. plate model](plate-glide.md) | 5,430 | 611 | 469 |
| [Radar-adjusted winds](wind-check.md) | 4,163 | 539 | 474 |
| [17 UTC forecast](forecast.md) | 1,656 | 852 | 704 |
| Site 5 at compass direction in text | 605 | 381 | 330 |
| Both sites at compass directions in text | 613 | 528 | 471 |
| Velocity advanced by 0.56 s | 378 | 378 | 372 |

The directional alternatives interpret the report's approximate compass sectors as exact bearings. These positions have no demonstrated advantage over the map. The alternative wind fields were sensitivity cases. The changes in transferred paths show why precise agreement after refitting cannot establish that an assembly flew this way.

## Free rotation

A second calculation used the [rotating section equations](section-fall.md) and [drop-test comparisons](tumbling.md). Mass, first moments and inertia were summed before division, preserving the original locations of the middle and outboard fittings. Each time step evaluated gravity, local air-relative forces, moments, angular velocity and orientation. The body could develop lift and change direction without a prescribed glide. These equations approximate a rigid plate. They do not resolve compressibility, transonic flow, deformation, flutter or a moving fracture.

For each of the two times and weight treatments, 256 matched construction draws were each started twice. The first set used Gaussian rotation-vector perturbations of 2° per axis around alignment with the relative wind and a spin standard deviation of 0.5 rad/s per axis. The second used a uniform roll, 10° perturbations and a spin standard deviation drawn log-uniformly from 3 to 60 rad/s. These are assumed initial conditions. The total of 2,048 flights reuses the same 256 constructions.

Potential division times were compared at 0, 0.2, 1, 2 and 277.5 s and every 5 s while airborne through 1,200 s. We required the assembly center to remain above 3 m for division in both velocity tests because an offset group could otherwise start below ground. One test gave each group the assembly's center position and velocity. The other used the rotation matrix $\mathbf R$, angular velocity in body axes $\boldsymbol\omega$ and each group's center offset $\mathbf r_i$.

$$
\mathbf{x}_i=\mathbf{x}_p+\mathbf R\mathbf r_i,\qquad
\mathbf v_i=\mathbf v_p+\mathbf R(\boldsymbol\omega\times\mathbf r_i),\qquad
\sum_i m_i\mathbf r_i=\mathbf 0.
$$

Both groups then used the same drag options as the directed calculation. We chose the most favorable tested division time and drag pair separately for each flight. The smallest $D$ was **7.18 km**, with nearly the same value under either velocity treatment.

**Table 5. Rotation included in the velocity of each group.** At each release and weight, 512 flights combine the two initial rotation sets. Median last airborne samples and median maximum horizontal displacements relative to the air are shown in low-spin and broad-spin order. The last airborne sample typically precedes ground contact by up to 5 s.

| Release, UTC | Weight | Last sample, s | Aloft at 277.5 s | Air displacement, km | Smallest D, km |
| --- | --- | --- | ---: | --- | ---: |
| 17:48:09.71 | Retained | 135 / 140 | 15 | 1.75 / 1.14 | 8.20 |
| 17:48:09.71 | Absent | 595 / 590 | 512 | 0.58 / 0.63 | 9.49 |
| 17:48:14.95 | Retained | 135 / 140 | 17 | 1.75 / 1.22 | 7.18 |
| 17:48:14.95 | Absent | 600 / 597.5 | 512 | 0.61 / 0.66 | 8.39 |

An additional 512 flights used the **exact central construction** of Table 2 and both initial rotation sets. At 17:48:09.71, for the illustrated drag combination, sampling division every second in addition to the earlier grid reduced the smallest $D$ from 7,323 to 7,318 m. The 106 s division illustrated in the replay comes from this comparison. That case attained 8.18 km of air-relative displacement by division. Changing the available flight time alone did not supply the required direction and distance.

## Numerical checks and reproduction

- The prescribed study included 240 three-parameter searches. Differential evolution with two scrambled Sobol initial populations was followed by local minimization. Twenty-two searches used three additional starts after the first pair differed by over 25 m or the result was within 50 m of the comparison distance. No additional start moved a case across that distance. Constrained searches and the free-flight comparison were separate. No claim of a global optimum is made.
- An adaptive DOP853 integration repeated the 39 selected trajectories, including every fit within 500 m in the main search. The largest difference in computed ground position was below 0.001 m. The restricted glide and shorter-duration examples were checked separately. Both solvers used the same physical assumptions and atmospheric data.
- The free-flight equations used fourth-order Runge–Kutta steps no longer than 0.004 s, reduced at high angular or translational speeds. Repeating the first 64 draws in each initial rotation and weight condition at 17:48:09.71 with half steps changed the median of the closest distances by at most 14 m. Individual rotating paths can diverge. A uniform-wind translation test, mass and inertia sums, quaternion norms and linear momentum at division were also checked. Refining the two selected free-flight cases changed each component of the final horizontal position by less than 0.12 m.
- Numerical checks address the implementation. The structure, aerodynamic coefficients, release conditions and local weather dominate the interpretation. Neither the successful search count nor the frequency of any sampled behavior estimates an accident probability.

Use the [atmospheric inputs and Python/C++ environment](fragment-method.md#numerical-checks-and-reproduction) and [forecast](forecast.md). Run the following commands at the repository root. The free-flight command writes intermediate states under the configured cache. To verify existing outputs append `--check` to each command. The prescribed calculation then repeats the endpoints and independent integrations using the stored parameters.

```sh
python3 scripts/assembly_paths.py
python3 scripts/assembly_limits.py
python3 scripts/assembly_free.py --simulate
python3 scripts/assembly_matched.py
python3 scripts/assembly_replay.py
```

[Prescribed fits](../public/data/assembly-paths.json) · [Lift limits and duration](../public/data/assembly-limits.json) · [Free rotation](../public/data/assembly-free.json) · [Matched construction](../public/data/assembly-matched.json) · [Displayed trajectories](../public/data/assembly-replay.json)
