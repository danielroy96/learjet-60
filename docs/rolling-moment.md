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

## 3. Conditional roll response

[Interactive roll comparison](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=roll&utc=1) · [Matched pitch fits](partial-loss.md#4-effect-of-the-assumed-loss)

**The modeled unopposed right turn exceeded the small change in ground track in all 132 central comparisons.** This finding is conditional on the initial turn having ended, zero initial roll rate, a quiet lateral atmosphere, no opposing moment and the stated stability assumptions. The unknown path that the aircraft would have flown without the hypothesized loss cannot be recovered. An opposing moment, pre-existing turn, sideslip or change in lateral wind could alter the result. This calculation does not measure the magnitude or source of a compensating input.

### Calculation

The longitudinal fits were held fixed. The equations below propagate a perturbation, beginning with zero incremental roll rate, bank and direction. Use $a(t)$ for the 0.5 s loss fraction, $b$ for the wing span, $p$ for body roll rate, $q$ for body pitch rate and $V$ for true airspeed. For the initial aircraft and tail lift coefficients $C_{L,0}$ and $C_{L,t,0}$, the loss of aerodynamic rolling moment and the change of mass reference give

$$
\begin{aligned}
M_{\rm air} &= a q_\infty S b
\left[d_1C_{L,0}+d_2 C_{L,t,0}+\Delta C_{\ell_\alpha}\alpha
  +\Delta C_{\ell_{\hat q}}\frac{q\bar c}{2V}\right],\\
M_{\rm ref} &=\Delta y_{\rm CG}\,N,\\
I_x &= M k_x^2 - \frac{M m(t)}{M-m(t)}(y^2+h^2).
\end{aligned}
$$

Here $d_1$ and $d_2$ are the first two strip moments transformed to the initial load coefficients, $\alpha$ is incidence relative to the initial reference, and the other increments are changes from the intact panel model. The quasi-steady coefficients were held fixed for reference chords from 2.020 to 2.050 m. The upward normal force in body axes was $N=L\cos\alpha+D\sin\alpha$. With negligible side force, the rightward center-of-gravity shift moved the application point of the upward force to the left relative to the new center. This contributed a positive rolling moment in the comparisons. The masses, arms and coordinate conventions are given in the [mass calculation](partial-loss.md#2-mass-and-balance).

Let $r$ be the fraction of the unbalanced moment remaining, $f$ a multiplier for roll damping, and $C_{\ell_{\hat p}}$ the interpolated damping derivative, negative in these models. The estimates use a reduced form of the [roll-axis equation](https://ntrs.nasa.gov/api/citations/20180002374/downloads/20180002374.pdf#page=5). The uncoupled small-angle equations are

$$
\begin{aligned}
 I_x\dot p &= r (M_{\rm air}+M_{\rm ref})
       + f q_\infty S b^2 C_{\ell_{\hat p}} \frac{p}{2V},\\
 \dot\phi &=p,\qquad
 \dot{\delta\chi}=\frac{L+T\sin\alpha}{(M-m(t))V_g}\,\phi ,\\
 \dot x&=V_g,\qquad \dot y=V_g\,\delta\chi .
\end{aligned}
$$

$T$ is the fitted axial thrust. $V_g$ is horizontal groundspeed. The last line describes local along-track and transverse displacements, separate from the mass coordinates above. Baseline $r=f=1$, $k_x=2.1$ m. In one sensitivity test $r$ was reduced to 0.5, 0.25, 0.1 or zero for the entire response. A separate test superimposed a constant −5, −2, +2 or +5° bank on the unopposed calculation. Those values are scenarios, not estimates of control effectiveness or attitude.

An additional kinematic check imposed zero sideslip and followed the inclined air path. It retained the sine of bank, used the along-track air velocity to resolve the horizontal force and allowed the air and ground directions to differ. The angular transformation was evaluated as

$$
\dot\mu =
\frac{p+\sin\alpha(-\dot\gamma\sin\mu+\dot\chi_a\cos\gamma\cos\mu)}{\cos\alpha}
+\dot\chi_a\sin\gamma .
$$

Here $\mu$ denotes bank about the air path, $\gamma$ its inclination and $\chi_a$ its air-relative azimuth. The velocity normal to the nominal vertical plane is $v_y$ and the horizontal along-track component of airspeed is $V_{a,x}$. To first order, $\chi_a=v_y/V_{a,x}$. The calculation propagated $\dot v_y=\dot V_g\,\chi_a+(L+T\sin\alpha)\sin\mu/(M-m(t))$ and read the ground direction increment as $v_y/V_g$. This is a geometric correction. Both calculations omit yaw dynamics and the roll moments generated by such motion.

### Results

**Table 2. Selected aligned cases with the initial tail lift coefficient restricted to −0.10 through −0.02.** The reference change is the contribution to the turn from the lateral shift alone, evaluated along the same fitted motion with the same reduced inertia. The last column gives the extra transverse allowance on either side required to intersect all 37 ADS-B Exchange [position cells](direction-check.md#2-positions) after allowing a translation and small change of overall bearing. Values in the table are independent calculations rounded for display.

| Effect lost | Mass lost, kg | Initial slope, rad⁻¹ | Air load, ° | Reference, ° | Total turn, ° | Bank at 17:48:32.98, ° | Extra width, m |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Span | 0 | −0.220 | 1.77 | 0.00 | 1.77 | 12.65 | 7.48 |
| Span | 8.142 | −0.220 | 1.58 | 0.41 | 1.99 | 13.64 | 8.75 |
| Area | 8.142 | −0.220 | 1.41 | 0.42 | 1.83 | 12.64 | 7.83 |
| Whole | 8.142 | −0.220 | 0.96 | 0.38 | 1.34 | 11.44 | 5.10 |
| Span | 8.142 | −0.132 | 1.33 | 0.61 | 1.94 | 14.11 | 8.42 |
| Area | 8.142 | −0.156 | 1.17 | 0.54 | 1.70 | 12.56 | 7.14 |

The time-weighted turn estimates use the same 3 s averages as Table 1. The central settings produced changes of 0.78–2.99° right. The separate orientation calculation reduced these by 0.01–0.10°. The mean unbalanced moment from the fitted onset through 17:48:33 was 259–583 N·m right before damping. This last quantity requires no assumption about roll inertia or the opposing moment. It depends on the assumed cut geometry and calculated air loads.

Testing $k_x=1.7$, 2.1 and 2.6 m with $f=0.5$, 1 and 1.5 gave 0.52–5.77° right, including some poor longitudinal fits. In 309 of the 1,188 settings the bank increment exceeded 20°, where the small-angle estimate warrants particular caution. The central bank settings reached at most 15.24°. The vertical projection of the normal acceleration would lower the estimated height at the comparison endpoint by 0.63–5.79 m at the central settings. That estimate integrates the omitted acceleration twice without changing pitch or speed. No coupled six-degree-of-freedom response is implied.

For the span estimate with 8.142 kg removed and initial slope −0.22 rad⁻¹, a 5° left offset reduced the estimated track change from 1.99 to 0.31° right and the required cell allowance from 8.75 to 0.63 m. A constant 90% opposing moment with zero initial offset gave 0.20° right and 0.11 m extra allowance. With complete opposition the line was straight and needed 0.49 m. There is no basis for assigning these fractions to the pilots or to a particular control.

Across the 132 comparisons, the unopposed model needed 2.31–14.13 m of extra allowance. At 90% opposition all required less than 0.33 m. No extension beyond the calculated time interval was needed. The same data helped select the longitudinal fits, so these checks should not be treated as independent statistical evidence. The reported error category, receiver timing and common position sources remain limitations.

### Numerical checks

Longitudinal motion was evaluated by independent adaptive integration. At a spacing of 0.0125 s, the roll solver used the midpoint moment and exponential decay over each interval, then integrated rate and turn by trapezoidal quadrature. A constant moment and constant damping were checked against the analytic rate, bank and turn. Negating the moment reversed the linear response. The sum of the two moment contributions reproduced the combined result. The zero-moment control reproduced the straight-line cell test.

Halving the time step in 18 cases changed the direction comparison by less than 0.000003°, the midpoint by less than 0.00005 m and final bank by less than 0.00001°. The numerical agreement does not reduce uncertainty in the geometry, inertia and aerodynamic model.

## Reproduction

Use the [existing analysis environment](fragment-method.md#numerical-checks-and-reproduction) and the granular CSV in the [receiver study](evidence-review.md#position-comparison). Run `python3 scripts/roll_track.py --check` and `python3 scripts/roll_plan.py --check` from the repository root.

After regenerating the [pitch fits](partial-loss.md#reproduction), run `python3 scripts/roll_response.py --workers 3` and then `python3 scripts/roll_response.py --check --workers 3`.

[Full lateral results](../public/data/roll-response.json) · [Observed comparison](../public/data/roll-track.json) · [Moment and damping data](../public/data/roll-plan.json)
