# Do the two altitude readings indicate a problem?

[Compare pressure altitude and geometric height](https://learjet60.danroy.uk/#view=analysis&section=pressure) or [inspect the last fix](https://n722bd.danroy.uk/#view=analysis&section=pressure&pressureSpan=held&pressureTime=64172.75).

**At the top of the climb, most of the 1,875 ft difference is consistent with the atmosphere.** At 17:48:14.95 UTC the archived geometric height was 37,325 ft. Converting that height to expected pressure altitude using local modelled pressure surfaces gives 35,495 ft, just 45 ft above the stored 35,450 ft. The difference by itself supplies little support for an air-data failure at the start of the descent.

**At the last fix, all four atmospheric profiles disagree strongly with the retained 8,750 ft.** The [granular receiver check](receiver-check.md) shows repeated pressure readings and then blank altitudes in the Flightradar24 file. The geometric column continues down. We cannot tell what the aircraft systems displayed or isolate the cause of the hold.

## What each estimate says

Pressure altitude in feet for each selected geometric height, rounded to the nearest foot. The two HRRR runs describe the jet's location. The soundings describe the wider region hours apart.

| UTC | Stored pressure altitude | HRRR hourly | HRRR 17 UTC cycle | Miami, 1 Nov 12 UTC | Miami, 2 Nov 00 UTC |
| --- | ---: | ---: | ---: | ---: | ---: |
| 17:48:14.95 · geometric high | 35,450 | 35,495 | 35,487 | 35,416 | 35,448 |
| 17:48:36.00 · early descent | 32,775 | 32,683 | 32,680 | 32,607 | 32,653 |
| 17:49:23.06 · first 8,750 | 8,750 | 8,970 | 8,998 | 9,003 | 9,010 |
| 17:49:32.75 · final position | 8,750 | 249 | 280 | 304 | 301 |

The [FAA ADS-B FAQ](https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq) distinguishes pressure altitude, defined relative to standard atmospheric pressure, from geometric height above an ellipsoid. Local temperature and pressure profiles change the separation between the two. [FAA weather guidance](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_00-6b.pdf#page=65) explains the effect of nonstandard air. A pressure altitude below 37,000 ft and a geometric reading above 37,000 ft can coexist during an attempted climb to FL370.

## Inputs and calculation

1. Select the 171 archived fixes from 17:44:32.89 to 17:49:32.75 UTC. The [readsb format](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) identifies the geometric channel as GNSS / inertial height above the WGS 84 ellipsoid. This column can be processed. A [decoder revision preceding the accident](https://github.com/wiedehopf/readsb/blob/4750246418a347b65aa4086897c06a08a1d0a1af/track.c#L2609-L2621) can combine a newer barometric altitude with an available difference between geometric and barometric height. We do not know the exact software revision or the method for each archived entry. The geometric and pressure readings can therefore share information.
2. Interpolate the [NGA EGM2008 2.5 arc-minute geoid](https://github.com/OSGeo/PROJ-data/blob/master/us_nga/us_nga_README.txt) at every fix. Subtract undulation from height in metres to estimate geometric height Z above the geoid. The correction adds 26.6 to 27.9 m here. For the [road comparison](final-gap.md) we use a separate local NOAA conversion from the surveyed vertical datum.
3. Approximate geopotential height by (γ/9.80665) × RZ/(R + Z), using surface normal gravity γ and latitude-dependent radius R from [Dirksen et al. 2014, Appendix B4, equations B7–B9](https://amt.copernicus.org/articles/7/4463/2014/amt-7-4463-2014.pdf#page=26). The result at the high is about 11,365 geopotential metres. The option to omit this correction uses Z directly. At the high this raises the estimate by about 123 ft. This sensitivity is separate from the approximate vertical coordinates in the 3D weather and drift calculations.
4. Read [NOAA HRRR pressure surfaces](https://www.nco.ncep.noaa.gov/pmb/products/hrrr/hrrr.t00z.wrfprsf02.grib2.shtml), using geopotential height at 22 pressure levels and the surface pressure and model terrain below 1,000 hPa. Interpolate in the local grid and time as in the [weather comparison](forecast.md). Between bracketing heights interpolate the natural logarithm of pressure. All 171 samples are bracketed.
5. Repeat against the [Miami profiles in the Iowa Environmental Mesonet archive](https://mesonet.agron.iastate.edu/cgi-bin/request/raob.py?station=KMFL&sts=2026-11-01T00:00:00Z&ets=2026-11-02T12:00:00Z), treating reported sounding heights as geopotential metres. Use the 221 reported levels at 12 UTC on 1 November and 193 at 00 UTC on 2 November. The [KMFL station listing](https://mesonet.agron.iastate.edu/sites/site.php?network=RAOB&station=KMFL) is approximately 100 km south of the climb. The two launches are about six hours either side of the flight. Balloon drift is not tracked in this download. At 250 hPa the profiles report 10,920 m and −45.1°C before, 10,910 m and −43.9°C after. The spread is not a confidence interval for the site.
6. Convert interpolated pressure p in hPa to pressure altitude in feet using 288.15 / (0.0065 × 0.3048) × [1 − (p/1013.25)^(1/5.25588)]. This inverts the [lower standard atmosphere relation](airspeed.md#calculation). All resulting pressure altitudes are below the standard 11 km layer boundary.

## Different update times

For each paired sample subtract expected pressure altitude from the stored value. Positive values mean the receiver's pressure altitude is higher than the profile estimate. The slider samples the expected series up to one second earlier or later by linear interpolation. Comparisons outside the time coverage are skipped. Each retained fix contributes equally. These are medians across fixes, with denser sampling late in flight.

| UTC interval, end excluded except last row | Fixes at zero shift | Same time | Estimate 0.5 s later |
| --- | ---: | ---: | ---: |
| First sample to 17:48:00 | 43 | −53 ft | −56 ft |
| 17:48:14.95 to 17:48:36 | 17 | +21 ft | +63 ft |
| 17:48:36 to 17:49:03 | 48 | −272 ft | −89 ft |
| 17:49:03 to 17:49:21 | 36 | −387 ft | −32 ft |
| 17:49:23.06 to final fix | 20 | +3,904 ft | +3,931 ft from 18 comparisons |

The timing test illustrates sensitivity. Different receiver message ages, atmospheric pressure changes, model error, position and static source errors could each affect the result. A small residual can also hide offsetting errors. Nothing here establishes a sustained time lag, a blockage, the health of a probe, or the initiating event.

## Reproduction

After the [HRRR preprocessing](../README.md), run `python scripts/pressure_check.py`. The script downloads the [geoid file](https://cdn.proj.org/us_nga_egm08_25.tif), five pairs of HRRR surface fields and the balloon data if absent. It writes [pressure-check.json](../public/data/pressure-check.json). Rows give UTC seconds, geometric and recorded pressure height in feet, geoid undulation in metres, geopotential height, then five expected pressure altitudes in feet (hourly, forecast, hourly without gravity correction, earlier sounding and later sounding). Sounding columns give height in m, pressure in hPa, temperature and dew point in °C, wind direction in degrees and wind speed in knots. Missing observations remain null. The [tests](../tests/pressure.test.js) invert the estimates against the source balloon profiles, check the held interval and test the clock shift at both ends.
