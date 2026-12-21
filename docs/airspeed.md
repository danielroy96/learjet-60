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
