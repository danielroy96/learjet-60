# How does the estimated speed compare with the operating limits?

**The jet appears to have accelerated through its nominal operating limit after the descent began.** The [NTSB preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) places the crew’s overspeed report at about 17:48:39 UTC. The five-second base estimate at that archive time is Mach 0.876. The [clock comparison](time-check.md) explains why the radio call and trajectory may be offset.

[Inspect the wind sensitivity](https://learjet60.danroy.uk/#view=analysis&section=loads&utc=1) or [inspect the later joint elevator test](https://n722bd.danroy.uk/#view=analysis&section=loads&utc=1&aeroTime=64149.5&aeroPlot=q).

## Comparison points

These values are computed from the archived trajectory and atmospheric model. The display uses pressure altitude for the operating schedule. The rounded figures allow an independent check of the program. The cockpit indications remain unknown.

| UTC · 1 November 2026 | Pressure altitude, ft | Estimated Mach | True airspeed, kt | Calibrated speed, kt | Nominal maximum | Dynamic pressure, kPa |
|---|---:|---:|---:|---:|---|---:|
| 17:48:14.95 · GNSS high | 35,450 | 0.740 | 431 | 247 | Mach 0.81 | 8.9 |
| 17:48:39 · overspeed call | 31,569 | 0.876 | 523 | 325 | Mach 0.81 | 15.0 |
| 17:49:03 · bank call | 22,650 | 0.926 | 576 | 415 | 331 kt indicated | 24.7 |
| 17:49:09.50 · later pair test | 18,719 | 0.918 | 579 | 443 | 340 kt indicated | 28.4 |
| 17:49:22 · last call | 9,468 | 0.893 | 584 | 507 | 340 kt indicated | 39.2 |

The two [left elevator recovery groups](recovery-map.md) are compatible with release at the fourth row under one fitted [drag model](fragment-method.md). The date of detachment was not an input to the airspeed calculation. The [glide alternative](glide.md) instead releases those groups at the first row. The later estimate of dynamic pressure is about 3.2 times the earlier one. With the same shape, area and aerodynamic coefficient that would mean about 3.2 times the force. We do not know the local flow, deflection, tail load, condition or failure threshold.

The [EASA type certificate, page 10](https://www.easa.europa.eu/en/downloads/7238/en#page=10) and [limitations table](https://tomgorski.com/asr/LR-60/LR60_Limit_A_Z.pdf#page=2) give a [schedule](control-surfaces.md#which-speed-limit-applies) with maximum indicated speed below about 26,750 ft and maximum Mach above. At 26,750 ft the conversion below gives 330.08 calibrated knots at Mach 0.81, consistent with the nominal crossover. A lower Mach limit can apply with Mach trim inoperative and autopilot disengaged. We lack that system information. A [maximum operating speed](https://www.law.cornell.edu/cfr/text/14/25.1505) cannot tell us whether or when a part would fail.

## What changes the estimate?

The model tests the crest, then samples every quarter second from 17:48:15 to 17:49:23 UTC. Under the base wind the first sampled value above the reference is at about 17:48:31. Changing the window for the vertical derivative among 3, 5, 8, 10 and 15 s places that first crossing between 17:48:30.50 and 17:48:31.00. The modelled Mach at the overspeed report varies between 0.864 and 0.876 across those windows.

| Extra wind along estimated air path, m/s | First model sample at or above reference, UTC |
|---:|---:|
| −10 | 17:48:25.50 |
| 0 | 17:48:31.00 |
| +10 | 17:48:34.50 |
| +20 | 17:48:39.00 |
| +30 | 17:48:54.50 · by then the indicated-speed schedule applies |

The sign is positive for wind moving with the jet. These are controlled changes to the calculated air-relative velocity, with the measured path held fixed. An actual gust could change that path. The table gives no probability for any wind or bound on the timing error. The grid step is much shorter than the time between many available aircraft observations. The [weather radar sampling gaps](beam-check.md) prevent recovery of the instantaneous local velocity field.

## Calculation

1. Resolve horizontal groundspeed by true track into east and north components. Estimate vertical velocity from the centred change in geometric height, shortening the window at the last fix. Convert to m/s. Subtract the east, north and up wind components from the [interpolated NOAA HRRR fields](../public/data/air.json) at the estimated aircraft location. Take the length of the result and subtract the selected extra wind. This gives the estimate of true airspeed V in m/s. The five-second window is the default.
2. With model temperature T in kelvins and density ρ in kg/m³, use [Mach number](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html) M = V / √(1.4 × 287.05 × T). Use [dynamic pressure](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/dynamic-pressure/) q = ½ρV² in pascals.
3. Convert pressure altitude h in metres to standard static pressure using the [lower standard atmosphere](https://ntrs.nasa.gov/api/citations/19950007312/downloads/19950007312.pdf#page=6). In the altitude range used, h ≤ 11,000 m and p = 101325 × (1 − 0.0065h / 288.15)^5.25588 Pa. The comparison stops before the pressure field [starts repeating 8,750 ft](receiver-check.md). We have no independent check of static pressure error during the dive.
4. For subsonic flow, compute pitot impact pressure qᶜ = p × [(1 + 0.2M²)^3.5 − 1] using the [isentropic pressure relation](https://www.grc.nasa.gov/www/k-12/airplane/isentrop.html). This quantity differs from dynamic pressure. Apply the inverse relation at standard sea level to obtain [calibrated speed](https://www.law.cornell.edu/cfr/text/14/1.1) in knots, a₀ × √{5 × [(1 + qᶜ / 101325)^(2/7) − 1]}, where a₀ = √(1.4 × 287.05 × 288.15) × 3600 / 1852. The reference curve inverts that procedure for the nominal indicated limit, assuming zero position and instrument error.
5. Mark estimates reaching Mach 1 as outside the subsonic conversion. Some hypothetical negative wind adjustments enter that region. They cannot establish supersonic flight. No part of the calculation estimates flutter or the aircraft’s authorised flight envelope in icing.

The [calculation](../src/operating.js), [plot](../src/airloads.js) and [tests](../tests/operating.test.js) use local data only. Run `npm test` to check the breakpoints, conversions, clock bounds, crossing estimates, vector calculations and saved views.

## What was the dynamic pressure at the modelled separations?

[Select a release, or switch from the later to the early elevator case](https://learjet60.danroy.uk/#view=analysis&section=exposure&piece=1). In Flight replay, choose **Separations** and **Air loads** to carry the chosen group into the comparison. **Replay 4 s** returns to its model time. In the base case both elevator estimates are around 29 kPa, more than three times the value at the high point. That supports a period of greater aerodynamic loading for a given surface and coefficient. It does not establish an overload.

The following numbers describe the air around the aircraft at each selected time, before any changes due to a piece rotating or moving away. A higher dynamic pressure on the undisturbed air path need not mean a higher hinge load. Surface geometry, airflow disturbed by the aircraft, deflection, shock effects, structural condition and the direction and duration of the forces matter.

| Group | UTC · 17:49 + s | Mach | q, kPa | q by release time, kPa | q by speed estimate, kPa |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 · Middle left elevator | 08.50 | 0.931 | 28.49 | 26.86–30.51 | 27.46–28.77 |
| 5 · Outboard left elevator | 10.25 | 0.919 | 29.09 | 27.31–34.70 | 29.09–30.39 |
| 2 · Right fin skin | 16.50 | 0.932 | 35.79 | 33.24–38.18 | 35.18–36.77 |
| 4 · Fin skin | 18.25 | 0.938 | 38.18 | 34.87–40.89 | 35.98–38.18 |
| 3 · Aileron skin | 18.75 | 0.930 | 38.12 | 35.79–40.89 | 36.54–38.12 |
| 8 · Unidentified | 26.00 | 0.953 | 50.65 | 41.47–55.08 | 45.14–52.34 |
| 6 · Skin | 26.25 | 0.951 | 50.82 | 44.28–54.40 | 45.57–55.02 |
| 7 · Lower right fin | 26.50 | 0.941 | 50.17 | 47.66–54.40 | 45.66–51.64 |

We isolate two different sources of variation.

- **Release time** fixes the five-second speed calculation. For each group, sample every quarter second in each interval where the modelled landing comes within 500 m of the [mapped recovery](recovery-map.md). Keep the minimum and maximum. They need not be associated with the interval endpoints. The range may combine disconnected intervals. A fixed example like the paired elevator comparison has no time scan for its two pieces.
- **Speed estimate** holds the selected time and compares vertical speeds from geometric height changes over 3, 5, 8, 10 and 15 s. Each window shortens if it meets the last archived fix. These tests do not bound all errors or give probabilities.

For all 45 fragment models, we use the same [hourly atmosphere along the jet path](../public/data/air.json) and the original aircraft trajectory. A different fragment wind field can move the release time without changing this reference curve. The [calculation](../src/releaseAir.js) applies steps 1 and 2 above. It does not use the pressure-altitude input to steps 3–5. **The comparison with the published operating speed ends at 17:49:23 UTC.** No calibrated speed or operating limit is inferred for the later points.

Of the 360 selected releases, 126 occur during the repeated 8,750 ft value and 109 have NIC 0 in the most recent extended archive record. A five-second calculation can also use a later fix in the interpolation at the end of the window. For 131 releases that fix has unknown containment in at least one source. That includes a direct RealTraffic report at the location of the 17:49:25.18 archive fix. Seven selected releases have less than five seconds of data for that calculation.

**The last three base releases need particular care.** A [line fitted through five direct geometric heights](height-mode.md#checking-the-speed-of-descent) gives a different estimate of the downward speed, 280.98 m/s. At the three base times this puts dynamic pressure near 46 kPa and changes the order of the estimates. [Two cameras](final-gap.md#check-against-the-second-camera) later gave 279–293 m/s for the last second and a half, which supports the lower figure. A [refit with that descent](late-pieces.md) gives about 47 kPa at the middle release times of these three groups. The dashboard shows that alternative only between the first and last direct reports, on the unshifted RealTraffic clock. The different time spans and sensor processing prevent ranking the actual breakup sequence by pressure. The [tests](../tests/releaseAir.test.js) recompute all release conditions and verify that replacing the barometric channel leaves the estimates unchanged.
