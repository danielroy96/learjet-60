# Could the public weather data resolve the reported turbulence?

N722BD · Greenacres, Florida · 1 November 2026 · All times UTC

**The crew reported moderate turbulence twice. The weather models put both report locations at their lowest stored turbulence energy.** That mismatch shows why a low grid value cannot rule out an encounter. At the top of the climb, the closest Miami weather-radar beam covering the estimated height arrived 74 seconds later. These data cannot identify a gust, the load on the tail or what started the descent.

[Explore the timing comparison](https://learjet60.danroy.uk/#view=analysis&section=guidance) or [jump to the first turbulence call](https://n722bd.danroy.uk/#view=analysis&section=guidance&guidance=turbulence&utc=1). In each view the amber line marks the selected flight time. A filled dot means a Doppler sample was available. A hollow dot marks an unresolved range.

## What the radar measured

We returned to the original [Miami and Melbourne radar volumes](beam-check.md) for two additional measurements. [Radial velocity](https://www.nssl.noaa.gov/publications/dopplerguide/chapter1.php) describes motion of the echoes along the beam. Positive is away from the radar. [Spectrum width](https://www.weather.gov/media/lmk/soo/SpectrumWidth_Operational_Use.pdf#page=2) describes the spread of those velocities within the radar sample. Wind shear, turbulence and measurement quality all affect that spread. Neither quantity gives the vertical gust speed.

The [NTSB preliminary report, pp. 2–3](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=2) dates the radio calls. The rows use the [aircraft position](../public/data/a9ab17.json) at each call, which can differ from where the crew encountered the conditions. For Miami we show the closest eligible ray at each call and the rays on either side of the local geometric high.

| Position time | Event | Miami ray | Time offset | Radial velocity | Spectrum width |
|---|---|---|---:|---:|---:|
| 17:44:09 | Ice report | 17:44:26.724 | +18 s | −8.0 m/s | 1.0 m/s |
| 17:46:09 | Moderate turbulence reported | 17:44:14.300 | −115 s | +2.0 m/s | 2.5 m/s |
| 17:47:09 | Further turbulence and ice report | 17:49:28.852 | +140 s | +5.5 m/s | 3.0 m/s |
| 17:48:00 | Climb requested | 17:49:29.034 | +89 s | +5.0 m/s | 3.0 m/s |
| 17:48:14.95 | Crest, preceding ray | 17:44:14.733 | −240 s | +12.5 m/s | 3.0 m/s |
| 17:48:14.95 | Crest, following ray | 17:49:29.107 | +74 s | +6.5 m/s | 3.5 m/s |

The rows sample different locations and reuse sweeps. Reading down the table as a trend would reverse time twice. At the crest, the [earlier](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_174032_V06) and [later](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_174548_V06) beams were centred about 1,460 and 1,770 ft above the aircraft. Their nominal vertical widths were about 6,800 ft. Across nine gates along the same ray spanning ±1 km, spectrum width varied from 1.5 to 4.5 m/s earlier and 3.0 to 5.0 m/s later. These overlapping ranges give little basis for interpreting the 0.5 m/s change at the centre.

The [earlier](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_174131_V06) and [later](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KMLB/KMLB20261101_174835_V06) Melbourne rays at the crest both have range-folded velocity and width. The radar could not resolve the range for these channels. The corresponding [reflectivities](beam-check.md#quality-controls) remain available. Of the four call locations, only the second turbulence call has numerical Melbourne Doppler values. That ray was 133 s early and the target was 0.615° from the beam axis, outside the nominal 0.475° half-power radius. The Miami climb-request ray was also just outside at 0.534°. The selection tests vertical overlap at the target distance. Angular offset also accounts for bearing.

## What the weather models stored

We sampled the [HRRR](https://registry.opendata.aws/noaa-hrrr-pds/) and [RAP](https://registry.opendata.aws/noaa-rap/) native model levels. [Turbulent kinetic energy](https://www.ready.noaa.gov/documents/Tutorial/html/parm_tker.html) (TKE) measures energy per unit mass in modelled fluctuations. It combines directions. The [GRIB parameter table](https://www.nco.ncep.noaa.gov/pmb/docs/grib2/grib2_doc/grib2_table4-2-0-19.shtml) distinguishes it from the eddy dissipation rate (EDR) used for [aviation turbulence guidance](https://aviationweather.gov/gfa/help/?page=tutorial). A conversion would need additional assumptions.

Near the crest, the lowest encoded TKE in both archives is about 0.00005 J/kg. The **next available value** is about 0.25005 J/kg for HRRR and 0.12505 J/kg for RAP. At the recorded pressure altitude of 35,450 ft, both bracketing levels were at the lowest code at **all 81 HRRR and 4 RAP grid centres within 15 km** in every run. The result also held at FL350, FL360 and FL370. The aircraft did not reach FL370 on its pressure channel.

Expanding the radius to 30 km makes the differences between forecasts easier to see. The counts below include a grid column once if either level bracketing 35,450 ft exceeded the minimum. The links open the NOAA inventories. Times in parentheses are the full GRIB objects’ archive modification times on 1 November, checked with an HTTP HEAD request. They do not establish when a forecast first reached pilots or what the crew saw.

| Initial time and lead | Valid at | HRRR within 30 km | RAP within 30 km |
|---|---|---|---|
| 16:00 +2 h | 18:00 | [5 of 330](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t16z.wrfnatf02.grib2.idx) (16:56:25) | [0 of 15](https://noaa-rap-pds.s3.amazonaws.com/rap.20261101/rap.t16z.awp130bgrbf02.grib2.idx) (16:47:10) |
| 17:00 +1 h | 18:00 | [0 of 330](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfnatf01.grib2.idx) (17:53:55) | [1 of 15](https://noaa-rap-pds.s3.amazonaws.com/rap.20261101/rap.t17z.awp130bgrbf01.grib2.idx) (17:47:28) |
| 17:00 initial field | 17:00 | [0 of 330](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfnatf00.grib2.idx) (17:51:57) | [0 of 15](https://noaa-rap-pds.s3.amazonaws.com/rap.20261101/rap.t17z.awp130bgrbf00.grib2.idx) (17:48:31) |
| 18:00 initial field | 18:00 | [0 of 330](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfnatf00.grib2.idx) (18:51:59) | [1 of 15](https://noaa-rap-pds.s3.amazonaws.com/rap.20261101/rap.t18z.awp130bgrbf00.grib2.idx) (18:45:13) |

The 18:00 valid time is 11 min 45 s after the crest. The RAP 18:00 initial and 17:00 one-hour forecast fields were identical across the complete decoded grids for both parameters on all four levels. Counting those as independent confirmation would double-count the same values.

We also checked the nearest column and two surrounding pressure levels at each of the 85 archived fixes from 17:40:04.96 through the crest. Only the HRRR two-hour forecast gave any above-minimum readings. Four fixes between 17:45:02.14 and 17:45:17.44 sampled two adjacent columns one encoding step above minimum. The next forecast for the same valid time lost this feature. Neither run resolves the conditions at those seconds.

## Which aviation products could help?

The [US Current Icing Product](https://www.weather.gov/media/notification/pdf_2026/scb26-87_Upgrade_Current_Icing_Product.pdf#page=2) and [Forecast Icing Product](https://www.weather.gov/media/notification/pdf_2026/scn25-80_Update_DAFS_AAB.pdf) both stop at 30,000 ft. Both miss the altitude of the calls and the crest. The [separate cloud study](cloud-data.md) examines modelled hydrometeors and satellite retrievals at other heights.

The [15-minute turbulence nowcast](https://www.weather.gov/news/260803-gtgn) and [hourly guidance](https://www.nco.ncep.noaa.gov/pmb/products/dafs/) would be useful comparisons. We could not recover either US grid for the event. On 22 December, the NOAA [nowcast](https://nomads.ncep.noaa.gov/pub/data/nccf/com/gtgn/prod/) and [forecast](https://nomads.ncep.noaa.gov/pub/data/nccf/com/dafs/prod/) directories listed 21–22 December. November 1 also fell outside the [AWC web archive](https://aviationweather.gov/tools/archive/). See the [nearby flights study](nearby-flights.md) for limits on measured EDR.

## Reproduction

Run `python scripts/turbulence_guidance.py` from the repository root with the [project dependencies](../scripts/requirements.txt). The [script](../scripts/turbulence_guidance.py) reads 36.44 MB of indexes and GRIB ranges plus four radar files totalling 53.50 MB, reused when already in `LJ_CACHE`. It verifies a combined SHA-256 of the ordered model inputs and checks each volume against [the radar manifest](../public/data/beam-check.json). The [tests](../tests/turbulenceGuidance.test.js) run with `node --test tests/turbulenceGuidance.test.js`.

- At each published call time, linearly interpolate latitude, longitude and the two height channels. For radar, add 93 ft to geometric height as in the [beam study](beam-check.md). Compare the selected ray’s time, tilt, altitude, range and reflectivity with the existing study. The [Message 31 specification](https://www.roc.noaa.gov/public-documents/icds/2620002AA.pdf) reserves code 0 for below threshold and 1 for folded returns. The selected velocity and width headers specify (code − 129) / 2 m/s for valid bytes. The tests use the original codes independently read from those blocks. We apply no additional velocity dealiasing.
- For model levels use [standard pressure](https://ntrs.nasa.gov/api/citations/19950007312/downloads/19950007312.pdf#page=6). For pressure altitude *h* in metres, use 101325 × (1 − 0.0065*h* / 288.15)^5.25588 Pa through 11,000 m. Above, multiply the 11 km pressure by exp[−9.80665 × (*h* − 11000) / (287.05287 × 216.65)]. Select the two levels bracketing that pressure separately in every column using native PRES fields on hybrid levels 28–31. Horizontal distances use WGS84. No time or energy averaging is applied.
- The [GRIB coding rule](https://codes.ecmwf.int/grib/format/grib2/regulations/) gives a step of 2^E × 10^(−D) for binary and decimal scale factors E and D. The script checks that every decoded TKE value follows the field’s own coding interval. The lowest code is a feature of the archive, with no known aircraft response threshold.
- In [the output](../public/data/turbulence-guidance.json), times are seconds from midnight UTC, distances in km except `gridM`, pressure in Pa and heights in ft. Each model’s `events` follows the top-level event order. `routeAboveFloor` records only the positive comparisons at actual fixes. The radar `widthTransectMs` steps 250 m along one ray from 1 km nearer to 1 km farther. Missing or folded values remain null.
