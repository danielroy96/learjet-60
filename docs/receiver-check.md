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

- At 17:48:49.82 the special identification bit (SPI) first reads 1. It returns to 0 at 17:49:11.47 and to 1 at 17:49:15.53. These are the first snapshots showing those changes. A snapshot does not disclose pilot intent or an exact switch time.
- At 17:49:19.77 the navigation accuracy category for position changes from 10 to 9. It reads 10 again at 17:49:21.66.
- At 17:49:25.64 the navigation integrity category drops from 9 to 0. The receiver’s containment radius changes from 75 m to the unknown code 0. This means containment is no longer assured. A zero radius does not mean zero error. At 17:49:27.45 the separate barometric integrity flag changes from 1 to 0.
- The final fix at 17:49:32.75 has no new extended object. Its last available one was at 17:49:31.64. The transponder emergency field cannot negate the documented radio distress call.

## Reproduction

Use Python 3.12. Put the granular CSV in `.cache/lj-gr` or use [fetch.py](../scripts/fetch.py) to obtain the inputs. Run `python scripts/compare.py` from the repository root. The [stored comparison](../public/data/comparison.json) includes only summary statistics, alongside the earlier rate and pressure ranges used in [the sequence study](hypotheses.md). `full`, `final` and each 10-second `bins` entry contain fix count, count with a nearby timestamp, two-metre matches, median time difference among matches and median distance among fixes with a nearby timestamp. Bins begin at 17:48:00 UTC.
