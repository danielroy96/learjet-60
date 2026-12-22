# One weather cycle through the entire fall

[Compare the two weather runs](https://learjet60.danroy.uk/#view=analysis&section=forecast) or [open the forecast timeline](https://learjet60.danroy.uk/#view=fragments&run=forecast&cam=map&release=5).

How much of the apparent timing depends on the evolution of the model atmosphere? A [NOAA HRRR](https://rapidrefresh.noaa.gov/hrrr/) initial field every hour can incorporate later observations. Using one cycle instead keeps the model's own 1 h and 2 h evolution. Both use the same model, initial field at 17 UTC and coarse spatial and temporal sampling. They share errors. The comparison measures sensitivity to that choice.

## Inputs and calculation

On 1 November 2026 we substitute the NOAA 17 UTC [one-hour forecast](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf01.grib2.idx) and [two-hour forecast](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf02.grib2.idx) for the 18 and 19 UTC analyses, keeping the [17 UTC analysis](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf00.grib2.idx). GRIB validity time, initialization, orientation, level and dimensions are checked. The two existing freeze-time experiments instead hold one field stationary throughout the fall.

We use the [same solver and release states](fragment-method.md) with no added lift or impulse. Each of 700 times is tested against 77 values of β from 1 to 300 kg/m². The 53,900 additional trajectories are compared with all eight pins. We reintegrate the best individual fits with a smaller step. For a shared release each group can choose a different β and we minimise the larger horizontal miss.

Pressure velocity in Pa/s is converted to an approximate vertical speed using −ω/(ρg). See the [NCEP field definitions](https://www.nco.ncep.noaa.gov/pmb/products/hrrr/hrrr.t00z.wrfprsf00.grib2.shtml). Over the entire interpolated grid, analysis vertical velocities were only −0.00508 to +0.00538 m/s. Forecasts with the shared initial field range from −0.830 to +2.699 m/s. The jet samples just a small part of this volume. Values in either grid may greatly understate local convection. There is no local measurement of the instantaneous air motion around a falling fragment.

## What changes

| Forced release, UTC | Hourly analyses, misses in m | 17 UTC cycle, misses in m |
| --- | ---: | ---: |
| 17:48:14.95 · geometric high | 5,266 / 10,777 | 5,387 / 10,890 |
| 17:48:29 · mayday comparison | 2,789 / 8,249 | 2,892 / 8,375 |
| 17:49:07.50 · best together in forecast | 216 / 519 | 542 / 509 |
| 17:49:09.50 · best together in analyses | 142 / 138 | 965 / 178 |

The order is middle then outboard left elevator. In both runs the better solutions occur during the established dive. For the forecast, no common sampled time puts both within the illustrative 500 m threshold. Letting them separate independently shifts the middle group 3.25 s earlier and the outboard group 0.50 s earlier. The outboard fit still sits at the 300 kg/m² search limit. Across all eight independent fits, shifts span −5.25 to +0.25 s. Hundredths identify model grid points and are no measure of real timing accuracy.

The forecast is an extra test outside the original 17 standard runs. Selecting it changes the trajectory overlays, release clock, ranges, replay and export. Air loads and the weather layers retain their original sources. This comparison cannot resolve fragment aerodynamics. The [directed-glide counterexample](glide.md) remains possible under other assumptions.

## Reproduction

After the atmosphere build in the [README](../README.md), run `python scripts/forecast_field.py` followed by `python scripts/forecast_check.py`. [JSON output](../public/data/forecast-check.json) stores the same trial schema as the main model. Each row of `winds` starts with UTC seconds then gives the hourly and forecast east, north and upward wind components at the moving jet in m/s. Each row of `misses` gives UTC seconds, the two hourly misses, then the two forecast misses in metres.

## Allowing time-varying drag

Can changing the drag in flight rescue a release during the climb? The [independent calculation](changing-drag.md) limits how much horizontal travel a falling fragment could get from inherited velocity and the local wind. We repeated that calculation using the 17 UTC forecast volume. The maximum upward velocity was 2.6994712 m/s. We rounded the limit up to 2.70 m/s and allowed the entire 14 km depth of the wind volume. Each assumed path has to remain inside the volume and cross the local ground plane by 19 UTC. Wind, gravity and a drag acceleration directly opposite relative velocity are the only influences. There is no initial push, lift or movement after landing.

| Possible time of release, UTC | Region around the outboard marker excluded under both weather runs |
| --- | ---: |
| 17:48:00–17:48:16.99 | 2,000 m |
| 17:48:00–17:48:29 | 1,500 m |
| 17:48:00–17:48:39 | 500 m |

The check uses continuous intervals between archive entries, including the changing five-second height derivative. The wind extrema for each reduced box are checked against the complete set of forecast grid vertices in that box. The result only shows that changing the scalar drag coefficient within these restrictions cannot explain an early landing at that location.

The longer exclusion from 17:44:32.75 in the hourly model does **not** carry over to this calculation. At the very start of the five-minute window the forecast version is inconclusive. The simple 188° illustration in the dashboard uses hourly winds only. The longer test can use different directions for different release intervals. A failure to exclude a region supplies no physical example of reaching it.

Run `python scripts/forecast_bound.py` after the atmosphere and forecast builds. The [checks](../public/data/forecast-bound.json) record each tested interval, the successive search boxes, the proposed multipliers and the final projection. The gap recorded on the last projection is conditional on the radius being tested. Only the tested radius is claimed as an exclusion.
