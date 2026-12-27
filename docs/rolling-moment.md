# Early ground track and a possible rolling moment

**Independent analysis · N722BD · December 27, 2026 · Times UTC on November 1**

[Inspect the track](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=track&utc=1) · [Study protocol](evidence-review.md#lateral-motion-check) · [Extent of separation](partial-loss.md) · [Later bank report](bank-check.md)

## 1. Observed motion

Over the first 18.03 s after the highest geometric position in the open trace, the airplane traveled approximately 4.2 km. Two public feeds indicated a change of about **0.21° to the right** between the mean directions in the first and last 3 s, after adjustment for the changing direction of north. The small change in track cannot measure roll attitude, control movement or structural condition. These feeds may share the same aircraft transmissions.

### Direction

The endpoints were 17:48:14.95 and 17:48:32.98 on the [adsb.lol archive](../public/data/a9ab17.json) clock. We used the [Flightradar24 granular feed](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) with the existing receiver adjustment of +0.098696 s. Where needed, positions at the endpoints were interpolated between successive reports. For each interval the velocity direction was integrated with linear interpolation and trapezoidal quadrature, so clusters of messages at short intervals received no extra weight.

Let $\chi(t)$ denote true ground track and $\gamma(t)$ the change in forward azimuth along the WGS 84 geodesic from the first position to the current position. Define $\chi_\mathrm{loc}(t)=\chi(t)-\gamma(t)$. For $w=3$ s, use

$$
\Delta\bar\chi_\mathrm{loc} =
\frac{1}{w}\left(\int_{t_1-w}^{t_1}\chi_\mathrm{loc}\,dt-
\int_{t_0}^{t_0+w}\chi_\mathrm{loc}\,dt\right).
$$

**Table 1. Time-weighted ground track in degrees.** The alternate timing advances velocity relative to position using the [previous timing comparison](velocity-timing.md). The two advances differ by feed. Values are printed to three decimals to show small differences among calculations. This precision exceeds the resolution of the individual track reports.

| Source | Advance, s | First mean, true | Last mean, true | Change, true | Change, local |
| --- | ---: | ---: | ---: | ---: | ---: |
| adsb.lol | 0 | 99.256 | 99.486 | 0.229 | 0.214 |
| adsb.lol | 0.56 | 99.273 | 99.514 | 0.242 | 0.226 |
| Flightradar24 | 0 | 99.300 | 99.523 | 0.223 | 0.208 |
| Flightradar24 | 0.21 | 99.300 | 99.530 | 0.230 | 0.215 |

### Cross-track check

Using a local azimuthal equidistant projection at the first point, let $x$ increase along the line to the last point and $y$ increase to its right. For a second estimate integrate the horizontal velocities in the same axes. In each case remove the line through that path's own endpoints. At fractional distance $s=(x-x_0)/(x_1-x_0)$ the remaining transverse displacement is

$$
y_\perp(s)=y(s)-(1-s)y_0-sy_1 .
$$

The geometric midpoint from the archived positions was 0.55 m left of the line. Integrating its velocity gave 2.97 m left. The other feed gave 1.36 and 3.17 m left, respectively. A path curving to the right generally lies to the left of its straight chord. The difference between the endpoint distances of 4,219 and 4,237 m illustrates the effect of report timing on an interval defined by the clock.

We repeated the comparison using four nearby starts between 17:48:13.34 and 17:48:16.99 and three nearby ends between 17:48:30.50 and 17:48:32.98. At the aligned times the local direction changes ranged from 0.162 to 0.288° right for the archive and 0.174 to 0.259° right for Flightradar24. Midpoint offsets from positions ranged from 4.54 m left to 0.87 m right and 6.06 m left to 0.17 m right, respectively. Thus the sign of a meter-scale departure inferred from positions depends on the selected endpoints. A separate check in a local Cartesian tangent frame agreed within 0.1 mm for the three fractional offsets. Projection choice was negligible in this comparison.

[A check using the position grids](direction-check.md) found that a straight line could pass through all the open archive position cells in this interval. A straight line needed an additional 0.49 m of transverse allowance for the denser ADS-B Exchange series. This small difference is sensitive to position error. The separate direction change near 17:48:10, before the interval above, appears in the velocity data. The positions alone did not require it.

## 2. Rolling moment from an asymmetric change

Use the wing and tail panels from the [longitudinal study](tail-plan.md) with a fourth boundary condition for steady roll. Following [Margason and Lamar, NASA TN D-6142, equation 17](https://ntrs.nasa.gov/citations/19710007949), impose the incremental incidence corresponding to downward motion on the right. For positive spanwise coordinate $y$ to the right, positive upward strip lift $\Delta L$, and positive roll to the right,

$$
\hat p=\frac{pb}{2V},\qquad
\Delta\alpha(y)=\frac{2y}{b}\hat p,\qquad
C_\ell=-\frac{\sum_j y_j\,\Delta L_j}{q_\infty S b}.
$$

Here $p$ is roll rate, $V$ airspeed and $q_\infty$ dynamic pressure. The projected model span $b=12.125$ m is the span of the [digitized lifting surface](tail-plan.md#1-geometry-and-reference-values), with no vertical winglets. The moment uses the same wing reference area of 24.57 m² as the longitudinal calculation. The model omits the fuselage and vertical tail and cannot determine the effects of yaw, dihedral or sweep in sideslip.

For each cut, summing the strip moments from unit incidence, additional tail incidence and unit nondimensional pitch rate supplies the incremental rolling moment. The [linked-load transformation](tail-load.md#reference-loads) converts the first two from reference incidences to the initial airplane and local tail lift coefficients. At fixed reference point, the unbalanced roll from losing a section depends on the original load and subsequent change in angle of attack. Removing left downforce tends to roll the aircraft right. Removing left upward force has the opposite effect. A change of reference point adds [a separate moment](partial-loss.md#2-mass-and-balance).

### Checks on the model

The symmetric airplane gave zero rolling moment from the three symmetric incidence and pitch inputs. Moving the cut to the opposite side reversed all three rolling moment increments, preserved the pitch derivative and preserved roll damping. For the intact Mach 0.74 case, the computed derivative with respect to $\hat p$ was −0.487. With a complete left elevator removed it was −0.487 at the precision shown. Damping in this calculation comes mainly from the wing.

For an independent high aspect ratio check, consider an elliptical wing with unswept quarter chord. In classical lifting-line theory with section lift slope $2\pi$ rad⁻¹, the first sine term sets the incidence response. The antisymmetric incidence $\hat p\cos\theta$ excites the second term with amplitude $\hat p/(A+4)$, where $A$ is aspect ratio. The reference slopes are

$$
C_{L_\alpha}=\frac{2\pi A}{A+2},\qquad
C_{\ell_{\hat p}}=-\frac{\pi A}{4(A+4)}.
$$

| Aspect ratio | Panel roll derivative | Lifting-line reference |
| ---: | ---: | ---: |
| 6 | −0.410 | −0.471 |
| 12 | −0.555 | −0.589 |
| 24 | −0.659 | −0.673 |
| 48 | −0.720 | −0.725 |

The lower aspect ratio discrepancy of 13% is material. Convergence toward the slender-chord limit checks conventions and scaling. It provides no validation for the damaged airplane at high Mach number.

[Berger et al., tables 4, 7 and 8](https://www.sjsu.edu/researchfoundation/docs/AIAA_2017_Berger.pdf#page=18) report two loadings of a modified Learjet 25D at 250 kt and 15,000 ft. The calculated roll radii of gyration from those data are 1.73 and 2.35 m. The respective uncoupled time constants from the reported roll-rate derivatives would be 0.44 and 0.97 s. That airplane had tip tanks and a different wing. Its inertias cannot establish the Learjet 60 values. The [1995 Learjet 60 pilot report](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf) describes the roll response qualitatively during a demonstration at much lower altitude.

## Reproduction

Use the [existing analysis environment](fragment-method.md#numerical-checks-and-reproduction) and the granular CSV in the [receiver study](evidence-review.md#position-comparison). Run `python3 scripts/roll_track.py --check` and `python3 scripts/roll_plan.py --check` from the repository root.

[Observed comparison](../public/data/roll-track.json) · [Moment and damping data](../public/data/roll-plan.json)
