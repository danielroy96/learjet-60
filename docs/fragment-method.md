# Could those components have separated during the dive?

**This is a sensitivity study.** The [NTSB preliminary report, pages 4–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) identifies recovered material and its approximate locations. It gives no separation times, fragment masses, orientations or measured paths through the air. Recovery may differ from first ground contact. A match in this study cannot establish a failure sequence.

## Observations

The eight small dots at the ends of the leaders in Figure 4 are the comparison targets. We measured offsets relative to the accident dot and scaled them by the map's one-mile bar. They are approximate rather than surveyed. A marker represents a recovery group. The two outboard left elevator pieces at site 5 share a single target. They might have arrived separately. No side is assumed for the unidentified aileron skin. The model does not infer which component produced unidentified fragments.

We used ground tracks, speeds and geometric heights in the [adsb.lol flight archive](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0). All model times follow that archive's UTC clock. The NTSB's final reported time differs by 9.25 s. The last navigation integrity category is zero. Neither timestamp nor the last positions should be treated as exact.

## Forward calculation

1. Sample 700 possible releases over the final five minutes of available positions. Spacing is one second to 17:47:19.75 UTC and 0.25 s thereafter, through 17:49:32.75. Use the interpolated aircraft position and horizontal velocity, with a five-second centered geometric height derivative shortened at the end. Assume no initial impulse. All paths start at the aircraft reference point. Approximate local height as geometric feet plus 93 ft to MSL, less 17 ft to the common ground plane. The horizontal approximation uses 99,584 m per degree of longitude and 110,798 m per degree of latitude.
2. Read NOAA [HRRR](https://rapidrefresh.noaa.gov/hrrr/) analyses at [17](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf00.grib2.idx), [18](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2.idx) and [19 UTC](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t19z.wrfprsf00.grib2.idx). Rotate grid winds to east and north on the native Lambert grid. Bilinearly sample 22 pressure levels from 1,000 to 150 hPa and 10 m winds at 3 km spacing. Approximate geopotential metres as metres above sea level. Use virtual temperature for density, ρ = p / (287.05 T (1 + 0.608 q)), with specific humidity q. Convert pressure velocity to a hydrostatic vertical velocity estimate −ω/(ρg). Extend 10 m winds to the ground and use the lowest pressure-level thermodynamics below 1,000 hPa. Resample at 100 m vertical spacing. These interpolations add no meteorological resolution. Local gusts, vertical storm motions and building wakes remain unresolved.
3. Integrate in east, north and up coordinates. With u = velocity minus wind and β = mass / (drag coefficient × reference area), acceleration equals gravity minus ρ |u| u / (2 β). This follows the [NASA drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/). Use g = 9.80665 m/s². The solver uses fourth-order Runge–Kutta steps with local weather fixed at the estimated midpoint of each step, shrinking steps for rapid deceleration. Interpolate the first crossing of zero height. The solver has no access to the recovery targets.
4. Test 77 logarithmically spaced β values from 1 to 300 kg/m². The range is exploratory and deliberately wide. No measured value for an N722BD fragment is available here. Earlier [NTSB trajectory work on a different aircraft](https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=.PDF&FileName=Trajectory+Study+22+-+Exhibit+No.+22A+-+Trajectory+Study-Master.PDF&ID=40058932) discusses limitations of assuming a constant coefficient, no steady lift and no separation impulse. A tumbling object may change its effective area and regime repeatedly. Here each trial holds β fixed.
5. Compare the base model with conditions frozen at 17 or 18 UTC, constant offsets of 5 m/s in each of four horizontal directions or 2 m/s up or down, and eight side-force cases. In those cases project a horizontal vector of length 0.15 onto the plane normal to relative motion and multiply by drag magnitude. This adds up to 15% of drag as a perpendicular force. The choices test sensitivity and do not define physical extremes or statistical confidence.

## Inverse comparison

The 17 cases yield 916,300 forward trajectories. Three extra fixed-β comparisons yield 2,100 more. For each case and recovery group, choose the tested combination with the shortest horizontal landing miss. Reintegrate that combination with a smaller step. The animation interpolates samples of this second calculation and leaves its endpoint unchanged. The variable-β fit has two adjustable parameters for two horizontal coordinates. **A small residual is weak evidence in isolation.** A solution on the search boundary is especially fragile. Group 5 reaches the upper β limit in the base case. Treat its very short model fall with particular caution.

The range displays use an illustrative 500 m miss threshold. The source also includes 250 and 1,000 m screens. These are comparison distances, not position errors or confidence bounds. All results depend on the release interval, numerical grid, weather and allowed dynamics. No probability distribution is assigned to the scenarios.

A shared-time test lets each group vary β and minimizes the largest of eight horizontal misses. In the base case the smallest worst miss is 1,882 m. Of the 17 shared conditions, the best result is 1,415 m. Allowing different side-force directions for each fragment in the same base weather reduces this to 1,253 m. In a deliberately permissive check that even allows different wind assumptions for each fragment, it drops to 398 m. The latter combines inconsistent atmospheres. These results make staggered separation a useful illustration but **do not exclude a common release**. A single parent fragment could also have broken into smaller pieces later.

## Numerical checks and reproduction

In 77 constant-density cases, calculated fall times from rest relative to the wind agreed with the analytical solution to within 0.002 s. Halving the integration step in 272 base cases moved the endpoint by at most 0.66 m. Those figures describe numerical convergence only. The physical uncertainties are much larger.

Use a little-endian system with Python 3.12, the packages in [requirements.txt](../scripts/requirements.txt), a C++17 compiler and Node. From the repository root, run the following commands with a consistent optional `LJ_CACHE` directory. HRRR ranges total roughly 400 MB. The routine website build uses the stored derivatives.

```sh
python scripts/hrdata.py
python scripts/local_air.py
python scripts/export_drift.py
npm test
```

[air.json](../public/data/air.json) rows contain UTC seconds, east, north, vertical wind in m/s, density in kg/m³, temperature in K and relative humidity in percent. [drift.json](../public/data/drift.json) paths contain seconds since model release, metres east, metres north and metres above local ground. The flight-derived data are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
