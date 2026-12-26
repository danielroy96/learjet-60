# Changes in descent rate and flight path angle

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=profile) · N722BD · November 1, 2026 · Times in UTC on the [archive clock](time-check.md)

## Finding

**The descent did not steepen continuously.** During the developing right turn, the magnitude of the mean geometric vertical rate decreased by about 1,170 ft/min between the intervals centered on 17:48:40 and 17:48:48. Horizontal groundspeed increased by 17 kt. The estimated ground path angle changed from −22.9° to −21.0°. The descent then steepened again.

The airplane continued to lose altitude. For example, geometric height decreased from 33,175 ft at 17:48:39.17 to 30,150 ft at 17:48:48.42. The smaller descent angle did not constitute a level-off.

The change occurred before the [baseline release estimates](hypotheses.md) for the middle and outboard sections of the left elevator at 17:49:08.50 and 17:49:10.25. The aircraft trajectory is also an input to that model. This comparison cannot independently date a separation. The motion alone does not establish a pilot input, the condition of either elevator, the integrity of its attachments or the mechanism that initiated the descent. The [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) is ongoing.

## Recorded information

Each row summarizes a four-second interval in the [adsb.lol archive](../public/data/a9ab17.json). The times were selected after examining the motion. They identify the comparison intervals, without dating individual maneuvers. Angles are measured from the horizontal in the ground frame. The flight path angle can differ substantially from aircraft pitch and the direction of flight relative to the air.

| Interval center | Fixes | Geometric rate (ft/min) | Groundspeed (kt) | True ground track (°) | Ground path angle (°) |
|---|---:|---:|---:|---:|---:|
| 17:48:30 | 3 | −12,821 | 469.5 | 99.5 | −15.09 |
| 17:48:40 | 5 | −20,877 | 489.1 | 102.7 | −22.86 |
| 17:48:48 | 8 | −19,704 | 506.3 | 115.0 | −21.02 |
| 17:48:58 | 8 | −26,424 | 486.0 | 139.1 | −28.23 |

The two middle intervals gave a change of **+1.83°** using unrounded values. Removing consecutive duplicates of the full geometric rate, groundspeed and track combination reduced the later sample count from eight to seven. The change was then +1.81° and the reduction in downward speed was 1,156 ft/min.

The [readsb trace format](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) identifies geometric rate, barometric rate, geometric height and pressure altitude separately. All 58 open fixes in the inspected range from after 17:48:25 through 17:49:03 have zero flags, including the two substitution flags. Both rate fields remain below the [encoding limit](height-mode.md#checking-the-speed-of-descent). A fix can combine fields of different ages.

The [Flightradar24 granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) yielded nine and eight complete velocity reports for the two middle intervals. The corresponding angle change was +1.72° and the reduction in downward speed was 1,111 ft/min. The comparison includes only records with vertical rate, groundspeed and track together. We added [0.099 s](receiver-check.md) to the CSV times. With zero correction, or the correction shifted by ±0.5 s, the angle changes range from +1.59° to +1.76°.

A [subsequent comparison](vertical-timing.md) matched 38 of 47 granular rates from 17:48:10 to 17:48:33 to individual RealTraffic geometric-rate messages by time. All 38 matched values agreed. The two networks may receive the same broadcast. The unmatched rates remain unclassified.

The CSV does not identify the [vertical rate source](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=38). A rate identified as barometric can include blended data. Earlier [geometric heights](height-mode.md) can share information with pressure altitude. The sources do not constitute independent instrument measurements.

## Calculation

For each center \(c\) and width \(W\), include the reports satisfying \(c-W/2 < t_i \le c+W/2\). Give each included report equal weight. Let \(r\) denote the signed mean rate in ft/min, positive upward. For the two altitude comparisons, replace that rate by the slope of a straight line fitted to heights \(h_i\) in feet and times \(t_i\) in seconds.

$$
r_{\text{fit}} =
60\,\frac{\sum_i (t_i-\bar t)(h_i-\bar h)}{\sum_i (t_i-\bar t)^2}
$$

Using the arithmetic mean of horizontal groundspeeds \(s_i\) in knots, estimate the representative ground path angle of each interval.

$$
\gamma_{\mathrm g} = \operatorname{atan2}\left(\frac{0.3048}{60}\,r,\; \frac{1852}{3600}\,\bar s\right)
$$

The two arguments are in m/s. The angle is converted to degrees. This is the angle calculated from the two averages. Individual trajectory angles are not averaged. Mean track is calculated separately. No track crosses north in these intervals.

### Sensitivity to the measurement and interval

For the middle pair, shift both centers together by −1, −0.5, 0, +0.5 or +1 s. Use every integer width from 2 through 8 s for reported rates and 4 through 8 s for height fits. Each comparison has at least two records per interval. The tests use overlapping selections of the same data and give no probability of a particular sequence.

| Vertical input | Less steep | Lower downward speed | Change in angle (°) |
|---|---:|---:|---:|
| Geometric rate | 35 of 35 | 35 of 35 | +0.89 to +2.03 |
| Barometric rate | 35 of 35 | 24 of 35 | +0.37 to +1.90 |
| Geometric height slope | 23 of 25 | 21 of 25 | −0.29 to +2.43 |
| Pressure altitude slope | 25 of 25 | 25 of 25 | +1.67 to +2.90 |
| Flightradar24 vertical rate | 35 of 35 | 35 of 35 | +0.79 to +1.94 |

The two contrary geometric height results occurred with the centers shifted 1 s later and widths of 4 and 5 s. They gave changes of −0.29° and −0.13°. Heights in 25 ft steps and uneven report spacing limit short slope estimates.

Groundspeed matters. With 8 s intervals and no shift, the barometric descent rate increased in magnitude by 32 ft/min, yet the angle became 0.53° less steep as groundspeed increased by 14.2 kt.

As an illustrative test, increase the first signed mean rate by 64 ft/min and the first groundspeed by 1 kt, then decrease the second means by the same amounts. Both adjustments reduce the inferred angle change. The smallest change across all 35 selections was +0.68° for geometric rates and +0.58° for Flightradar24. The 64 ft/min change equals one [encoded rate step](https://mode-s.org/1090mhz/content/ads-b/5-airborne-velocity.html). Neither adjustment bounds instrument error, timing error or filtering.

### Change in the direction of the resultant force

The following comparison uses the same four-second velocity summaries and a local, flat-Earth approximation. Resolve each groundspeed into east and north using the reported true track before averaging. Combine these components with the signed vertical velocity. For each successive pair of intervals, difference the mean velocity vectors and divide by the difference between the mean observation times. Remove gravity to estimate mean [non-gravitational force per unit mass](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-in-a-climb/).

$$
\frac{\mathbf f}{g_0} =
\frac{\bar{\mathbf v}_2-\bar{\mathbf v}_1}{g_0(\bar t_2-\bar t_1)}
+ (0,0,1), \qquad g_0=9.80665\ \mathrm{m/s^2}
$$

| Interval centers within 17:48 | Up (g) | Horizontal magnitude (g) | Flightradar24 up (g) | Flightradar24 horizontal (g) |
|---|---:|---:|---:|---:|
| 30–40 s | 0.56 | 0.18 | 0.57 | 0.19 |
| 40–48 s | 1.08 | 0.70 | 1.07 | 0.70 |
| 48–58 s | 0.64 | 1.12 | 0.63 | 1.14 |

In the middle pair the average geometric rate changed by +5.96 m/s over 8.032 s between mean observation times. The resulting upward component was approximately 1.08 g. The horizontal component includes changes of speed and direction. These components use Earth axes, unlike the [force estimates perpendicular to the estimated air path](load-check.md). The calculation cannot distinguish aerodynamic forces from thrust, quantify short peaks, establish bank angle or determine the load on any structural member.

## Reproduction

Use Python 3.11 or later with the standard library. Save the [published granular CSV](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) as `.cache/lj-gr` or set `LJ_CACHE` to its containing directory with that filename. The SHA-256 of the CSV reviewed for this analysis was `8f7887a0c5d1efe47da78ce653721cfb5264f160f71debdeeda93e7bd2c771cd`.

~~~sh
python3 scripts/descent_profile.py
node --test tests/descentProfile.test.js
~~~

The [generator](../scripts/descent_profile.py) writes [summary statistics](../public/data/descent-profile.json). The [tests](../tests/descentProfile.test.js) recompute the open archive comparisons using pairwise differences for the fitted slopes. When the CSV is present, they also check the Flightradar24 aggregates. No individual CSV reports are redistributed. The [adsb.lol source](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) and derived open data are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
