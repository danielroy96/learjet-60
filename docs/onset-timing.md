# Timing and numerical checks on the start of the descent

N722BD · December 26, 2026 · Independent engineering study · Times UTC

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=onset&utc=1) · [Protocol and follow-up checks](research-review.md) · [Earlier pitch study](slow-change.md)

## Assessment

**A single abrupt change in pitching moment with the original static stability retained reproduced the motion poorly.** An initially gradual change and a sudden transition to slight static instability could both reproduce the descent when other forces varied. The best examples of abrupt loss reversed the sign of the pitching moment slope. A [subsequent comparison](tail-plan.md#3-flight-path-comparison) showed that cases with very weak restoring stability or neutral stability also reproduced much of the motion. There is no measurement of this slope, the actual trim position or the elevator load on N722BD.

This test addresses the change in aircraft motion. The [recovery locations](elevator-order.md) address when material may have detached. A loss of effectiveness, fracture initiation and physical separation can occur at different times. The comparisons do not establish which occurred first.

## Observations and initialization

The original 23 s fit started at 17:48:10. The [archive](../public/data/a9ab17.json) has no position between 17:48:00.90 and 17:48:13.34. A smoother used observations on both sides to estimate the initial state. Five of the 27 selected reference fits allowed the disturbance to begin before integration started. That calculation imposed the partial change at the start without integrating the preceding response.

The revised calculation starts at **17:48:00.90**, before the earliest permitted disturbance at 17:48:06. The recorded reference state was 435.3 kt groundspeed, 37,025 ft geometric height and +1,344 ft/min. The fit retained the original adjustment limits of ±3 m/s, ±15 m and ±3 m/s, respectively. The assumed initial pitch rate was zero. The initial flight path angle was used as the pitch reference. The initial lift coefficient was set from weight, speed and density. The initial aerodynamic state was not measured.

The [granular Flightradar24 file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) supplied velocity observations during the position gap. The analysis retained the [position-based clock alignment](velocity-timing.md) and the 17 archive heights from 17:48:13.34 to 17:48:32.98. The [vertical rate comparison](vertical-timing.md) supports the geometric interpretation for 54 of the 64 rates used in the extended period. Ten had no unique match. No position was invented in the gap.

The three principal comparisons ended at 17:48:33. Neither the timing of a radio transmission nor any model release time was used to tune a response.

| Inputs | Start | Height / speed / rate observations | Velocity times |
| --- | --- | --- | --- |
| Archive rows | 17:48:10 | 17 / 17 / 17 | Position row |
| Through the gap | 17:48:00.90 | 17 / 75 / 64 | Individual reports, position-aligned |
| Earlier velocities | 17:48:00.90 | 17 / 76 / 65 | Both channels advanced by 0.21 s |

The last comparison tested sensitivity. A constant delay for both channels was not established. The earlier times also change which messages are inside the interval.

## Method

The [force and moment model](slow-change.md#method-and-limits) retains the previous physical parameter limits. Each proposed mechanism was fitted alone, with a change of thrust, then with thrust, a variable drag law and horizontal and vertical gusts up to 5 m/s. Wind variations alter the velocity of the airplane relative to the air. The speed fitted to surveillance was groundspeed.

For height, horizontal speed and signed vertical rate, respectively, the dimensionless residual score is

$$
J=\sum_{k=1}^{3}\frac{17}{n_k}\sum_{j=1}^{n_k}
\left[\frac{\hat y_k(t_{kj})-y_{kj}}{\sigma_k}\right]^2,\qquad
(\sigma_h,\sigma_V,\sigma_w)=(12\,\mathrm m,1\,\mathrm{m/s},2.5\,\mathrm{m/s}).
$$

The weights retain the same total contribution per channel for the same mean squared standardized error. The scales are working assumptions. Reports can be correlated, model dimensions differ, and the search has finite bounds. **The scores are neither event probabilities nor statistical significance levels.** The earlier 9.1 screening value was not applied to the new sampling schedules. Compare rows within each column. A flexible model may achieve a lower score simply by having more adjustable parameters.

## Results

**Table 1. Adaptive evaluation of the 12.5 ms fits with all additional forces permitted.**

| Response | Archive rows | Through the gap | Earlier velocities |
| --- | ---: | ---: | ---: |
| Gradual trim movement | 5.39 | 4.89 | 6.92 |
| One step with stability retained | 41.29 | 39.45 | 46.60 |
| Loss of neutral left elevator with stability retained | 591.53 | 401.40 | 454.00 |
| Two adjustable steps | 10.15 | 9.34 | 11.42 |
| Three adjustable steps | 3.76 | 4.18 | 6.32 |
| Abrupt stability change | 5.38 | 5.06 | 7.03 |
| Elevator loss, initial slope −0.40 per radian | 5.69 | 5.11 | 7.04 |
| Elevator loss, initial slope −0.64 per radian | 27.61 | 28.60 | 34.07 |
| Transport comparison, initial slope −0.40 per radian | 27.05 | 29.31 | 33.79 |

With the through-gap observations, gradual trim alone scored 37.91. Adding thrust variation reduced the score to 6.45. The corresponding scores for abrupt stability loss were 31.98 and 6.34. A change in thrust used to fit the data does not establish actual engine operation or a crew action.

For the through-gap abrupt stability fit, the pitching moment derivative $C_{m_\alpha}$ changed from −0.521 to +0.043 per radian. A negative slope gives a restoring static moment under the assumed sign convention. The final slope was slightly destabilizing. For the two other schedules the final slopes were +0.033 and +0.026 per radian. The response also depends on inertia and pitch damping.

When the assumed reduction in stability was limited to 0.46 per radian by the [tail area calculation](tail-damage.md), the starting slope of −0.40 permitted the reversal. Starting at −0.64 left at least 0.18 per radian of restoring slope. A 0.23 per radian limit based on a transport wind tunnel comparison also left the aircraft stable. Neither limit is a measured Learjet 60 derivative. The three-step calculation allowed arbitrary magnitudes within broad bounds. Its fit does not establish three failures.

## Verification

- The first 135 fits varied the sampling and timing of the velocities while retaining the original start. All 27 unshifted controls matched the published values. With all other changes permitted, the one-step scores ranged from 41.3 to 51.8. Explicit interpolation at each report agreed with the residual calculation within $8\times10^{-8}$ score units.
- The next 108 fits started before the gap. Including the earlier messages changed the gradual-trim score from 5.6 to 5.0 and the abrupt stability score from 5.8 to 5.2 at the original 50 ms step. Repeating the search after excluding nonfinite trial starts reproduced the output byte for byte.
- The 93 original parameter vectors and the 108 earlier-start fits were reevaluated at 50, 25, 12.5 and 6.25 ms. For the through-gap abrupt stability case the **same** parameters gave 5.23, 6.06, 7.13 and 7.83. An independently coded adaptive integration gave 8.63. The apparent 5.23 at that parameter vector was sensitive to numerical error.
- All 81 cases in the three principal comparisons were refitted at 12.5 ms. Each used three starting sets, including a start at the prior solution. For abrupt stability loss the new parameters gave 5.05 at 12.5 ms and 5.06 under adaptive integration. The gradual fit gave 4.92 and 4.89. The largest difference between the refined and adaptive scores across all cases was 0.35. Starting sets differed by as much as 3.8 units in the less successful searches. The numerical minima are approximate.
- The independent implementation integrates horizontal and vertical momentum, height, pitch and pitch rate with SciPy DOP853. It uses the same atmospheric tables and physical assumptions. Limiting the maximum step from 100 to 25 ms and tightening solver tolerances changed all 27 checks with full force variation by less than 0.0003. The level-flight equilibrium check also passed. These checks test the calculations. They do not validate the aerodynamic model for this airframe.

## Reproduction

Use the environment, data files and granular CSV in [velocity timing](velocity-timing.md). A local C++17 compiler is required. The adaptive integration evaluates the fixed and refitted parameters without fitting the data again.

~~~sh
python scripts/onset_timing.py --workers 3
python scripts/initial_state.py --workers 3
python scripts/pitch_resolution.py --workers 3
python scripts/pitch_adaptive.py --workers 3
node --test tests/onset-timing.test.js
~~~

[Original start](../public/data/onset-timing.json) · [Earlier start](../public/data/initial-state.json) · [Refit parameters](../public/data/pitch-resolution.json) · [Adaptive results and plotted predictions](../public/data/pitch-adaptive.json) · [Independent equations](../scripts/pitch_adaptive.py)
