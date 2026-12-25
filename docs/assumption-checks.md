# Which of our assumptions hold up?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**The wind behind our release times is supported by radar measurements over the fall area itself.** With those measurements in its place, the first release is at about 17:49:10, with a 90% range of 17:48:58–17:49:18. The [first estimate](shared-release.md), used throughout this page, is 17:49:11 (17:49:00–17:49:18). Our [main estimate](combined-release.md) now allows all these doubts together and gives 17:49:06 (17:48:48–17:49:18).

We listed what the release estimate rests on and tested what the available data can reach. Two assumptions did not hold. One hardly changes the answer, and the other moves it a few seconds later. Two still have no direct test. *Updated later on December 24 with [published wreckage values](wreckage-drag.md), [drop tests of tumbling plates](tumbling.md), [other release periods](release-spread.md) and [larger position errors](position-error.md).*

| Assumption | Test | Result |
|---|---|---|
| Wind: HRRR model corrected by the airport radar's regional profile | Raw scans from two radars over the fall area | **Supported.** Typical miss 2 m/s |
| Wind error of 3 m/s | The same scans | **Supported,** and cautious |
| Separate wind of 1.5 m/s for each piece | Differences between scans and parts of the area, about 1 m/s | **Supported,** and cautious |
| Side force of 10% of drag | [Simulated elevator falls](section-fall.md) typically drift by 3–6% of the height fallen, but by 13–38% in one fall in 20. A [steady tumbler](tumbling.md) could drift farther | **Too small for light sections.** We first called it supported. With 30%, the first release is about 3 s later |
| Vertical air motion of 1 m/s | Refit with 3 m/s | **Not measured,** but the first release moves by less than 1 s |
| Wind errors alike over 2.5 km of height | Radar profile against HRRR | **Not supported.** They change over a shorter height. Our [1 km case](shared-release.md#how-far-the-answer-depends-on-the-assumptions) moves the first release by less than 1 s |
| Typical mass per drag area of 3–30 kg/m² | [Published wreckage values](wreckage-drag.md): median 10.3 for Boeing 747 skin and about 11 for Columbia fragments | **Supported** by other aircraft. The first release moves to between 5 s earlier and 2 s later |
| All pieces left in one sequence within 60 s | [Other limits, and pieces that leave separately](release-spread.md) | **The 60 s does not matter,** from 30 to 110 s. The single sequence does. Letting the elevator leave apart moves the first release about 2 s earlier, or 4 s with glides ahead. Fully independent times move it 9–11 s earlier. A [long glide](release-spread.md#could-a-long-glide-hide-it) can hide an early release. About 1 in 40 made-up ones did at 17:48:44–17:48:49, and 14 in 80 at 17:48:54. Glides that turned, or whose lift changed, or both, did not hide more often. [Much lower drag while gliding](stall-drag.md) hid about twice as many. [Every doubt together](combined-release.md) gives a first release of 17:49:06 (17:48:48–17:49:18) |
| Recovery positions good to 100 m | [Larger errors](position-error.md): the whole map moved, stretched or turned, and each site moved up to 2 km | **Not confirmed, but it matters little.** An error of 500 m moves the first release by about 3 s at most. A 5 s change needs the whole map about 1 km too far south, or one site 1–2 km out |
| Elevator weight and lead | [Two estimates agree](elevator-mass.md) | **Untested** on a real part |

These are checks of a model. They do not give the probability of what happened, and they do not show why any piece separated.

## The wind

The wind matters most, because light pieces drift for minutes. Our main estimate corrects the HRRR weather model with a [regional radar profile](wind-check.md). At 4–7 km that adds up to 9 m/s toward the west, which is a large change to rest on one profile.

### The first evidence went against it

Twelve airliner flights reported winds at 2.5–4.9 km inside our model area between 17:00 and 19:00. They match HRRR to 2.0 m/s and miss the corrected wind by 4.8 m/s. Two Miami balloon soundings, hours earlier and later, also lie closer to HRRR.

**But most of those flights were about 30 km east of the site.** The balloons rose about 100 km to the south. Neither samples the air the pieces fell through.

### The radars looked at the right place

- **West Palm Beach (TDJT)** is 17 km west-northwest of the site. It looks almost due east across the fall area, so it sees the disputed east–west wind directly.
- **Miami (KAMX)** is 117 km to the south. It sees mainly the north–south wind.

We took every velocity sample in a box of 10 by 10 km under the last part of the descent. The TDJT scans run from 17:43 to 18:01, and the KAMX scans start at 17:40 and 17:45. We removed an assumed fall speed for rain and snow of 7 and 1.5 m/s.

| Height, m | TDJT, m/s | HRRR | Wind we used |
|---:|---:|---:|---:|
| 1,500 | −9.7 | −9.5 | −10.2 |
| 2,500 | −8.0 | −9.5 | −11.9 |
| 3,500 | −10.4 | −8.1 | −13.3 |
| 4,500 | −12.8 | −5.0 | −13.1 |
| 5,500 | −9.7 | −0.4 | −9.0 |
| 6,500 | −8.4 | −0.3 | −8.4 |
| 7,500 | −3.7 | −0.2 | −6.2 |
| 8,500 | −1.0 | 3.3 | −0.5 |
| **Typical miss, all heights** | | **5.3** | **2.0** |

Negative means moving toward the radar, roughly westward. In the Miami view, both winds miss by 1.9 m/s, so it does not choose between them.

**The correction is real over the fall area, and it fades to the east.** It should not be applied 30 km offshore.

The regional profile was made from the same TDJT scans, so this is not a second instrument. It shows that the profile holds in the part of the sky that matters, and not only as an average over a ring up to 45 km out.

## Release times with the measured wind

The two views are about 84° apart, so together they give both wind components. We put those in place of the profile from 1.5 to 9.5 km and refitted all eight groups.

| Case | First release (90% range) | Last release |
|---|---|---:|
| As published, rerun | 17:49:11.5 (17:49:01–17:49:18) | 17:49:27.75 |
| **Measured wind** | **17:49:10 (17:48:58–17:49:18)** | 17:49:27 |
| Measured wind, error 2 m/s | 17:49:10.5 (17:49:00–17:49:18) | 17:49:27 |
| Measured wind, error 4 m/s | 17:49:09 (17:48:54–17:49:18) | 17:49:27 |
| Measured wind, separate times | 17:48:59 (17:48:45–17:49:10) | 17:49:27 |
| Vertical motion 3 m/s | 17:49:11 (17:49:00–17:49:18) | 17:49:27.5 |

The best scores differ by less than 1.2 in logarithms among the cases with one sequence. **The recovery sites do not choose between these winds.** Every range still starts after the overspeed call at 17:48:39.

## Limits

- The radars see rain and snow, not pieces, and each scan is a snapshot. A gust could differ.
- Above 9 km there were few TDJT samples, and we kept the published profile there.
- At this distance the Miami beam is about 2 km wide.
- The side-force test uses our own simulation, which may [wobble more than real pieces do](tumbling.md).

## What would settle the rest

- The weights and sizes of the recovered pieces, which would replace a drag range based on other aircraft.
- Surveyed recovery positions.
- [OpenSky's Mode S replies](https://openskynetwork.github.io/opensky-api/trino.html), if any were received, for roll and airspeed.

```sh
export LJ_CACHE=/path/to/prepared/cache LJ_RAW=/path/to/radar/files LJ_PEER_CACHE=/path/to/aircraft/reports
python3 scripts/wind_local.py             # needs metpy
python3 scripts/wind_local.py --release   # about 4 minutes
```

[Results](../public/data/wind-local.json) · [Tests](../tests/wind-local.test.js)
