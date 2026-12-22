# Could another aircraft confirm what N722BD encountered?

Greenacres, Florida · 1 November 2026 · UTC throughout

**We found no second aircraft weather observation close enough to describe the climb high point.** In a 30-minute window centred on that moment, the public NOAA archive contains 56 aircraft weather reports within 60 nautical miles (NM). All were outside the 31,000–39,000 ft pressure-altitude band. The closest at any height was 32.95 NM away.

The clearest gap is in turbulence measurements. Extending the search to half an hour on **each** side finds 13 rows with a maximum eddy dissipation rate (EDR), a measure of atmospheric turbulence, in the pressure-altitude band. The nearest was 37.45 NM away at 17:24:43, over 23 minutes before N722BD reached its local geometric high. These reports cannot confirm or rule out a severe encounter at N722BD. The [pilot report of light clear ice](weather-observations.md) may have come from the crew itself.

## How close did other flights come to that column?

The reference is the [17:48:14.95 geometric high](climb.md) at 26.708450° N, 80.206466° W. “Near” here means a WGS84 horizontal distance from that **fixed location**. The distance is measured to a recorded sample. It gives neither the separation between two moving aircraft nor the distance to an interpolated pass between reports.

| Time on either side | Other tracks within 60 NM | Replay samples | Nearest sample, NM | Nearest before, NM | NOAA weather rows | Rows with max EDR |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 min | 3 | 17 | 22.61 | 44.46 | 0 | 0 |
| 5 min | 4 | 69 | 18.22 | 44.46 | 0 | 0 |
| 15 min | 9 | 195 | 18.22 | 31.94 | 0 | 0 |
| 30 min | 16 | 461 | 18.22 | 30.65 | 14 | 13 |

All columns apply the 31,000–39,000 ft screen. **Nearest before** accepts only replay intervals ending before the high point. The flight tracks and the weather reports are two separate searches. A reported position does not imply a weather measurement. Counts are cumulative across windows. Repeated samples in a track are correlated.

- The single 10-second interval containing the high point had a closest other sample at 28.49 NM. In the five minutes before, the closest earlier sample was at 44.46 NM.
- The 18.22 NM sample falls in the interval beginning at 17:50:50, over 2½ minutes later, at 32,825 ft. Tightening the five-minute comparison to 33,000–37,000 ft puts the nearest sample at 18.68 NM. Widening it to 25,000–45,000 ft leaves the nearest at 18.22 NM.
- The result depends on time and height. For example, a much broader ±30 minute, 25,000–45,000 ft search finds a sample just 8.20 NM away. It is at 27,625 ft in the interval starting 17:26:00. That is about 22 minutes earlier and thousands of feet below.
- Within ±30 minutes the only NOAA row with wind speed and direction in the principal 31,000–39,000 ft study band was 55.07 NM from the high point. The [nearby radar wind comparison](wind-check.md) tests a different measurement.

## Coverage and checks

**NOAA.** [MADIS aircraft observations](https://madis.ncep.noaa.gov/madis_acars.shtml) include reports from participating aircraft and airlines. We used the [public delayed archive](https://madis.ncep.noaa.gov/acars_restrictions.shtml), specifically the [17 UTC](https://madis-data.ncep.noaa.gov/madisPublic/data/archive/2026/11/01/point/acars/netcdf/20261101_1700.gz) and [18 UTC](https://madis-data.ncep.noaa.gov/madisPublic/data/archive/2026/11/01/point/acars/netcdf/20261101_1800.gz) point-report files. Both say zero missing input minutes. That field concerns the archive's input stream. Sensor equipage, reporting and communications all limit spatial coverage.

Across 87,568 rows, the script uses observation time, longitude, latitude and pressure altitude in metres. The height filter uses pressure altitude because the jet was near 35,000 ft on its pressure channel, despite its [higher geometric reading](pressure.md). The comparison counts a wind row when both the speed and direction fields are populated, and an EDR row when the maximum field is populated. The 13 rows all carry `maxEDRDD=Z`, defined by these files as no quality control applied. A missing or unassessed value cannot establish calm air. We do not estimate gusts, turbulence intensity or ice accumulation at the jet from these reports.

**Flight replay.** The [adsb.lol public archive](https://www.adsb.lol/docs/open-data/historical) stores ten-second position samples for this day. The [1 November release](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) supplies the three half-hour replay files from 17:00 through 18:29:59. We use the [readsb writer](https://github.com/wiedehopf/readsb/blob/dev/globe_index.c#L3249-L3285) and [tar1090 reader](https://github.com/wiedehopf/tar1090/blob/master/html/script.js#L8017-L8049) conventions. The altitude field is quantised in 25 ft steps. The writer prefers pressure altitude and can use geometric altitude when pressure is unavailable. The replay does not distinguish the fallback. We therefore use a broad altitude band and show how changing it affects the result.

The count includes any ten-second bucket touching the selected time window, including up to ten seconds outside either edge. We exclude ground and unknown altitude entries, count distinct aircraft addresses other than N722BD, and export no other aircraft identifiers. All samples inside the principal band are labelled ICAO ADS-B. Gaps can arise from aircraft equipage, reception, processing and sampling. A lack of close samples does not establish that the airspace was empty or that other flights deliberately avoided it.

**Internal cross-check.** All 145 N722BD positions in the regional replay subset matched the [detailed archive](../public/data/a9ab17.json) at identical latitude, longitude and pressure altitude within the corresponding ten-second interval. The matched timestamps are 0.03–9.87 s after the bucket label. These are two products of the same receiver network. The replay cannot improve the jet's position or timing over the detailed trace.

## Was there a collision avoidance report?

The same release includes [readsb's Airborne Collision Avoidance System log](https://github.com/wiedehopf/readsb/blob/dev/json_out.c#L169-L244). Of 3,255 JSON rows on the date, 2,502 include a threat address. The aircraft address `A9AB17` did not appear as sender or named threat. Within ±30 minutes, all 408 rows have coordinates and none falls within 60 NM of the reference point. Rows can include repetitions and terminations of a [resolution advisory](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_90-120.pdf). These are received messages. The search cannot exclude an unreceived transmission, a traffic alert or any other cockpit warning.

## Separate local check

[ADS-B Exchange](https://www.adsbexchange.com/data-products/sample-data/) provides first-of-month files for evaluation. Two separate sources allow an independent check of traffic coverage and advisory logging.

- The [traffic snapshot named 174815Z](https://samples.adsbexchange.com/readsb-hist/2026/11/01/174815Z.json.gz) includes a more precise internal `now` timestamp. The check uses that clock, excludes N722BD, requires valid coordinates and an indicated position age of five seconds or less, and screens on the explicit pressure-altitude channel. This is a single snapshot. It cannot fill all the gaps between ten-second replay samples.
- The [daily ACAS sample](https://samples.adsbexchange.com/acas/2026/11/01/acas.json.gz) uses the same date, sender and threat address searches and the same 60 NM radius. Only rows with both coordinates qualify for the radius comparison. Receiver networks can pick up identical transmissions, so counts cannot be added across networks to count distinct encounters.

To evaluate local copies, run `python scripts/nearby_flights.py --evaluate-exchange SNAPSHOT LOG` with those two paths. The option checks the input hashes and prints only an aggregate comparison locally. It leaves the published dataset untouched. Data courtesy of ADS-B Exchange. See the [provider’s data use policy](https://support.adsbexchange.com/hc/en-us/articles/37364077703693-What-is-ADS-B-Exchange-s-data-use-policy).

## Reproduce

Run `python scripts/nearby_flights.py --download` at the repository root with NumPy, SciPy, pyproj and curl. The [script](../scripts/nearby_flights.py) requests approximately 71 MB, using byte ranges in the public tar archive and the two NOAA files. It checks input hashes, member names, interval clocks and position matches. Repeat without the flag to reuse the cache in `.cache/ljpeers` or set `LJ_PEER_CACHE`.

In [nearby-flights.json](../public/data/nearby-flights.json) times are seconds since 00:00 UTC. Flight times refer to the beginning of each ten-second interval. Weather times are observation timestamps. A null distance indicates no qualifying record within the search radius. Distances are shown to two decimals so the selection can be reproduced. This does not imply that the recorded positions are accurate to that precision.

Flight-derived data © [adsb.lol](https://www.adsb.lol/docs/open-data/historical) contributors under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Weather data from NOAA MADIS.
