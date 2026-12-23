# Could those components have separated during the dive?

**This is a sensitivity study.** The [NTSB preliminary report, pages 4–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) identifies recovered material and its approximate locations. It gives no separation times, fragment masses, orientations or measured paths through the air. Recovery may differ from first ground contact. A match in this study cannot establish a failure sequence.

## Observations

The eight small dots at the ends of the leaders in Figure 4 are the comparison targets. We [matched the map and its inset to USGS imagery](recovery-map.md). Differences from simply using the printed scale bar reach 108 m. These are approximate recovery markers with unknown original plotting error. A marker represents a recovery group. The two outboard left elevator pieces at site 5 share a single target. They might have arrived separately. No side is assumed for the unidentified aileron skin. The model does not infer which component produced unidentified fragments.

We used ground tracks, speeds and geometric heights in the [adsb.lol flight archive](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0). All model times follow that archive's UTC clock. The NTSB's final reported time differs by 9.25 s. The last navigation integrity category is zero. Neither timestamp nor the last positions should be treated as exact.

## Watching a separation

Choose [Separations](https://learjet60.danroy.uk/#view=flight&partSpan=fit&release=1) to see one row per recovery group, ordered by model time. Select a name, clock or diamond to place the 3D replay at the release. Drag anywhere in the rows to scrub time. **All 8** fits every release on screen. [**4 s**](https://n722bd.danroy.uk/#view=flight&partSpan=focus&release=6) shows the selected group at quarter speed by default. In the base model, groups 8, 6 and 7 are spaced just 0.25 seconds apart. **90 s** restores the full last 90 seconds of tracking. Simultaneous releases appear on the same vertical line. Arrows at the edges point to releases outside the window.

In **4 s**, the oblique and overhead cameras frame the selected interval. The initial oblique view looks across the direction of travel. The top view remains north up. In [this example, two seconds after release](https://learjet60.danroy.uk/#view=flight&partSpan=focus&piece=6&t=64168.25) the fixed cyan diamond marks the selected release. The numbered markers follow the simulated parts and the aircraft continues on the recorded track. Choose **All 8** or **90 s** to see the wider area again. Follow cameras and the dedicated recovery comparison map keep their own framing.

The [camera fit](../src/framing.js) includes the archive fixes, interpolated ends of the window, and paths within the window for displayed groups separating during it. It allows for different distances to the camera and for the on-screen controls. We change the camera position and direction with no scaling of aircraft, fragments or terrain. The detail inset remains magnified. At narrow scales, a dashed line to the ground can continue beyond the edge of the screen.

The [flight events row](https://learjet60.danroy.uk/#view=flight&partSpan=90&release=1) shows selected ATC reports in violet and ADS-B observations in amber. Select a dot to go to that time. The label at left names the last of those events at or before the cursor, or the high point if the cursor is earlier. The number at right gives elapsed seconds since that event, with a minus sign if it is still ahead. Select the event name or the signed time to compare the chosen group with all six events.

For example, in the base model the middle elevator section separates 5.50 seconds after the bank report and 13.50 seconds before the last transmission. In the early-release example, it leaves 14.05 seconds before Mayday. These differences assume the published radio and archive clocks can be compared directly. The [radio clip check](time-check.md#why-not-use-the-public-radio-clip-to-set-the-clock) gives a reason to avoid using playback time to infer a position.

With the plot focused, use the arrow keys to step by 0.25 seconds or by 0.05 seconds in **4 s**. Home and End go to the edges of the window. **Stay with jet** and **Watch group** start separate camera replays. The displayed hundredths of a second let the clocks line up across views. They do not indicate how accurately a separation can be dated.

Select a number on the [replay timeline](https://learjet60.danroy.uk/#view=flight&release=1). The dotted leader ends at the model time. Labels move sideways to accommodate nearby or simultaneous releases. A shaded interval shows times with at least one landing within the selected distance in that run. Fixed-time comparisons have no such interval.

In the 3D and overhead views, hover, focus or select a number. A cyan ring marks the interpolated aircraft position for the fitted release. A dashed line drops to its ground projection. The thicker cyan line covers the same time intervals as the chart shading. The ends of each interval are the first and last consecutive tested times where a trial met the 500 m landing criterion. Separate intervals remain separate. The line joins fixes between them for display. It gives neither a probability nor an error bound on the flight path. A fixed-time alternative or a failed fit can have a ring with no shaded stretch.

The full flight and Florida views group the eight markers into a shortcut because the time differences can be smaller than a pixel. Select it to open the first fitted release in the last 90 seconds. The following camera already centres on the jet or the moving fragment, so this view omits the map ring.

Open [Elevator timing](https://learjet60.danroy.uk/#view=flight&compare=1) to compare the same instant with the two elevator groups still attached or in flight. **Early** and **Later** both assume gravity and drag. **Early glide** starts from the same high point as **Early** but lets each group sustain lift for [up to 165 seconds](glide-duration.md) after a delay of 15 s. The six other recovery groups keep their independent base fits. The two elevator rows show the modelled height above the site, then the final horizontal miss. The estimated [dynamic pressure](airspeed.md) beside the model time is at separation. The number beside the current chapter is at the playback time, shown only within the studied interval.

Switching cases pauses at the current moment. **Watch tail** starts just before the selected release and follows the aircraft in slow motion. **Event log** keeps that same simulation and returns to the full list of events. **Return to separate fits for all eight** restores the base model. All three cases prescribe the same reconstructed flight path. They do not predict how losing an elevator would change the aircraft’s motion.

In Flight replay, **+ Separations** enables the chosen simulation and adds its eight estimates to the event log. The cyan **Model** entries identify assumptions. Choose **ATC calls** with separations enabled to compare those estimates with the radio calls alone. The unresolved [clock offset](time-check.md) can change the apparent order of nearby radio and model events.

**Watch separation** follows the part at quarter speed. **Stay with jet** follows the aircraft through the modelled releases. [This example](https://learjet60.danroy.uk/#view=flight&cam=follow&roll=1&clouds=1&shedding=1&t=64147.3&speed=0.25) combines the base model, inferred bank and illustrative clouds. Rewind to restore the pieces. The [aircraft note](aircraft.md) describes the uncertain component outlines and the groups with no known attachment point.

**Slow motion** opens the [first 100 ms](separation.md) for groups 1, 2, 5 and 7. This uses a moving reference and the same component meshes. The short view does not model fracture or collisions.

**Landing map** opens a [north-up view of the selected path](https://learjet60.danroy.uk/#view=fragments&cam=map&release=5). Drag the timeline to watch the solid path replace the dashed prediction. The arrow marks aircraft position and track. Select **Compare landing** to inspect the [calculated endpoint beside the recovery marker](https://learjet60.danroy.uk/#view=fragments&cam=map&mapEnd=1&release=5). Select the blue landing label to advance to ground contact, or the yellow recovery label to inspect the NTSB locations. When visible, the white ring represents the approximate size of the printed dot. We do not know the original plotting error.

The Fragments download includes all eight trajectories, the release time in UTC seconds after midnight and approximate coordinates for each model sample and recovery. East and north displacements are relative to the published impact coordinate. CSV precision supports recalculation and conveys no survey accuracy. Fixed pairs use the chosen comparison time for groups 1 and 5, while the others keep their base fit. The columns `glide_delay_s`, `glide_bearing_true`, `glide_lift_drag` and `glide_duration_s` apply to the [gliding examples](glide-duration.md). Duration counts the time under lift, starting at the end of the delay and ending at contact or when lift stops. The two columns `beta_after_kg_m2` and `change_after_s` apply to the [changing drag example](changing-drag.md). Empty fields indicate that a parameter does not apply.

## Forward calculation

1. Sample 700 possible releases over the final five minutes of available positions. Spacing is one second to 17:47:19.75 UTC and 0.25 s thereafter, through 17:49:32.75. Use the interpolated aircraft position and horizontal velocity, with a five-second centered geometric height derivative shortened at the end. Assume no initial impulse. All paths start at the aircraft reference point. Approximate local height as geometric feet plus 93 ft to MSL, less 17 ft to the common ground plane. The horizontal approximation uses 99,584 m per degree of longitude and 110,798 m per degree of latitude.
2. Read NOAA [HRRR](https://rapidrefresh.noaa.gov/hrrr/) analyses at [17](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf00.grib2.idx), [18](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2.idx) and [19 UTC](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t19z.wrfprsf00.grib2.idx). Rotate grid winds to east and north on the native Lambert grid. Bilinearly sample 22 pressure levels from 1,000 to 150 hPa and 10 m winds at 3 km spacing. Approximate geopotential metres as metres above sea level. Use virtual temperature for density, ρ = p / (287.05 T (1 + 0.608 q)), with specific humidity q. Convert pressure velocity to a hydrostatic vertical velocity estimate −ω/(ρg). Extend 10 m winds to the ground and use the lowest pressure-level thermodynamics below 1,000 hPa. Resample at 100 m vertical spacing. These interpolations add no meteorological resolution. Local gusts, vertical storm motions and building wakes remain unresolved.
3. Integrate in east, north and up coordinates. With u = velocity minus wind and β = mass / (drag coefficient × reference area), acceleration equals gravity minus ρ |u| u / (2 β). This follows the [NASA drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/). Use g = 9.80665 m/s². The solver uses fourth-order Runge–Kutta steps with local weather fixed at the estimated midpoint of each step, shrinking steps for rapid deceleration. Interpolate the first crossing of zero height. The solver has no access to the recovery targets.
4. Test 77 logarithmically spaced β values from 1 to 300 kg/m². The range is exploratory and deliberately wide. No measured value for an N722BD fragment is available here. Earlier [NTSB trajectory work on a different aircraft](https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=.PDF&FileName=Trajectory+Study+22+-+Exhibit+No.+22A+-+Trajectory+Study-Master.PDF&ID=40058932) discusses limitations of assuming a constant coefficient, no steady lift and no separation impulse. A tumbling object may change its effective area and regime repeatedly. Here each trial holds β fixed.
5. Compare the base model with conditions frozen at 17 or 18 UTC, constant offsets of 5 m/s in each of four horizontal directions or 2 m/s up or down, and eight side-force cases. In those cases project a horizontal vector of length 0.15 onto the plane normal to relative motion and multiply by drag magnitude. This adds up to 15% of drag as a perpendicular force. The choices test sensitivity and do not define physical extremes or statistical confidence.

## Inverse comparison

The 17 cases yield 916,300 forward trajectories. Three extra fixed-β comparisons yield 2,100 more. For each case and recovery group, choose the tested combination with the shortest horizontal landing miss. Reintegrate that combination with a smaller step. The animation interpolates samples of this second calculation and leaves its endpoint unchanged. The variable-β fit has two adjustable parameters for two horizontal coordinates. **A small residual is weak evidence in isolation.** A solution on the search boundary is especially fragile. Group 5 reaches the upper β limit in the base case. Treat its very short model fall with particular caution.

The range displays use an illustrative 500 m miss threshold. The source also includes 250 and 1,000 m screens. These are comparison distances, not position errors or confidence bounds. All results depend on the release interval, numerical grid, weather and allowed dynamics. No probability distribution is assigned to the scenarios.

A shared-time test lets each group vary β and minimizes the largest of eight horizontal misses. In the base case the smallest worst miss is 1,852 m. Of the 17 shared conditions, the best result is 1,406 m. Allowing different side-force directions for each fragment in the same base weather reduces this to 1,227 m. In a deliberately permissive check that even allows different wind assumptions for each fragment, it drops to 396 m. The latter combines inconsistent atmospheres. These results make staggered separation a useful illustration but **do not exclude a common release**. A single parent fragment could also have broken into smaller pieces later.

The [grouping comparison](group-releases.md) extends that test to every way to divide the eight sites into sets. It shows how the result changes when the number of release times, weather field, distance threshold or numerical spacing changes.

## How much does elevator construction matter?

The [control surface notes](control-surfaces.md) describe three hinges per elevator and balance weights near the tips. The preliminary report does not identify a retained weight in either outboard piece. We re-ran the same drag law and weather with more permissive limits on β. The [expanded grid](../public/data/elevator-limits.json) adds the highest GNSS fix and the end of the pressure-altitude peak to the original times. It adds 48 logarithmically spaced values above 300, up to 10,000 kg/m². That gives 702 × 125 = 87,750 landings. The highest values test the low-drag limit and have no measured counterpart. A vacuum reference uses the positive root of the constant-gravity vertical trajectory.

For each allowed upper limit, we selected the closest landing for each group at each time, then selected the time that minimised the larger of the two misses. The pairs below give the middle section first. Distances are rounded to the nearest metre. Varying the limit does not change the air or the initial velocity.

| Maximum β, kg/m² | Crest misses, m | Best common time, UTC | Fitted β, kg/m² | Common-time misses, m |
|---:|---:|---:|---:|---:|
| 30 | 8,735 / 14,204 | 17:49:16.25 | 3.08 / 29.29 | 1,491 / 1,474 |
| 100 | 7,126 / 12,590 | 17:49:12.75 | 3.86 / 97.32 | 774 / 755 |
| 300 | 5,267 / 10,777 | 17:49:09.50 | 4.49 / 300 | 142 / 138 |
| 1,000 | 2,725 / 8,229 | 17:49:09.25 | 4.49 / 347.20 | 101 / 99 |
| 10,000 | 1,931 / 5,238 | 17:49:09.25 | 4.49 / 347.20 | 101 / 99 |

At the crest even the drag-free reference misses by 4,330 and 5,009 m. The observed recovery points are separated by about 5.55 km. Two fragments given the same β and release state follow identical paths in this model. They cannot both fall close to their targets. Even with distinct β values, no common release brings both within 500 m for limits of 100 or less. At 300, the first and last qualifying times are 17:49:07.75 and 17:49:11.25 UTC. At 1,000 these change to 17:49:06.00 and 17:49:11.25. These are conditional ranges in the base weather.

### Check on the spacing of the search

The nearest tested values below 30 and 100 kg/m² on the original grid were 29.29 and 97.32 kg/m². Both were selected for the outboard group. To separate the effect of the upper limit from that of discrete sampling, we repeated the calculation with the **same** aircraft positions, wind field, release velocities, gravity and numerical integration settings. We divided each logarithmic β interval into four, included 30 and 100 exactly, and reduced the spacing of candidate release times from 0.25 to 0.05 s in the last 45 s. The [repeated search](../scripts/elevator_limits.py) evaluated 1,422 times and 499 coefficients, or 709,578 trajectories. It retained all candidates in the original grid.

| Maximum β (kg/m²) | Best shared release (UTC) | Fitted β, middle / outboard (kg/m²) | Miss, middle / outboard (m) |
|---:|---:|---:|---:|
| 30 | 17:49:16.10 | 3.20 / 30.00 | 1,458 / 1,462 |
| 100 | 17:49:12.60 | 3.86 / 100.00 | 742 / 749 |
| 300 | 17:49:09.50 | 4.49 / 300.00 | 142 / 138 |
| 1,000 | 17:49:09.25 | 4.57 / 340.91 | 96 / 98 |

At the two lower limits, the best shared time moved 0.15 s earlier. Neither group came within 500 m at the selected times. At 300 kg/m² the best shared time and the two distances were unchanged to the displayed precision. Increasing the limit above 300 kg/m² permitted a smaller residual, conditional on still lower drag per unit mass. No tested β is a measured property of the wreckage. The width of a time step does not quantify timing uncertainty.

[Compare the original search](https://learjet60.danroy.uk/#view=analysis&section=weights&tipCap=100) · [Inspect the finer search](https://n722bd.danroy.uk/#view=analysis&section=weights&tipCap=100&tipFine=1) · [Both sets of results](../public/data/elevator-limits.json)

### What if one section split later?

The [two-stage calculation](../public/data/parent-check.json) tests parent releases at 17:48:14.95, 17:48:16.99, 17:48:39 and 17:49:09.50 UTC. A single parent falls under gravity and drag. At 20 fixed delays from 0.2 to 300 s and at 5% increments of total fall time before ground contact we interpolate its position and velocity. Splits at or after ground contact are discarded. Both children inherit that state. The calculation uses 63 β values for the parent and 63 for each child. It fits each child independently after the same split and minimises the larger miss. We reuse each of 573,678 child trajectories for both targets. No material or area budget is imposed. There is no breakup impulse, sustained lift, or change to the weather.

With β limited to 300 kg/m² for all pieces, the best crest case misses by 5,267 and 10,777 m. The best of the tested late splits misses by 178 and 175 m just 0.2 s after the parent departs at 17:49:09.50. Allowing 10,000 kg/m² still leaves a 5,238 m miss for the outboard group at the crest. The test only constrains when free flight began under these assumptions. Earlier damage, a partly attached section or a gliding piece could behave differently.

## Velocity at release

The [initial velocity test](separation-speed.md) adds a one-time velocity change and leaves the subsequent force model unchanged. It lets both fragments receive the same change or different ones. The original 500 m shared-release interval changes little in the base drag range. A combination of very high mass per drag area and large velocity changes admits an early fit.

## A different outcome with sustained lift

[The glide comparison](glide.md) tests a fixed vertical glide plane and a constant lift-to-drag ratio, distinct from projecting a horizontal force. It gives an early counterexample with both misses below 140 m. A directional glide has additional fitted variables and would need to persist for minutes.

## Numerical checks and reproduction

In 77 constant-density cases, calculated fall times from rest relative to the wind agreed with the analytical solution to within 0.002 s. Halving the integration step in 272 base cases moved the endpoint by at most 0.66 m. Those figures describe numerical convergence only. The physical uncertainties are much larger.

Use a little-endian system with Python 3.12, the packages in [requirements.txt](../scripts/requirements.txt), a C++17 compiler and Node. From the repository root, run the following commands with a consistent optional `LJ_CACHE` directory. HRRR ranges total roughly 400 MB. The routine website build uses the stored derivatives.

```sh
python scripts/hrdata.py
python scripts/local_air.py
python scripts/export_drift.py
python scripts/elevator_check.py
python scripts/elevator_limits.py
python scripts/parent_check.py
npm test
```

[air.json](../public/data/air.json) rows contain UTC seconds, east, north, vertical wind in m/s, density in kg/m³, temperature in K and relative humidity in percent. [drift.json](../public/data/drift.json) paths contain seconds since model release, metres east, metres north and metres above local ground. The flight-derived data are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
