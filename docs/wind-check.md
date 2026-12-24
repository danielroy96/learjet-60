# Do the observed winds support an earlier elevator separation?

N722BD · Greenacres · 1 November 2026 · Times UTC

**The nearby radar profiles weigh against the sustained wind change that helped the early releases reach the recovery sites.** They also reveal substantial errors in the original weather model. A local gust can differ sharply from a regional profile.

In the [early-release tests](hypotheses.md), adding wind towards 130° throughout the fall first brought the two elevator groups within 500 m of their individual targets at **+11 and +18 m/s**, respectively. Those were separate fits. We tested whether the observations supported changes of that size and direction.

## What the radar saw

The [West Palm Beach terminal radar, TDJT](https://preview.weather.gov/media/tg/tdwr-radar-list.pdf#page=2), is about 7 km from the ground position at the top of the short climb and 17 km from impact. We decoded five [Doppler wind profiles](https://www.ncei.noaa.gov/products/radar/terminal-doppler-weather-radar) spanning the upset and the ensuing fall times in the two tests. The links below open original binary files.

| Scan start | Product generated | East / north at 35,000 ft MSL, m/s |
|---|---|---:|
| [17:43:18](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_17_43_18) | 17:49:29 | +10.7 / +6.6 |
| [17:49:18](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_17_49_18) | 17:55:29 | +10.1 / +7.3 |
| [17:55:18](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_17_55_18) | 18:01:30 | +9.3 / +7.6 |
| [18:01:18](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_18_01_18) | 18:07:28 | +7.5 / +7.1 |
| [18:07:18](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_NVW_2026_11_01_18_07_18) | 18:13:30 | +8.4 / +7.9 |

Each profile combines measurements over several minutes. [Velocity azimuth display (VAD)](https://www.icams-portal.gov/resources/ofcm/fmh/FMH11/fmh11partC.pdf#page=127) estimates horizontal wind by fitting a sinusoid to radial velocities around the radar. The sampled rings here have approximate horizontal radii of 10–45 km. A level at 35,000 ft above mean sea level differs from a pressure flight level of FL350.

## Comparison with HRRR

For each [selected radar level](https://www.roc.noaa.gov/public-documents/icds/2620063E_SPG_to_AWIPS_Class_1_User_ICD_Bld_12.pdf#page=36), we sampled the [modelled winds](fragment-method.md) at 180 equally spaced azimuths around its ring and at the midpoint between scan start and product generation. We used the reported slant range times the cosine of elevation for radius and fitted the first sine and cosine terms of the horizontal wind projected onto the radials. Actual radar coverage can be incomplete.

We subtracted model from radar and projected the difference towards 130° true. A positive value helps the proposed wind adjustment. Across five scans and 27 levels from 1,000 to 35,000 ft, **128 of 135 differences were negative**. The range was −11.3 to +4.4 m/s with a mean of −5.3 m/s. Using either time endpoint, the average around the ring or the wind above the radar put the mean between −5.4 and −5.0 m/s.

At 35,000 ft all five differences were positive. At 15,000 ft in the first scan, the radar instead estimated 13.8 m/s west and 6.4 north, versus 4.8 west and 1.9 north in the model. Across all 135 comparisons, the root mean square horizontal vector difference was 6.8 m/s. Adding 11 or 18 m/s towards 130° raised it to 16.8 or 23.7 m/s.

These comparisons weight each available level equally. They do not weight time spent falling. Adjacent levels and scans are correlated. [HRRR assimilates radar information](https://rapidrefresh.noaa.gov/hrrr/), so independence is uncertain.

## What changes in the fragment calculation?

As a sensitivity test we added the mean vector difference at each height to HRRR throughout the area and time grid. We interpolated linearly in height, included 40,000 ft to bracket the crest and tapered the adjustment to zero at the ground. Vertical velocity and density stayed unchanged. This assumes a spatially uniform regional error at each height.

We repeated the [702 release times and 125 drag parameters](fragment-method.md) for each atmosphere. With β capped at 300 kg/m², the following pairs give the middle section first and outboard group second. A common release time minimises the larger miss with separate β values.

| Wind field | Miss at 17:48:14.95 | Best common time | Miss at that time |
|---|---:|---:|---:|
| HRRR | 5.27 / 10.78 km | 17:49:09.50 | 142.4 / 138.1 m |
| HRRR with regional adjustment | 5.74 / 11.25 km | 17:49:10.50 | 328.6 / 347.6 m |

The later fit still uses the upper β limit for the outboard pieces. The middle section’s fitted β changes from 4.49 to 10.24 kg/m². Neither the release time nor the fragment properties are established by this fit.

## How local could the differences be?

**Checked December 24, 2026:** raw scans over the fall area [agree with this profile to about 2 m/s](assumption-checks.md#the-wind). Airliners about 30 km farther east do not, so the adjustment is not uniform across the region as assumed above.

The [Miami radar volume](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/KAMX/KAMX20261101_174548_V06) gives a caution. Within 2 km horizontally of the crest position, median velocity away from the radar around 17:49:00 at 1,970 m MSL was 3.0 m/s versus 9.3 from projected model winds. A change towards 130° could explain a difference of that sign. Around 17:48:25 at 7,460 m the sign reversed, with 7.8 measured versus 3.7 modelled. This [single radar component](https://forecast.weather.gov/glossary.php?word=Radial+Velocity) includes particle motion. The beam samples a broad volume. Neither comparison measures a gust at the aircraft. Five [airport observations](weather-observations.md) from 17:35 through 17:55 gave differences towards 130° of +0.2 to +2.7 m/s.

The [data file](../public/data/wind-check.json) contains the profiles and results. After preparing the HRRR cache as in the fragment study, run the [comparison script](../scripts/wind_check.py) with the same `LJ_CACHE`. The optional second command checks the surface reports and the locally cached Miami radar scan from `scripts/fetch.py`.

```sh
python scripts/wind_check.py
python scripts/wind_check.py --context
```
