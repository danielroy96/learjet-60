# N722BD public evidence review

**27 December 2026** · Greenacres, Florida · ERA27MA026 · All flight times UTC on 1 November 2026

[Dashboard](https://learjet60.danroy.uk/#view=analysis) · [Previous calculations and priorities](research-review.md) · [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) · [Public docket](https://web.ntsb.gov/Docket/?NTSBNumber=ERA27MA026)

## Investigation record

No new NTSB finding was located on 27 December. The case page was last marked as updated on 16 December. The [current report for case 204095](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/204095/pdf) was still the eight-page [preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf). The agency's docket page explicitly stated that the docket had not been released. The earlier dashboard entry describing a failed page request has been superseded.

The report places the final position at 17:49:42 (p. 4), describes the recovery locations of the three pieces of left elevator (p. 6) and records the removal of the flight data recorder and damage to the cockpit voice recorder (p. 7). The condition of the voice recorder was described at the time of publication. No public result of the recovery attempt or finding on the origin of a fracture was located. The preliminary report does not determine probable cause.

The comparison used the text returned by the latest-report link and the saved 26 December copy. The direct command-line request for a new PDF returned HTTP 403. The published report was readable through the web viewer. Removing repeated page labels, repairing line-end hyphens and standardizing the reading order of one table label left 1,669 whitespace-separated terms in each. Their complete sequences matched. This comparison cannot detect a change confined to the images.

Run `python3 scripts/check_report.py filename.pdf` with Poppler installed, or pass the UTF-8 extraction to the same script. The [comparison procedure](../scripts/check_report.py) checks the case number, all eight page labels and the normalized text against the 26 December reference. A mismatch calls for review of the documents.

## 1. Surveillance and clock evidence

No flight-specific FAA target report with time of applicability was located. The FAA describes a [review process for historical surveillance data](https://www.faa.gov/about/office_org/headquarters_offices/ato/service_units/systemops/sec/ndrb/faqs). Its [public performance report](https://adsbperformance.faa.gov/PAPRRequest.aspx) serves equipment validation. The [public airport display](airport-replay.md) and weather radar products do not supply the original FAA target reports.

The [9.25 s difference](last-position-time.md) remains open. The most useful comparison would pair the final position and preceding messages by coordinates, height and source. It would retain the time of measurement, reception and any subsequent track update separately. A controller display or a report generation time alone cannot establish when the underlying position was measured.

### Receiver study protocol

The earlier [altitude review](height-mode.md) identified DF17 geometric rates and DF18 barometric rates in the signed-out RealTraffic chart. The [vertical rate study](vertical-timing.md) compared those channels by time with another network. Before examining the positions by message format, specify three checks.

1. For each format count positions, pressure heights, height differences, directly transmitted geometric heights and rates in the public chart, over the chart and during the final descent. Determine whether the second format supplies its own usable horizontal track. Do not assume that a DF18 message originated from radar.
2. Examine the 12.44 s gap between the 17:48:00.90 and 17:48:13.34 archive positions. Estimate receiver alignment from positions **outside** the gap. For any usable positions inside it compare the published interpolation with one constrained by observed end velocities. Check the same methods on other intervals with similar duration. Report disagreement even if no change to replay is warranted.
3. Check the end of individual fields and any apparent repeated positions near the pressure-altitude plateau. Keep inferred and measured heights separate. A 9 s delay common to all receivers cannot be assessed using their relative offsets alone.

### Message coverage

The [signed-out chart](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) covers 17:30:00.488–17:49:29.820. A position requires both coordinates. A direct height is the chart's `galt_m` (TC20–22). A pressure height plus a reported difference is a separate quantity. The [field guide](https://www.flyrealtraffic.com/analysis/glossary.php) describes the message formats. DF18 alone cannot identify the station or establish an independent radar measurement.

| Format and period | Messages | Positions | Pressure heights | Height differences | Direct heights | Geometric rates | Pressure rates |
|---|---:|---:|---:|---:|---:|---:|---:|
| DF17, full chart | 3,294 | 1,542 | 1,538 | 1,145 | 5 | 1,148 | 0 |
| DF18, full chart | 1,116 | 0 | 71 | 491 | 0 | 0 | 985 |
| DF17, from 17:48:00 | 318 | 137 | 132 | 127 | 5 | 130 | 0 |
| DF18, from 17:48:00 | 64 | 0 | 7 | 26 | 0 | 0 | 54 |

No other format in this chart provided coordinates. DF18 pressure rates ended at 17:48:57.557, 35.193 s before the last replay fix on the unadjusted clocks. DF17 pressure heights ended at 17:49:24.685, differences at 24.849, positions and direct heights at 29.005, and speeds, tracks and geometric rates at 29.820.

From 17:49:23 the minimum horizontal step between successive positions was 46.8 m in Flightradar24 (17 positions), 52.2 m in RealTraffic (9) and 46.8 m in ADS-B Exchange (20). No two successive positions were within 2 m. The [repeated pressure value](height-mode.md) occurred while positions continued to change. This check cannot test for a track held or repeated in an unpublished FAA product.

### Position comparison

[Inspect the timing sensitivity](https://learjet60.danroy.uk/#view=analysis&section=crest&utc=1) · [Summary data](../public/data/receiver-gap.json) · [Calculation](../scripts/receiver_gap.mjs)

The [open archive](../public/data/a9ab17.json) contains no position strictly between 17:48:00.90 and 17:48:13.34. The interval precedes the highest recorded geometric position of the final climb. Calibration used only the 126 archive positions **after** 17:48:13.34. Each accepted pair had a unique match in both directions within 2 m and less than 1 s. Add the median time difference to each comparison timestamp. Exclude reports within 0.20 s of either end of the gap. The networks may record the same airborne message. Agreement measures consistency with recorded positions, with no independent assurance of absolute accuracy.

| Comparison source | Matched calibration positions | Time adjustment (ms) | Interior positions | Median horizontal difference, replay / curve (m) | Median absolute cross-track difference, replay / curve (m) |
|---|---:|---:|---:|---:|---:|
| [Flightradar24](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) | 124 | +99.2 | 25 | 9.44 / 5.15 | 5.29 / 1.92 |
| [RealTraffic](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) | 85 | −35.0 | 23 | 11.73 / 8.02 | 5.29 / 1.77 |
| [ADS-B Exchange](https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json) | 126 | −10.0 | 24 | 8.50 / 7.17 | 5.29 / 1.85 |

For an interval of duration $T$, let $u=(t-t_0)/T$, $\\mathbf d=\\mathbf p_1-\\mathbf p_0$ and $\\mathbf v_i=V_i(\\sin\\chi_i,\\cos\\chi_i)$ in east and north components. Each $V_i$ is groundspeed in m/s and $\\chi_i$ is true track. The calculation converts coordinate differences to metres with the WGS 84 radii of curvature at the mean latitude. Cross-track distance is measured perpendicular to the chord through the two fixes. The replay and cubic Hermite positions are

$$
\\mathbf p_L=\\mathbf p_0+u\\mathbf d,
\\qquad
\\mathbf p_H=\\mathbf p_L+u(1-u)\\big[(1-u)(T\\mathbf v_0-\\mathbf d)-u(T\\mathbf v_1-\\mathbf d)\\big].
$$

An independent calculation with a local azimuthal equidistant projection and SciPy's cubic Hermite spline agreed within 0.09 m for the median, 95th percentile and maximum in Flightradar24 and ADS-B Exchange. The curves differed by up to approximately 8.3 m. The horizontal comparison uses recorded velocities without a timing adjustment to those velocities. A 0.05 s error in observation time alone corresponds to about 11 m of travel at 440 kt.

**Sensitivity.** Moving the aligned Flightradar24 timestamps 50 ms earlier reverses the comparison to 10.89 m for the replay and 11.33 m for the curve. Over the same gap the ADS-B Exchange geometric-height median absolute difference increases from 6.31 to 8.40 ft when using the two geometric rates to constrain a height curve. These height fields can combine information from messages at different times.

**Earlier controls.** Between 17:38 and 17:48, take each available archive position in order, pair it with the first position 10–15 s later if one exists, and resume after that endpoint. Withhold interior fixes. Estimate a separate median clock adjustment in this ten-minute period. All 21 intervals contained at least five interior reports from each comparison source. At a ground-track change of at least 2°, all three sources gave a smaller median horizontal difference for the curve in all seven intervals. Below 2°, the counts were 7, 4 and 7 of 14, respectively.

As a further check, keep the original calibration and test actual archive intervals entirely before 17:38, at least 2 s long with three or more eligible reports. Flightradar24 favored the curve in 30 of 39 turning intervals and 223 of 465 straighter intervals. ADS-B Exchange favored it in 31 of 40 and 207 of 464. The split at 2° is descriptive. No threshold for changing playback was selected in advance.

**Interpretation.** The effect depends on direction change and time alignment. Replay retains its original interpolation. The check provides no evidence of a second position track in DF18 and no explanation of the 9.25 s discrepancy. It cannot determine the time at which a control surface was damaged.

Data courtesy of ADS-B Exchange, Flightradar24 and RealTraffic. The [evaluation archive](https://www.adsbexchange.com/data-products/sample-data/) was used only for comparison. No third-party position series was added to replay or exports. For reproduction place the granular CSV as `lj-gr` and the evaluation JSON as `exchange26.json` in `LJ_CACHE`, then run `node scripts/receiver_gap.mjs --check`. This opens the public chart and verifies the earlier [height comparison](height-mode.md) before calculating the aggregates.

## Next evidence checks

The [research plan](research-review.md#remaining-evidence-priorities) also prioritizes the recorder and control system, evidence on the shape and loading of the recovered sections, Learjet-specific stability and control authority, and the relationship between the camera views and the ground mark. Independent calculations will be distinguished from agency findings.
