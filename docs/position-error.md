# How wrong would the recovery positions have to be?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**The release times survive errors far larger than any we can see in the map.** The [release estimate](shared-release.md) reads the eight recovery positions from a figure in the NTSB preliminary report and assumes that they are good to 100 m. We had [listed that as untested](assumption-checks.md).

- **Moving the whole map by 500 m changes the first release by about 3 s at most.** Moving any one site that far changes it by about 2 s at most.
- **To move the first release by 5 s, the whole map would have to be about 1 km too far south.** For a single site, it takes about 2 km for the elevator or for groups 6 and 7, and about 1 km south for group 8.
- **To bring the range back to the overspeed call at 17:48:39, the whole map would have to be about 6 km too far south.** No other error we tried did that.

This tests how much the answer depends on the positions. It does not show that the positions are right. The report gives no survey, and only the investigators can say how the points were plotted.

## What the map itself already rules out

The [map check](recovery-map.md) matched the figure to aerial imagery. The impact dot lies 5.5 m from the published coordinates, the axes are within 0.03° of north, and the scale is known to about 5 m over the whole panel. So a large shift, turn or stretch of the figure as drawn is not possible.

**What remains is a dot drawn in the wrong place.** The dots are about 35 m in radius, and nobody has published how carefully they were placed.

## Cases

We fixed every case before running it. Each one changes only the eight target points and refits everything else.

- **Whole map moved** by 0.5, 1, 2, 3, 4 and 6 km in eight directions.
- **Stretched or shrunk** about the impact point by 5, 10 and 20%.
- **Turned** about the impact point by 2, 5, 10 and 20° each way.
- **One site moved** by 0.5, 1 and 2 km to the north, east, south and west, for each of the eight.

Earlier cases already cover [random errors of 300 m](shared-release.md), which move the first release by less than half a second, and leaving out each site in turn, which gives 17:49:10 to 17:49:14.

### An error in the impact point

The flight path and the sites are both placed by latitude and longitude, so an error in the impact point cancels out. It would matter only if the investigators had plotted the sites from a wrong impact point. That is the same as moving the whole map.

### Swapped labels

The model treats all eight pieces alike, so swapping two labels leaves the first and last release the same. It would change which piece has which time.

## The whole map

First release, middle of the range. The plotted sites give 17:49:11 (17:49:01–17:49:18).

| Moved toward | 500 m | 1 km | 2 km | 3 km | 4 km | 6 km |
|---|---:|---:|---:|---:|---:|---:|
| North | 17:49:09 | 17:49:06 | 17:49:01 | 17:48:55 | 17:48:54 | 17:48:50 |
| Northeast | 17:49:08 | 17:49:06 | 17:49:03 | 17:49:00 | 17:49:02* | 17:49:02* |
| East | 17:49:08 | 17:49:08 | 17:49:06* | 17:49:07* | 17:49:10* | no fit |
| Southeast | 17:49:11 | 17:49:08 | 17:49:08* | 17:49:11* | 17:49:12* | no fit |
| South | 17:49:12 | 17:49:11 | 17:49:11* | 17:49:10* | 17:49:12* | no fit |
| Southwest | 17:49:13 | 17:49:14 | 17:49:15 | 17:49:14* | 17:49:11* | 17:49:09* |
| West | 17:49:13 | 17:49:14 | 17:49:15 | 17:49:13 | 17:49:10* | 17:49:08* |
| Northwest | 17:49:10 | 17:49:10 | 17:49:08 | 17:49:05 | 17:49:03 | 17:49:00 |

"No fit" means that no simulated fall came near one of the sites. A star marks times to treat with caution. Either the sites fit much worse than the plotted ones, by more than 5 on a logarithmic score, or they need such different winds that the two fits cannot be compared.

Errors to the north matter most. The aircraft was about 8 km farther north before it turned, so sites farther north suit an earlier release. For the range to begin at 17:48:39, the map would have to move 6 km north. At 4 km it begins at 17:48:43.

| Stretch or turn | First release (90% range) |
|---|---|
| Shrunk by 20% | 17:49:15 (17:49:06–17:49:21) |
| Shrunk by 10% | 17:49:14 (17:49:04–17:49:19) |
| Shrunk by 5% | 17:49:13 (17:49:01–17:49:19) |
| Stretched by 5% | 17:49:11 (17:49:00–17:49:18) |
| Stretched by 10% | 17:49:09 (17:48:57–17:49:18) |
| Stretched by 20% | 17:49:07 (17:48:53–17:49:17) |
| Turned 20° counterclockwise | 17:49:15 (17:49:09–17:49:20) |
| Turned 10° counterclockwise | 17:49:13 (17:49:05–17:49:19) |
| Turned 5° counterclockwise | 17:49:12 (17:49:04–17:49:19) |
| Turned 2° counterclockwise | 17:49:12 (17:49:02–17:49:19) |
| Turned 2° clockwise | 17:49:11 (17:49:00–17:49:18) |
| Turned 5° clockwise | 17:49:10 (17:48:59–17:49:18) |
| Turned 10° clockwise | 17:49:08 (17:48:57–17:49:17) |
| Turned 20° clockwise | 17:49:03 (17:48:54–17:49:13) |

## One site at a time

Change in the first release, in seconds. Repeat runs usually agree to within 1 s and once differed by 2 s, so smaller changes mean little.

| Group | 1 km N / E / S / W | 2 km N / E / S / W |
|---|---|---|
| 1 | −2.6 / −2.1 / +1.4 / +2.4 | −5.6 / −4.8 / +3.1 / +3.1 |
| 2 | −0.5 / +0.9 / 0.0 / +0.1 | −0.4 / −0.1 / −1.4 / −1.0 |
| 3 | +0.1 / +0.9 / +0.6 / +0.1 | −0.9 / −0.9 / +0.4 / −0.9 |
| 4 | −0.1 / +0.1 / +0.2 / +0.6 | −1.9 / −1.0 / +0.6 / −0.6 |
| 5 | −1.4 / −2.4 / +1.7 / +2.5 | −4.9 / −3.6 / −1.5 / +2.5 |
| 6 | −0.1 / +0.1 / −1.9 / −0.6 | −0.3 / −0.4 / −5.1 / −1.4 |
| 7 | +0.6 / +0.2 / −2.0 / −1.0 | +0.1 / −1.4 / −4.3 / −1.6 |
| 8 | −0.1 / −1.9 / −5.0 / +1.1 | −0.5 / −2.1 / −4.1 / +0.5 |

**The other seven sites hold the answer in place.** The two elevator groups matter most, because they usually leave first.

## Method

[`scripts/position_error.py`](../scripts/position_error.py) uses the model and assumptions of the [release estimate](shared-release.md) unchanged, including its 100 m of random error. Each of the 159 cases has two runs of 200 steps, which is shorter than the published fit. We ran the plotted case and the 13 cases nearest the two limits again with other random numbers. The middle of the range changed by at most 2.0 s, and its start by at most 4.0 s.

**Limits.** Pieces do not glide here, and all leave in one sequence. We did not combine several large errors. The starred times are less certain than the others.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/position_error.py            # 79 minutes on a very busy computer
python3 scripts/position_error.py --repeat   # 6 minutes, likewise
```

[Results](../public/data/position-error.json) · [Tests](../tests/position-error.test.js)
