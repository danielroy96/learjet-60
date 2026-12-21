# What was in the cloud near the top of the climb?

N722BD · Greenacres, Florida · 1 November 2026 · All times UTC

**Satellite data show ice at the cloud tops. At the Learjet’s altitude, NOAA’s model favours frozen particles over liquid droplets.** The two sources sample different heights. Neither measures what struck the aircraft or how much ice, if any, accumulated on it.

At 17:48:14.95, the highest [geometric position](../public/data/a9ab17.json) in the final five minutes was about 11.4 km above mean sea level after the [local height correction](fragment-method.md). We used that position, 26.708450° N, 80.206466° W, to compare satellite retrievals with a weather model.

## What the satellite saw

The [GOES-19 imager](https://www.star.nesdis.noaa.gov/goesr/product_cp_cloud.php) uses infrared channels to infer cloud-top phase and height. We counted native pixel centres within 15 km of the position, accepting only retrievals with all quality flags clear. The phase product has 2 km spacing directly beneath the satellite and the height product 10 km. The footprint widens away from that point.

| Scan interval | Ice classifications | Cloud-top height range | Median height |
|---|---:|---:|---:|
| 17:41:17.6–17:43:54.9 | [147 of 147](https://noaa-goes19.s3.amazonaws.com/ABI-L2-ACTPC/2026/305/17/OR_ABI-L2-ACTPC-M6_G19_s20263051741176_e20263051743549_c20263051744385.nc) | [14.21–14.86 km](https://noaa-goes19.s3.amazonaws.com/ABI-L2-ACHAC/2026/305/17/OR_ABI-L2-ACHAC-M6_G19_s20263051741176_e20263051743549_c20263051745368.nc) | 14.57 km |
| 17:46:17.6–17:48:54.9 | [147 of 147](https://noaa-goes19.s3.amazonaws.com/ABI-L2-ACTPC/2026/305/17/OR_ABI-L2-ACTPC-M6_G19_s20263051746176_e20263051748549_c20263051749364.nc) | [14.34–14.87 km](https://noaa-goes19.s3.amazonaws.com/ABI-L2-ACHAC/2026/305/17/OR_ABI-L2-ACHAC-M6_G19_s20263051746176_e20263051748549_c20263051750361.nc) | 14.69 km |

Each range covers seven good height retrievals. The times span the full continental scan. Adjacent pixels can describe the same cloud. The first row examines the same geographic area several minutes before the aircraft reached it.

High clouds can appear displaced by [satellite parallax](https://repository.library.noaa.gov/view/noaa/52613). We repeated the count around the apparent position of cloud tops 12, 14 and 16 km directly above the crest coordinates. At 14 km the viewing angle shifts the centre about 8.7 km north-northwest. In the later scan all 140 phase pixels there still showed ice. Six height retrievals covered 14.05–14.71 km. The ice classification held throughout the other shifts too. These tests support an extensive icy top roughly 3 km above the aircraft. The satellite cannot see the particle mixture beneath it.

## What the model puts at flight height

The [High-Resolution Rapid Refresh model](https://rapidrefresh.noaa.gov/hrrr/) combines a weather simulation with observations, including radar. Its analyses are hourly on a 3 km horizontal grid. We sampled three runs at the same crest location and height. The entries below give modelled mass per volume of air. Frozen mass combines cloud ice, snow and graupel. Liquid mass combines cloud droplets and rain.

| Sample | Temperature | Frozen, g/m³ | Liquid, g/m³ |
|---|---:|---:|---:|
| [17:00 analysis](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf00.grib2.idx) | −48.9 °C | 0.006 | <0.000001 |
| [17:00 forecast for 18:00](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t17z.wrfprsf01.grib2.idx) | −48.7 °C | 0.082 | <0.000001 |
| [18:00 analysis](https://noaa-hrrr-bdp-pds.s3.amazonaws.com/hrrr.20261101/conus/hrrr.t18z.wrfprsf00.grib2.idx) | −49.2 °C | 0.261 | <0.000001 |
| Linear blend of the two analyses at 17:48:14.95 | −49.15 °C | 0.211 | <0.000001 |

The earlier forecast contains about one third as much frozen material as the analysis for the same time. The two analyses an hour apart differ by a factor of about 44. A storm can move or evolve between these snapshots. The linear blend gives a replay value with **substantial uncertainty in concentration**. It cannot locate individual cloud boundaries in time.

The blended estimate contains about 0.003 g/m³ in the cloud ice category and 0.208 g/m³ in the snow category. Snow here means frozen particles aloft. To test sensitivity to position, we shifted each horizontal axis by −3, 0 or +3 km and height by −250, 0 or +250 m. The 54 combinations across the two analyses ranged from −51.4 to −46.6 °C and 0.003–0.371 g/m³ frozen material. All had less than 0.000001 g/m³ modelled liquid. This threshold describes the small numbers in the files. It is not an instrument detection limit.

## Does this explain the crew’s ice report?

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=2) describes an earlier report of light clear ice. At the aircraft’s 17:44:09 position the model blend gives −47.7 °C, with effectively no liquid. At these temperatures, the usual [supercooled-droplet mechanism](https://www.weather.gov/source/zhu/ZHU_Training_Page/icing_stuff/icing/icing.htm) would be unusual. The [nearby pilot report](weather-observations.md) may repeat the crew’s own observation.

The model’s [particle calculations](https://journals.ametsoc.org/view/journals/wefo/37/8/WAF-D-21-0151.1.xml) already depend on temperature and rules for freezing. The modelled cold and shortage of liquid therefore share assumptions. Small pockets of liquid, conditions encountered earlier, aircraft surface temperatures and the response of the aircraft’s systems remain unresolved. Neither these fields nor the [weather radar](beam-check.md) can establish ice on a control surface, an instrument failure, the intensity of a gust or the cause of the upset.

## How the replay uses these data

The [processor](../scripts/cloud_data.py) reads 37 pressure levels from 1,000 to 100 hPa at 25 hPa intervals from each analysis. The [NOAA inventory](https://www.nco.ncep.noaa.gov/pmb/products/hrrr/hrrr.t00z.wrfprsf00.grib2.shtml) and [GRIB2 table](https://www.nco.ncep.noaa.gov/pmb/docs/grib2/grib2_doc/grib2_table4-2-0-1.shtml) identify CLMR, CIMIXR, RWMR, SNMR and GRLE. [NOAA’s model support discussion](https://github.com/NOAA-GSL/GSL-Regional-Model-Forum/discussions/38) clarifies that CLMR gives liquid cloud water separately from rain and frozen categories.

For pressure *p* in pascals, temperature *T* in kelvin and specific humidity *q*, we approximate dry air density in kg/m³ as (1 − *q*) × *p* / [287.05 × *T* × (1 + 0.608 × *q*)]. Multiplying each mixing ratio by this density and 1,000 gives g/m³. We interpolate the four surrounding horizontal grid columns, then interpolate vertically using model geopotential metres as approximate heights above mean sea level. Below the lowest level we hold the first value. The hourly blend is linear in mass concentration.

The [track values](../public/data/cloud.json) use original model columns at the aircraft’s location. The [rendering volume](../public/data/cloud.bin) resamples first onto a local grid 129 km east–west, 105 km north–south and 16 km high. Its 250 m vertical steps are display spacing. The original pressure levels near the crest are about 700 m apart. The two grids contain 44 × 65 × 36 points each, ordered east fastest, then height, then south. Four bytes encode cloud water, cloud ice, rain and combined snow plus graupel. For each byte *b*, recover g/m³ with 0.00025 × (2^(16 × *b* / 255) − 1).

Resampling and compression give about 0.206 g/m³ frozen material at the crest in the display grid. The [renderer](../src/clouds.js) adds illustrative lighting, opacity and fine texture. The actual cloud shape, sight distance and views from the cockpit are unknown. These visual effects do not enter the flight or falling-part calculations.

To regenerate both data files, run `python scripts/cloud_data.py` from the project root with the [project dependencies](../scripts/requirements.txt). The script reuses the existing HRRR cache, verifies the mixing ratio files and fetches the original GOES products linked above. Only the analyses feed the rendering. The earlier forecast and satellite retrievals provide separate checks.
