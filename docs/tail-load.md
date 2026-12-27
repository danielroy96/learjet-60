# N722BD · Sequence tests for early elevator separation

27 December 2026 · Greenacres, Florida · Independent analysis · Times UTC on the public surveillance clock

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=loss&utc=1) · [Partial separation and mass change](partial-loss.md) · [Protocol and limitations](evidence-review.md#cross-check-of-the-weak-stability-alternative) · [Source record](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6)

## Assessment

**An early loss of the left elevator can reproduce much of the initial descent in a model with unusually weak initial pitch stability, a lightly loaded horizontal tail and changes in other forces.** The example that most closely reproduced the initial motion under the reference load limits placed the loss near 17:48:10. Its subsequent descent was too rapid. A comparison model with continuous trim movement also failed to reproduce the subsequent easing of the descent.

**If the recovered middle and outboard sections began flying separately at the time of the change, their recovery locations favor a later separation.** This is evidence against that particular sequence. The calculations cannot date damage to a surface that continued to carry load, exclude the departure of a larger assembly that subsequently divided, or establish that overspeed caused the fractures.

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) identifies three pieces of left elevator recovered at two locations. It does not give a separation time, the elevator position before departure, the aerodynamic load or the airplane's stability derivatives. The reported recovery of those pieces does not establish loss of the entire elevator at one time. The example below assumes such a loss to test its consequences.

## 1. Response to removal of the elevator

The [previous analysis](tail-plan.md) varied the step in pitching moment independently of the change in stability. This calculation holds mass, inertia and center of gravity fixed. Here one change of geometry determines the changes in lift, pitching moment, lift slope, static stability and a quasi-steady component of pitch damping. The calculation uses the same idealized wing, tail, Mach number of 0.74 and reference chord as the previous analysis. The nominal gap between wing and tail planes was 3.1 m. The moment reference was 15% of the mean aerodynamic chord. These are model assumptions. The full left elevator cut removed 0.789 m².

### Reference loads

Use unit incidence of the entire lifting system, followed by unit additional incidence of the horizontal tail alone. Let $A$ have as columns the intact airplane and tail lift coefficients for these two load cases. The tail coefficient uses the intact tail area. Let $D$ have as columns the changes in airplane lift and pitching moment coefficients when the elevator is removed without changing either incidence. The following relation maps the two intact loads to the changes at the reference condition.

$$
\begin{bmatrix}\Delta C_{L0}\\ \Delta C_{m0}\end{bmatrix}
= DA^{-1}\begin{bmatrix}C_{L0}\\ C_{L,T}\end{bmatrix},\qquad
DA^{-1}\simeq
\begin{bmatrix}
-0.0000985 & -0.0230715\\
+0.0003711 & +0.0862863
\end{bmatrix}.
$$

The initial reference coefficient is $C_{L0}=mg/(\tfrac12\rho V^2 S)$, with $V$ relative to the background air mass. The initial tail coefficient $C_{L,T}$ ranges from −0.10 to −0.02. A negative value signifies a downward force. In the −0.22 rad⁻¹ example, $C_{L0}=0.4414$ and $C_{L,T}=-0.02005$. Removing some downward force increased $C_L$ by 0.00042 and produced a nose-down change in $C_m$ of −0.00157.

### Incremental response

Let $\alpha$ be the angle of attack relative to the initial lift reference, $q$ the pitch rate, and $r(t)$ a linear ramp from zero to one in 0.50 s. In addition to the reference changes the calculation includes changes in the slopes.

$$
\begin{aligned}
\delta C_L &= r(t)\left(\Delta C_{L0}+\Delta C_{L_\alpha}\alpha\right),\\
\delta C_m &= r(t)\left(\Delta C_{m0}+\Delta C_{m_\alpha}\alpha
+\Delta C_{m_q}\frac{q\bar c}{2 V}\right).
\end{aligned}
$$

The nominal increments were −0.06443 rad⁻¹ in lift slope, +0.24098 rad⁻¹ in pitching moment slope and +3.210 in the rate derivative. For the last term the vortex lattice used an incidence of $2(x-x_\mathrm{cg})/\bar c$ at each control point, with $x$ positive aft. The rate term reduces the magnitude of the assumed damping. Unsteady downwash, aeroelastic effects, a moving or deflected surface, asymmetric roll and yaw, the mass of the lost material and changes to the remaining linkage were excluded. The intact damping is an effective derivative that also includes the effect of the rate of change of angle of attack. The steady lattice cannot determine that part.

### Initial stability

The previous search allowed initial pitching moment slopes from −2.6 to −0.40 rad⁻¹. The new calculation deliberately extended the search toward zero. The static margin expressed as a fraction of mean aerodynamic chord is approximately $-C_{m_\alpha}/C_{L_\alpha}$. For −0.22 rad⁻¹ and the assumed lift slopes of 5.0 to 6.5 rad⁻¹, this gives 0.034 to 0.044. This is a sensitivity case. The center of gravity, neutral point and tail load required to establish such a condition on N722BD are unknown. This calculation varies the total initial slope separately from the moment arm used for the increment. It does not solve for a unique trimmed airplane or demonstrate an attainable loading.

## 2. Initial motion

The [onset calculation](onset-timing.md#observations-and-initialization) spans 17:48:00.90–17:48:33. It uses 17 geometric heights and either 75 horizontal speeds and 64 vertical rates, or 76 speeds and 65 rates when the two velocity channels are moved 0.21 s earlier. Both schedules use the same initial state limits. Velocity timing is separate from the [unresolved 9.25 s difference](last-position-time.md) at the end of the flight.

The [dimensionless discrepancy score](onset-timing.md#method) $J$ is a weighted sum of mean squared discrepancies in height, groundspeed and vertical rate. Smaller values denote closer agreement within a schedule. Observations are correlated, fitted models have different numbers of adjustable parameters and the errors include model limitations. Differences in $J$ do not establish probability or causation.

**Table 1. Nominal removal, variable thrust, drag law and two wind components.** The fourth column gives the fitted onset on the aligned schedule. The reported precision allows reproduction of the example. No event was observed at these times.

| Initial slope (rad⁻¹) | Final slope (rad⁻¹) | Tail coefficient, aligned | Onset, 17:48:ss | $J$, aligned | $J$, earlier |
|---:|---:|---:|---:|---:|---:|
| −0.64 | −0.399 | −0.1000 | 12.57 | 201.47 | 235.43 |
| −0.40 | −0.159 | −0.0838 | 14.31 | 27.02 | 32.29 |
| −0.32 | −0.079 | −0.0558 | 13.38 | 17.91 | 22.91 |
| −0.28 | −0.039 | −0.0423 | 12.57 | 11.86 | 15.94 |
| −0.26 | −0.019 | −0.0211 | 12.57 | 7.84 | 10.76 |
| −0.24 | +0.001 | −0.0200 | 09.87 | 6.02 | 8.32 |
| −0.22 | +0.021 | −0.0201 | 09.71 | 5.22 | 7.19 |
| −0.20 | +0.041 | −0.0200 | 10.29 | 6.22 | 8.18 |
| −0.18 | +0.061 | −0.0200 | 13.51 | 39.61 | 41.18 |

The reference example approached several parameter limits, including the smallest downward load allowed, maximum mass and damping magnitude, minimum lift slope and maximum wind changes. The four lowest aligned scores occurred within 0.042 rad⁻¹ of neutral stability. The rapid deterioration at −0.18 rad⁻¹ should be interpreted with caution. The searches are local after initial sampling and need not find a global minimum.

**Sensitivity to the aerodynamic assumptions.** Permitting zero tail load as the upper limit gave $J=5.08$ at −0.22 rad⁻¹, with a fitted tail coefficient of −0.0098. Omitting the change in pitch damping at −0.24 rad⁻¹ gave 6.06. The larger geometry case combined a 15% deeper cut, 3.6 m vertical spacing and a 5% chord reference. It increased the stability increment to +0.310 rad⁻¹. At an initial slope of −0.32 rad⁻¹, $J$ fell to 7.34. In the −0.28 rad⁻¹ larger cut case, the spread among the three search results was 15.54. Apparent rankings of individual fits are uncertain. [All 44 fits and parameters](../public/data/tail-load.json) are retained.

### Dependence on changes in other forces

The [48 refits](../public/data/tail-forces.json) retained the same initial thrust range of 0 to 0.13 times weight. A thrust change was a ramp over 1 to 8 s. Fitted wind components varied along the track and vertically by up to 5 m/s each, superimposed on the reconstructed atmosphere. The drag alternative allowed changes to the induced fraction, Mach number at drag rise and subsequent slope. Cases without those adjustments retained a speed-dependent reference drag law and background weather.

**Table 2. Discrepancy score in the force comparisons, position-aligned velocity times.** The last line is a new optimization of the condition in table 1 using additional starts. The dashboard's first panel gives the table 1 conditions and then the table 2 refits.

| Additional adjustments | −0.40 rad⁻¹ | −0.24 rad⁻¹ | −0.22 rad⁻¹ |
|---|---:|---:|---:|
| None | 104.76 | 59.04 | 48.56 |
| Thrust | 50.05 | 17.36 | 11.36 |
| Wind | 69.46 | 28.67 | 23.16 |
| Drag law | 92.49 | 48.67 | 39.03 |
| Thrust and wind | 27.13 | 6.26 | 5.30 |
| Thrust and drag law | 49.67 | 17.25 | 11.29 |
| Wind and drag law | 58.98 | 18.17 | 16.84 |
| All three | 27.02 | 6.02 | 5.21 |

At −0.22 rad⁻¹, the initial and final thrust fractions were 10.9% and 5.5% in the original example and 12.9% and 7.6% in its refit. The scores differed by less than 0.01. This illustrates the difficulty in estimating absolute thrust from the surveillance data. A fitted thrust change can absorb errors in drag or wind. Engine and control settings were unavailable.

### Wind and thrust limits

The fitted wind changes approached both limits. Also, 7 wind pulses among the 92 fits would have begun before initialization if extended backward. The original calculation applied their partially developed values at the start of integration. To test these assumptions, the repeat calculation required both wind changes and the thrust change to start within the modeled time history. The additional timing test permitted no preceding change in these forces. The reference case with no added wind still used the modeled background wind.

**Table 3. Scores under the revised start limits.** The first two columns of each schedule give the assumed initial pitching moment slopes for elevator loss. Continuous slow trim uses the original range of stable initial slopes. All cases have the same flexibility in drag law. The imposed wind limits apply separately to vertical and along-track components.

| Wind limit | Aligned −0.24 | Aligned −0.22 | Aligned trim | Earlier −0.24 | Earlier −0.22 | Earlier trim |
|---|---:|---:|---:|---:|---:|---:|
| Background only | 17.25 | 11.29 | 6.32 | 21.57 | 14.61 | 8.45 |
| 2.5 m/s | 8.71 | 6.10 | 5.50 | 11.80 | 8.30 | 7.49 |
| 5 m/s | 6.02 | 5.13 | 4.84 | 8.30 | 7.18 | 6.86 |
| 10 m/s | 5.11 | 4.92 | 4.56 | 7.19 | 7.10 | 6.60 |
| 5 m/s, initial thrust ≤11% of weight, no increase | 6.56 | 5.13 | 4.93 | 9.30 | 7.18 | 6.96 |
| 5 m/s, force changes at onset or later | 6.52 | 5.87 | 5.18 | 8.98 | 7.69 | 7.28 |

Removing the additional wind changes degraded the elevator-loss fits more than the trim example. Allowing larger changes narrowed the difference. With additional forces restricted to the onset or later, the fitted −0.22 rad⁻¹ change moved earlier to 17:48:07.94 or 17:48:07.36. Both times fall in the wider 17:48:00–12 sensitivity interval used below. The wind limits are trial conditions. The wind at the airplane was unmeasured.

In the first pass, the lower thrust case reached a closer fit than the broader search at −0.22 rad⁻¹. Each of the six solutions for a given model and schedule then supplied an additional initial point for all six searches. The maximum change in $J$ was 0.078. Both the original and repeated scores are in the [36 wind comparisons](../public/data/tail-wind.json). The second pass used the fixed-step criterion for selection and the independent adaptive integrator for reporting.

## 3. Continuation to 17:48:43

The [continuation calculation](../public/data/tail-continue.json) froze the parameters of the original fits at 17:48:33. All scheduled changes continued according to their original laws. There was no additional control change, stabilizer reversal or fracture. The calculation compared predictions with the next 12 rows of the [archive](../public/data/a9ab17.json), using geometric height, groundspeed and geometric vertical rate at the archive row times in both cases. Changing the velocity schedule affects the earlier fit only. The comparison is sensitive to the assumed environment and neglects lateral coupling.

**Table 4. Comparison at 17:48:42.96, aligned fit and bank inferred from the subsequent trajectory.** Positive vertical velocity is upward. Differences are calculated minus observed.

| Model | Vertical velocity (m/s) | Height difference (m) | Groundspeed difference (m/s) |
|---|---:|---:|---:|
| Archive | −104.36 | 0 | 0 |
| Linked loss, −0.40 | −116.05 | +67 | −2.3 |
| Linked loss, −0.24 | −151.70 | −138 | −13.8 |
| Linked loss, −0.22 | −171.66 | −231 | −21.7 |
| Linked loss, −0.20 | −191.02 | −322 | −37.6 |
| Continuous trim | −147.79 | −145 | −7.8 |
| Three changes of moment | −140.29 | −108 | −8.8 |
| Abrupt change, unrestricted stability | −193.12 | −320 | −34.1 |

The reported geometric rate stabilized near −106 m/s beginning at about 17:48:39. The examples continued to steepen. The initial −0.40 rad⁻¹ case was closer in vertical rate at the last point, but had missed the initial descent and was still too high. With wings held level, the −0.22 rad⁻¹ and gradual trim examples ended 231 and 137 m below the observed height. All 28 continuations predicted a greater downward speed than reported at the last point.

These later data were studied previously. The bank estimate comes from the [observed change of velocity](lift-history.md). It enters the vertical lift component after the cutoff only. Both bank treatments also use the atmospheric reconstruction. This is a test of extrapolation. Further control action, additional damage, different air motion, compressibility or deficiencies in the simplified model could affect the result. A specific intervention cannot be inferred from the discrepancy.

## 4. Agreement with the two recovery locations

The 17:48:08–12 interval was selected **after examining the onset fits**. In the nominal cases with initial slopes from −0.24 to −0.20 rad⁻¹ the fitted event began between 17:48:09.67 and 17:48:10.30. The [protocol](evidence-review.md#cross-check-of-the-weak-stability-alternative) specifies wider intervals and later lower limits as sensitivity tests. The time windows do not describe measurement error.

Use [the two elevator locations alone](elevator-sites.md#evidence-and-method), retaining the shared atmospheric and map errors. Each group is in separate flight from the time of its release. For a given draw, let $L_i(t)$ be the location likelihood for group $i$ in the fall and sustained-glide mixture. For a window $W$ and normalized time weights $w_t$, the two means are

$$
\begin{aligned}
M_\mathrm{common}(W)&=E\left[\sum_{t\in W} w_t L_1(t)L_5(t)\right],\\
M_\mathrm{separate}(W)&=E\left[\left(\sum_{t\in W} w_t L_1(t)\right)
\left(\sum_{t\in W} w_t L_5(t)\right)\right].
\end{aligned}
$$

The first specifies one departure instant for both groups. The second permits two independent departure times in the same interval. In either case $K=\ln[M(W_\mathrm{later})/M(W_\mathrm{early})]$. The mean removes the advantage of a longer allowed interval. The expectation covers the common draws before taking the ratio. A positive value favors the later interval. This measure is distinct from $J$. No combined score or probability of causation was computed.

**Table 5. Location comparison for release at 17:48:08–12 versus 17:48:12–17:49:32.75.** Figure 4 locations, original velocities. Glide shares give the assumed fraction of sustained glide for the middle and outboard groups.

| Sustained glide | Timing | Broad distribution | Section estimates |
|---|---|---:|---:|
| 50% / 50% | Common | 6.63 | 6.95 |
| 50% / 50% | Separate | 6.35 | 6.25 |
| 10% / 5% | Common | 9.77 | 10.68 |
| 10% / 5% | Separate | 9.66 | 9.84 |
| 100% / 100% | Common | 5.25 | 5.26 |
| 100% / 100% | Separate | 4.86 | 4.72 |

The [full comparison](../public/data/tail-sites.json) uses three location interpretations, two launch velocity treatments, two mass and drag distributions, three glide mixtures, two timing models and five interval pairs. Four separately scrambled Sobol sets of 1,024 draws were averaged in each setting. The minimum $K$ in each interval pair was 4.68 for the primary comparison, 5.11 with early release from 17:48:00 to 17:48:12, 4.99 with the dividing time at 17:48:14.95 and start at 17:48:00, 5.06 with later release beginning at the Mayday call and 5.31 with later release beginning at the overspeed call. All 360 comparisons share assumptions and data. They are correlated sensitivity tests.

The [single early group comparison](elevator-sites.md#which-early-sequence-comes-closest) permits one group to leave at a different stage. A [larger detached assembly followed by a later split](elevator-split.md) has a different flight history. The two-site result cannot exclude that possibility. Actual masses, aerodynamic behavior and surveyed positions could change the comparison.

## 5. Numerical checks and reproduction

The optimizer used three scrambled initial samples, additional starts from comparable fits and 12.5 ms fixed steps. Scores were recomputed with an independent implementation of the differential equations using DOP853 and a maximum step of 25 ms. For the 44 loading fits and 48 force refits the maximum absolute difference in $J$ between solvers was 0.42. The independently integrated scores are shown. Halving the maximum DOP853 step in the 28 continuation cases changed predicted heights by at most 0.000031 m. The largest difference from the fixed-step calculation decreased from 4.00 to 1.00 m when its step was reduced from 12.5 to 3.125 ms. Agreement of integrators does not validate the aerodynamic assumptions.

Use the [onset inputs](onset-timing.md), [planform calculations](tail-plan.md) and [two-site workspaces](elevator-sites.md) from the repository root. The verification commands recompute the saved solutions. The location check compares the time integration with a direct double sum and rebuilds the reported ratios from the four saved blocks.

~~~sh
python scripts/tail_load.py
python scripts/tail_forces.py
python scripts/tail_wind.py
python scripts/tail_continue.py
python scripts/tail_sites.py
for study in tail_load tail_forces tail_wind tail_continue tail_sites
do
  python "scripts/$study.py" --check
done
node --test tests/tail-load.test.js
~~~
