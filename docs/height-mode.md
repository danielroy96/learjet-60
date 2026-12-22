# Why did one height stay at 8,750 ft as the aircraft descended?

**Five position messages support a switch to directly reported geometric height.** In the [public RealTraffic report for N722BD](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033), the last four pressure-altitude reports repeat 8,750 ft. The next five positions each carry a geometric height and no pressure altitude. They match the [adsb.lol archive](../public/data/a9ab17.json) in position and geometric height. Those five heights fall **3,525 ft in 3.832 seconds**, an average of about 55,200 ft/min on RealTraffic’s clock.

The message format offers a possible explanation for the simultaneous change in reported position integrity. The evidence tells us about the data reaching the receivers. It cannot establish what the pilots saw, why valid pressure altitude may have become unavailable to the transmitter, or when a fragment left the jet.

## The same positions on three receiver clocks

All times are UTC on 1 November 2026. The first three columns show seconds within 17:49. Match by position first and only then compare heights. The clocks have **no shift applied** in this table.

| RealTraffic | Flightradar24 | adsb.lol | Height carried in the RealTraffic position | NIC |
|---:|---:|---:|---|---:|
| 23.042 | 22.955 | 23.06 | 8,750 ft pressure | 9 |
| 23.702 | 23.530 | 23.66 | 8,750 ft pressure | 9 |
| 24.187 | 24.110 | 24.21 | 8,750 ft pressure | 9 |
| 24.685 | 24.592 | 24.71 | 8,750 ft pressure | 9 |
| 25.173 | 25.023 | 25.18 | 7,450 ft geometric | 0 |
| 26.160 | 25.977 | 26.14 | 6,525 ft geometric | 0 |
| 26.977 | 26.895 | 26.99 | 5,800 ft geometric | 0 |
| 27.961 | 27.812 | 27.94 | 4,850 ft geometric | 0 |
| 29.005 | 28.876 | 29.00 | 3,925 ft geometric | 0 |

The [Flightradar24 granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) has the same four pressure readings. All **14** following position rows through 17:49:31.540 have a blank altitude. All 18 of those positions match successive adsb.lol fixes. The five direct RealTraffic heights correspond to five of the blanks. They end before the [last replay fix](final-gap.md) at 17:49:32.75. They do not resolve the [difference in timing](time-check.md) from the [NTSB preliminary report, page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4).

For each row we required exactly one adsb.lol fix less than one second away and within two horizontal metres. Distances use 110,798 m per degree of latitude and 99,584 m per degree of longitude. All matches agree at the archived coordinate precision. Among the five direct heights the largest time difference from adsb.lol is 0.021 s. Multiple networks can record one aircraft broadcast, so agreement tests the decoding and replay more directly than the underlying navigation accuracy.

## Why the exported project repeats 7,825 ft

The [RealTraffic glossary](https://www.flyrealtraffic.com/analysis/glossary.php) describes per-message records, merged snapshots and the difference between geometric height and pressure altitude. The published chart’s per-message metadata distinguishes three fields.

- `gbd` is a transmitted geometric-minus-pressure height difference.
- `galt` is a height derived by the decoder from pressure altitude and an available difference.
- `galt_m` is a directly reported GNSS height in an airborne position message. Despite the suffix, these values agree with the open heights in feet.

At 17:49:24.849 the last difference is −925 ft. Adding it to 8,750 ft gives **7,825 ft**, exactly the last derived value. The [KMZ descriptions](additional-records.md#what-does-the-realtraffic-replay-measure) keep showing that number. The five subsequent direct heights are in a different field. This accounts for the apparent disagreement without assigning any level flight to the jet. The [readsb source](https://github.com/wiedehopf/readsb/blob/4750246418a347b65aa4086897c06a08a1d0a1af/track.c#L2606-L2621) illustrates how an earlier geometric height can share information with the pressure channel.

The [offset encoding in ICAO Doc 9871, second edition, Figure C-5](https://manuals.plus/m/07560cb9fbd061450f9d216b298160181a57c0b1a7795edc699cfaeb1e80fb7b.pdf#page=252) has 25 ft steps through 3,125 ft, followed by a code for a magnitude over 3,137.5 ft. At 17:49:27.45 the archive already shows 5,425 ft geometric against a retained 8,750 ft, a difference of −3,325 ft. A series of offsets from that held value alone could no longer distinguish the later heights.

## What NIC 0 means here

The [FAA’s ADS-B guidance, Appendix A](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=58) distinguishes navigation integrity category (NIC), position accuracy (NACp), horizontal velocity accuracy (NACv) and geometric vertical accuracy (GVA). **NIC 0 means the receiver cannot rely on a stated horizontal containment radius.** It does not by itself establish a GPS outage.

[ICAO Doc 9871, Appendix C, §C.2.3.1.1.1(c)](https://manuals.plus/m/07560cb9fbd061450f9d216b298160181a57c0b1a7795edc699cfaeb1e80fb7b.pdf#page=184) specifies position type codes 20–22 when horizontal position and geometric height are valid and valid pressure altitude is unavailable. The [airborne encoding table](https://manuals.plus/m/07560cb9fbd061450f9d216b298160181a57c0b1a7795edc699cfaeb1e80fb7b.pdf#page=183) and [EASA Table 6](https://www.easa.europa.eu/en/downloads/96591/en#page=198) explain why the same containment performance can yield a different code.

- In the pressure-altitude format, a containment radius of 50 m can be encoded as type 11 with the two relevant supplement bits set, giving NIC 9.
- In the direct-height format, only NIC 11, 10 and 0 are available. The same illustrative 50 m leads to type 22 and NIC 0. The actual radius is unknown.

All nine RealTraffic positions in the table are decoded as **DF17**, the transponder’s extended squitter. The combination of direct geometric height and NIC 0 points to type 22 in this version of ADS-B. The public series gives decoded fields without an explicit type-code column or original packet bits. The type code is an inference. The radius field still contains a positive value in the first two NIC 0 rows. We give no containment guarantee to those rows.

In the adsb.lol file the 17:49:25.18 fix still carries the extended-record status from 17:49:23.66. The next extended record at 17:49:25.64 is the first showing NIC 0 there. RealTraffic’s status at 17:49:26.832 still shows NACp 10 and GVA 2. [GVA 2](https://manuals.plus/m/07560cb9fbd061450f9d216b298160181a57c0b1a7795edc699cfaeb1e80fb7b.pdf#page=219) denotes a source-reported 95% vertical accuracy metric of 45 m or better. This gives no bound on the instantaneous descent speed derived from two asynchronous heights.

## Checking the speed of descent

The vertical rate field also reaches its encoding limit. [ICAO Figure C-5](https://manuals.plus/m/07560cb9fbd061450f9d216b298160181a57c0b1a7795edc699cfaeb1e80fb7b.pdf#page=252) assigns its highest magnitude code to rates over 32,608 ft/min. Applying the usual 64 ft/min step to that code produces a displayed magnitude of 32,640. The first appearance of **−32,640 ft/min** depends on the receiver and field.

| Source on its own clock | First such record, UTC |
|---|---:|
| Flightradar24 granular rate | 17:49:03.607 |
| RealTraffic DF17 geometric rate | 17:49:03.824 |
| adsb.lol geometric rate | 17:49:04.08 |
| adsb.lol barometric rate | 17:49:05.39 |

From 17:48, all 130 RealTraffic geometric-rate rows use DF17 and all 54 barometric-rate rows use DF18. The [provider’s decoding guide](https://www.flyrealtraffic.com/analysis/glossary.php) explains that DF18 can include rebroadcasts. The last 35 geometric-rate rows are all at the limit. Substituting this saturated value for vertical speed would understate the speed inferred from the last five direct heights.

Dividing the 3,525 ft height loss by the elapsed time gives 280.38 m/s downward. A straight-line fit to all five heights, equally weighted at their actual times, gives 280.98 m/s. The identical heights on the paired adsb.lol clock give 281.26 and 281.70 m/s respectively. These are averages over nearly four seconds.

The [base fragment times](fragment-method.md) for groups 8, 6 and 7 fall inside this interval. Holding 280.98 m/s downward constant and retaining the [same local atmosphere and horizontal motion](airspeed.md#calculation) changes the estimates below. This tests an alternative way to estimate descent speed. Neither method measures the instantaneous airflow at a component.

| Group | Model time UTC | Five-second height difference, kPa / Mach | Five direct heights, kPa / Mach |
|---:|---:|---:|---:|
| 8 | 17:49:26.00 | 50.65 / 0.953 | 46.18 / 0.910 |
| 6 | 17:49:26.25 | 50.82 / 0.951 | 46.30 / 0.907 |
| 7 | 17:49:26.50 | 50.17 / 0.941 | 46.45 / 0.905 |

The order of the three pressure estimates changes. The small differences between adjacent groups cannot establish an order of structural failure.

Earlier in the flight, the geometric-rate messages also support a [slowing climb](climb.md). Two adjacent two-second intervals ending at 17:48:14.95 on the unshifted RealTraffic clock give mean rates of 1,173 and 496 ft/min from three and four DF17 reports. The calculation excludes each left endpoint and includes each right endpoint. These samples need not be independent of the other archives.

## Source limits and reproduction

We examined the anonymously published [RealTraffic report](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) for N722BD, ICAO address A9AB17, and its [field descriptions](https://www.flyrealtraffic.com/analysis/glossary.php). We checked the **5,211 per-message records** and **587 merged snapshots** loaded for the displayed charts. Neither dataset has populated fields for indicated speed, true airspeed, Mach, roll, track rate, magnetic heading, selected altitude or navigation modes. The decoded report counts four Comm-B replies but no populated BDS 5,0 or 6,0 motion fields, measured weather fields or resolution advisory payloads. Missing fields cannot establish autopilot or collision avoidance system state.

The [generator](../scripts/height_mode.mjs) opens the shared read-only report in a fresh signed-out Chrome session. It inspects only the chart responses the page loads, makes no separate query for a data feed and uses no subscriber export. The [comparison file](../public/data/height-mode.json) contains matching times, differences, counts and summary calculations. The viewer’s message records, merged series and browser state are not saved. The site itself uses the local comparisons and never opens the viewer automatically.

After installing the project’s Node dependencies and [caching the granular CSV](../scripts/fetch.py) as `lj-gr` in `LJ_CACHE`, run from the repository root with Chrome installed.

```sh
node scripts/height_mode.mjs --check
node --test tests/heightMode.test.js
```

The first command compares the live published report against the saved results. Omit `--check` to regenerate the comparison. The [second check](../tests/heightMode.test.js) works offline. It verifies the archive matches, the rates on both clocks, field counts and the dynamic pressure comparison. The flight-derived data from adsb.lol are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
