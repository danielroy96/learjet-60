# Was the aircraft rolling at the end, and is the bank near 60°?

N722BD · November 1, 2026 · Added December 24, 2026 · the last half second before contact

## Finding

**The second reading was consistent with a substantial right bank. The roll rate was poorly constrained.** In fits combining both cameras, the wing impression and last track, the preferred bank was 58–59° right. The replay retains a representative 60° bank, nose azimuth 305° true and attitude 67° nose down. The evidence does not establish a constant bank or a unique orientation.

- **The new readings match the old ones** to 2 pixels across and 4.5 down (root mean square). We made them before looking at the old values.
- **All the evidence together now fits best at 58–59°**, with a range of 48–78°. With the old readings it was 59–60° and 48–80°.
- **The first dashcam alone fits best at 47–48°**, with a range of 38–62°. That includes 60°, near its upper end. The wing mark pulls the answer up.
- **Letting the bank change improves the misfit by only 0.7.** Made-up readings with no roll at all improve by up to 1.1. The data allow anything from 91° a second to the left to 84° a second to the right.
- **The two dashcams do not disagree about bank.** The second one barely measures it. The pull toward 73° comes from the wing mark and from holding the nose near the path.

These are fits to positions in compressed video. Misfits are not probabilities. The bank at contact remains unknown.

## Reading the frames again

We paused the same recording in the web player, at 1920 by 1080 pixels. The [old readings](final-gap.md#check-against-the-dashcam) came from a 1280 by 720 copy.

- The list of landmarks was written first.
- Each frame was read in four passes, at 1.9 to 3.6 times enlargement and in shuffled order. Two passes were mirrored.
- Each view was moved by a random amount that was not shown. The reader could not repeat an earlier number from memory.
- The readings were then fixed with a SHA-256, which starts `1e55e7219252f19f`. Only after that did we open the old values. The [stored file](../public/data/final-roll.json) holds them word for word.

Repeat readings of one point usually agree to about 1 pixel of the old picture. The faint left wingtip in frame 53 is worse, at 3.

**The reader was not fully blind.** We knew that the replay uses 60°. We therefore read positions only and never judged an angle. This is also the same footage and probably the same kind of reader, so an error shared by both would not show.

### Old against new

Seven pole tops tie the two copies together, to 0.4 pixels. The new copy had to be shrunk by 1.6%. The aircraft played no part in this. The poles also show that the camera did not shake between these frames, to within 0.5 pixels.

| Frame | Landmark | Old | New | Difference, right and down | In sigmas |
| ---: | --- | ---: | ---: | ---: | ---: |
| 52 | Windshield | 727, 114 | 728, 114 | 0.7, −0.5 | 0.2 |
| 52 | Nose | 745, 155 | 745, 157 | 0.3, 1.8 | 0.3 |
| 53 | Windshield | 802, 272 | 799, 272 | −3.1, −0.4 | 0.6 |
| 53 | **Nose** | 812, 309 | 814, 320 | **1.5, 11.0** | 1.6 |
| 53 | Right engine | 722, 137 | 725, 138 | 2.7, 1.0 | 0.5 |
| 53 | Left engine | 758, 131 | 756, 127 | −2.2, −4.2 | 0.8 |
| 53 | Fin top | 709, 52 | 708, 49 | −0.6, −3.1 | 0.5 |
| 54 | Left engine | 831, 284 | 828, 285 | −3.4, 0.9 | 0.5 |
| 54 | Fin top | 777, 192 | 776, 194 | −0.7, 2.1 | 0.4 |
| 54 | Left wingtip | 893, 288 | 895, 289 | 1.8, 1.3 | 0.2 |
| 54 | Right wingtip | 738, 344 | 736, 352 | −2.4, 7.7 | 0.7 |

The one clear difference is the nose in frame 53. It lies behind a utility pole. In the sharper copy the pole looks paler where the nose crosses it, and that shows how far down the nose reaches.

### What the new readings give

This is the method of [the earlier fit](final-gap.md#check-against-the-dashcam), with 300 repeats per case. Ranges are 5–95%.

| Quantity | Frame at once, old | Frame at once, new | 15–33 ms scan, old | 15–33 ms scan, new |
| --- | ---: | ---: | ---: | ---: |
| Downward speed (m/s) | 294 (279–309) | 294 (281–307) | 279 (265–292) | 285 (272–299) |
| Horizontal speed (m/s) | 133 (123–144) | 130 (119–140) | 126 (116–137) | 122 (114–132) |
| Slope of the path | 66° (64–68) | 66° (64–68) | 66° (64–67) | 67° (65–68) |
| Nose azimuth | 294° (274–308) | 292° (274–305) | 314° (295–327) | 310° (290–325) |
| Pitch below horizontal | 65° (63–69) | 65° (63–70) | 64° (60–68) | 66° (62–69) |
| Right bank | 54° (36–87) | 56° (41–82) | 41° (28–62) | 49° (35–69) |
| Right bank, nose held on the path | 59° (46–79) | 58° (46–82) | 59° (44–76) | 62° (47–79) |

With both sets together the bank is 55° (41–77) for a frame read at once and 47° (34–68) for a scan. With the nose on the path it is 58° (47–73) and 60° (48–76).

**A scanning sensor is now better supported.** With the nose held at the crater, the misfit is 15.2 for a frame read at once and 2.3 for a 20 ms scan. The old readings gave 8.3 and 2.6.

## All the evidence together

This repeats the [joint fit](zoom-bank.md#all-the-evidence-together), first with a 20 ms scan and then for a frame read at once.

| Evidence used | Old readings | New readings | Both |
| --- | ---: | ---: | ---: |
| **All four, 20 ms scan** | 59° (48–76) | **58° (48–74)** | 58° (48–73) |
| **All four, frame at once** | 60° (48–80) | **59° (48–78)** | 59° (48–76) |
| Without the first dashcam | 73° (53–94) | 73° (53–94) | 73° (53–94) |
| Without the wing mark | 48° / 46° | 50° / 48° | 50° / 47° |
| Without the nose on the path | 54° / 55° | 54° / 55° | 54° / 55° |
| The two cameras and the ADS-B motion only | 46° / 43° | 48° / 46° | 47° / 45° |

The best nose azimuth is 305–307° and the best pitch is 67°. **The replay's pose is within 0.1 of the best misfit with the new readings.** The earlier 74.8° pose is now 5.0 / 3.3 worse, where it was 3.1 / 1.9. With all three angles held, a rise of about 4 corresponds to two sigma.

Other choices change little:

- **No wingtips at all:** 59–61°.
- **The old uncertainties with the new positions:** 60–61°.
- **Every point we could read:** 56–58°. This adds the faint wingtips of frame 53, and the misfit rises by 11–17. They look too close together, probably because the outer wing fades into the cloud.

## Was it rolling?

The fit now lets the angles change steadily, and uses each picture at its own time. The two cameras look at different moments:

| Evidence | Time from contact |
| --- | ---: |
| Second dashcam, first pictures (0, 1 and 4) | −0.49 s |
| Last ADS-B fix | −0.40 s |
| Second dashcam, middle of all seven | −0.38 s |
| Second dashcam, last pictures (8 and 10) | −0.24 s |
| First dashcam, three frames | about −0.06 to +0.02 s |
| Wing mark | 0 s |

The clip gives two things here: its average reading, and the change between its first and last pictures. With no roll and without that change, the fit gives the same numbers as the joint fit on the earlier page.

| All four, new readings | Misfit | Bank at contact | Rate, right positive |
| --- | ---: | ---: | ---: |
| Attitude fixed | 6.4 / 14.8 | 58° / 60° | none |
| Bank changes | 5.8 / 14.1 | 57° (48–73) / 59° (48–76) | −53°/s (−89 to 83) / −54°/s (−91 to 84) |
| All three angles change | 5.4 / 13.9 | 54° (45–72) / 57° (47–77) | 6°/s (−131 to 80) / 13°/s (−128 to 87) |

**The bank at contact hardly moves.** The best rate changes sign when the nose may move too, so it means nothing by itself. The wing looks longest from this camera at a bank of 60–70°, depending on the nose. A wing that seems to grow could therefore be rolling either way.

### What could we have seen?

We made readings from known motions, with errors of the stated size, and fitted them in the same way. Before the run we fixed this rule: a roll counts as found if the misfit falls by more than it does in 95% of the sets with no roll. That limit is 1.1. **The real fall is 0.7.**

| True rate | Sets | Found | Rate read back, 5–95% |
| ---: | ---: | ---: | ---: |
| none | 120 | 5% by definition | −56 to 60°/s |
| 60°/s right | 40 | 53% | −66 to 86°/s |
| 60°/s left | 40 | 53% | −92 to 67°/s |
| 120°/s right | 40 | 100% | −124 to 135°/s |
| 120°/s left | 40 | 100% | −139 to 120°/s |
| 200°/s, either way | 80 | 100% | correct direction in most sets |

**A steady roll of 120° a second or more would have shown. One of 60° a second would be missed about half the time**, and its direction could be read wrongly. A roll of 60° a second would turn the aircraft by 24° between the last fix and contact. These limits assume that the errors are as small and as random as we think.

### Does roll explain the two leans?

**No, for two reasons.**

1. **The evidence that disagrees comes from the same moment.** The first dashcam and the wing mark both describe contact. Roll before that cannot separate them. In the made-up sets, even 200° a second moved the bank at contact by only a few degrees when the fit ignored the roll.
2. **The second dashcam is not what asks for 73°.** The table shows each source on its own, always with the ADS-B track.

| Source, attitude fixed | Best bank and range |
| --- | ---: |
| Wing mark and nose on the path, no camera | 75° (56–95) |
| The same with the zoomed clip | 73° (54–94) |
| First dashcam alone | 48° (38–62) / 47° (38–61) |
| First dashcam and zoomed clip | 48° (39–62) / 46° (38–59) |

The clip moves neither answer by more than 2°. The real tension is between the first dashcam and the two assumptions, that the wings lay square to the NTSB heading and that the nose pointed along the path. Moving the nose about 6° off the path eases it, and that is what the replay does.

### With the ADS-B force estimate

The [force model](orientation.md) gives 59.2° right at the last fix. It is an estimate, not a measurement, so we kept it apart. If it is good to 15°, the best rate is −37°/s (−84 to 81) and the bank at contact is 56–58° (48–79). If it is good to 5°, the best rate is −8 to −3°/s (−51 to 55). It agrees with a steady bank near 60° but does not prove one.

## What this means for the replay

**Keep the replay's attitude, and keep the published range of 48–80°.** The new readings alone give 48–78°. The difference is too small to matter, and 48–80° also covers the old readings. A page that quotes the dashcam alone should say 38–62°.

## Limits

- **The joint range depends on two choices of ours,** the wings square to the heading within 2° and the nose on the path within 3°. In made-up sets with the nose 6° off the path and a true bank of 58°, the fit reads 64° on average. Without both choices the fit has no such bias, and the real data give 46–48°.
- Some choices came after we had opened the old values. The old fit uses the middle of the windshield and the middle of each engine, so we averaged our front and rear edges to match. We also set 3 pixels as the doubt in each landmark's place on the model.
- We shortened the roll run after its first seven lines, to save time. It uses fewer cases for the old readings, 40 sets for each rate and not 60, and a looser stopping rule. Those seven results came out almost the same. We then added the case with every point.
- Only a steady change is tested. A short, sharp roll, or one that starts late, could be missed.
- The made-up sets were run for a 20 ms scan and the new readings only.
- The second clip was not captured or read again. Its error sizes come from drawn films.
- In frame 54 the nose has reached the road, so the airframe may no longer be rigid.

## Repeating it

`python scripts/final_roll.py read refit joint lean roll` repeats every step from the stored readings. The file contains positions and results only. We do not store the frames, because they show a fatal accident.
