# Sensitivity of the illustrated aircraft attitude to the flight path estimate

N722BD · November 1, 2026 · Times in UTC on the [archive clock](time-check.md)

## Findings

The local fit reduced the sensitivity of the displayed bank angle to individual [ADS-B reports](../public/data/a9ab17.json). Removing one position report at a time changed the estimated bank by 0.68° root mean square (RMS), compared with 1.62° using finite differences. The corresponding maximum changes were 2.41° and 6.44°. Both calculations assume the same [relationship between acceleration and aircraft orientation](orientation.md).

The [NTSB preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) describes a crew report of 60° of bank at 17:49:03. The displayed estimate at that time was about 82° right. At the five whole seconds from 17:49:01 through 17:49:05, the estimates ranged from 79.2° to 83.2°. The comparison does not resolve the difference with the crew report. The clocks were left unchanged.

A [separate calculation with five velocity reports](bank-check.md) examined whether the force direction could have stayed at 60° right near the call. It required a large temporary decrease in airspeed between reports. The calculation cannot exclude a brief 60° bank.

At the [modeled release times](hypotheses.md) of two left elevator sections, the estimates were on opposite sides of 90° depending on the calculation.

| Time | Reference event | Finite differences | Displayed bank |
|---|---|---:|---:|
| 17:49:03 | Crew report | 83.0° | 82.3° |
| 17:49:08.50 | Middle section, baseline model | 91.0° | 85.2° |
| 17:49:10.25 | Outboard section, baseline model | 91.1° | 89.5° |

These differences illustrate the uncertainty of inferring attitude from the motion of the aircraft. Neither calculation establishes inversion, a load on the elevator, a control input, or the time of structural failure. The data provide no continuous record of aircraft roll. A smoother estimate may suppress actual changes in attitude.

## Method

The reference calculation uses [centered differences](orientation.md#calculation). It computes acceleration from ground velocity 4 s before and after the selected time. Each vertical velocity already uses geometric height 4 s before and after its own time. The corresponding time offsets for horizontal velocity and geometric height therefore extend to 4 and 8 s, respectively. Interpolation between reports can involve a point beyond an endpoint.

The alternative uses [locally weighted quadratic regression](https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd144.htm) with the same nominal time limits. Unlike a fixed number of nearest neighbors, a fixed radius in seconds limits how far the estimate can draw on earlier and later motion. At time $t$, use the original report times $t_i$ and define

$$
u_i=\frac{t_i-t}{R},\qquad
w_i=\left[\max(0,1-|u_i|^3)\right]^3.
$$

Use $R=4\ \mathrm{s}$ for the east and north velocity components in m/s, resolved from groundspeed and true track before fitting. Use $R=8\ \mathrm{s}$ for geometric height in meters. For each quantity $y$, estimate the coefficients by minimizing

$$
\sum_i w_i\left(y_i-b_0-b_1u_i-b_2u_i^2\right)^2.
$$

At the center, the fitted value and the first and second time derivatives are $b_0$, $b_1/R$, and $2b_2/R^2$. The horizontal velocity fits provide the two velocity components and their first derivatives. The height fit provides vertical velocity and acceleration. The fitted height itself is discarded.

### Limits on use

Use a contiguous sequence of reports with finite groundspeed, track and geometric height. A gap greater than 3 s or a reported navigation integrity category of zero ends a sequence. This is a conservative choice for the display. The integrity category describes horizontal position. It cannot diagnose a [height source change](height-mode.md).

Weight the local fit by the coverage of each interval. Let $L$ be the smaller of the available time spans before and after the selected time, in seconds. Compute the local reporting density $D_R$ in fixes per second by dividing the weight sum by the integral of the weight function. Define $S(x)=z^2(3-2z)$, where $z=\min(1,\max(0,x))$.

$$
D_R=\frac{\sum_i w_i}{81R/70}, \qquad
\lambda = S\left(\frac{L-6}{2}\right)
          S\left(\frac{D_4-1}{0.5}\right)
          S\left(\frac{D_8-1}{0.5}\right).
$$

Multiply the fitted velocity and acceleration vectors by $\lambda$ and the corresponding finite differences by $1-\lambda$, then add each pair. This keeps the finite differences when either density is 1 fix/s or less or coverage is 6 s or less on either side. Full weight requires at least 1.5 fixes/s in each calculation and at least 8 s of coverage on both sides. These thresholds control the visual transition. They have no significance as measurement uncertainties or flight events. Multiple fixes can contain the same velocity report.

On a 0.1 s grid, the fit first contributed at 17:48:34.6. It had full weight from 17:48:44.2 through 17:49:17.1. The finite differences again had full weight at 17:49:19.2. A singular fit also retains the reference calculation. If the projected force per unit mass in either the reference or the resulting estimate is 1 m/s² or less, the display uses the level-wing reference.

The [wind and force projection](orientation.md#calculation) applies after combining the vectors. The fit never supplies an aircraft position or an initial condition for the [fragment trajectories](fragment-method.md). The attitude changes the appearance of an attachment point on the rendered aircraft. The departure velocities used in the trajectory calculation remain those derived with the original five-second height difference.

## Verification

For each of the 89 archived fixes from 17:48:22 through 17:49:18, omit the entire fix and recompute the orientation at its original time. Compare each estimate with its own result before omission. For the velocity check, compare the estimated velocity after omission with the velocity fields of the withheld fix. Use only the 60 fixes through 17:49:03 for the vertical comparison to avoid [rate saturation](height-mode.md#checking-the-speed-of-descent).

| Statistic | Finite differences | Displayed estimate |
|---|---:|---:|
| RMS change in bank after omission | 1.62° | 0.68° |
| Maximum absolute change in bank after omission | 6.44° | 2.41° |
| RMS horizontal velocity vector difference from withheld reports | 1.91 m/s | 1.86 m/s |
| RMS vertical velocity difference from withheld geometric rates | 3.64 m/s | 3.17 m/s |

The estimates and the withheld fields can share information. Reported fields can also have different ages. The horizontal comparison is sensitive to the fit radius. An exploratory fit that used 8 s on either side for both height and horizontal velocity increased the horizontal RMS difference to 1.96 m/s. The displayed fit retains the shorter horizontal interval used for the reference calculation. These comparisons use the same data examined during method selection and cannot validate aircraft attitude independently.

For the same interval, sample the displayed bank $\phi$ on a uniform grid. Calculate the RMS of the second differences divided by the square of the time step.

$$
A_\phi=\sqrt{\frac{1}{N-2}\sum_{i=2}^{N-1}
\left(\frac{\phi_{i+1}-2\phi_i+\phi_{i-1}}{\Delta t^2}\right)^2}.
$$

| Time step | Finite differences | Displayed estimate |
|---|---:|---:|
| 0.20 s | 23.73°/s² | 4.57°/s² |
| 0.10 s | 32.01°/s² | 5.90°/s² |
| 0.05 s | 45.60°/s² | 7.66°/s² |

This statistic describes rapid changes in the illustration. It does not measure the aircraft's angular acceleration. On the 0.10 s grid, the average signed change between methods was +0.31° and the largest absolute change was 7.83° at 17:49:11.4. During the [initial 21.05 s of descent](load-check.md), from 17:48:14.95 to 17:48:36, the maximum change on the 0.05 s grid was 0.031° of bank and 0.0081 m/s² in projected specific force magnitude. The separate analysis of that interval uses its original observations and calculations throughout.

## Reproduction

Run the [read-only comparison](../scripts/pose_check.mjs) and the [verification tests](../tests/poseFit.test.js) from the repository root.

~~~sh
node scripts/pose_check.mjs
node --test tests/poseFit.test.js tests/pose.test.js tests/separation.test.js
~~~

The tests include a known quadratic motion with uneven sample spacing, a track crossing true north, missing observations, low force, the integrity change, unchanged release velocities and alignment of the aircraft and fragment at separation. See [local fits](../src/pose.js) and [projection into the aircraft model](../src/performance.js).
