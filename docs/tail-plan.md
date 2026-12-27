# N722BD · Elevator removal and longitudinal static stability

27 December 2026 · [Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=stability&utc=1) · [Investigation record](evidence-review.md) · [Pitch response](onset-timing.md)

## Finding

The analysis tested whether the loss of one undeflected elevator could have reduced longitudinal stability sufficiently for a single disturbance to reproduce the initial descent.

**Removal of the left elevator reduced the calculated restoring slope by approximately 0.24 rad⁻¹.** The assumed initial pitching moment derivative was −0.40 rad⁻¹, the least stable initial value considered in the original [pitch study](pitch-model.md). The resulting derivative was approximately −0.16 rad⁻¹. The calculation retained positive static stability throughout the tested range of elevator outlines, center of gravity locations and vertical spacings.

**An abrupt change reproduced the motion more closely when the remaining stability was near zero.** At reductions of 0.24, 0.40 and 0.44 rad⁻¹ the respective discrepancy scores were 25.59, 5.78 and 5.03. A small positive final derivative produced the minimum in this comparison. A weakly negative or zero derivative also reproduced much of the motion. The difference between these cases is insufficient to determine the sign of the actual derivative. The [gradual trim example](trim-signal.md) scored 4.89 under the same observation schedule.

These results reduce support for **clean separation of an undeflected elevator as the sole source of the modeled stability change**. They cannot exclude an earlier change in control position, a jam, a loss of stiffness or additional damage. No measured stability derivative, elevator setting, initial tail load or fracture time was available for the accident airplane. The [preliminary report, pp. 6–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies three recovered pieces of left elevator. The calculation does not establish what remained attached at any particular time.

A [subsequent calculation](tail-load.md) coupled the changes in lift, pitching moment, stability and pitch damping and tested weaker initial stability. Early loss reproduced much of the onset in a restricted set of cases. The fitted motion then diverged from the subsequent observations. The locations of two separately flying groups favored later release.

## 1. Geometry and reference values

The [1995 Business & Commercial Aviation three-view, p. 5](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf#page=5) gives a length of 17.9 m and horizontal tail span of 4.48 m. The article states that the Models 55 and 60 had stabilizers of identical size. That statement does not establish equivalent stability or control forces. The [type certificate data sheet A10CE, revision 69, pp. 24–26](https://openairdocs.org/files/sha256/87/08/8708c9528b545749c9f7ca7d05c3c0d490bfb7f1a01e8d69e81e39e7575a8d2d#page=26) places the Model 60 datum 12.77 in forward of the nose. The mean aerodynamic chord is 80.09 in, with its leading edge at station 365.085 in. With $h$ denoting the center of gravity as a fraction of that chord, the moment reference measured aft of the nose was

$$
x_\mathrm{cg}=0.0254(365.085-12.77+80.09h)\ \mathrm{m}.
$$

Values of $h$ were 0.05, 0.15 and 0.25. They probe moment arms only. The permissible center of gravity depends on loading. The reference calculation used 0.15, wing area $S=24.57\ \mathrm{m^2}$ as in the longitudinal model and $\bar c=2.034286\ \mathrm{m}$. The assumed initial derivative was held fixed across these probes to isolate the contribution of the missing surface. An actual change of center of gravity would also change the initial stability.

### Tracing the plan view

The [source PDF](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf) had SHA-256 digest 598ec8facc59ec6354a1eee2a8c06f2279c5a0688c3eb513d0b538abba3bde9e. The drawing was rasterized to a page height of 6,400 pixels. The analysis used separate longitudinal and transverse scales. The nose and aft end were at approximately 460 and 2,776 pixels along the page. The tail spanned about 552 pixels. With $s=2|y|/4.48$ the fractional semispan, $0\leq s\leq1$, the following coordinates are pixels measured from a common origin 2,450 pixels from the left page edge.

| Boundary | Longitudinal coordinate, positive aft |
| --- | --- |
| Tail leading edge | $52+167s$ |
| Tail trailing edge | $267+59s$ |
| Elevator boundary, $0.05\leq s<0.90$ | $202+98s$ |
| Tip extension, $0.90\leq s\leq1$ | $259+70(s-0.90)$ |

The idealized projected tail area was 5.575 m². A complete left elevator occupied 0.789 m² or 14.1% of that area. The [earlier independent count](control-surfaces.md) gave about 0.8 m². Both estimates use the same drawing. The outer cut began at 30% semispan. The other cuts changed the local depth of the removed strip by ±15%, measured from the trailing edge. The larger cut can include fixed structure. These are sensitivity cases, independent of the illustrated fracture positions in the replay.

A second trace approximated each main wing by line segments, extended across the fuselage. The [station table](../scripts/tail_plan.py) uses a crop starting at pixel (1425, 1650). The main wing ended at the turn into the winglet. Its integrated area was 25.09 m², 2.1% larger than the reference used to normalize forces. Tail height above the wing was approximately 3.1 m from the side view. Two other calculations used 2.6 and 3.6 m. Both surfaces were treated as flat. No adjustment was made for fuselage, nacelles, ventral fins, vertical stabilizer, winglets, thickness, camber, trim tabs or aeroelastic deformation.

## 2. Calculation of the restoring contribution

The model used a steady vortex lattice with the bound segment at each panel's quarter chord, the no-penetration condition at three-quarter chord and straight trailing legs. The method follows the principles described by [Margason and Lamar, NASA TN D-6142 (1971)](https://ntrs.nasa.gov/api/citations/19710007949/downloads/19710007949.pdf#page=20). The implementation is independent. For the linear subsonic sensitivity, longitudinal coordinates were divided by $\sqrt{1-M^2}$ in the influence calculation. The physical distances were retained for forces and moments. The incompressible calculation omitted that transformation. The Mach 0.74 case is an extrapolation of linear potential flow to the estimated condition near the high point. It cannot resolve local supersonic flow, shocks, boundary layer separation, the exposed trailing edge or unsteady motion.

For each bound circulation $\Gamma_j$ per radian of a small incidence change in a unit stream, the induced vertical velocity at control point $i$ was $A_{ij}\Gamma_j$. The sum over all panels was set to −1 for a uniform incidence perturbation. Coordinates were positive aft, right and up. The pitch convention was nose-up positive. With $x_j$ the midpoint of the bound segment and $\Delta y_j$ its projected span,

$$
C_{L_\alpha}=\frac{2}{S}\sum_j\Gamma_j\Delta y_j,\qquad
C_{m_\alpha}=-\frac{2}{S\bar c}\sum_j(x_j-x_\mathrm{cg})\Gamma_j\Delta y_j .
$$

The increment contributed by the complete horizontal tail was evaluated by subtracting a wing-only calculation. The wing and tail solved together include changes in the loading on both surfaces. Define $T=C_{m_\alpha,W}-C_{m_\alpha,I}$, where $W$ and $I$ denote the wing alone and the intact pair of surfaces. For a cut $D$, the reduction in restoring slope was $\Delta=C_{m_\alpha,D}-C_{m_\alpha,I}$ and the fractional loss was $\Delta/T$. The analysis transfers only the change to the longitudinal model. The wing and tail alone cannot determine the complete aircraft's static margin.

**Table 1. Nominal cut at 15% chord, tail 3.1 m above the wing.** Derivatives are per radian.

| Flow model | Intact lift slope | Tail contribution $T$ | Reduction $\Delta$ | Fraction of $T$ |
| --- | ---: | ---: | ---: | ---: |
| Incompressible | 4.96 | 2.09 | 0.237 | 11.3% |
| Mach 0.50 | 5.39 | 2.17 | 0.240 | 11.0% |
| Mach 0.74 | 6.16 | 2.29 | 0.241 | 10.5% |

With the Mach 0.74 transformation and the tail in isolation, the corresponding contribution and loss were 3.38 and 0.354 rad⁻¹. Including the wing had a considerable effect on the absolute values. The fractional loss remained close to 10%. The earlier [NASA transport comparison](tail-damage.md) estimated a 5% change in the tail increment of **static margin** on another airframe. Its assumed ratio of lift slopes and its tail geometry differ from this experiment. Neither calculation validates the other.

**Table 2. Mach 0.74 sensitivity at the same center of gravity and spacing.**

| Surface removed | Area (m²) | $\Delta$ (rad⁻¹) |
| --- | ---: | ---: |
| Elevator outboard of 30% semispan | 0.537 | 0.144 |
| 15% shallower cut | 0.670 | 0.191 |
| Straight seam without tip extension | 0.732 | 0.234 |
| Left elevator | 0.789 | 0.241 |
| 15% deeper cut | 0.907 | 0.288 |
| Entire left horizontal tail, diagnostic comparison | 2.787 | 1.578 |

Combining the three full-length cut depths, three heights and three moment references gave 0.176–0.310 rad⁻¹, or 8.3–12.6% of the calculated contribution at Mach 0.74. These are the extremes of 27 selected combinations. They do not bound the actual aircraft. The full half-tail case leaves one unsupported low-aspect-ratio surface in the calculation. Real interference with the vertical fin would matter especially in that case.

### Initial pitching moment

A second set of boundary conditions incremented incidence on the tail alone. Combining both solutions gave the effective wing and tail incidences required for assumed overall lift coefficients of 0.32 and 0.48, each with a tail coefficient of −0.02 or −0.10 based on intact tail area. Reapplying those settings after the nominal cut gave a pitching moment increment of −0.00851 to −0.00155 at Mach 0.74. For a derivative of −0.40 rad⁻¹ this corresponds to a nose-down shift of about 0.22–1.22° when expressed on the original balance scale. The actual elevator deflection and tail loading remain unknown. The [calculations below](#3-flight-path-comparison) allow the shift and the slope to vary independently.

### Numerical checks

The rectangular test reproduced all three one-row, uniform planform values in [DeYoung, NASA SP-405, Table 6](https://ntrs.nasa.gov/api/citations/19760021094/downloads/19760021094.pdf#page=25). For an aspect ratio of four and one, two or three panels per semispan, the computed lift slopes rounded to 4.4904, 4.1267 and 3.9629 rad⁻¹. These are comparisons at the specified discretization. The finer reference in the same table uses a different panel distribution.

At 60 strips per semispan and six chordwise panels the nominal change was 0.241 rad⁻¹. Redistributing panels toward the edges in the chord direction gave 0.232 rad⁻¹. The four finer grids at 80 × 8 and 100 × 10 with both distributions gave 0.234–0.237 rad⁻¹. Changing sides reflected the spanwise load and preserved the longitudinal moment. Every no-penetration residual was below $10^{-8}$ in the unit calculation. Discretization error and the physical validity of the model are separate issues.

## 3. Flight-path comparison

The [preliminary calculation and test schedule](evidence-review.md#horizontal-tail-and-pitch-response) were recorded before the initial 20 fits. The longitudinal model used a transition lasting 0.50 s, an initial slope of −0.40 rad⁻¹, and a balance shift independently adjustable from −1.7° to 0°. Each schedule retained all the variations in thrust, wind and drag permitted by the [earlier study](onset-timing.md). With $a$ the fraction of the transition completed,

$$
C_{m_\alpha}(a)=-0.40+a\Delta,\qquad 0\leq a\leq1.
$$

The first run showed sensitivity to initialization, including a case where a free parameter gave a higher score than the same parameter fixed at its upper limit. A second run used each of the ten first-pass solutions on the same observation schedule as an extra starting point, plus twelve starts from another Sobol set (seed 89). Nine additional fixed values probed the transition. The lower score from the 12.5 ms integrations was retained for each test, then checked independently by adaptive integration. The largest difference between the two evaluations was 0.127 score units. All 38 sets of final parameters are [available](../public/data/tail-profile.json).

**Table 3. Selected results through 17:48:33 UTC.** The second schedule moves the velocity observations 0.21 s earlier. Scores are scaled discrepancies. Smaller values indicate closer agreement within a column.

| Reduction (rad⁻¹) | Resulting slope (rad⁻¹) | Position-aligned | Earlier velocities |
| ---: | ---: | ---: | ---: |
| 0.00 | −0.40 | 53.77 | 69.30 |
| 0.18 | −0.22 | 30.13 | 35.67 |
| 0.24 | −0.16 | 25.59 | 30.87 |
| 0.32 | −0.08 | 16.89 | 21.71 |
| 0.36 | −0.04 | 11.40 | 15.37 |
| 0.38 | −0.02 | 8.75 | 11.71 |
| 0.39 | −0.01 | 6.95 | 9.46 |
| 0.40 | 0.00 | 5.78 | 8.23 |
| 0.42 | +0.02 | 5.06 | 6.97 |
| 0.44 | +0.04 | 5.03 | 6.99 |
| 0.46 | +0.06 | 5.17 | 7.13 |

Both fits with the reduction allowed to vary from zero to 0.32 rad⁻¹ reached 0.32. The initial derivative and the forces allowed to vary are important. Scores do not represent probabilities. The observed motion alone does not distinguish a large stability change from alternative changes in moment. A **smaller initial restoring slope** would require a smaller loss to reach neutral stability. A value as small in magnitude as −0.24 rad⁻¹ would reach approximately neutral in the nominal calculation. No flight test establishing such a value was located.

## Reproduction

The geometry calculation uses NumPy. The motion fits use the same [granular velocity data and prerequisites](onset-timing.md) as the earlier work. Run from the repository root.

~~~sh
python scripts/tail_plan.py
python scripts/tail_response.py
python scripts/tail_profile.py
python scripts/tail_plan.py --check
python scripts/tail_response.py --check
python scripts/tail_profile.py --check
node --test tests/tail-plan.test.js
~~~
