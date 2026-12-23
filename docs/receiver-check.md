# How closely does replay follow the received coordinates?

The [adsb.lol archive](../public/data/a9ab17.json) supplies 833 replay fixes from the first numeric altitude onward. Another 195 records are on the ground. [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) provides a separate public granular CSV. 16,107 of its 78,107 rows contain latitude and longitude. Many records include only one kind of message. The networks can pick up identical broadcasts from the jet. This is a test of clock consistency and interpolation. Neither receiver provides an independent measure of the jet’s true position.

## Two comparisons

First, take each replay fix. Among the granular positions less than one second from its timestamp, choose the closest in the horizontal plane. Count matches within two metres. For these matches compute the median of the adsb.lol timestamp minus the Flightradar24 timestamp, rounded to milliseconds.

Second, shift the granular timestamps by that median for the selected period, with no change to the website’s replay. Ignore any within 0.20 seconds of a replay fix or outside the flight. For every remaining position, linearly interpolate the replay latitude and longitude at that time. Measure distance in metres using 110,800 m per degree of latitude and 111,320 × cos(latitude) m per degree of longitude. Compute the median, nearest-rank 95th percentile and maximum of the distances. Each period uses its own median clock offset.

| Period on 1 Nov 2026 · UTC | Matches | Offset | Positions between fixes | Median | 95th percentile | Largest |
|---|---:|---:|---:|---:|---:|---:|
| From 15:37:11.33 | 806 / 833 | +0.100 s | 14,267 | 9.1 m | 29.7 m | 105.9 m |
| From 17:15:00 | 315 / 317 | +0.099 s | 3,853 | 8.9 m | 24.7 m | 51.6 m |
| Last five minutes | 169 / 171 | +0.095 s | 431 | 7.6 m | 18.2 m | 25.5 m |
| From 17:48:00 | 126 / 128 | +0.099 s | 59 | 9.5 m | 19.1 m | 20.0 m |

The periods overlap. Residuals combine time quantisation, changing latency, trajectory curvature and position differences. The 0.20 s screen removes many of the final densely spaced reports. An error common to both archives can pass both tests. The observations cannot place the jet with centimetre precision or establish an impact time.

## When individual fields stop

The [granular file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) shows four consecutive entries for 8,750 ft at 17:49:22.955, 23.530, 24.110 and 24.592. Later position rows have a blank altitude. The last position row is at 17:49:31.540 and the last ground speed and vertical rate are at 17:49:32.166. These are timestamps within that CSV. The adsb.lol file retains 8,750 ft to the end while geometric height decreases. An unchanged stored field could reflect receiver processing. It cannot identify what the pilots saw.

Extended [readsb records](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) are present at only 209 of the 833 fixes. The replay carries the last extended object and its own timestamp forward. It does not fill missing fields from a later fix. The separately labelled last squawk may predate that record. Trace flag 4 selects a geometric vertical rate in place of a barometric rate. The independent geometric-rate column is also preserved. See [FAA AC 20-165B](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf) for the distinction between integrity and accuracy.

- At 17:48:49.82 the special identification bit (SPI) first reads 1. It returns to 0 at 17:49:11.47 and to 1 at 17:49:15.53. These are the first snapshots showing those changes. A snapshot does not disclose pilot intent or an exact switch time. See [the IDENT flag](#the-ident-flag).
- At 17:49:19.77 the navigation accuracy category for position changes from 10 to 9. It reads 10 again at 17:49:21.66.
- At 17:49:25.64 the navigation integrity category drops from 9 to 0. The receiver’s containment radius changes from 75 m to the unknown code 0. This means containment is no longer assured. A zero radius does not mean zero error. At 17:49:27.45 the separate barometric integrity flag changes from 1 to 0.
- The final fix at 17:49:32.75 has no new extended object. Its last available one was at 17:49:31.64. The transponder emergency field cannot negate the documented radio distress call.

The [RealTraffic message comparison](height-mode.md) identifies five direct geometric heights from 17:49:25.173 to 17:49:29.005 UTC. All five match the archive in coordinates and height. In this ADS-B version a change in the height format can also change the reported integrity category. NIC 0 leaves horizontal containment unknown. It cannot establish that GPS reception failed.

## The IDENT flag

The SPI bit is set when someone selects IDENT on a transponder control. It makes the target stand out on a controller's display. Each change is bracketed by two extended records.

| Change | Last record before | First record after |
|---|---:|---:|
| Off to on | 17:48:47.97 | 17:48:49.82 |
| On to off | 17:49:09.40 | 17:49:11.47 |
| Off to on | 17:49:13.52 | 17:49:15.53 |

It then stays on through the last extended record, at 17:49:31.64. The same three changes of state appear in the [second archive](additional-records.md).

The first activation lasted 19.6 to 23.5 s. [FAA Order 1010.51A, paragraph 2.7.14](https://www.faa.gov/documentLibrary/media/Order/1010.51A.pdf#page=10) specifies 15 to 30 s for each manual selection, so one selection is enough to explain it. A second selection explains the later change. The squawk remained 4021 and the emergency field read "none".

The [FlightSafety Learjet 60 manual, volume 2](https://pdfcoffee.com/lj-60-pilot-training-manual-vol-2-pdf-free.html) says IDENT can be selected with a button on either control wheel, as well as on the radio tuning unit. A hand gripping or striking the wheel could therefore set it by accident. This is an unofficial copy, and the switches on serial 271 were not confirmed.

The [published captions](https://commons.wikimedia.org/w/index.php?oldid=1295347587) contain no request to ident. The first activation falls a few seconds after the controller asked the crew to say what they needed. It could have been a deliberate way to be seen, or an accidental contact with a control during the upset. The data cannot separate these. A fault that set the bit is also possible. We found no other published account that mentions it.

The [readsb decoder](https://github.com/wiedehopf/readsb/blob/dev/mode_s.c) that made both archives copies the bit from the messages. It adds no hold time of its own, so the durations should reflect the transponder. On the accident day the second archive shows one other selection, on the ground at Austin near 15:08:39. None appears between takeoff and 17:48:47.

We also sampled four earlier flights from 27 to 31 October in the [daily adsb.lol archives](https://github.com/adsblol/globe_history_2026/releases). Three show a selection on the ground before departure and one of those has another during flight. These are minimum counts, because records that carry the bit are often 15 to 33 s apart.

## At the simulated release times

[Open four seconds around group 6](https://learjet60.danroy.uk/#view=flight&partSpan=focus&release=6). Each tick on the **ADS-B fixes** row marks a reported aircraft position. Cyan circles identify those with a matching direct geometric height in the RealTraffic data. Selecting a tick takes the clock to that position. The gap on the right describes the interval that brackets the cursor. Select it to compare the aircraft fixes around the chosen group's model time. You can select another group in the table or jump to a neighbouring position.

The base simulation puts groups 8, 6 and 7 at 12:49:26.00, 26.25 and 26.50 EST. The latter two occupy the same gap between aircraft fixes at 26.14 and 26.57. The horizontal distance between these fixes is about 47 m and the GNSS height decreases by 350 ft. Position integrity had already dropped. The quarter-second spacing comes from the release search grid. **No position report identifies when a part broke away.**

For each model time, linearly interpolate the open track and the granular Flightradar24 positions independently in latitude and longitude. Use the same local horizontal distance calculation as the match test above. Shift the granular clock by the median of the 126 matched time differences since 17:48 UTC (+0.099 s). Also test zero shift and the nearest-rank fifth and 95th percentiles (+0.072 s and +0.146 s). Those are separate sensitivity checks. The medians and percentiles are rounded to milliseconds before comparison. Never extrapolate either stream. Only the clock used to make the comparison changes.

| Group | Model time · EST | Between fixes | Difference, original clocks | Difference, aligned clocks |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 12:49:08.50 | 0.49 s | 27.0 m | 1.4 m |
| 5 | 12:49:10.25 | 0.45 s | 19.3 m | 4.3 m |
| 2 | 12:49:16.50 | 0.62 s | 19.0 m | 0.1 m |
| 4 | 12:49:18.25 | 0.52 s | 19.2 m | 3.7 m |
| 3 | 12:49:18.75 | 0.49 s | 15.6 m | 1.7 m |
| 8 | 12:49:26.00 | 0.50 s | 20.8 m | 6.7 m |
| 6 | 12:49:26.25 | 0.43 s | 15.0 m | 5.2 m |
| 7 | 12:49:26.50 | 0.43 s | 14.9 m | 2.7 m |

All eight base releases are interpolations. The 49 scenarios have 392 model releases at 89 distinct times. Two times coincide with an archived aircraft fix, the local GNSS high and the last fix. Of the 89 times, 86 are covered by both streams under all four clock choices. At the other three, 12:49:32.00, 32.50 and 32.75 EST, the granular position series had ended. Among covered times the largest aligned difference was 15.6 m. The receiver networks can record identical broadcasts, and we used matched positions to align the clocks. These differences describe internal consistency. Shared navigation errors and actual detachment timing remain unconstrained.

## Reproduction

Use Python 3.12. Put the granular CSV in `.cache/lj-gr` or use [fetch.py](../scripts/fetch.py) to obtain the inputs. Run `python scripts/compare.py` from the repository root. The [stored comparison](../public/data/comparison.json) includes only summary statistics, alongside the earlier rate and pressure ranges used in [the sequence study](hypotheses.md). `full`, `final` and each 10-second `bins` entry contain fix count, count with a nearby timestamp, two-metre matches, median time difference among matches and median distance among fixes with a nearby timestamp. Bins begin at 17:48:00 UTC.

After generating the trial data, run `python scripts/release_fixes.py` to build the [release comparison](../public/data/release-fixes.json). The script loads the browser's trial selector through Node.js. In each `distances_m` row the key is seconds since midnight UTC. Each element corresponds to the same index in `delay_s`. Missing coverage is stored as `null`.
