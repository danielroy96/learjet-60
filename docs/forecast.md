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
