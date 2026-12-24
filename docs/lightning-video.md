# Does any video show lightning and the impact together?

N722BD · November 1, 2026 · Times in UTC

## Finding

**Published video cannot settle the 9.25 s difference in the [last position](time-check.md).** A satellite saw a large lightning flash during these seconds. Each clock predicts when it should appear. One camera covers both windows, and the sky does not brighten in either. The flash was probably too faint at the ground to see on video.

**Correction.** An earlier draft said that every copy starts too late to check the NTSB clock, and that the result leaned slightly against the archive clock. We then found a [longer copy from the second camera](#a-longer-copy-from-the-second-camera). It covers the NTSB window too, and that window is just as empty. The result now favors neither clock.

## Rule, fixed before searching for footage or measuring any frame

Known beforehand: the satellite flash times, and that the study has already read the dashcam's sky color at 19 moments up to about 9 s after contact while matching the fire ([light and fire](light-and-fire.md)). Nobody had looked for lightning.

**Predictions.** Times are seconds from first ground contact in the video. "Archive" puts contact at 17:49:33.1, give or take 0.5 s. "NTSB" puts it from 17:49:42.4 to 17:49:43.4, because the report gives whole seconds and the last position was still 325 ft up.

| Flash | Brightness (satellite) | Archive | NTSB |
|---|---:|---:|---:|
| 17:49:39.66–40.21 | 1,582 fJ, light 13 km from the airport | +6.1 to +7.6 | −3.7 to −2.2 |
| 17:49:25.29–25.40 | 140 fJ, light 18 km from the airport | −8.3 to −7.2 | −18.1 to −17.0 |

- **Usable footage** is unbroken, with sky in view, from contact to at least one of the two windows for the large flash. Edits, freezes and repeats inside that span rule it out.
- **Measure.** Median brightness of a sky area away from fire, smoke, poles and captions, less its running median over 1 s. A second sky area on another side of the frame must agree.
- **A flash** is a rise in both areas lasting 1–20 frames, larger than 99% of the same measure elsewhere in the clip.
- **A match** needs a flash inside one clock's window, none in the other clock's window where that is visible, and a chance below 1% of a rise that large falling in a window of that length anywhere in the clip.
- **No flash** counts against a clock only if the camera could have shown it. Daylight, cloud, exposure and compression can each hide one.
- Copies of one camera count once.

**One correction.** A clip this short holds about five separate windows, so the 1% condition could never be met. We found this by adding artificial flashes, after the first reading of the real footage. The test now asks for a rise larger than any elsewhere in the shot. The first reading had already shown no rise.

## Footage found

We searched news sites, video pages and reposts on 24 December 2026. No security or doorbell camera footage of the impact turned up, and no report mentions a flash on video.

| Camera and copy | Before contact | After contact | Use |
|---|---:|---:|---|
| Dashcam · Fox News, 41 s | 1.9 s | 11.9 s, then a slow replay | Main measurement |
| Dashcam · Yahoo, 33 s | 2.0 s | 12.0 s, then a slow replay | Check |
| Dashcam · 10 Tampa Bay, WDTN, SeeTheWorld | 1.3–2.0 s | 10–12 s | Check |
| Dashcam · WVLT | about 2 s | about 11.7 s | Not measured, vertical crop |
| Dashcam · repost carried by Método Crítico | about 1 s of real time | 13 s | Lead-in slowed with repeated frames |
| [Second camera](light-and-fire.md#the-second-camera), short edit | 0.5 s | about 5 s | Misses both windows |
| Second camera, longer copy in an Internet Archive upload | 9.2 s | 18.8 s | Covers both windows |

The longest copies start at about the same moment, which suggests one trimmed release. They count as one observation.

## Result

Sky brightness is the median over the centre and left of the frame, away from the smoke. Levels run from 0 to 255 and the sky sits near 180.

| Copy | Largest rise, 6.1–7.6 s after contact | Largest rise elsewhere, 3.0–11.7 s |
|---|---:|---:|
| Fox News | 0.05 | 0.93 |
| Yahoo | 0.24 | 1.99 |
| 10 Tampa Bay | 0.25 | 1.10 |
| WDTN | 0.05 | 1.10 |
| SeeTheWorld | 0.05 | 1.15 |

A slower baseline of 3 s gives the same answer. We then added artificial flashes with the satellite's own pulse shape, 60 at each strength.

| Peak increase in sky light | Found, Fox News | Found, Yahoo |
|---:|---:|---:|
| 1% | 0 | 0 |
| 2% | 42 | 0 |
| 3% | 56 | 36 |
| 5% | 60 | 56 |

**A brightening of about 3–5% or more is therefore unlikely in that window.** The calculation assumes a display gamma of 2.2.

## A longer copy from the second camera

This 28 s copy came to light later, during a search for the flight manual. It shows the full frame, with a clock and position in the picture that advance in step with the video. It has no repeated or missing frames. The clock itself is wrong by about four minutes and an hour, so it does not give the time of contact.

The aircraft's path reaches the ground 9.24 s into the copy, give or take 0.1 s. The bright fire appears about 0.3 s later, because buildings hide the first of it.

**The rule changed twice after we saw results.** We chose the new baseline, 9.5 to 0.2 s before contact, before measuring. The first result was a "flash" in the NTSB window, one frame long. It was a windshield wiper crossing the sky, which makes the camera brighten the rest of the frame. A narrow mask for the wiper then left a similar one-frame rise in the archive window, from the same cause. The final mask covers the whole sky. Frames behind it are bridged with a straight line and cannot count.

| Window | Frames lost to the wiper | Largest rise left | Added 1% flash found | Added 3% flash found |
|---|---:|---:|---:|---:|
| NTSB, 3.7–2.2 s before contact | 16 of 45 | 0.14 | 58 of 60 | 59 of 60 |
| Archive, 6.1–7.6 s after contact | 7 of 45 | 0.23 | 60 of 60 | 60 of 60 |

Rises are in levels out of 255. **The larger one is about 0.3% of the sky's light.** It lasts one frame, but the rest of that part of the clip is so quiet that the script still labels it a flash. It is about a quarter of what an added 1% flash would give, and a 3 s baseline does not mark it. We do not count it. Moving contact by 0.1 s either way changes none of this, though the count for an added flash in the NTSB window falls as low as 45 of 60.

The added flashes went into the decoded picture. Compression may have removed a small real one, so 1% is the best case.

## Why this is weak evidence

- **Unknown brightness.** GOES-19 sees light from the cloud top. Little of it may reach the ground through thick cloud. No other flash falls in the shot to show how strongly this camera responds.
- **Exposure.** The camera samples only part of each frame's time, so a pulse can fall between exposures. Direction was favorable: the camera faces south, and the nearest light was 7 km away on a bearing of 190°. The flash's center was 26 km to the west-southwest.
- **One camera for the NTSB window.** The dashcam copies start 1.9–2.0 s before contact, after the flash would have ended on that clock.

## What would settle it

Longer original files, if a nearer flash shows in them. A minute before contact would include three or four nearby flashes on either clock, and their spacing would fix the time of contact. The empty windows above make this less promising than we first thought. The clock burnt into the picture reads about 13:51:50. US clocks went back an hour that morning, so it may simply not have been changed, and would then be about two minutes fast.

The footage is credited to Aki Kuusisto through the agency Storyful. The NTSB says it reviewed video recordings, so the file may also reach the docket.

## Reproduction

The clips show a fatal accident and are not linked or stored here. Only average brightness was read here. A [later study](final-gap.md#check-against-the-second-camera) read positions from the longer copy. The Fox News file has SHA-256 `7004b8767391d8996f58c3ee4c2e9f441aa0e0a1fa50fd0d2e83ec8c6380037c`. The longer second-camera file has `178b07202f6052b715f088d9aad8dddfefdb59ea095948a4680214a9bc86af8e`.

```sh
python scripts/lightning_video.py grid clip.mp4 grid.npz
python scripts/lightning_video.py test groups.npy grid.npz 1.94
python scripts/lightning_video.py both groups.npy second.npz 9.24
```

`groups.npy` comes from the [radio test](lightning-clock.md#reproduction). The last number is the time of contact in the clip.
