# Timing of ADS-B position and velocity reports

N722BD · 26 December 2026 · Independent analysis · UTC on 1 November 2026

## Findings

The [preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) places the 325 ft geometric altitude at 17:49:42. The [archive](../public/data/a9ab17.json) places it at 17:49:32.75. The following tests address elapsed time. They cannot identify an absolute clock offset or determine which entry the NTSB used.

- **The measured distance and reported speeds were consistent with the 29.75 s archive interval.** Accounting for the effective age of the velocity fields gave 29.70–29.73 s from the fix at 17:49:03. Treating only the last fix as 9.25 s later would require 39 s.
- **Velocity generally appeared later in the archive than the displacement it described.** A 0.56 s time adjustment fitted before 17:49:03 reduced median displacement error from 22.1 m to 8.6 m in the subsequent test interval. Individual Flightradar24 velocity messages required a smaller adjustment.
- **The onset assessment was relatively insensitive to that effect.** Modeled pitch decreased about 19° between 17:48:14 and 17:48:31 in all four timing cases. The estimated minimum lift coefficient varied between 23% and 26% of the level-flight value.
- The last numerical velocity and position in one archive row need not describe the same instant. The measured discrepancy between the extrapolated path and the assumed contact site cannot, by itself, establish a late change in direction.

## Observations

The [adsb.lol archive member](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) matched the saved trace byte for byte after decompression. The [granular Flightradar24 file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) contained 78,107 rows and 16,107 positions. A repeat of the [receiver comparison](receiver-check.md) found 806 of 833 replay fixes within 2 m and 1 s of a granular position. The two archives received transmissions from the same aircraft. They share any error in its reported state.

Starting at 17:48:00, 126 of 128 archive fixes met those criteria. Their median archive time minus granular time was +0.099 s (5th–95th percentiles +0.072 to +0.146 s). After adding the median offset, the last granular velocity report at 17:49:32.166 corresponds to about 17:49:32.264. Its track agrees with the last archive row at 289.9° true and its speed agrees to within 1 kt. This is about 0.49 s before the last archive position. Agreement at the displayed precision cannot establish that the same transmission supplied both velocity fields.

A [separate vertical check](vertical-timing.md) compared 93 uniquely paired geometric rates. The horizontal alignment did not consistently improve agreement between integrated rates and changes in height. Vertical timing adjustments below remain sensitivity cases.

## Displacement test

The [protocol](research-review.md#protocol-for-checking-the-velocity-timestamps-and-the-last-040-s) specified the fitting period, comparison period, error criterion and windows. At every eligible starting fix we selected the endpoint nearest the specified duration. Both positions were within the applicable time block. Consecutive windows overlap.

Let $\mathbf{d}_{ij}$ be the horizontal displacement between two positions from the WGS 84 inverse geodesic. With true track $\chi$ and groundspeed $s$ in knots, the east and north velocity vector in m/s is

$$
\mathbf{v}(t)=\frac{1852}{3600}\,s(t)
\begin{bmatrix}\sin\chi(t)\\\cos\chi(t)\end{bmatrix}.
$$

The fitted time adjustment minimized the median displacement residual

$$
\hat{\tau}=\arg\min_{\tau}\ \operatorname{median}_{ij}\left\|
\mathbf{d}_{ij}-\int_{t_i}^{t_j}\mathbf{v}(t+\tau)\,\mathrm{d}t\right\|_2 .
$$

Positive $\tau$ assigns a velocity report to an earlier instant. Each component was interpolated linearly and integrated exactly over the resulting segments. At the ends the last available value was held. The search grid covered ±1 s at 0.01 s spacing. The grid spacing does not describe timing accuracy.

We fitted each adjustment from 17:48:36 to 17:49:03. The table gives errors from 17:49:03 to 17:49:32.75 with the earlier adjustment fixed. The same set of position fixes was used for both velocity series.

| Source of velocity | Nominal window | Fitted adjustment | Median error without adjustment | Median error with adjustment | Windows improved |
| --- | ---: | ---: | ---: | ---: | ---: |
| Archive rows | 2 s | 0.60 s | 15.1 m | 7.9 m | 49/56 |
| Archive rows | 3 s | 0.56 s | 22.1 m | 8.6 m | 49/54 |
| Archive rows | 5 s | 0.62 s | 32.4 m | 13.3 m | 49/50 |
| Granular messages | 2 s | 0.22 s | 8.9 m | 6.3 m | 40/56 |
| Granular messages | 3 s | 0.21 s | 11.5 m | 7.0 m | 41/54 |
| Granular messages | 5 s | 0.26 s | 14.4 m | 8.2 m | 44/50 |

Two supplementary checks followed the initial fit. Excluding 3 s on either side of the boundary to avoid shared interpolation samples reduced the number of later three-second windows to 47. Median error still decreased from 22.3 to 11.1 m for archive velocities and from 10.9 to 7.3 m for granular velocities. A [first-of-month evaluation trace](https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json), data courtesy of [ADS-B Exchange](https://www.adsbexchange.com/data-products/sample-data/), gave an effective 0.58 s adjustment and a decrease from 23.4 to 9.4 m. Only summary comparisons are reported.

These adjustments combine message age, velocity processing, position timing, quantization, geometric approximation and interpolation error. They are not estimates of a specific avionics delay. No radio call or position was retimed in the replay.

## Elapsed time

The WGS 84 sum of horizontal segment lengths was about 5,183 m. For each interval, we divided its length by the mean scalar speed integrated across the interval and summed the resulting times. For the tabulated velocity checks below the adjustment came exclusively from the earlier three-second fit.

| Velocity series | Unadjusted | Time-adjusted | Time on archive stamps |
| --- | ---: | ---: | ---: |
| Archive rows | 29.35 s | 29.73 s | 29.75 s |
| Granular messages | 29.56 s | 29.70 s | 29.75 s |

The [original 29.34 s check](last-position-time.md#the-speed-test) used local map scale factors. The differences of hundredths of a second after adjustment should not be interpreted as clock accuracy. Some positions and speeds in the calculation are available at different times. The result argues against inserting a 9.25 s interval after 17:49:03. A constant error across the entire record would leave these results unchanged.

## Effect on the onset assessment

The archive contained 18 fixes from 17:48:14.95 through 17:48:36.00. Geometric height decreased 2,925 ft in 21.05 s and reported ground tracks ranged from 99.2° to 99.9°. The pressure field later repeated 8,750 ft for 9.69 s while geometric height decreased 9,150 ft. This corresponds to an average descent of about 56,700 ft/min. The geometric height of 325 ft at the last fix gives about 122 m above the [site](final-gap.md) after datum conversion.

We repeated the [trajectory smoother](lift-history.md) with velocity and position observations on separate time grids. The 0.56 s adjustment was estimated in the subsequent turn, so applying it earlier is a sensitivity test. The vertical adjustment was not fitted. We used the original smoother settings except in the final row, where the observation noise and motion parameters were re-estimated.

| Velocity shifted earlier | Minimum lift ratio | Time of minimum | 90–40% interval | Estimated pitch decrease | Equivalent stabilizer shift |
| --- | ---: | --- | ---: | ---: | ---: |
| None | 0.261 | 17:48:31 | 14 s | 19.03° | 2.17° |
| Horizontal only | 0.261 | 17:48:31 | 14 s | 19.03° | 2.16° |
| Horizontal and vertical | 0.252 | 17:48:30.5 | 16 s | 19.34° | 2.17° |
| Horizontal only, settings re-estimated | 0.232 | 17:48:31.5 | 14 s | 19.09° | 2.25° |

The estimated pitch and stabilizer equivalents use the same assumptions as the [pitch model](pitch-model.md). Reported digits permit comparison across runs. The aircraft did not broadcast these quantities. The steepest subsequent loss was centered between 17:49:04.5 and 17:49:05.5 over two-, four- and six-second windows. There is no independent fracture timestamp against which to compare that event.

## Reproduction

Run with Python 3.12 and [the study dependencies](../scripts/requirements.txt). Place the original granular CSV at `$LJ_CACHE/lj-gr`. The default directory is `.cache`. The optional comparison prints aggregate results without writing the evaluation trace into the project.

~~~sh
python scripts/velocity_timing.py
python scripts/velocity_timing.py --compare /path/to/second-trace.json
node --test tests/velocity-timing.test.js
~~~

[Calculation](../scripts/velocity_timing.py) · [Results and source hashes](../public/data/velocity-timing.json) · [Clock comparison](https://learjet60.danroy.uk/#view=analysis&section=offset&utc=1)
