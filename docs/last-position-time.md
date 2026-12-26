# Which time belongs to the last position?

N722BD · November 1, 2026 · Added December 24, 2026 · Times in UTC unless marked

## Finding

**Use 17:49:32.75 for the last position.** The [preliminary report, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) puts it at 12:49:42 EST, which is 17:49:42. The [archive](../public/data/a9ab17.json) has the same height, 325 ft, 9.25 s earlier. We cannot say why the report differs.

- **The speed and position changes support about 30 seconds of flight after 17:49:03.** A [WGS 84 check with separate velocity timestamps](velocity-timing.md) gives 29.70–29.73 s. The archive interval was 29.75 s. Placing only the last point at the report time would require 39 s.
- The [17:49:03 marker](time-check.md#the-map-test) is within two pixels of the archived track at the published time. This constrains a common shift of all the plotted calls, subject to the scale and timing assumptions of the illustration.
- **The report's own descent rate agrees with the archive's spacing.** It gives a "calculated rate exceeding 50,000 feet per minute". Moving only the last position to 17:49:42 gives less than 37,000 over every interval we tried.
- **Several explanations remain:** a slip in one digit, a time taken from another row or record, a last report repeated by a tracker, or a late block of times in the FAA file. Nothing public separates them. **We do not claim that the NTSB made a mistake.**

This dates the last position. Contact with the ground is [about 0.4 s later](final-gap.md) by calculation and was not timed directly.

## The speed test

The position messages and the speed messages both come from the aircraft. Dividing the distance between positions by the reported speed gives the flight time without using a receiver's clock. If the archive had lost 9.25 s anywhere before its last position, this time would be too long by about that much.

We wrote the test, its made-up cases and its comparison windows before running it, and ran it once without changing them. We did not set a pass mark in advance. The limits in the test file came after we saw the results. The comparison windows are the same length and end at every fix from 17:45:30 to 17:49:03. They overlap, so they are not 105 separate tests.

| Part of the flight | Time on the stamps | Time needed | Missing |
|---|---:|---:|---:|
| 17:49:03 to the last position | 29.75 s | 29.34 s | −0.41 s |
| Last 10 s | about 10 s | | −0.08 s |
| 105 earlier windows | 29.75 s | | −0.21 to +0.22 s |
| Made-up descent, nothing hidden | | | +0.19 s |
| Made-up descent, 9.25 s hidden | | | +9.44 s |

The −0.41 s residual lies slightly outside the earlier range. The [26 December timing test](velocity-timing.md#displacement-test) fitted an effective 0.56 s adjustment for reported velocity using an earlier turn segment. The subsequent travel-time residual decreased to about −0.02 s. This supports an effect from nonsimultaneous fields. It does not date any individual transmission to that precision.

**The speed test is insensitive to a constant error in the whole archive.** The map comparison constrains relative alignment of the calls and the plotted trajectory. Neither establishes absolute UTC independently.

## Does the report agree with itself?

| Check | With the last position at 17:49:32.75 | With 17:49:42 |
|---|---:|---:|
| Average descent from the final comment at 17:49:22, 10,198 ft | 55,100 ft/min | 29,600 ft/min |
| Descent over the last 0.5 to 20 s | 52,700–76,700 ft/min | 3,600–35,900 ft/min |
| Descent the report gives "at that time" | over 50,000 ft/min | over 50,000 ft/min |

Heights at the other times come from the archive, because the report does not give them. The transmitted vertical speed [stops at 32,640 ft/min](height-mode.md#checking-the-speed-of-descent), so the report's figure must come from heights and times.

The last archive position is [44 m from the reported site](final-gap.md). The [last integrity snapshot](receiver-check.md#when-individual-fields-stop) reported NIC 0, so the horizontal containment radius was unknown. A shared geometric altitude of 325 ft does not guarantee that two records represent the same transmission. The report’s approximate headline time accommodates either clock. The [17:40:00 marker](time-check.md#the-map-test) also has an approximate time.

**No correction found.** The [NTSB case page](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx), last updated on December 16, still says 1249:42 and lists no erratum. The report text is the same as in our earlier copy. [Inside Flight](https://inside-flight.com/crashes/learjet-60-n722bd-greenacres-florida-2026/) also notices the nine seconds and does not explain them. We did not watch the two media briefings. The docket contents were not readable.

## Every explanation we could think of

| Explanation | What it predicts | Result |
|---|---|---|
| One digit wrong, 32 written as 42 | Exact if the seconds were cut off. Rounding gives 33, two digits away. Height and descent rate unaffected | **Remains.** Fits everything, but see below |
| Time read from another row or record, with the height of the last position | Any later time. Height and rate unaffected | **Remains** |
| Last report repeated or frozen by an FAA tracker | Same height and place, later time. The descent rate must then come from earlier points | **Remains, but weaker.** The report calls it an ADS-B position |
| Another ADS-B source sent an old position again | As above | **Remains, but weaker.** No such report found in the archives we have |
| A block of times near the end of the FAA file is 9 s late | A jump after 17:49:03, normal spacing after it | **Remains, but weaker.** It would be a fault in a satellite-timed system |
| Track carried forward at its last speed | 1,130 m further on and 8,600 ft lower | Ruled out by the 325 ft |
| Time received or processed, not time sent | At most about 0.7 s | Ruled out by size |
| GPS time used in place of UTC | 18 s | Ruled out by size |
| Whole NTSB clock is late | Every marker 39–50 pixels out | Ruled out by the maps |
| A real later message at 325 ft | 9 s at one height. Falling at this speed, a 25 ft step lasts 0.03 s | Ruled out |
| Archive clock wrong at the end | Other networks disagree, or missing time in the speed test | Ruled out |

**The last row rests on several networks.** ADS-B Exchange ends at 17:49:32.78. Flightradar24's last position is at 17:49:31.54 and its last speed at 17:49:32.17. [map.flights](https://map.flights/news/2434-learjet-60-n722bd-crash-near-west-palm-beach-on-nov-1-2026-ads-b-data) ends at 17:49:32 and credits that point to adsb.fi. Some receivers may feed more than one network, but each keeps its own time.

**The one-digit slip is a tidy fit, not evidence.** If the seconds had been wrong for any reason, and came out as any value from 33 to 59, one in three would differ from 32 by a single digit.

## How the FAA stamps these messages

| Step | Limit or interval | Source |
|---|---:|---|
| Time of a report from this type of transponder | Time of reception, coded in steps of 1/128 s | [FAA CAT033 specification](https://www.eurocontrol.int/sites/default/files/content/documents/nm/asterix/Cat033pt12ed10.pdf#page=17) |
| Delay from reception to the control center | 0.7 s at most | [FAA SRT-047 Rev. 4, 3.3.1.2.3](https://imlive.s3.amazonaws.com/Federal%20Government/ID133825730251125154988746465871038370/Attachment%201%20-%20Surveillance%20and%20Broadcast%20Services%20Description%20Document%20Rev%204.pdf#page=44) |
| ADS-B update to the control center | 3 s near airports, 6 s en route, for 95% of reports | Same page |
| Rebroadcast to other aircraft, en route | 10 s for 95% | [Same document, p. 39](https://imlive.s3.amazonaws.com/Federal%20Government/ID133825730251125154988746465871038370/Attachment%201%20-%20Surveillance%20and%20Broadcast%20Services%20Description%20Document%20Rev%204.pdf#page=47) |
| Airport radar turn, ASR-9 | 4.8 s, give or take 10% | [MIT Lincoln Laboratory, ATC-138](https://archive.ll.mit.edu/mission/aviation/publications/publication-files/atc-reports/Weber_1986_ATC-138_WW-15318.pdf) |

**A gap of 9–10 s with the height unchanged is not a normal result of the ADS-B service.** The service sends a report because it received a message, and the report carries the time of that message. We found no rule that sends an old position again with a new time.

**A tracker behind it could do so.** Controller displays keep a track after its signal stops, which is called coasting. An [NTSB report on another accident](https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=pdf&FileName=ATC+Factual-Rel.pdf&ID=14794927) describes the track moving on at its last heading and speed. An [FAA maintenance handbook](https://www.faa.gov/documentLibrary/media/Notice/JO_6191.5_Standard_Terminal_Automation_Replacement_System_(STARS)_Maintenance_Technical_Handbook_(MTHB)_Generation4_(G4).pdf) describes one alert where the symbol freezes. We found no official coast time in seconds. Two turns of an airport radar take 9.6 s, which also nearly fits. That shows how easily arithmetic can fit.

We read the SRT-047 pages and CAT033 page 17. The reception-time rule, the NTSB report, the handbook and the radar figure come from search extracts, so check them before quoting.

## Is a difference like this normal?

**Too few cases could be checked.** A case counts if it is a fatal US accident, the NTSB gives the last ADS-B time to the second, and a readable page gives the end of a public track to the second. We had already seen Flightradar24's times for UPS 2976 and the Philadelphia Learjet 55 when we wrote this rule. It first covered only accidents with a Flightradar24 post. That gave too few, so we widened it to any public track and named the eleven accidents below before checking them.

| Accident | NTSB last ADS-B | Public track end | Difference |
|---|---:|---:|---:|
| **UPS 2976, 2025** | 17:13:31 EST | 22:13:30.275 | **0.7 s** |
| N72EX, 2020 | 09:45:36 PST | 17:45, no seconds | – |
| N666DS, 2025 | 03:46:47 PDT | None found | – |
| Bering Air 445, 2025 | 15:20:09 AKST | None found | – |
| XA-UCI, 2025 | No seconds found | 23:07:02 | – |
| PSA 5342, 2025 | Not found | 01:48:03 | – |
| N10KJ, 2026 | Not found | 19:44:33 EST | – |
| N3187L, 2021 | 09:31:11 CST | None found | – |
| N257BW 2025, N823KD 2024, N611VG 2023 | Not found | Not found | – |

One of eleven qualifies. NTSB times come from the [UPS air traffic report](https://data.ntsb.gov/Docket/Document/docBLOB?ID=20291946&FileExtension=pdf&FileName=3A+-+ATC+Specialist%27s+Factual+Report-Rel.pdf) and other reports, and public times mostly from [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/ups-md-11-crashes-departing-louisville/), all through search extracts. For the same UPS message, [Wikipedia](https://en.wikipedia.org/wiki/UPS_Airlines_Flight_2976) credits an NTSB briefing with 17:13:32.

We then looked at four accidents from November 2026 on [Pilot Debrief](https://pilotdebrief.com/accidents/2026-11-24-n29002), which quotes public track ends. None qualifies. The nearest is the Cessna 210 N29002. The NTSB's record comes from a receiver carried on board. It runs [6 s longer](https://www.yahoo.com/news/weather-news/articles/ntsb-plane-carrying-sw-florida-233643574.html) and ends [about 1,850 ft lower](https://avweb.com/aviation-news/ntsb-cessna-210-crash-mississippi/). **A record that really runs longer ends lower. Ours ends at the same height.**

**Data files do get replaced.** In the 2020 Calabasas case the NTSB issued an [erratum](https://data.ntsb.gov/Docket/Document/docBLOB?ID=11905669&FileExtension=pdf&FileName=DCA20MA059+-+ATC+Errata+1-Rel.pdf) that swapped the whole ADS-B file in the docket. The extract we read gives no reason.

**A better test for later.** Take every fatal US accident since 2020 whose docket holds an "ADS-B raw data" file. Match its last position to the adsb.lol archive for that day, and record the time difference and the height difference. This needs downloads.

## Other clocks for the impact

| Source | What is public | Use |
|---|---|---|
| 911 calls | First calls at [about 12:51 p.m.](https://www.thecontrail.org/florida-learjet-crash-ntsb/) EST, from two outlets that name no log | None. Both times fit |
| Fire dispatch | No time found | None |
| Power cuts | Reported, with no time | None |
| Traffic signals | No report found | None |
| Security and doorbell cameras | No clip with a readable clock found | None |
| Emergency locator transmitter | No report found | None |

A 911 log to the second could rule out the later time if a call began before 17:49:42. It could not confirm it, because calls always start some time after an impact.

## What would settle it

**The FAA's ADS-B target report for the last position, with its time of applicability.** This is one row in the file that the FAA normally gives the NTSB. If it reads 17:49:32.7, the FAA record matches the archive and the difference arose later. If it reads 17:49:42, the rows before it would show whether one time or a block of times is late. The NTSB may publish the file in the docket. Otherwise it would take a records request to the FAA.

## What we did not check

- We have not seen the FAA file or the NTSB's working.
- Several web pages refused access, including the NTSB report server at times, Flightradar24 and the FAA's web manual. Search extracts may miss details.
- We did not download any archive for another accident.

## Reproduction

```sh
python scripts/last_position_time.py
node --test tests/last-position-time.test.js
```

The [script](../scripts/last_position_time.py) uses only the stored trace and numbers printed in the report. It writes the [result](../public/data/last-position-time.json).
