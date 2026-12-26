# When did the climb end?

[Explore the last climb](https://learjet60.danroy.uk/#view=analysis&section=crest) · N722BD · 1 November 2026 · All times here are UTC. Subtract five hours for EST.

**The climb rate was already falling by the highest recorded geometric fix.** The [open trace](../public/data/a9ab17.json) stores geometric rates of +960, +384 and 0 ft/min at 17:48:13.34, 14.37 and 14.95. Geometric height reached 37,325 ft at 14.95. The first available fix after that, at 16.99, was 25 ft lower. These are recorded values associated with successive positions. Receivers can combine fields from different messages.

A [Flightradar24 file](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) covers a 12.44 s gap in the open archive just before those three fixes. The two receivers can log the same broadcast. The following checks use the [granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv), with the [position-derived clock alignment](receiver-check.md) of +0.099 s. This correction cannot synchronise individual sensors. The replay continues to interpolate between the original adsb.lol fixes.

## Does the exact high point matter?

[Change the cutoff in the study](https://learjet60.danroy.uk/#view=analysis&section=crest&climbCut=13.81&utc=1). The higher-rate flight path has two 37,325 ft reports at 17:48:13.81 and 17:48:14.96, separated by a 37,300 ft report. Its geometric rate reaches zero at the second high. A single 25 ft step, asynchronous fields and separate receiver clocks limit the timing inference. Neither of the two rows is an exact measurement of when the jet stopped climbing.

Data courtesy of ADS-B Exchange. See the [first-of-month data description](https://www.adsbexchange.com/data-products/sample-data/), [N722BD evaluation trace](https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json) and [reporting guidance](https://www.adsbexchange.com/about/media-kit/). The site links to the archive. Playback and exports use the separately licensed adsb.lol data.

Using only the Flightradar24 rate reports, we re-ran the past-only comparison at four cutoffs. The table shows the two consecutive two-second means after clock alignment. The last column includes the five period widths and four offsets. These are sensitivity tests on overlapping data.

| Stop at, UTC | Earlier mean, ft/min | Later mean, ft/min | Lower second average |
| --- | ---: | ---: | --- |
| 17:48:13.34 · First open fix after gap | 1,184 | 1,152 | 19 of 20, one tie |
| 17:48:13.81 · First equal high | 1,232 | 992 | 20 of 20 |
| 17:48:14.95 · Replay high | 1,200 | 496 | 20 of 20 |
| 17:48:14.96 · Second equal high | 1,200 | 496 | 20 of 20 |

Stopping at the first high reduces the apparent slowdown from 704 to 240 ft/min. The direction persists, but its magnitude depends on the cutoff. The window can gain or lose a full report when it moves by a fraction of a second. These comparisons do not determine the time of an upset or structural damage.

## Looking only at the earlier reports

To avoid estimating a pre-descent trend with later information, compare two immediately adjacent intervals ending at 17:48:14.95 on each chosen clock. Include a report if its adjusted timestamp is after the start and at or before the end. Give each nonblank vertical rate equal weight, even if consecutive reports agree.

| Seconds per interval | Earlier mean, ft/min | Later mean, ft/min | Reports in each |
|---:|---:|---:|---:|
| 2 | 1,200 | 496 | 4, 4 |
| 3 | 1,205 | 725 | 6, 6 |
| 4 | 1,344 | 848 | 8, 8 |
| 5 | 1,453 | 928 | 10, 10 |
| 6 | 1,495 | 965 | 11, 12 |

The two-second averages fell by **704 ft/min**. We also repeated each comparison without clock correction, then with timestamps shifted half a second each way relative to the alignment. Every later mean was positive and smaller. The 20 comparisons overlap, so treating them as independent trials would overstate the evidence. They show slowing climb, which can occur during normal manoeuvring. They cannot establish the start of a malfunction or of a loss of control.

## Locating the top with two channels

A [subsequent comparison](vertical-timing.md) matched 38 of 47 granular rates from 17:48:10 to 17:48:33 to individual RealTraffic geometric-rate messages by time. All 38 matched values agreed. The two networks may receive the same broadcast. The unmatched rates remain unclassified.

The [FAA discussion of vertical rate sources](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=36) describes barometric, geometric and filtered measurements. The CSV does not identify the complete measurement and filtering chain. We fit the reported rate and the pressure altitude separately. Pressure altitude is quantised and changes with local pressure as well as vertical motion. See the [atmosphere comparison](pressure.md).

At each tenth of a second from 17:48:00 to 17:48:22, use a symmetric window of total width W. For time offset t from its centre, let u = 2|t|/W. Reports inside the window get a weight of (1 − u³)³. Others get zero. This uses the [tricube weighting in local polynomial regression](https://www.itl.nist.gov/div898/handbook/pmd/section1/pmd144.htm), with a fixed duration. The code applies the square root of the weight to both sides of each least-squares equation.

- Fit reported rate in m/s as v + at.
- Fit pressure altitude in metres as h + vt + ½at².
- Display v converted to ft/min in both cases. Interpolate between the last positive fitted rate and the next rate to find the final downward crossing of zero in the chart.

| Window | Reported rate reaches zero | Pressure slope reaches zero |
|---:|---:|---:|
| 6 s | 17:48:15.00 | 17:48:16.42 |
| 8 s | 17:48:15.03 | 17:48:16.52 |
| 10 s | 17:48:15.01 | 17:48:16.70 |
| 12 s | 17:48:14.93 | 17:48:16.73 |

These times identify points on the fitted lines. The hundredths of a second help reproduce the chart. Sampling, smoothing and channel differences limit the precision of any physical interpretation. The last **stored** 35,450 ft pressure value occurs at 17:48:16.99 in adsb.lol. Different algorithms can give different times. An [equal-weight check](load-check.md) uses a single polynomial per channel and window centred on 17:48:15.

The pressure fit trails the rate fit by about 1.4–1.8 seconds. That spread is much smaller than the roughly 55 seconds from the geometric high to one [later joint elevator fit](hypotheses.md). It does not remove uncertainties about fragment motion, damage before release or the initial upset.

## Reproduction

Put the granular CSV in `.cache/lj-gr` or set `LJ_CACHE` to a directory containing `lj-gr`. From the project root run `python scripts/climb_check.py` in the analysis environment. The [script](../scripts/climb_check.py) produces [derived fits and interval means](../public/data/climb-check.json). The array order for each window is reported rate then pressure slope. Values are pairs of fitted vertical speed in m/s and the linear rate of change in m/s². The local coefficients cannot identify a force on the elevator.
