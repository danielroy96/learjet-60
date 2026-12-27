# N722BD · Changes in horizontal direction near the top of the climb

27 December 2026 · Independent analysis · Times in UTC on the surveillance clock of 1 November 2026

[Dashboard](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=track&utc=1) · [Review protocol](evidence-review.md#brief-change-in-direction-near-the-top-of-the-climb) · [Subsequent ground track](rolling-moment.md) · [Public investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx)

**The reported velocities showed a short change to the left, followed by a change to the right.** The first change was equivalent to about 1.5 m/s of transverse velocity. Rounding alone did not account for the change in an integer-component reconstruction. A straight line could still pass through every position cell in this interval. No bank angle, control movement or time of failure can be established from the change.

The interval was chosen after inspection of the granular velocities. The feeds can contain the same aircraft data, and the position and velocity solutions can have common navigation errors.

## 1. Velocity

Time-weighted means were calculated in 1.5 s windows centered on the times in Table 1. Between messages, track and transverse speed were each interpolated linearly. For ground speed $V_g$ in m/s and true course over the ground $\chi$, the transverse speed was $V_g\sin(\chi-99.3^\circ)$, positive to the right. This short comparison uses true course. The [longer comparison](rolling-moment.md) also removes the small change in the direction of true north.

**Table 1. Reported mean direction in degrees true and the change in transverse speed between the second and third windows.**

| Source | 17:48:07.00 | 17:48:10.00 | 17:48:12.65 | 17:48:15.60 | Change, m/s |
| --- | ---: | ---: | ---: | ---: | ---: |
| [ADS-B Exchange](https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json) | 99.05 | 99.39 | 99.00 | 99.33 | −1.58 |
| [Flightradar24](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) | 99.10 | 99.40 | 99.01 | 99.30 | −1.53 |
| [RealTraffic](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033), format 17 | 99.10 | 99.40 | 99.02 | 99.30 | −1.49 |
| Same chart, format 18 | 99.11 | 99.40 | 99.01 | 99.30 | −1.54 |

The [receiver offsets](evidence-review.md#position-comparison) were −0.010, +0.099 and −0.035 s, respectively, determined from coordinates outside the position gap. Widths of 1, 1.5 and 2 s with common center adjustments of −0.3, 0 and +0.3 s gave a leftward change of 0.29 to 0.43° followed by 0.24 to 0.38° right across the four series. The longest interval between reports overlapping 17:48:05–17 in each was 0.95, 0.60, 1.03 and 1.39 s. The additional decimal places facilitate comparison of means. They are not estimates of sensor precision.

### Velocity resolution

The calculation assumes the [subtype 1 format for airborne ground velocity](https://mode-s.org/1090mhz/content/ads-b/5-airborne-velocity.html). For each reported pair of speed and direction, all nearby integer east and north components in knots were tested. The [readsb velocity decoder](https://github.com/wiedehopf/readsb/blob/dev/mode_s.c), [trace storage](https://github.com/wiedehopf/readsb/blob/dev/track.c), [scale factors](https://github.com/wiedehopf/readsb/blob/dev/track.h) and [trace output](https://github.com/wiedehopf/readsb/blob/dev/json_out.c) were used as a reproducible model of the display. A decoder version specific to each archive has not been established.

For integer components $E$ and $N$ in knots, the code uses $\mathrm{atan2}(E,N)$ for direction and $\sqrt{E^2+N^2+0.5}$ for the displayed speed calculation. The added 0.5 is a decoder convention. Each direction was rounded to hundredths, represented as a single precision number, then formatted to tenths with the nearest-even tie rule. For example, 99.25° can be printed as 99.2°. Direct rounding to a tenth at the outset gave 86 compatible reports out of 91.

All 72 ADS-B Exchange and 19 [adsb.lol](../public/data/a9ab17.json) records from 17:47:59 to 17:48:35 had a unique solution with the two stages. Where a separate higher-precision direction was available, all 22 matched within 0.0051°. A separate C calculation enumerating 400–500 kt east and 40–110 kt south reproduced all 91 pairs. This tests the encoding assumption. It cannot recover the aircraft's original navigation estimates.

Allowing each component to vary by ±0.5 kt around the inferred value gave a mean direction change of 0.29 to 0.59° left between the two middle windows, followed by 0.19 to 0.49° right, using ADS-B Exchange. These bounds represent rounding of the two velocity components only, conditional on rounding to the nearest knot. All 22 records with navigation accuracy category for velocity had category 2. The [FAA performance report guide](https://adsbperformance.faa.gov/paprusersguide.pdf) associates that category with a velocity uncertainty threshold of 3 m/s. It does not specify the errors in these two windows or how strongly those errors were correlated.

In the subsequent 17:48:14.95–32.98 comparison, the difference between the first and last 3 s means reconstructed from components was 0.24° right in the open archive and 0.20° right in ADS-B Exchange, before adjusting for convergence. The open archive result from the displayed directions was 0.23°.

## 2. Positions

Airborne [compact position reporting](https://mode-s.org/1090mhz/content/ads-b/3-airborne-position.html) uses alternating grids. Let $i=0$ for even and 1 for odd. The number of longitude zones in this area was 53. For latitude and longitude respectively, in degrees,

$$
\Delta\varphi_i=\frac{360}{(60-i)2^{17}},\qquad
\Delta\lambda_i=\frac{360}{(53-i)2^{17}} .
$$

The closest integer grid point had to reproduce both published coordinates to within half a millionth of a degree. All 74 ADS-B Exchange positions and 21 open archive positions from 17:47:59 to 17:48:36 matched exactly one grid. Using half of each step on either side of the decoded center gave transverse widths of 5.84–5.94 m. The grid describes the encoding of a position estimate. It does not limit navigation error.

The local coordinates use WGS 84 geodesic distance and azimuth from 26.71° N, 80.21° W, with $x$ along 99.3° and $y$ to the right. For each position, let NE and SW denote its northeast and southwest cell corners. These corners give the minimum and maximum transverse residual over the allowed small slopes. The calculation checks the other corners. With $u=(x-x_{\rm mid})/(x_{\rm last}-x_{\rm first})$, the path is $f(x)=a+bu+cu^2+g(x)$. For a straight line use $c=g=0$. For a parabola use $g=0$. For the velocity test, set $c=0$ and use the integrated velocity path for $g$.

The linear program minimizes the extra transverse allowance $e$ needed to reach every cell.

$$
f(x_{\rm NE})\ge y_{\rm NE}-e,\qquad
f(x_{\rm SW})\le y_{\rm SW}+e .
$$

Negative values indicate clearance within all cells. The offset and linear trend are free, with the polynomial slope bounded by 0.04 in magnitude at both endpoints. For the straight line and the integrated path, a separate scalar minimization over slope gave agreement within 0.000003 m. That tolerance refers only to computation.

The integrated path uses Flightradar24 velocities rotated to the local axes and advanced by 0, 0.21 or 0.56 s. The latter advance is the estimate from the other feed, included for sensitivity. A single along-track shift removes the median position difference over the first 35 s. Reducing the time step from 0.02 to 0.005 s changed the fitted allowance by less than 0.000012 m.

**Table 2. Required extra allowance in meters.** The integrated column uses aligned times. The earlier open archive velocity and position gap prevents an equivalent early test.

| Source and interval within 17:48 | Cells | Distance, m | Straight | Quadratic | Integrated |
| --- | ---: | ---: | ---: | ---: | ---: |
| ADS-B Exchange, 05–17 s | 24 | 2,674 | −0.21 | −0.22 | −0.54 |
| ADS-B Exchange, 14.95–32.98 s | 37 | 4,219 | +0.49 | +0.02 | −0.21 |
| adsb.lol, 14.95–32.98 s | 15 | 4,219 | −0.82 | −0.85 | −0.30 |

Moving each endpoint independently by −1, 0 or 1 s left the early straight line feasible in all nine comparisons. In the later interval the denser feed required 0.49–0.61 m extra allowance for a straight line. The velocity shape passed through all cells for all nine endpoint choices and all three velocity schedules. Allowing 1 m of additional transverse error in the denser late series admitted quadratic curves with changes in slope equivalent to about 0.19° left through 0.72° right. Position sampling therefore affects a conclusion at this scale.

## Reproduction

Use the [same receiver files](evidence-review.md#position-comparison) and run the following from the repository root. The first check reads the signed-out chart. Only summary measures are retained.

~~~sh
node scripts/direction_check.mjs --check
python3 scripts/position_cells.py --check
node --test tests/direction-check.test.js
~~~

[Direction results](../public/data/direction-check.json) · [Position results](../public/data/position-cells.json) · [Rolling moment calculation](rolling-moment.md)
