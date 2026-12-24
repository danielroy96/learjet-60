# Do the last three pieces keep their release times?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

**Yes.** [Two dashcams](final-gap.md#check-against-the-second-camera) suggest that the jet descended at about 283 m/s at the end, slower than some of the height reports imply. Groups 8, 6 and 7 fit best as the last to leave, so we refitted them with that descent. Their times move by a quarter of a second at most.

| Descent after 17:49:24 | Group 6 | Group 7 | Group 8 | First release |
|---|---:|---:|---:|---:|
| As published | 17:49:26.75 | 17:49:26.75 | 17:49:26.50 | 17:49:11.5 |
| One steady rate through the heights, 290 m/s | 17:49:26.75 | 17:49:26.75 | 17:49:26.50 | 17:49:11.5 |
| 283 m/s to contact | 17:49:26.50 | 17:49:26.75 | 17:49:26.75 | 17:49:11.5 |

The 90% ranges stay at about 17:49:21–17:49:31. The three cases differ by less than those ranges, so **the order of these three groups is not resolved**.

**The air pressure on them was lower than first published.** At their middle times the slower descent gives about 47 kPa (46–50 for 279–293 m/s). The five-second height change gives 50–52 kPa. The [airspeed page](airspeed.md#what-was-the-dynamic-pressure-at-the-modelled-separations) already noted a value near 46 kPa from five direct height reports.

## Method

[`scripts/late_pieces.py`](../scripts/late_pieces.py) keeps the horizontal track and replaces the height and vertical speed after 17:49:24. It reruns the landing points for each release time and drag value, then refits all eight groups with the [main assumptions](shared-release.md#method). The new heights differ from the archive by up to 111 m, mostly at 17:49:24. For pieces below 60 kg/m², half of the landing points move by less than 28 m.

The position reports in this interval had no stated accuracy, so all three descents remain approximate. These are model results, not probabilities of what happened.

[Results](../public/data/late-pieces.json) · [Tests](../tests/section-fall.test.js)
