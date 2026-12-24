# Additional tracking and airframe records

N722BD · Learjet 60, serial 271 · Checked 22 December 2026 · Times in UTC

**None of these records dates the first elevator damage or separation.** A third receiver archive confirms many positions during the descent. It also illustrates how a tracking display can carry stale altitude values. FAA records add a height-monitoring date and two earlier events in this airframe’s history. Neither earlier event documents an elevator defect.

## What does the RealTraffic replay measure?

The public [RealTraffic analysis of N722BD](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) reports 5,211 messages, including 1,542 positions, received between 17:30:00 and 17:49:29. It also lists 587 aggregated snapshots. The viewer identifies the raw feed as its own receiver network, calls the aggregated feed a combined source and explains that the displayed cursor values interpolate between samples. Separate networks can receive the same broadcast from one transmitter.

The project's KMZ download contained three distinct kinds of information.

| Data | What the export contains |
|---|---|
| Animated track | 5,205 rows, 1,157 distinct whole-second timestamps and 1,542 distinct horizontal coordinates. Many positions repeat. |
| Track fields | Altitude, groundspeed, vertical speed and a TCAS field. The final track elevation of 2,710 m corresponds to 8,892 ft, the viewer’s pressure altitude corrected with GFS weather data. The track has no separate geometric height array. |
| Point descriptions | 746 descriptions include timestamps to tenths of a second and separate altitude fields. All 746 lack indicated airspeed, true airspeed, Mach, magnetic heading, roll and selected altitude. All 5,205 animated model rows show zeros in the two pitch and roll fields. These zeros cannot establish the aircraft’s attitude. |

For each [adsb.lol](../public/data/a9ab17.json) fix, we searched for at least one exported RealTraffic track coordinate within 2 m horizontally and one second, inclusive. We used 110,800 m per degree of latitude and 99,584 m per degree of longitude. The counts include all replay fixes through 17:49:32.75, including those beyond the RealTraffic track. The periods overlap.

| From UTC on 1 November | Matches | Replay fixes |
|---|---:|---:|
| 17:30:00 | 193 | 265 |
| 17:48:00 | 87 | 128 |
| 17:49:00 | 45 | 66 |

The last three point descriptions at 17:49:26.1, 17:49:28.8 and 17:49:29.8 repeat **7,825 ft geometric**. At the final exported horizontal coordinate the [adsb.lol trace](../public/data/a9ab17.json) reports **3,925 ft geometric** at 17:49:29.00. The 268° track in the final description is closer to the adsb.lol track at 17:49:29.93 than at 17:49:29.00. The [per-message data used in the public charts](height-mode.md) resolve the height discrepancy. The last derived height was 8,750 − 925 = 7,825 ft. Five subsequent direct heights use a different field and match the replay, ending at 3,925 ft. Repeated heights in the KMZ cannot establish a level-off. The [last-fix discrepancy with the NTSB](time-check.md) remains open.

## What else recorded the flight?

The [FAA statement under Cresthaven](https://www.faa.gov/newsroom/statements/accident_incidents#:~:text=A%20Learjet%2060%20crashed%20in%20a%20residential%20area%20near%20Cresthaven) gives about 12:50 local time, nine aboard, Austin departure and North Eleuthera destination. The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) identifies Greenacres and Part 135 operations.

[AirNav Radar's 4 November account](https://www.airnavradar.com/blog/learjet-60-crashes-in-greenacres-florida-after-extreme-descent) describes its own ADS-B coverage, giving an approximate 20,000–32,000 ft/min descent rate during 17:48–17:50 UTC. It links to a registration page. We could not verify a time series there. The [17 December update](https://www.airnavradar.com/blog/learjet-60-descended-at-over-50000-feet-per-minute-before-fatal-florida-crash-ntsb-report-reveals) cites the NTSB for the final time and calculated rate above 50,000 ft/min. Those values do not supply another independent clock. The [open archive](receiver-check.md) illustrates how a reported rate can reach its limit while height differences still give much greater downward speeds.

The [FAA’s 16 November height-monitoring list, p. 79](https://www.faa.gov/sites/faa.gov/files/2026-11/NAARMO_US_IGA_RVSM_Approvals_Part_91_Section_9_ADSB.pdf#page=79) identifies N722BD, LJ60, serial 271, with a last compliant monitoring date of 1 November 2026. [FAA methods](https://www.faa.gov/air_traffic/separation_standards/naarmo/monitoring_methods) describe daily checks for qualified ADS-B aircraft during normal operation at reduced vertical separation minimum (RVSM) altitudes. This date-only entry identifies no flight segment or time. It cannot validate the altitude sensors during the descent or identify the operating rules of any individual flight.

[Método Crítico](https://metodocritico.com.ar/2026/11/01/murieron-nueve-personas-viajaban-learjet-estrello-barrio-condado-palm/) cites the 17:30 Miami Center sector 01 archive block from the KPBI receiver. Its replay covers 17:47:21–17:49:47 and uses adsb.lol positions. The publisher reports that one circulating audio excerpt omits about 31 seconds. Its automated transcription places the Mayday around 17:48:15, earlier than **17:48:29** in the [NTSB chronology, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4). In the publisher’s own 146 s copy the Mayday begins about 67 s after the start, or 17:48:28 on its clock, which agrees with the NTSB. We kept the NTSB time and used the copy to [restore the spacing](radio.md) of the edited clip. The source also describes a 56-second gap between its final two OpenSky positions. The [cited OpenSky request](https://opensky-network.org/api/tracks/all?icao24=a9ab17&time=1793555000) returned HTTP 403 during review. Neither the original radio archive clock nor that OpenSky series could be verified here.

## Could the transponder have sent roll and airspeed?

**Probably not to any archive we can read.** Some radars ask an aircraft for its roll, airspeed, Mach number and heading. The adsb.lol and ADS-B Exchange traces for N722BD contain none of these values for the whole flight. Its flights on 30 and 31 October also contain none in the adsb.lol archive.

Three other aircraft within 60 NM did supply roll during the descent, so such requests were being made nearby. Three other Learjet 60s supplied it that day and four did not. The likeliest explanation is that N722BD's transponder was not set up to answer.

The [OpenSky Network](https://openskynetwork.github.io/opensky-api/trino.html) keeps the original replies and could settle this. Access needs an application.

**Coverage checked December 24, 2026.** We earlier called its coverage near Greenacres unconfirmed. OpenSky lists 27 departures from Palm Beach International, about 6 km from the site, between 16:00 and 19:00 UTC on November 1. It first saw them at a median of about 360 m above the airport, including one that left at 17:45 and one at 17:52. It also lists nine flights by N722BD from October 22 to 31. **So its receivers covered the area and could hear this aircraft.** It lists no flight by N722BD on November 1. The list is built from recognized flights, so this does not show that no messages were received. Nor does it show that the transponder sent roll or airspeed.

## Which older records match the aircraft?

The [FAA register](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies N722BD as serial 271. Listings for [N954WS](https://www.aircraft.com/aircraft/201175405/n954ws-2004-learjet-60) and [N722BD](https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60) identify the same serial. The [registration history](https://aircraftgraph.com/aircraft/learjet-60-271/) places the change in 2019. We used those registrations and, where available, the serial. [OneSpotter](https://onespotter.com/aircraft/fid/290594/N722BD) also lists N271L for serial 60-271 before May 2005. We included that number in the wildlife search and rechecked the 2004 and 2005 service files for that registration. Neither early service file produced an additional match.

**Recorder identification.** The two Aircraft.com listings describe a Universal CVR-30B and CVR-30 respectively. A [Jetcraft listing](https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60) gives CVR-120. We could not identify a model number in the published [recovery photograph](https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_1_of_4.jpg) or three laboratory views ([2](https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_2_of_4.jpg), [3](https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_3_of_4.jpg), [4](https://commons.wikimedia.org/wiki/File:Cockpit_voice_recorder_of_N722BD,_4_of_4.jpg)). The installed recorder’s duration and any usable audio remain unverified in these sources.

**18 March 2012 · Engine inspection.** We searched 1,386,404 rows across all 23 [FAA annual Service Difficulty Report files](https://www.faa.gov/av-info/download_SDR) from 2004 through the available 2026 file. Two matches in the [2012 CSV](https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2012.csv) appear to describe one event. During preflight a loose left-engine spinner attachment bolt was found. The reports share the date, aircraft serial and engine serial suffix 0394. They disagree on other fields.

| FAA control number | Registration field | Model and serial | Engine field |
|---|---|---|---|
| 2012FA0000261 | 954WS | 60LEAR · 271 | PW306A |
| V6NA2012031801 | 954W | 60LEAR · 271 | PW305A |

The [type certificate, p. 7](https://www.easa.europa.eu/sites/default/files/dfu/EASA.IM_.A.212.pdf#page=7) specifies PW305A engines. A search by registration alone would miss the second row. No matched filing describes an elevator defect. This search cannot establish a complete maintenance history or rule out a defect.

**9 September 2019 · Wildlife strike.** Following [Newsmont’s report](https://newsmont.com/jet-in-fatal-florida-crash-had-substantial-bird-strike-damage-in-2019-faa-records-show/), we checked record 945985 in the [FAA Wildlife Strike Database](https://wildlife.faa.gov/). The record identifies a Learjet 60, N954WS, climbing at 1,000 ft and 180 kt near Teterboro, New Jersey. It reports a double-crested cormorant strike and a precautionary landing. The [FAA field definitions](https://wildlife.faa.gov/assets/fieldlist.pdf) identify damage code S as substantial. It flags wing and fuselage damage and leaves the tail damage field unmarked. The record gives no serial or repair history. The registration and type suggest the same aircraft. There is no established link to the 2026 accident.

**Horizontal stabiliser anti-ice wiring.** [FAA directive 99-16-03, p. 3](https://services.casa.gov.au/airworth/airwd/ADfiles/over/lj31/99-16-03.pdf#page=3) refers to Learjet bulletin 60-30-4 dated 27 October 1998 for applicability. A [Weston compliance record for another aircraft, PDF p. 38](https://amc-llc.net/publish/PT-XFS%201998%20Lear%2060%28Weston%29/Log%20Information/Airframe/LJ%2060%20SN%20121%20-%20Airframe%20Data.pdf#page=38) gives serials 60-001 through 60-139 for that bulletin. That range would exclude 60-271. This is secondary evidence of applicability. No wiring fault has been established on N722BD.

## Reproduction

Use [additional_records.py](../scripts/additional_records.py) from the repository root with Python 3.12 and curl. These are optional, read-only checks. The full FAA downloads total roughly 750 MB. They are processed in memory. FAA archives can change.

~~~sh
python scripts/additional_records.py --sdr 2012
python scripts/additional_records.py --sdr
python scripts/additional_records.py --wildlife
~~~

The script searches structured registration fields with or without a leading N. For service reports it also searches Learjet, Gates or Bombardier makes with 60 in the model and serial 271, 60271 or 600271 after removing punctuation and leading zeros. It cannot find all misspellings or identify reports missing those keys. The [wildlife workbook](https://wildlife.faa.gov/assets/database_excel.zip) contained 363,485 data rows when checked. The script searches the three registrations and the reported strike ID.

| Input | SHA-256 on review |
|---|---|
| SDR-2012.csv | `3aa1bfda8f16ae3709cb483ec050e6f569b982001bafdf8f09518bb746e48d6e` |
| database_excel.zip | `283d6332a8b9cdd603d41ce8fd974f2e286df0af0ef32c91d9f72ef3344dee59` |

Open the [published RealTraffic project](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) and keep the saved settings. Choose **Export → Download KMZ**. The script reads only the embedded track and point data in `doc.kml`. The project and aircraft model remain with [RealTraffic](https://www.flyrealtraffic.com/). This repository publishes the summary and comparison method.

~~~sh
python scripts/additional_records.py --kmz RT_analysis_N722BD_2026-11-01_174643Z.kmz
~~~
