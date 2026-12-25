# Do the radio calls line up with the flight path?

N722BD · 1 November 2026 · All times UTC · Checked 24 December 2026

**Keep the radio times as published.** All eight markers in NTSB Figures 2 and 3 lie within about two image pixels of the flight path at those times. Moving the calls 9.25 seconds earlier puts them 39–50 pixels away. This tests how the NTSB placed the calls on its maps. It cannot verify the original audio recorder’s clock.

## What differs by 9.25 seconds?

The [preliminary report, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) places the last ADS-B position at 12:49:42 EST, or **17:49:42 UTC**, at a geometric height of 325 ft. The [adsb.lol trace](../public/data/a9ab17.json) ends at the same reported height at **17:49:32.75**. The subtraction is exact for the displayed numbers. The report gives whole seconds only. Neither time is identified as the instant of impact.

If the same discrepancy affected every NTSB time, a call marked 17:48:29 would belong at 17:48:19.75 on the archive clock. We tested this explanation against the other labels.

## The map test

For [Figure 1](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=2) and [Figure 2](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=3), we read the centres of the yellow markers. [Figure 3](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) shows the aircraft above the ground in perspective. We used the foot of each thin yellow line where it meets the terrain. Each figure was aligned to aerial imagery using ground features. The aircraft markers were excluded from the fit.

Distances below are image pixels between the marked point and the projected ADS-B position. Smaller is better. Scale varies by figure. The decimals make the calculation checkable, with no assumption that a person can pick a marker to tenths of a pixel.

| Figure | Label in UTC | Pixel x, y | Published time | 9.25 s earlier | 9.25 s later |
|---|---|---:|---:|---:|---:|
| 1 | 17:36:00 | 210, 984 | 1.6 | 15.1 | 12.3 |
| 1 | 17:37:00 | 288, 1024 | 0.8 | 13.8 | 13.7 |
| 1 | 17:39:38 | 510, 1016 | 0.7 | 13.5 | 13.3 |
| 1 | 17:40:00 | 584, 999 | 44.2 | 57.6 | 30.8 |
| 1 | 17:41:00 | 620, 974 | 2.0 | 14.7 | 12.1 |
| 2 | 17:44:09 | 87, 701 | 2.0 | 40.2 | 43.8 |
| 2 | 17:46:09 | 522, 357 | 1.8 | 41.9 | 44.7 |
| 2 | 17:46:43 | 647, 257 | 1.8 | 43.6 | 41.1 |
| 2 | 17:47:09 | 736, 182 | 0.6 | 41.5 | 40.0 |
| 2 | 17:48:00 | 946, 151 | 0.7 | 38.9 | 40.4 |
| 3 | 17:48:29 | 807, 540 | 0.9 | 47.1 | 51.4 |
| 3 | 17:48:39 | 862, 544 | 0.7 | 50.3 | 53.1 |
| 3 | 17:49:03 | 980, 579 | 2.1 | 41.2 | 29.1 |

There is one clear exception. The 17:40:00 marker lies closest to the position around 17:40:30. The narrative says approximately 12:40 local. The fitted offset fails to recur at the surrounding points. The maps do not label the final radio comment at 17:49:22 or the 325 ft observation, so the test ends at the 60° bank report.

## Two physical checks

- **Descent rate.** The crew reported roughly 8,000–10,000 ft/min at 17:48:29 and 20,000 ft/min at 17:48:39. Five-second centred differences in geometric height give about 10,900 and 21,700 ft/min. Moving the calls 9.25 seconds earlier gives 2,700 and 11,800 ft/min. Cockpit indications can differ from these estimates, and speech takes time.
- **Remaining distance.** The last position is 44 m from the [reported impact coordinates](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7). At 238.2 kt, covering that distance would take about 0.36 s. At the mean descent rate over the final 2.5 s, descending the [estimated 401 ft above ground](fragment-method.md) would take about 0.43 s. Both estimates assume unchanged motion. The final navigation integrity category is zero. These figures illustrate why the 9.25 s should not be animated as extra flight time.

The [other receivers](tracking-review.md) support an endpoint near 17:49:32. [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) reviewed LiveATC audio. We could not verify a recording with an independently calibrated UTC timecode. [Public clip captions](https://commons.wikimedia.org/wiki/TimedText:N722BD_Learjet_60_ATC_Recording_2026-11-01.oga.en.vtt) give elapsed playback times. We used no clip intervals to determine the published transmission times. The [optional radio player](radio.md) restores the time removed from the clip and places it with one offset. The reason for the last-position discrepancy remains unknown. The aircraft's own reported speeds and the report's own descent rate both [support the archive time](last-position-time.md).

## Could lightning settle the difference?

Possibly. The [GOES-19 lightning mapper](lightning.md) times light to within milliseconds and does not depend on aircraft or FAA clocks. Two flashes near the site fall around the two candidate times.

| Flash, UTC | Nearest light to the site | If impact was near 17:49:33 | If impact was near 17:49:42 |
|---|---:|---:|---:|
| 17:49:25.29–25.40 | 19 km | 8 s before | 17 s before |
| 17:49:39.66–40.21 | 7 km | 7 s after | 2 s before |

A continuous video that shows the sky brighten, or a radio recording with a burst of static, could match one of them. The second flash is the better candidate. It was larger and lasted 0.55 s, although its centre was about 26 km away. Daylight and cloud could hide both. Mapped positions can be several kilometres out.

**The longer radio copy gave no match** in a [test fixed in advance](lightning-clock.md). One burst falls during the second flash, but chance could easily produce that.

**Published video cannot settle it either.** The [video test](lightning-video.md) found no flash 6–8 s after contact, where the archive time puts it, and none 2–4 s before contact, where the NTSB time puts it. The flash was probably too faint to see from the ground.

A [Raspberry Shake station](https://data.raspberryshake.org/) 11.6 km away recorded ground motion and low-frequency sound. We found no signal that stands out at the expected arrival for either time. That result favours neither.

## Why not use the public radio clip to set the clock?

An [edited radio excerpt](https://commons.wikimedia.org/wiki/File:N722BD_crash_ATC_traffic.oga) has [timed captions from Wikimedia Commons contributors, revision 1295347587](https://commons.wikimedia.org/w/index.php?oldid=1295347587). Both links contain distressing material. We compared the beginnings of four caption cues with the [preliminary report, pages 3–4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=3). The report puts overspeed ten seconds after the Mayday. We use that interval for the third row.

| Event | NTSB UTC | Cue number | Clip time | Difference if aligned at Mayday |
|---|---:|---:|---:|---:|
| Precipitation and climb request | 17:48:00 | 11 | 38.4 s | +12.6 s |
| Mayday | 17:48:29 | 16 | 54.8 s | 0.0 s |
| Overspeed | 17:48:39 | 20 | 66.2 s | +1.4 s |
| Bank report | 17:49:03 | 26 | 85.0 s | −3.8 s |

For each row, subtract the clip time of the reference cue. Then subtract the corresponding interval on the NTSB clock. A negative value places the caption earlier than the report under that alignment. In the [interactive comparison](https://n722bd.danroy.uk/#view=analysis&section=offset) any of the four can serve as the reference.

The precipitation and Mayday cues are 16.4 s apart. The report places the calls 29 s apart. From Mayday to overspeed the cues span 11.4 s, a little longer than the reported 10 s. A single shift cannot align these four cue starts on the edited clip. Captions mark speech approximately, may group words differently and refer to one published edit. The differences cannot correct aircraft timestamps.

**The edit explains most of the difference.** [Método Crítico](https://metodocritico.com.ar/2026/11/01/murieron-nueve-personas-viajaban-learjet-estrello-barrio-condado-palm/) publishes a longer copy of the same recording. Matching the two waveforms shows five removed passages totalling about 31 s, with 12.4 s of it directly before the Mayday. With that time restored and the Mayday aligned, the differences become +0.2, 0.0, +1.4 and −0.1 s. The crew’s last transmission then falls within half a second of the published 17:49:22. The [radio method](radio.md) gives the measurements. This supports the spacing of the published times. It does not calibrate the recorder’s clock or explain the 9.25 s difference in the last position.

## Reproducing the map comparison

The original embedded images are 1,300 pixels wide. Pixel coordinates start at the top left. We matched high-pass greyscale patches against the project’s georeferenced [Florida](../public/maps/fl.webp) and [regional](../public/maps/zone.webp) aerial layers using the [stored bounds](../public/maps/bounds.json). The [map script](../scripts/maps.py) describes their Web Mercator coverage.

We kept normalised correlation scores of at least 0.5, excluded patch centres within 55 pixels of marked positions and reserved every third qualifying match for checking. We fitted a planar projective transform per map and rejected training residuals over 2.5 pixels. For Figures 1, 2 and 3 respectively, 187, 106 and 163 matches remained. The median errors for 95, 53 and 84 reserved matches were 0.71, 0.33 and 0.59 pixels. Neighbouring patches overlap. These checks describe registration quality only.

To repeat the timing test without refitting, interpolate longitude and latitude between adjacent archive fixes. Use radians, longitude λ, latitude φ and origin λ₀, φ₀ at 80.113077° W, 26.632833° N. The following maps a position into the table’s pixel coordinates.

```text
k = 6378137 × cos(φ₀) / 10000
x = k × (λ − λ₀)
y = k × (asinh(tan φ₀) − asinh(tan φ))
d = g × x + h × y + 1
pixel = ((a × x + b × y + c) / d, (e × x + f × y + j) / d)

Figure     a             b              c              e             f              j             g              h
1       63.713217035   -0.481343858  1192.043688685   0.044429726  63.206035356  674.264898822   0.000114069   -0.000766961
2      192.291170974   -0.318420281  1189.411255222  -0.021537242 192.002691901  322.960418066   0.000214340   -0.000586170
3      243.254465355  -86.194442396   969.133312989  -0.201385827  38.502472578  625.248298076  -0.000089298   -0.128701265
```
