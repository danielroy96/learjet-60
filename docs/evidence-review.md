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

## 2. Stabilizer and recorder evidence

### Protocol for the timing comparison

The [historical pilot's manual, p. 5-15](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=156) describes a movement detector. The [flight manual, pp. 2-13 to 2-14](https://archive.org/details/afm_20241222/page/n155/mode/1up) gives an operational check. Use delays of 0.25 and 1 s separately. Both are approximate. The manual also cautions that the alert may be absent during a short Mach-trim test. No detector response curve or reset time for this airframe has been established.

The prior [short-burst fits](slow-change.md) used the original start state. For a repeated movement, the fitted duration is cumulative motor-on time. A run can extend past the observations. Before refitting to the [earlier start](onset-timing.md), specify these comparisons.

1. Use the two extended velocity schedules from 17:48:00.90 to 17:48:33. Preserve the three levels of additional force variation and the bounds on rate, travel and effectiveness. Include all cases, even those giving a poor match. Compare with the existing continuous cases. Use the same three optimizer seeds, 12.5 ms integration step and a separate adaptive integration.
2. Fit the original intermittent case (on and off for 0.3–3 s). Repeat with on-times of 0.3–0.9 s, then with on-times of 0.1–0.2 s. Keep the original off-time bounds. For the shortest on-times also test 0.1–0.3 s off. The latter test separates an effect of duty cycle from that of the nominal warning delay. Short cycles are idealized mathematical inputs. Their mechanical or electrical feasibility is unknown.
3. For each fitted history compute motion accumulated through the last modeled time, total time beyond each delay and any overlap of the resulting intervals with the reported Mayday time. Repeat the timing check at ±1 s. Distinguish the overlap with the public clip from overlap with a keyed microphone. The public clip does not contain a dedicated cockpit or warning channel.
4. Explicitly identify the interval common to both timing schedules for the published continuous examples. Times after the end of the fit are untested. Do not use this comparison to infer a trim command, a switch position or an acoustic detection.

### Follow-up to the first fit

In the two short-cycle examples with 0.1–0.2 s movement, pauses of 0.3–3 s and the widest force variation, the product of speed and effectiveness reached over 99% of the assumed limit. The two examples had 48 movements each. This is close enough to a limit to warrant a separate sensitivity test. Hold the *command* length at 0.1–0.2 s and the cycle length fixed for a given command and pause. Remove 0.025, 0.050 or 0.075 s from movement at each start, adding it to the stationary period. Independently refit both velocity schedules and both ranges of pauses with the widest force variation. Keep the onset parameter tied to the first movement. These losses are trial values, with no measured response time available for the accident aircraft.

### Result

[Recorder study with methods and tables](trim-signal.md) · [Compare the predictions](https://learjet60.danroy.uk/#view=analysis&section=trim&utc=1)

The common interval for the six continuous cases, including both delay assumptions, was 17:48:10.47–17:48:31.06. It includes the reported Mayday and 12.425 s omitted from the edited clip. The repeated-movement examples included fits with no predicted indication. Those examples depended on instantaneous detector reset and the modeled duty cycle. At 75 ms of lost movement per start, close fits with 0.1–0.2 s commands required the shorter pause range. The aircraft's response to such commands has not been established. The result does not identify a malfunction or date a separation.

## 3. Elevator recovery locations

### Protocol

The [first-separation calculation](elevator-order.md#4-was-either-group-already-detached) retained the six other recovery locations. Its two principal scenarios also changed both the distribution of mass per drag area and the assumed prevalence of sustained glide. Before computing a new two-location comparison, specify the following.

1. Remove all observations except sites 1 and 5 **before** integration. Use the same wind, map, local error, launch velocity and flight libraries. Integrate both release times independently. Use the four earlier time limits, four landmarks and both velocity treatments. Directly integrate the common wind and map distributions with four separately scrambled Sobol sequences of 1,024 points. If the range in the principal log comparisons at the lift decline exceeds 0.05, extend the sequences. Compare the two-site implementation with the corresponding contributions from the existing eight-site calculation.
2. Cross the broad and section-specific aerodynamic distributions with sustained-glide weights of 50% for each group and 10% / 5% for the middle / outboard groups. Hold the equal mix of outboard balance-weight retention and loss in the section-specific distribution. Report the effect of switching each assumption separately. These scenarios are sensitivity tests. The mix of gliding and nongliding falls has not been measured.
3. For the full time range, show the relative support for each of four distinct outcomes at the lift decline, height maximum, Mayday and overspeed call. Allow neither, the middle only, the outboard only or both sections to be released by each event. Give each region its own mean likelihood so its area alone supplies no advantage. Check each site alone, separate the broad drag distributions, and try all four extreme assignments of sustained glide to the two groups. Treat the latter as stress tests.
4. These comparisons concern detachment of recovered material. They cannot establish the time of initial cracking, stiffness loss, a control restriction, or movement of an intact surface. The recovery map gives no detection probability for material outside the locations searched.

### Checks on the site description and glide weights

The four corners of the glide mixture gave positive log comparisons on the registered map. The outboard location has an additional ambiguity. The [map registration](recovery-map.md) places it near 39° true, while a literal interpretation of the report's north-northeast is 22.5°. Repeat the integration moving only the outboard group to 1.3 statute miles at 22.5° true. Then use the literal reading of both site descriptions, placing the middle section at 3.8 statute miles at 337.5° true. Preserve all uncertainties, clock variants, points and seeds. The distances and bearings from the prose are approximations.

In addition to fixed glide shares, calculate an intentionally conservative bound. In each of the four timing regions allow a different joint mix of the two flight modes. Retain the within-region distributions of time, aerodynamic properties, weather and map error. Take the least favorable of the four mode-specific means for the later pair and the most favorable for each competing region. This is a test of the direction of the comparison. It does not describe a law of motion or allow choice of individual trajectories.

### Result

[Two-site calculation](elevator-sites.md) · [Interactive map and glide comparison](https://learjet60.danroy.uk/#view=analysis&section=sites&utc=1)

The natural log comparison for both groups separating after the lift decline, against at least one released by then, was 3.64 with broad drag assumptions and 50% sustained glide for each group. It was 5.28 with section estimates and glide shares of 10% and 5%. The corresponding eight-location values were 4.27 and 5.61. Changing only the glide mix had a larger effect than changing only the mass and drag distributions. The two sites still favored later separation when the glide mixture was allowed to differ in each timing region. This result assumes the within-region trajectory distributions and does not identify the initiating event.

## Horizontal tail and pitch response

Before refitting the disturbance, preliminary wing and tail calculations gave a reduction in restoring slope of about 0.24 per radian for one missing elevator, and about 0.18–0.31 when the outline, moment arm and vertical spacing changed. The published one-elevator comparison had allowed up to 0.46. The following tests compare these scales.

1. Use the weak initial derivative of −0.40 per radian. Apply a 0.50 s change with the equivalent balance shift fitted separately between −1.7° and 0°. Fit with all additional forces permitted, once with position-aligned velocities and again with velocities advanced by 0.21 s. Retain the 12.5 ms step, three search seeds, previous optima as extra starts and independent adaptive evaluation.
2. Test fixed reductions of 0, 0.18, 0.24, 0.32, 0.36, 0.40, 0.42, 0.44 and 0.46 per radian. Also allow the reduction to vary from zero to 0.32. These are sensitivity cases. Neither 0.32 nor the original 0.46 is a limit established for this aircraft.
3. Check the rectangular-wing reference, mirror symmetry, mesh refinement, lift and moment definitions and sensitivity to wing interference. Compare the partial cut, a complete elevator and removal of the entire left horizontal tail as a control. Allow for differences in initial loading and distinguish the steady restoring slope from the instantaneous pitching moment.

[Results and numerical checks](tail-plan.md) · [Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=stability&utc=1). Additional near-neutral cases and restarts were added after the initial results showed sensitivity to the starting parameters.

### Follow-up on initial stability and loading

The first profile held the initial slope at −0.40 rad⁻¹ and varied the immediate moment independently. To test that limitation, use the nominal plan view to compute the changes in lift and moment together. Preserve the range of initial tail loads used in the earlier mass and trim estimates (local lift coefficient −0.10 to −0.02). At each trial, set the total lift coefficient from the initial state. Recalculate the load lost with the surface at the same effective incidences. Include the change in lift slope and a quasi-steady pitch damping estimate. Check omission of that damping increment separately.

Probe initial slopes of −0.64, −0.40, −0.32, −0.28, −0.26, −0.24, −0.22, −0.20 and −0.18 rad⁻¹, using both velocity schedules. The last seven were added specifically to test what happens outside the earlier range. Also test the larger outline and moment arm that gave approximately 0.31 rad⁻¹, and whether a tail carrying very little load changes the result. These are conditional sensitivity tests. They cannot establish the initial stability or loading of N722BD.

## Right wing impression and the terminal attitude

The earlier fit compared the reported heading with a perpendicular to the span in plan. The illustration projected the right wing along the terminal path, but omitted longitudinal offsets. An initial comparison changed the perpendicular by about 1.5° when the leading-edge sweep was included in that illustration.

For the next fit, retain both sets of first-camera readings separately, the second camera measurements, both readouts and the earlier velocity and path constraints. Repeat the original span projection. Compare projection along the velocity, the leading and trailing edges of the main wing, a line to the top of the winglet, a direct nose azimuth constraint and omission of the reported heading. Use the previous assumed weight of 2° and repeat the edge and nose tests at 10°. Compare with the existing replay attitude. Treat the ground intersections as undisturbed rigid-body projections. The fracture sequence during contact and the agency's method of estimating direction are unknown.

[Results of the comparison](wing-mark.md) · [Interactive projection](https://learjet60.danroy.uk/#view=analysis&section=imprint&utc=1). The initial weighted heading comparison left a large heading residual. An additional fit held the nose azimuth exactly. The nose-to-path assumption was then removed and angular rates were allowed to vary.

## Cross-check of the weak-stability alternative

The nominal elevator cut in the linked-load calculation with initial slopes between −0.24 and −0.20 rad⁻¹ placed the onset between 17:48:09.67 and 17:48:10.30 UTC on both velocity schedules. These calculations were seen before choosing the following tests. Neither is an independent discovery of the event time.

1. Fit all eight combinations of a thrust change, gusts and drag-law adjustment at −0.40, −0.24 and −0.22 rad⁻¹. The initial thrust interval is the same for all combinations. Compare these conditional results with the original constant-thrust case.
2. Compare two sites alone if the recovered groups began flying separately **at the same instant**, between 17:48:08 and 17:48:12, or later between 17:48:12 and the last archived position. Also test 17:48:00–12 and 17:48:00–14.95 against the balance of the interval, and the short window against release after the Mayday or after the overspeed call. Normalize by duration in each case. Evaluate independent release times inside each window as a control. Preserve correlation in map and wind errors and the existing shared aerodynamic parameter. No assumptions about the other six groups enter. This calculation does not apply to an assembly that remained intact in flight before fragmenting later.
3. Freeze the early fit parameters at the 17:48:33 cutoff and project to 17:48:43. Compare the 12 subsequent archive observations for the linked elevator-loss cases, gradual trim, three steps and the flexible abrupt stability case. Check sensitivity to bank estimated from the flight path, and report failures over this interval. These observations had been examined in other studies. This is a test of extrapolation with fixed parameters.

### Follow-up on the fitted winds

The closest nominal fits at initial slopes −0.24 and −0.22 rad⁻¹ used nearly 5 m/s in both fitted wind components. A check of the 92 runs identified seven projected gust start times before the initialization time. The offset does not affect the −0.22 rad⁻¹ reference fit. The initialization in the original study includes the background wind but no gust.

To test dependence on the permitted forces, refit the two slopes and the slow continuous trim comparison on both time schedules. Allow changes in thrust and the same drag law in each. Vary wind limits from 0 to 2.5, 5 and 10 m/s per component and require a start within the integration interval. At 5 m/s also repeat with a lower thrust ceiling and no thrust increase, then separately require all changes in wind and thrust to begin at or after the initiating pitch disturbance. The upper wind setting tests sensitivity to the previous boundary. None of these limits was measured on the flight.

### Results of the sequence checks

[Methods, scores and limits](tail-load.md) · [Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=loss&utc=1)

In the nominal geometry example, the change of +0.241 rad⁻¹ brought an assumed initial slope of −0.22 rad⁻¹ close to neutral. At the fitted small tail load, the model could reproduce much of the initial descent when other forces changed. The prior wing and tail comparison had started at −0.40 rad⁻¹ or more negative. The close fit was sensitive to the assumed wind. Requiring the changes in thrust and wind to follow the onset retained relatively close fits and moved the inferred onset earlier.

The same example diverged from the archive during the next 10 s, ending about 231 m low on the position-aligned schedule. Continuous trim ended about 145 m low. All 360 comparisons using two separately flying elevator groups favored the later release interval. A later split of an assembly follows a different trajectory. No independent evidence currently identifies initial damage, the settings of the controls or a time of first fracture.

## Joint flight before the recovered groups separated

The location comparison assumes that the groups flew separately following departure from the airplane. The [early split demonstration](elevator-split.md) instead kept them together for 277.5 s, including 262.5 s of directed glide. That case used a parent mass per area of 5.245 kg/m² and a value of 4.50 kg/m² for the outboard group. The [subsequent mass estimates](elevator-mass.md) place both below the central ranges when the balance weight is present. No measured weights or fracture locations have been published.

### Protocol

1. Form assemblies only from the areas and masses attributed to the two recovered groups in the same construction draw. Exclude the inboard remainder. Compare weight retained with weight absent from the start. Report a central paired example and sensitivity to lighter and heavier choices. Check the published example first.
2. Test release at 17:48:09.71, from the aligned onset fit, and at 17:48:14.95. Start with 15 s of tumbling and use the earlier square-plate relationship, permitting variation in angle, heading of the lift plane and time to division. Use no separation impulse or sustained lift in the children. Compare fixed post-split drag assumptions for broadside or tumbling middle sections and aligned or tumbling outboard sections. Compare with immediate separation at the same times and a later release. Use the larger of the two horizontal misses as the objective, retaining 500 m as a descriptive comparison distance.
3. Test changes to the parent drag law, atmospheric reconstruction and recovery coordinates separately. Report fitted and transferred settings separately. Check close fits with an independent integrator and examine loads at the proposed split. The separation time is an input to the flight simulation. A fit cannot establish the occurrence or mechanism of a second fracture.
4. Examine whether freely rotating assemblies with the estimated mass and inertia sustain the required motion without prescribing a glide. Retain the earlier drop-test calibration and assess numerical sensitivity. The result is conditional on the aerodynamic and initial rotation model. Neither the mass draws nor the number of successful trajectories gives the probability of a sequence.

### Numerical design

Use the existing 200,000 paired construction draws. Select the nearest central example jointly in middle, loaded outboard and bare outboard mass per area, outboard area fraction, and both parent mass loadings, using the rank of each. Select lighter and heavier examples with both parent and all three component loading ranks targeted at 5% or 95% and the area fraction at its median. These are illustrative draws, selected independently of their landing points.

Use 1.28 and 0.75 × 4/π² as the two post-split middle drag coefficients. For the outboard group compare 0.015, 0.04, 0.10 and 0.75 × 4/π². Use the same drag options after hypothetical splits of the freely rotating bodies. This deliberately permits favorable combinations of fall modes that may be difficult to maintain.

For the earlier departure the first trial of eight low-spin, loaded assemblies gave a median final sampled time of about 123 s. Use 256 paired bodies in each of eight cases (two releases, balance weight present or absent and two initial spin and attitude distributions). Save candidate split states at 0, 0.2, 1 and 2 s, then every 5 s up to 1,200 s if still aloft, including the original 277.5 s. Repeat the first 64 cases with half steps at the first departure time. The two-group calculations assume both children inherit the parent's center-of-mass velocity. A separate check should include the contribution of rotation to each child’s velocity.

### Follow-up after the first flight calculations

The free-flight grid omitted split candidates with the center less than 3 m above the site elevation after two offset tip centers were found below ground with a positive assembly height. The two children now have identical sample times for both velocity treatments. No case was rejected based on a landing distance.

The nominal directed glides in the 240-case search used the complete range of each stated plate relationship. All three central cases within 500 m of both sites for release at 17:48:09.71 used lift-to-drag ratios above 5. The earlier demonstration had limited this ratio to 5. Repeat that limit on both angle branches. For the three successful combinations also minimize the imposed glide duration subject to the two 500 m constraints. Check the effect of small fixed changes of direction, angle and duration. Repeat searches with different starting points where the first two starts differed by more than 25 m or the best value was within 50 m of the reference distance.

Use the example with the middle section broadside, the balance weight present and an outboard drag coefficient of 0.04 for the main display. It is an example selected after seeing the results. It permits comparison with a later direct release meeting the same criterion for the same sections and drag coefficients.

### Results of the combined-section test

[Detailed results and methods](assembly.md). At 17:48:09.71 three of the 16 central combinations could place both groups within 500 m under the prescribed glide, including when the lift-to-drag ratio was limited to 5. Releasing the example directly at 17:49:06.50 also gave a close fit. During the final 5 s before the earlier fitted division the resultant aerodynamic force remained close to the assembly weight. The calculation identified no trigger for division.

The smallest larger miss was 7.18 km in 2,048 free flights across two release times. In response to the difference from the fitted glide, a further 512 flights held the construction and post-division drag identical to the displayed example and included every whole second of possible division. The smallest larger miss in that comparison was 7.32 km. The two experiments differ in their treatment of the motion of the combined section. The calculated rotations are sensitive to low-speed plate assumptions and the unknown balance point.

The early aircraft response example represented lost effectiveness of a complete left elevator. The combined-section calculation excludes the inboard remainder. Whether they could describe a single failure depends on how much control remained after a partial fracture.

## Extent of the initial separation

### Protocol

Test the compatibility of the assumed loss of an entire left elevator in the aircraft response calculation and the smaller piece in the two-site calculation. Keep the remaining inboard portion fixed, carrying lift. Exclude a jam, a freely moving remnant, and damage to the linkage from this specific calculation. The recovered pieces do not establish the condition of any part that remained on the airplane.

1. Transfer the inboard separation position of the light, central and heavy constructions in the [combined-section study](assembly.md) to the [tail plan](tail-plan.md). Measure it as a fraction of elevator span. As a check, find the cut line by matching the estimated lost area instead. The two drawings and scales are independent approximations. Also test the 30% semispan case already reviewed and a complete left elevator.
2. Use the same nominal center of gravity, tail height, initial load limits and Mach correction as the [linked response test](tail-load.md). Compare panel refinement, both methods of selecting the partial cut and the intact and complete-loss controls. Recalculate the force, pitching moment, static stability and pitch damping together.
3. Repeat the aligned and advanced-velocity motion fits at initial pitching moment derivatives of −0.40 and −0.22 rad⁻¹. Include initial slopes close to neutral after the change and slightly positive after the change. Examine lighter and heavier assumed tail loads and repeat selected fits after withholding the velocity messages in the position gap. The archive lacks positions from 17:48:00.90 to 17:48:13.34, but the granular feed has both horizontal and vertical velocities there. An earlier version of this protocol incorrectly described the velocities as missing. Verify numerical scores with independent integration. Continue selected flights through the next 12 messages without adjusting the parameters.
4. Compare the cases using both the early fit and the subsequent observations, with the same limitations on wind and thrust as before. No static margin, control input, failure location, or date of a fracture can be measured by varying modeled derivatives.

### Lateral motion check

The initial partial-loss calculations suggest another comparison. The archived track stayed close to 99° for much of the early descent. The longitudinal fits use groundspeed, rate and height, leaving direction as a separate check. A partial absence of the left surface could also generate a rolling moment. This check is exploratory and was added after examining the track and initial longitudinal results.

1. Extend the strip-force calculation to roll moments and antisymmetric flow from roll rate. Test zero rolling moment for symmetric incidence, the mirror image of each cut and an independent reference for roll damping. Compare the calculated moment from a left cut to the change in rolling moment from the same cut on the right. Include both the wing and the tail.
2. Use the fitted motion as input to a linear roll response. Keep damping, inertia, and an opposing moment separate. Estimate the change in track from the bank increment compared with the same motion at zero incremental bank. Check the sensitivity to plausible changes of the assumed inertia and damping and report the degree of cross-coupling omitted. Include a quantity that can be evaluated without assuming inertia or control authority.
3. Compare the observed ground track and projected horizontal motion over the same interval using the two public feeds. Do not use the receiver clock uncertainty to force agreement. The initial turn, wind, sideslip, pilot or automatic inputs, yaw damper and asymmetric damage are unknown. This calculation cannot establish a control input or rule out a loss of elevator authority.

### Mass and center-of-gravity correction

While setting up the lateral test we identified a missing term in the previous linked response. The calculation removed the aerodynamic contribution of a surface while keeping the aircraft mass, inertia and reference point fixed. Physical separation would remove mass aft and left of the reference point. The earlier results are retained as a control for loss of aerodynamic effectiveness alone.

Before calculating the effect on the fit, use the mass, fore-aft offset relative to the hinge and spanwise balance point of the combined section from the same central construction used for the landing test. Compare the estimated assembly with and without its balance weight. Test the span and area mappings and the possibility that the inboard section remained aboard but became ineffective. Use the previously assumed height relative to the wing and the same half-second transition for mass and aerodynamics. Treat the change of the reference point, mass in the force equation and inertia separately from structural impulses. Use a zero-mass control and a sensitivity calculation for the moment arm.

Compare the two velocity schedules at initial slopes of −0.40 and −0.22 rad⁻¹, and at or near the much weaker slope needed for the fixed-mass calculation to finish at +0.02 rad⁻¹. Permit both the previous initial tail loads and lighter loads extending to zero. Recheck the 12 subsequent reports for selected examples. Test the dependence of the incremental rolling moment on the lateral shift. The weights and fracture lines are unmeasured.

### Brief change in direction near the top of the climb

Inspection of the granular feed after the initial track comparison showed a shallow maximum in direction near 17:48:10, a minimum near 17:48:13 and a return to approximately 99.3° near the highest archived geometric position. A 0.1° difference between two accounts of the minimum suggested a rounding check. This is an exploratory test selected after seeing the pattern.

Use 1.5 s averages centered at 17:48:07.00, 10.00, 12.65 and 15.60. Repeat with 1 and 2 s windows and vary the centers together by up to 0.3 s. Use the receiver offsets obtained outside the gap. Test whether the ADS-B Exchange values can be reproduced by unit-knot east and north components with two output precisions. Examine differences in transverse speed, the effect of the two rounding stages and the scale of the reported accuracy category. Check whether the later direction change from the open archive survives use of the same component model. Do not assume that chart formats are independent, that the signal measures bank or that a velocity reversal dates a failure.

### Cross-check using position cells

The small change remains in the reported velocity after accounting for display rounding. Its scale in transverse velocity is smaller than the 3 m/s threshold of the accuracy category in the records. Use the high-rate positions as a separate measurement of the shape of the path. They may share navigation errors with the velocity data.

1. Match the coordinates from ADS-B Exchange and adsb.lol to the even and odd grids of airborne compact position reporting. Count ambiguous or incompatible points. Use half of one grid step in each coordinate as a rounding cell. The cell accounts for encoding alone. It is not a bound on actual position error.
2. Consider the interval 17:48:05–17 and the earlier comparison interval of 17:48:14.95–32.98. Vary endpoints nearby. Test a straight line, a quadratic curve of small slope, and the curve implied by integrated granular velocities. In the latter calculation use the velocity shape while allowing an overall translation and small change of bearing. Test the established timing alternatives. Measure the extra transverse error, in meters, needed to reach the cells.
3. Compare direction changes over intervals with matched endpoints. Examine the effect of adding small position errors. No position result can locate a fracture or uniquely determine wind, attitude or control operation.

### Follow-up on the motion fits

After the three initial searches and the first set of restarts, the largest reduction in the independent score was 30.10 in the fixed-mass set and 5.96 in the departing-mass set. Some searches with the extended load range still ended slightly above the score with the narrower range. No score is assumed to be the global minimum.

For the three central geometries, compare the two cases of physical separation and the fixed-mass control. Repeat both velocity schedules for both limits on the initial tail load at the fixed initial slopes, at the initial value giving +0.02 rad⁻¹ before a mass correction and where applicable at a value adjusted for the expected reference shift. Reuse starting points across both clocks, the three mass assumptions and the two tail-load limits. Include neighboring final slopes and reevaluate the earlier result. Keep the score calculated by the adaptive integrator. Extend the comparison to the next 12 reports for both load ranges, without using the later errors for fit selection. Keep the tests of the more stable −0.40 rad⁻¹ reference separate from these continuations.

For the lateral comparison, use the same fitted parameters. Compare the predicted *increment* with the entire observed change only as a zero-background example. Examine the position cells as well as mean velocity. Test a free overall direction offset, an unknown constant bank offset and a counteracting roll moment separately. Quantify the dependence on radius of gyration, roll damping, the shift in the center of gravity and kinematic assumptions. The motion of the airplane that would have occurred without the hypothesized change is unobserved.

### Findings from the partial-loss and lateral comparisons

- The [two central outlines](partial-loss.md) removed 63% and 73% of the whole left elevator's estimated effect on restoring slope. Departure of the assumed 8.142 kg shifted the reference by 7.64 mm forward and 1.60 mm right for the span mapping at 8,750 kg. The weight, load and cut line have not been measured.
- The fits that assumed physical separation of the two sections could approach the earlier whole-elevator fit if the initial restoring moment was unusually weak or the tail load was close to zero. The [96 extended cases](partial-loss.md#5-motion-following-the-fit) all predicted too high a descent rate at 17:48:42.96, even with a second projection for bank.
- The [brief change in reported direction](direction-check.md) near 17:48:10 remained after allowing for display rounding. The signal was small compared with the velocity accuracy category. The 24 position cells admitted a straight path.
- Over the following interval, [132 unopposed calculations](rolling-moment.md#3-conditional-roll-response) yielded a greater rightward change in track than observed. Lateral wind, direction before the change, control inputs and the damaged airplane's stability are uncertain. The discrepancy cannot identify the action of either pilot or a specific aircraft system.

No separation markers, clock corrections or aircraft attitudes were inferred from these conditional fits. The [sequence assessment](hypotheses.md) continues to favor separation of the recovered groups during the descent. It does not establish that the descent caused the failure or identify the event that initiated the descent.

### Speed error and the subsequent easing of the descent

The [partial-loss extensions](partial-loss.md#5-motion-following-the-fit) gave two discrepancies of the same sign in all 96 cases at 17:48:42.96. Groundspeed was too low and downward speed was too high. With the inferred force tilt the horizontal errors were −36.6 to −3.5 m/s and the vertical errors were −102.9 to −16.9 m/s, using upward velocity as positive. This suggested a check on whether the error in thrust or drag alone could account for the overprediction of descent rate. The following comparison is exploratory. The later motion has already been examined.

1. Keep each early parameter vector and its entire state at 17:48:33. Reproduce the original continuations, including those for gradual trim, three stages and an abrupt stability change. Include both force projections and receiver schedules. Do not discard models that agreed poorly with the early motion.
2. Impose only the **change** in observed groundspeed from 17:48:33. Use a smooth fit to the Flightradar24 speeds with each of the two earlier timing assumptions. Check a different smoothing scale and the open archive. Do not readjust the initial state, vertical velocity, height, force tilt, pitch moment or wind to reduce the subsequent errors.
3. Calculate the additional force required along the relative air velocity or the modeled longitudinal axis through the center of gravity. In a separate test let it pass through the original center to account for the change of reference. Use a purely horizontal acceleration as a limiting comparison. Report the acceleration actually required. The prescription is a diagnostic, with no guarantee that the force could be achieved or would leave the pitch moment unchanged.
4. Compare the direction and size of the resulting vertical-rate errors and RMS errors in height and rate for the same 12 reports. Account for the use of the later trajectory to estimate force tilt. Check the numerical integration and the relation between the accumulated acceleration and the imposed speed change. If the vertical discrepancy persists, examine what further *change in force or moment* would be required. Do not infer a specific input, control position or damage state from an equivalent moment.

The [completed speed check](speed-check.md) reduced the final groundspeed discrepancy to within 1.76 m/s in all 96 settings when using the granular cubic and an added force along the air path. The vertical-rate discrepancy increased in every case for both force projections. A correction confined to that force cannot explain the observed change under the assumptions tested.

**Next question.** If the record remains unchanged, test a change in pitching moment or normal force after 17:48:33. Specify the number of fitted parameters and reserve later reports for comparison. Distinguish an equivalent change in moment from the actual state of the elevator, stabilizer or autopilot. The [evidence priorities](research-review.md#remaining-evidence-priorities) remain open.
