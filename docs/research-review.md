# N722BD investigation review and research plan

**26 December 2026 · Independent analysis · All times UTC unless labeled otherwise**

Review interval from the [23 December study revision](https://github.com/danielroy96/learjet-60/commit/35e1d3d) through the [radar and confidence revision](https://github.com/danielroy96/learjet-60/commit/188e0de). The [31 intervening commits](https://github.com/danielroy96/learjet-60/compare/35e1d3d...188e0de) changed 374 files. This review distinguishes observations, agreement between calculations and evidence capable of discriminating between causes.

## State of the investigation

The [NTSB case page](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) listed an ongoing investigation on 26 December. The [docket](https://web.ntsb.gov/Docket/?NTSBNumber=ERA27MA026) was unreleased. The [preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) remains the basis for the communications, site and component identifications. It records a damaged cockpit voice recorder under evaluation at the time of publication. No flight data recorder was installed. Neither the onset of any control impairment nor the time of the first fracture is documented.

## Results of the review

**Separation of the recovered elevator groups during the descent remains the better fit. The sequence is model dependent.** The motion does not establish the time of the first control impairment or fracture. The initiating event and the reason for separation remain undetermined.

| Subject | Result and qualification |
| --- | --- |
| [Trajectory and clocks](velocity-timing.md) | Reacquired the archive and granular data. The recorded 2,925 ft loss over 21.05 s and 99.2–99.9° track range agree with the trace. Integrating the horizontal motion gives 29.70–29.73 s for the final 29.75 s of archive time. The NTSB discrepancy of 9.25 s remains unresolved. |
| [Vertical reports](vertical-timing.md) | The public RealTraffic height analysis reproduced the five direct geometric height comparisons. All 93 uniquely paired geometric rates matched the granular file. Thirty-two granular rates lacked such a match. The effective horizontal offset did not transfer reliably to vertical motion. |
| [Weather](radar-times.md) and [debris radar](debris-radar.md) | Rebuilt atmospheric samples from NOAA HRRR fields, checked the radar volumes and reproduced the 16.5 and 27 dBZ values at 11 km. The debris calculation recovered 21 of 820 synthetic cases under its nominal filtering assumption. The absence of a convincing echo has little discriminatory value. |
| [Pitch and stability](onset-timing.md) | Reproduced all 93 original fits. Corrected the pitch change to 19.03° over 17 s and separated that change from the autopilot command limit. Rechecked the [transport analogy](tail-damage.md). A 16% area fraction and a roughly 5% contribution to the measured static margin increment are different quantities. Neither is a measured Learjet derivative. |
| [Response to different initial conditions](onset-timing.md) | Refit the models with the additional velocity reports, an earlier start and a shorter integration step. An independently implemented solver gave similar scores for gradual trim and a sudden transition to slight instability. A single abrupt change with stability retained fit poorly. |
| [Fragment motion](elevator-order.md) | Repeated the joint fit, retested [tumbling](tumbling.md), [mass sensitivity](elevator-mass.md), wind and position errors. The new individual fits weaken the case against an early middle section. The timing of first detachment is poorly resolved. The model cannot determine when control effectiveness changed. |
| [Ground contact](final-gap.md) and [camera checks](visual-evidence.md) | Repeated the terminal orientation checks. The earlier site alignment introduced an artificial acceleration by applying about 11 m of map correction in the last 0.40 s. The replay now distributes that display correction over 7.11 s before the final fix. The terminal projection uses constant velocity. The archive, timing and physical calculations retain the original positions. |

The review covered the full intervening change set. Reproduction of a stored result does not validate the assumptions used to generate it. This was not an independent reconstruction of every raw media file, lightning product, FAA service entry, model geometry or synthetic trial. The investigation records, the public receiver files, meteorological fields, fitting code and representative simulations are the basis of the conclusions above. Outstanding evidence is prioritized [below](#remaining-evidence-priorities).

## Review scope

| Work since 23 December | Principal question for verification |
| --- | --- |
| [Surveillance and clocks](last-position-time.md), [IDENT](receiver-check.md), [other records](additional-records.md) | Which fields and messages are genuinely independent? Can the last position be timed without moving the ATC calls? |
| [Local winds](assumption-checks.md), [lightning and audio](lightning-clock.md), [visible light](lightning-video.md), [radar search](debris-radar.md) | Could the instruments have detected the proposed event? |
| [Lift history](lift-history.md), [pitch](pitch-model.md), [partial recovery](pitch-recovery.md), [gusts](combined-upset.md), [slow changes](slow-change.md) | Which quantities were inferred from trajectory curvature? Which depend on stability and control assumptions? |
| [Tail damage](tail-damage.md), [mass estimates](elevator-mass.md), [tumbling](tumbling.md), [section motion](section-fall.md), [wreckage drag](wreckage-drag.md) | Are analogs, model inputs and measurements on N722BD clearly separated? |
| [Late pieces](late-pieces.md), [shared errors](shared-release.md), [release intervals](release-spread.md), [positions](position-error.md), [changing drag](stall-drag.md), [combined model](combined-release.md) | Do the landing sites distinguish one early elevator section from a common late release? |
| [Ground evidence](debris-field.md), [camera fits](zoom-bank.md), [roll](final-roll.md), [last interval](final-gap.md) | Are orientation, displacement, elapsed time and the limits of the video fit consistent? |
| [Aircraft](aircraft.md), [cockpit](cockpit.md), [site](terrain.md), [lighting](light-and-fire.md), [playback](playback-speed.md), [controls](interface.md) | Do the replay, analysis, report and film distinguish recorded data from rendering choices? |

## Research sequence

1. **Check the archive and the published models.** Compare the study against the current NTSB record, the position and velocity messages, the original wind tunnel figures and the NOAA radar volumes. Repeat the fits separately from the files served by the site. Track numerical reproduction separately from validation of the physical assumptions.
2. **Test one early elevator group at a time.** The previous fixed-time comparison placed both groups within the same six seconds. A favorable fit for the pair late in the descent cannot on its own exclude one group leaving earlier. The test below uses the same locations and atmospheric model.
3. **Test the transfer of stability estimates between aircraft.** Check the slope, units and configuration of the wind tunnel data. Separate static margin, the change in pitching moment due to damage and the remaining elevator authority. A numerical comparison with another aircraft requires explicit limits.
4. **Seek discriminating observations.** Prioritize the earliest original timestamped surveillance messages, calibrated footage, measured component geometry and fracture surfaces. Compare any new observations with predictions made without using them. Keep recorded radio times and receiver times separate pending a clock tie.

### Protocol for the single-group comparison

Recorded before the new fits. The two outcomes are the release times of the middle section (group 1) and of the two outboard pieces represented by a single location (group 5). No result from this calculation can date the onset of damage to an attached surface.

- Keep the six other recovery groups in their existing common sequence. Give each elevator group its own uniform time between 17:47:40 and the last archived fix, 17:49:32.75. Keep the shared wind, map displacement and drag distribution. This changes only the timing assumptions for the two elevator groups.
- Restrict either group separately to a six-second interval centered at each of the 13 times used in the [published comparison](combined-release.md#the-elevator-at-each-time). Leave the other elevator group free. Use equal time density, with partial cells at the edges. Retain the unconstrained fit as a reference. Integrate over the unknown wind and other shared errors for each comparison.
- Compare the natural logarithm of each integrated likelihood with the largest value for **the same group**. Report the peak, descent onset, Mayday and overspeed comparisons, the spread across repeated runs, and the effect of applying the estimated masses with less gliding. Use the original study's descriptive breaks at 3 and 5 log units solely for comparison. They have no calibrated interpretation as probabilities or significance thresholds.
- Check normalization against a time-independent likelihood, compare with direct enumeration on a small grid, and compare runs with independent random seeds. Retain conflicting or weakly resolved results. All calculations reuse the same recovery locations.

### Protocol for checking the velocity timestamps and the last 0.40 s

The [receiver comparison](receiver-check.md) and [time study](last-position-time.md) were already available, including the final per-field timestamps. Inspection of the existing replay showed an approximately 11 m discrepancy between constant-velocity projection and the assumed contact point. The following checks were specified before fitting the velocity time offset.

1. Independently compute elapsed time along WGS 84 geodesics from 17:49:03 to the last fix. Use the archive speed field, then the timestamps of individual speed messages in the granular Flightradar24 file. Align the latter by the median offset of coincident **positions** from 17:48:00. Integrate the velocity between reports and state how the unobserved end is handled. This is a comparison of different receivers of the same aircraft broadcasts.
2. Compare changes in position with integrated east and north velocity over approximately three seconds, using all available start times. Fit a single effective offset from −1 to +1 s in 0.01 s steps using the median horizontal error for windows between 17:48:36 and 17:49:03. Reserve the subsequent windows through 17:49:32.75 to check the result. Repeat with two and five seconds and show the zero-offset comparison. Windows overlap. Neither receiver establishes absolute UTC error.
3. Evaluate the existing interpolation analytically. Compare it to constant velocity relative to the modeled contact site. Quantify displacement, speed, direction and the artificial acceleration from registering the track with the site. Distinguish camera calibration, aircraft motion and map alignment. Retain the received observations without adjustment. A display choice cannot establish an actual maneuver or resolve the disagreement between the NTSB and archive clocks.

### Remaining evidence priorities

| Priority | Evidence sought | What it could distinguish |
| --- | --- | --- |
| 1 | FAA target reports with time of applicability, position and velocity quality, and station logs | A receiver offset, a stale velocity field and the unexplained 9.25 s discrepancy |
| 2 | Recorder specialist’s report, synchronized microphone and radio timing, trim actuator and control linkage findings | Controls operating before the descent, a later attempt at recovery and evidence of pre-existing damage |
| 3 | Fractography, measured masses, centers of mass and dimensions for each elevator piece, surveyed recovery coordinates | Initial failure versus subsequent fragmentation, and whether the required glide or drag is physically credible |
| 4 | Type-specific static and dynamic stability derivatives, hinge moments and test data at the estimated condition | How much an elevator loss, jam or free surface could change pitch stability and control authority |
| 5 | Original camera files with exposure and readout timing, surveyed control points and surveyed wing mark | Terminal direction, bank and the timing of contact. These observations alone are unlikely to time the onset of damage |

Reopen the sequence assessment if a source identifies a component at an earlier time, dates damage independently of the landing positions, or materially changes a transfer assumption. Record contradictory observations and retain the original time bases.

### Follow-up after the single-group fits

The outboard maximum occurred at the last of the 13 times originally specified. An additional check used two new unrestricted chains, six-second windows at one-second intervals throughout the model and a direct integration of their mass. This step was exploratory. It also showed why an individual section and the first of either section require different tests.

Before recomputing the fall library or fitting the joint comparison, specify two further checks.

1. **First of either group.** For each pair of times, integrate over the common wind, map and drag parameters. Compare the mean likelihoods on either side of the estimated onset of the lift reduction (17:48:12), maximum geometric height (17:48:14.95), Mayday (17:48:29) and overspeed transmission (17:48:39). The event on the earlier side is that at least one group separated by the stated time. Account for the larger area of the earlier region under two uniform time distributions. In separate trials, move the start from 17:47:40 to 17:48:00 and the end from the last fix to the last call. Then move both limits. These are prior sensitivity tests. The final radio call places no physical limit on separation.
2. **Launch velocity.** Recompute the drag and glide libraries, changing only the horizontal velocity at release. Use the [0.56 s effective alignment](velocity-timing.md) found in the turn. Retain the original launch coordinates, heights, vertical speeds and reported time bases. Hold the last velocity where extrapolation would otherwise be needed. Repeat both choices of elevator mass and glide assumptions, with the same seeds as the unadjusted case. Compare the fitted times, scores at the four landmarks and sensitivity to the chosen time limits. Report any change of sign or change comparable to the difference between the mass assumptions.

Neither comparison can identify which event caused another. In particular, the onset of damage to an attached elevator may precede separation of either recovered section.

### Checking the proposed initiating mechanisms

The 26 December reproduction returned all 93 [original mechanism fits](slow-change.md) at the published precision. Those fits assumed the position and velocity in each archived row applied simultaneously. The relative age of velocity measured in the turn provides an external sensitivity test for the earlier interval from 17:48:10 to 17:48:33. Specify the following before refitting.

- Compare the original report times against an advance of 0.56 s in horizontal velocity and a separate test advancing both velocity channels by 0.56 s. Keep the 17 original heights, start state and physics. No vertical delay has been measured by the horizontal check.
- Replace the velocity channels with the more frequent Flightradar24 velocity messages, retaining their individual timestamps and aligning by the median position offset. Test both the aligned times and an additional 0.21 s advance. Preserve the total weight of each channel so that a denser stream does not overwhelm the height observations. The source of the vertical rates may differ.
- Include a gradual trim change, one abrupt change with stability preserved, neutral left elevator loss, two and three steps, loss with the weakest and a stronger initial stability, sudden loss of stability, and the wind tunnel comparison. Retain the three levels of additional effects from the earlier study. Report scores and changes of ranking. The existing screening value of 9.1 was selected under different sampling assumptions and will not be transferred as an exclusion threshold.
- Check that unshifted scores reproduce the published values and that interpolation at individual message times agrees with direct evaluation of the trajectory. Use the same solver and parameter bounds for the comparisons. A close fit alone does not identify a cause.

### Vertical rate and initialization checks

The first 135 timing fits reproduced the original cases. In some fits the permitted disturbance starts before the solver initializes the aircraft at 17:48:10. A fractional change is present at initialization in those cases, with no prior dynamics. The starting height and velocity also came from a smoother that used later records. The following tests address both limitations. They were specified after inspecting the fits and before evaluating these comparisons.

1. **Vertical rate.** Match individual velocity messages to archive rows by time (within 1 s after alignment), track (0.1°) and speed (1 kt) without examining vertical rate. Retain unique matches and count how often each non-substituted field agrees exactly, including how often the two fields differ. Do not assign an avionics source based on correspondence alone.
2. **Vertical displacement.** Integrate the geometric rate and the granular vertical rate over 2, 3 and 5 s spans between geometric height samples. Use 17:48:36–17:49:03 to estimate a constant relative timing offset by median absolute height error, searching ±1 s at 0.01 s intervals. Check the result on the earlier 17:48:13.34–17:48:33 interval. Exclude saturation and prohibit extrapolation. Report zero, horizontal-derived and fitted offsets. Check pressure and geometric rates against their own heights separately. A vertical delay inferred on one segment need not apply on the other.
3. **Earlier start.** Start the pitch simulation at the last available archive sample before the gap, 17:48:00.90, with its measured state and the same error bounds. Integrate before the earliest allowed disturbance at 17:48:06. Use additional individual velocity reports across the gap, and separately omit them from the score. Keep the 17 height observations and the original limits on changes in trim, thrust, drag and gusts. Repeat with and without the 0.21 s advance of the individual velocity reports. Compare gradual trim, an abrupt change with stability retained, abrupt loss of stability, the two initial stability assumptions for elevator loss, the transport comparison, and multiple steps. Retain failures and large search discrepancies.
4. **Numerical accuracy.** For each original best fit and the new earlier starts, evaluate the same parameters with successively shorter time steps. Check that an apparent difference between mechanisms exceeds changes from discretization, timing and the starting state. Distinguish evaluation from reoptimization. These studies compare response shapes, not the probability of a component failure.

### Follow-up to the initialization and vertical checks

No early row had a unique velocity match under the horizontal signature rule. The time offset minimizing the median vertical displacement error changed with the analysis interval. The new earlier start returned similar leading fits, but recomputing the abrupt stability case at shorter time steps changed its misfit appreciably. Two follow-ups address these specific findings.

- Compare the Flightradar24 rates against the geometric and pressure rate series identified in the public RealTraffic chart. Estimate relative time from unique horizontal position matches (within 2 m and 1 s). Within each rate channel separately, pair reports uniquely within 0.2 s after this alignment. Check 0.1 s and unshifted clocks. Choose by time alone, report unmatched counts and keep only summaries.
- Repeat the three leading families, the single step, and the constrained elevator comparisons with a shorter integration step. Keep the same physical bounds. Reevaluate the earlier best parameters, refit at higher resolution and compare with an independent adaptive integration at fixed parameters. Separate errors of discretization from local optima. A fitted change to weak instability is physically different from remaining marginally stable.
