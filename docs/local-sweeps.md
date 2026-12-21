# What did the West Palm Beach terminal radar sample?

N722BD · Greenacres, Florida · 1 November 2026 · All times UTC

**The nearest low scans show weak echoes moving towards the radar above the site.** The beam centre was roughly 260 ft above the road. Higher scans covered parts of the descent path several seconds after the aircraft passed. We found no simultaneous match to its position and altitude on the public track. These scans cannot establish the conditions that initiated the dive.

## Three observations near the end of the track

The [West Palm Beach terminal radar, TDJT](https://preview.weather.gov/media/tg/tdwr-radar-list.pdf#page=2), turns as it samples the atmosphere. Each direction has its own recorded time. The middle row is a separate wider-range sweep with twice the gate spacing and no velocity channel.

| Sweep start | Beam near site | Nearest reflectivity | Radial velocity | Within 1 km, median / peak reflectivity |
|---|---|---:|---:|---:|
| 17:48:40 | 17:48:57 | [4 dBZ](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_TZ0_2026_11_01_17_48_40) | [−9.5 m/s](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_TV0_2026_11_01_17_48_40) | 9 / 21.5 dBZ |
| 17:49:18 | 17:49:24 | [6 dBZ](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/TDJT/TDJT20261101_174918_V08) | unavailable | — |
| 17:49:35 | 17:49:40 | [6.5 dBZ](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_TZ0_2026_11_01_17_49_35) | [−10 m/s](https://unidata-nexrad-level3.s3.amazonaws.com/DJT_TV0_2026_11_01_17_49_35) | 10 / 29.5 dBZ |

Reflectivity describes the strength of the returned signal. The differences across the 72 native samples within 1 km show how much a point reading can miss. [Negative velocity](https://www.ncei.noaa.gov/products/radar/terminal-doppler-weather-radar) means the echoes moved towards TDJT, roughly west-northwest here. The [airport wind](weather-observations.md) was also broadly westward. A single beam measures only motion along its line of sight. It cannot give the full wind vector, a road-level gust, or the amount of rain at a particular address.

The last [public track point](../public/data/a9ab17.json) is at 17:49:32.75. The [preliminary report, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) says 17:49:42. The radar times have a specified accuracy of ±2 seconds. They cannot settle the [clock discrepancy](time-check.md), date the impact or identify an aircraft or separated parts.

## Did the radar sample the aircraft’s altitude?

The [23.77° sweep](https://unidata-nexrad-level2.s3.amazonaws.com/2026/11/01/TDJT/TDJT20261101_174318_V08) came closest in time among the higher sweeps that covered the height of an earlier track point. Two recorded fixes lay within the nominal vertical span at their respective distances. The nearest sample centres were still about 130–140 m away in three dimensions.

| Track time | Estimated height MSL | Beam centre at that range | Radar time | Nearest sample |
|---|---:|---:|---|---:|
| 17:49:01.46 | 24,918 ft | 24,861 ft | 17:49:09 | 10.5 dBZ |
| 17:49:01.99 | 24,643 ft | 24,954 ft | 17:49:09 | 16.5 dBZ |
| 17:49:09, interpolated | 20,572 ft | 25,943 ft | 17:49:09 | 14.5 dBZ |

By the time those directions were scanned, the beam centre above the aircraft’s new position was about **5,370 ft too high**. The earlier fixes were also 0.38° and 0.31° off their nearest ray axes. The second height is just 11 ft inside the calculated lower edge. Small errors in elevation or aircraft position can change that classification. The values describe nearby airspace.

We checked every sweep close enough in time to the [ADS-B descent](../public/data/a9ab17.json) from 17:48:15 through 17:49:32.75. We retained original fixes and interpolated position and geometric height between them at 0.01 s intervals, adding the dashboard’s approximate [93 ft correction to mean sea level](fragment-method.md). At each position we selected the nearest azimuth and range sample. Even allowing a 2 s difference between track and radar clocks, the smallest separation in height from the nominal beam edge was about 3,600 ft. This is a comparison on the archive clock. It makes no assumption about flight beyond the last recorded fix.

## Resolution and limits

- The [reported site, p. 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7) is 17.054 km from the radar at 110.97° true, using the product coordinates and WGS84. The nearest sample is centred about 90 m away at 111.23° and 17.10 km slant range. [NOAA describes](https://www.ncei.noaa.gov/products/radar/terminal-doppler-weather-radar) 150 m gates, 1° azimuth sampling and a 0.55° vertical beam. Adjacent directions are about 300 m apart here. The displayed 150 m squares can repeat one measurement.
- [Level III](https://www.roc.noaa.gov/public-documents/icds/2620063E_SPG_to_AWIPS_Class_1_User_ICD_Bld_12.pdf) gives a radar height of 133 ft MSL and a nominal elevation of 0.1°. [Level II, Appendix C](https://www.roc.noaa.gov/public-documents/icds/2620075A_ICD_for_SPG_to_Archive_II_User_Bld_11.pdf) records 0.08789° in these scans. Its two 40 m site height fields repeat the same value. We used 133 ft once. The stated ±0.1° elevation accuracy alone corresponds to about ±98 ft at the site.
- With [standard refraction](https://repository.library.noaa.gov/view/noaa/53728/noaa_53728_DS1.pdf#page=4) and an effective Earth radius of 4/3 × 6,371 km, the beam centre is about 275 ft MSL, 258 ft above [local ground](https://epqs.nationalmap.gov/v1/json?x=-80.113077&y=26.632833&wkid=4326&units=Feet&includeDate=true). The calculated vertical span of about 6–544 ft MSL reaches the terrain. Beam boundaries are gradual. [Clutter and obstruction](https://www.weather.gov/gsp/tdwr_specs), refraction and non-weather echoes can affect the lowest returns.

## Reproducing the layers

Run `python scripts/local_sweeps.py` from the repository root with the [project dependencies](../scripts/requirements.txt). The [script](../scripts/local_sweeps.py) retrieves three [NOAA Level II volumes](https://registry.opendata.aws/noaa-nexrad/) and 13 pairs of Level III reflectivity and velocity products, 17.72 MB total. It checks a combined input digest and compares all 5,541,120 decoded bins, treating both invalid codes as missing. Each pair agrees with its underlying Level II sweep. They are two formats of the same measurements.

The [manifest](../public/data/local-sweeps.json) links each input. Times are seconds from midnight UTC. Each frame’s `t` and `end` are the first and last Level II radial times for that sweep. `siteTime` is the site ray’s Message 31 collection time. In these files the millisecond field steps in whole seconds. `generated` is the later processing time. The 13 sweeps use the lowest paired reflectivity and velocity products, TZ0 (180) and TV0 (182). The extra reflectivity-only observation and the altitude tests are under `crossChecks`.

Each frame in [sweeps.bin](../public/data/sweeps.bin) contains three 169 × 145 grids of unsigned bytes. The northwest cell centre is 16,800 m west and 14,400 m north of the site in the dashboard’s local coordinates. Reading order is west to east, then north to south. Each cell uses the nearest original ray and range gate, with no averaging or time interpolation.

| Byte offset | Decoding a cell |
|---|---|
| `zOffset` | (byte − 66) / 2 dBZ |
| `vOffset` | (byte − 129) / 2 m/s |
| `timeOffset` | `t` + byte seconds UTC |

Bytes 0 and 1 represent unavailable measurements only in the first two grids. Both are valid in the time grid.
