# N722BD · Additional tracking and equipment evidence

Reviewed 22 December 2026. Times use UTC on 1 November. The [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) remains open.

## Last position

| Public source | Final observation | What it can establish |
|---|---|---|
| [adsb.lol trace](../public/data/a9ab17.json) | 17:49:32.75 · 26.632675° N, 80.112674° W · 238.2 kt | The source used for replay ends at 325 ft geometric height. The pressure field still reads 8,750 ft. |
| [RealTraffic published analysis](additional-records.md) | Last horizontal coordinate matches the trace at 17:49:29.00. The last point description reads 17:49:29.8. | 87 of the 128 replay fixes from 17:48 have a position within 2 m and 1 s. [Separate message fields](height-mode.md) match five direct heights through 3,925 ft. The retained altitude fields in the export and zero model angles cannot establish final height or attitude. |
| [map.flights receiver analysis](https://map.flights/news/2434-learjet-60-n722bd-crash-near-west-palm-beach-on-nov-1-2026-ads-b-data) | 17:49:32 · 26.6327° N, 80.1127° W · 241 kt | The network reports 5,871 points, 5,849 from its own stations. Its last position agrees to the displayed precision. Its final speed differs by 2.8 kt. |
| [ADS-B Exchange high-resolution trace](https://samples.adsbexchange.com/hires-traces/2026/11/01/17/trace_full_a9ab17.json) | 17:49:32.78 · 325 ft geometric height | The sample ends within 0.03 s of the replay. [Two equal geometric highs](climb.md) constrain the timing at the end of the climb. |

Data courtesy of ADS-B Exchange. The [first-of-month archive](https://www.adsbexchange.com/data-products/sample-data/) was available for evaluation even though the [interactive playback](https://globe.adsbexchange.com/?icao=a9ab17&lat=26.683&lon=-80.153&showTrace=2026-11-01&trackLabels=&zoom=11.1) did not consistently return the historical fields.

Separate receivers can capture the same aircraft broadcast. Agreement does not resolve the drop to NIC 0 or the 9.25-second difference with the [NTSB time on page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4). A [later check](last-position-time.md) supports the archive time for the last position. It does not explain the NTSB time. We found no accessible FAA primary radar series for this flight. On 22 December UTC the [NTSB CAROL docket search](https://my.ntsb.gov/docket) returned one listing for ERA27MA026, Greenacres, 1 November 2026. Opening the [document page](https://web.ntsb.gov/Docket/?ntsbnumber=ERA27MA026) returned HTTP 403. The listing alone does not tell us what has been released. The NTSB describes video analysis in progress. We could not verify a camera clock against UTC, so the video provides no independent impact or separation time in this reconstruction.

## Local airport surveillance

The [public Palm Beach airport display](airport-replay.md) showed no matching registration in 125 successive flight-table samples around the descent. The county combines multiple surveillance sources and uses calculated information. No target-level primary radar observation was recovered from this display. Ten noise monitors were shown. Neither their displayed intervals nor the timing of the available secondary radio recording establishes the impact time.

## Equipment and maintenance

The [additional records review](additional-records.md) compares FAA service reports, the wildlife strike archive and older listings. No matched report identified an elevator fault. The search cannot establish the aircraft’s condition on the accident date.

The [FAA register](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies serial 271. Two historical advertisements for that serial describe a Collins WXR-840 weather radar and an ice detector. They disagree on other equipment.

- [AircraftExchange / Jetcraft · N954WS](https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60) listed a Universal CVR-120, TDR-94 transponders and provisions for an FA2100 flight recorder.
- [Aircraft.com · N722BD](https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60) listed a Universal CVR-30 and Garmin GTX-3000 transponders. It reported a 12-year inspection in 2017 and Phase C work in 2021.

Those listings cannot establish the 2026 installation, maintenance status, cockpit indications or recording duration. The [NTSB maintenance review, page 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7) establishes that the flight data recorder had been removed. The damaged voice recorder was under evaluation.

## Recovery imagery

[Investigator at the site](https://commons.wikimedia.org/wiki/File:ERA27MA026-img1.jpg) and [recorder laboratory photograph](https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_3_of_4.jpg) provide context. [WPBF’s 6 November reporting](https://www.wpbf.com/article/florida-learjet-ntsb-crash-debris-engine/74349894) describes an engine fragment and suspected wreckage on roofs. The report supplies no surveyed coordinates or verified association with a numbered component, so the map retains the eight outlying locations in NTSB Figure 4.
