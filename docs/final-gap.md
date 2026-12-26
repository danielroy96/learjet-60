# The short gap between the archive and ground level

[Move the marker through the gap](https://learjet60.danroy.uk/#view=analysis&section=gap). The purpose is to check the geometry of two different sources. **No point after the final fix has been measured in this reconstruction.** The ADS-B track and its CSV and GeoJSON exports end at the last archived fix. The replay includes a short, explicitly modelled interval to first contact. The separate analysis below projects a reference point to the surveyed site elevation without forcing a match.

## Height and position

The last [adsb.lol entry](../public/data/a9ab17.json) at 17:49:32.75 UTC gives 26.632675° N, 80.112674° W and 325 ft geometric height. Relative to the [NTSB site coordinate](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf), the offset is about 40.1 m east and 17.5 m south, or 43.8 m horizontally. The chord toward the site points about 294° true. The last recorded ground track is 289.9° true at 238.2 kt.

The [FAA explains geometric altitude](https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq) as height above an ellipsoid. A simple subtraction of the road's height above a sea-level datum from 325 ft would mix reference surfaces.

1. The [USGS road cell](terrain.md) is 5.18 m NAVD88 at the site coordinate.
2. The [NOAA VDatum service](https://vdatum.noaa.gov/docs/services.html) converts it to −22.515 m ellipsoidal height using GEOID18 and a local NAD83(2011) source at epoch 2010.0. We use ITRF2014 at epoch 2026.83 as a metre-scale proxy for WGS 84. The [NGA describes the alignment](https://earth-info.nga.mil/?action=wgs84&dir=wgs84). We keep the NTSB latitude and longitude as the horizontal origin, using the conversion only to estimate the local vertical reference. See the [query and result](../public/data/site-height.json). The quoted conversion uncertainty covers neither the airborne record nor the choice of road cell.
3. The last height estimate is 325 × 0.3048 − (−22.515) = 121.575 m above site elevation. We describe this as **about 122 m**. The larger replay scene and preceding trajectory solver use the regional approximation (325 + 93 − 17) × 0.3048 = 122.225 m. The 0.65 m difference is small compared with a 25 ft step in the archive.

## First contact in the replay

[Last observation](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75) · [Nose contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1) · [Site after impact](https://n722bd.danroy.uk/#view=flight&cam=follow&t=64173.15)

Select **At contact** in the Flight replay inspection view to scrub the final 2 s. Select **Last fix** to position the slider at the archive boundary. The amber portion covers the recorded track and interpolation between fixes. Cyan identifies the [projection](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.95&contact=1). With focus on the slider, the arrow keys advance or retreat by 0.01 s. This increment controls the presentation clock only.

The replay assumes that the reported aircraft position corresponds to the reference point in the [aircraft model](aircraft.md). With **Flight path**, the final orientation is held constant over the remaining interval. With **Modelled bank**, the aircraft turns from the last estimate to a [60° right bank with the nose at 305° true and 67° down](visual-evidence.md#two-directions-at-the-site). That is the [best fit](zoom-bank.md) to both dashcams, the wing impression in the NTSB report and the last track. The fit allows banks of 48–80°. Until 24 December 2026 the replay used 74.8° with the nose on the path, chosen from the wing impression. With either attitude option, the lowest part of the model is the nose, approximately 8.46 m below that reference point. With **Flight path** or **Motion only** it is about 0.1 m lower still, so the nose meets the road less than 1 ms early. This construction permits first contact while the reference point is still above the surface.

Let $h_0$ denote height above site elevation, $h_c$ the reference height at contact, and $w$ the downward speed measured from the [second dashcam](#check-against-the-second-camera). The nominal time to contact is

$$
\Delta t=\frac{h_0-h_c}{w}
=\frac{122.225\ \mathrm{m}-8.456\ \mathrm{m}}{283\ \mathrm{m\,s^{-1}}}
=0.402\ \mathrm{s}\approx 0.40\ \mathrm{s}.
$$

The clock works in hundredths of a second, so the replay descends at 284.4 m/s. **Until 24 December 2026 it used the last second of ADS-B heights, 314.96 m/s, and reached the ground after 0.36 s.** Both dashcams suggest that this was about 10% too fast.

### Horizontal registration

**Revised 26 December 2026.** In metres east, south and up, the last archived point in the regional replay frame is $(40.13,17.51,122.22)$. The selected center at nose contact is $(4.43,-2.57,8.46)$. The [wing mark in aerial video](debris-field.md#measurements-from-above) constrains this endpoint. The modeled nose lies about 4.3 m from the report coordinate. The [last integrity snapshot](receiver-check.md) supplied no horizontal containment radius.

For a time to contact $T=0.40$ s and the last reported horizontal velocity $\mathbf v$ (238.2 kt at 289.9° true), the displacement between the extrapolated and selected endpoints is

$$
\boldsymbol\delta=\mathbf r_c-\mathbf r_0-\mathbf vT
=(10.39,-3.39)\ \mathrm{m}, \qquad
\lVert\boldsymbol\delta\rVert=10.93\ \mathrm{m}.
$$

The earlier replay added $(3u^2-2u^3)\boldsymbol\delta$ during the projection, with $u$ the fraction of the 0.40 s interval elapsed. That produced a spurious midpoint groundspeed of 182 kt and track of 305.5° while the readout held 238.2 kt and 289.9°. Differentiating twice gives a peak added acceleration of $6\lVert\boldsymbol\delta\rVert/T^2$ or 41.8 g. **This was an interpolation artifact. It provides no evidence of aircraft loading.**

The new replay separates a choice of map alignment from the terminal velocity. The aircraft model is offset gradually during the 7.11 s from 17:49:25.64 (first NIC 0 snapshot) to 17:49:32.75 (last observation). The observed coordinates and marker dots, calculations of force and launch conditions, and the independent point projection below all retain the original positions. With $x$ the elapsed fraction of the 7.11 s interval, clipped to $[0,1]$, the display correction is

$$
\Delta\mathbf r_{\mathrm{display}}=(10x^3-15x^4+6x^5)\boldsymbol\delta.
$$

The correction has zero velocity and acceleration at both ends. Its maximum contributions are 2.88 m/s and 1.25 m/s². These describe the display adjustment alone. The archived fixes retain timing noise and piecewise interpolation. No observed displacement or actual position error of 10.93 m is inferred.

The displayed position at the final archive time is $(50.52,14.12,122.22)$ m. For $0\leq\tau\leq T$ after this time, the horizontal position is $\mathbf r_c-(T-\tau)\mathbf v$. The model travels 49.0 m horizontally and descends 113.8 m along a straight path at 66.7° below horizontal. At contact its velocity agrees with the last reported horizontal velocity by construction. The [velocity timing test](velocity-timing.md) shows why that velocity may be several tenths of a second old. Extending trends from the last two, three or five seconds of granular velocities still gave offsets of about 10–12 m. The two-second fit used only two reports. There is no unique measured path through this interval.

### Check against the dashcam

Three frames of the [dashcam recording](https://www.youtube.com/watch?v=NGWC0Rm7Ohs&t=10), 1/30 s apart, show the aircraft just before and at contact. We measured them again on 24 December 2026. **The new figure is about 280–295 m/s downward. It replaces the 332 m/s published here before, and agrees with the second camera.**

| Quantity | Whole frame at once | Frame scanned top to bottom | Replay at contact |
| --- | ---: | ---: | ---: |
| **Downward speed (m/s)** | **293 (278–308)** | **279 (265–292)** | 284 |
| Horizontal speed (m/s) | 133 (123–144) | 126 (116–136) | 122.5 |
| Slope of the path | 66° (64–68) | 66° (64–67) | 66.7° |
| Pitch below horizontal | 65° (62–69) | 64° (60–68) | 67° |
| Nose azimuth | 294° (274–309) | 314° (297–327) | 305° |
| Right bank | 54° (36–87) | 41° (28–61) | 60° |
| Right bank, nose held on the path | 59° (46–78) | 59° (44–76) | not used |

**Why there are two columns.** Most small cameras read a picture from top to bottom, not all at once. The nose drops about 155 of the 720 rows between two frames. If a full scan takes 15–33 ms, the camera sees it 3–7 ms late in the lower position, so it looks about 10–20% faster than it was. We do not know this camera's scan time. The fit is a little better with one.

**The aircraft is its own ruler.** From the nose to the top of the fin its image is about 277 pixels long, and the nose moves about 168 pixels in one frame. That part of the aircraft is 17.5 m long, so it covered roughly 320 m/s along the path. The old fit had 358. A scan stretches the length and the movement alike, so this rough check does not depend on it.

**The crater supports a scanning sensor.** The fit can trade speed against distance from the car, so we also held the nose to its place at the crater, 3.3 m north of the NTSB coordinate.

| Nose held at the crater | Downward speed | Bank | Misfit |
| --- | ---: | ---: | ---: |
| Whole frame at once | 309 m/s | 80° | 8.3 |
| 20 ms scan | 288 m/s | 50° | 2.6 |
| Scan time free, best at 31 ms | 276 m/s | 40° | 2.2 |

Without a scan the aircraft looks too large for that distance, and the fit is much worse. We therefore give more weight to the scanned column. If the camera did read each frame at once, the speed would be nearer 309 m/s and the bank nearer 80°.

**The old figures do not fit.** With a 20 ms scan the misfit is 2.5 at 283 m/s, 7.9 at the replay's earlier 316 and 13.7 at 332. Without a scan it is 5.6, 8.2 and 14.3. Leaving out any one landmark, using another lens formula or fixing the car at its published place gives 279–287 m/s. The readings behind 332 were not kept, so we cannot say exactly what went wrong. Ignoring the scan and holding the aircraft at the crater leads part of the way there. The old readings also included the ends of blurred streaks. The new ones use the centers of dark areas where they can.

**The bank is less certain than we said.** The earlier 68–84° with the nose on the path is now 44–78°. The replay now uses 60°, from [all the evidence together](zoom-bank.md).

The camera was fitted again to seven poles, to 0.9 pixels across and 3.7 up. The ranges come from 400 repeats for each case, with shifted readings, poles, lens, landmarks and about one reading in ten left out. Northward motion is along the line of sight and hardly shows, so it was held near the ADS-B value of 42 m/s. The place where the nose meets the road was tied loosely to the crater. **This is our reading of a compressed video. The NTSB has not published its analysis of these recordings.** The [readings and result](../public/data/dashcam-descent.json) contain no imagery. Run `python scripts/dashcam_descent.py 400` to repeat the fit.

An earlier version drew a straight line from the last fix to the crater. That gave 298.7° and 70.0°, which is steeper than the frames show. Neither the antenna position, body attitude nor first point of contact is known to this precision.

### The bank at the slower speed

We slowed the replay on 24 December 2026 and then tested the 74.8° bank it had at the time, with the downward speed held at 284.4 m/s. **The wing mark still asks for about 75°, but the dashcam fits a smaller bank better.** Lower misfit is better. A rise of 2 is roughly a two-sigma change in one quantity.

| Attitude in the fit | Nose azimuth | Bank | Misfit, frame at once | Misfit, 20 ms scan |
| --- | ---: | ---: | ---: | ---: |
| Nose on the path, bank free | 295° / 301° | 49° / 50° | 6.4 | 4.2 |
| Nose on the path, 60° | 289° / 295° | 60° | 7.1 | 4.7 |
| **Nose on the path, 74.9°, close to the earlier replay** | 283° / 289° | 74.9° | **9.2** | **6.5** |
| Wings square to the NTSB heading, nose free | 308° / 312° | 57° / 53° | 7.8 | 3.6 |
| Both conditions | 296° / 303° | 68° / 62° | 9.3 | 5.7 |

Where two angles are given, the first is for a frame read at once and the second for a 20 ms scan. With the nose on the path and the scan time varied, the 90% range is 38–68°.

**One alternative fits these records better.** With the nose about 20° to the right of the track, a bank of 53–57° still leaves the wings square to the reported heading. That puts the nose about 8° off the path. Nothing else measures the direction of the nose, and the NTSB has not said how it derived the heading.

**The zoomed clip from the second camera does not settle it.** From that side this attitude and the earlier 74.8° look almost the same. In films drawn with known attitudes, the method told them apart 62% of the time, where guessing gives 50%. No roll could be measured. See [the test](zoom-bank.md).

**The replay now uses the best fit to all the evidence.** That is a bank of 60°, with a range of 48–80°, and the nose at 305°, about 6° off the path. It lies between the two attitudes above. The earlier 74.8° is still allowed but fits less well. The bank at contact remains unknown.

**A second reading of the frames agrees.** It was [made without sight of the first](final-roll.md), and matches it to 2 pixels across and 4.5 down. It gives 294 m/s downward, or 285 with a scan, and strengthens the case for a scanning sensor. The bank stays near 60°, and no roll could be measured.

**The replay is not an exact match to the frames.** Drawn through the fitted camera with a 20 ms scan, it is about 10 pixels from the readings on average (root mean square). Most of that is a sideways offset of about 1 m. With the place allowed to move by a few metres, the misfit is 5.3. It was 11.7 with the 74.8° bank, and 14.9 before we also slowed the descent.

### Check against the second camera

A dashcam in another car shows the aircraft from the south. Our first measurement used a [short edit](https://www.youtube.com/watch?v=J87iMlvpYTM), and gave 278 m/s downward over the last 0.4 s. A [longer copy](lightning-video.md#a-longer-copy-from-the-second-camera) shows the whole frame and follows the aircraft for 1.4 s, through about 385 m of descent. We measured it again on 24 December 2026.

| Quantity | Longer copy, best and 5–95% range | Short edit | Replay, last 0.40 s |
| --- | ---: | ---: | ---: |
| Downward speed (m/s) | **283 (267–296)** | 278 (245–288) | 284 |
| Speed west across the view (m/s) | 111 (105–116) | 117 (104–121) | 115 |
| Place where the line reaches the contact height (m east) | −4 (−9 to 2) | 2.2 (1.9–3.3) | 4.2 |

**The longer copy confirms the lower speed, and the replay now uses it.** The two halves of the track give 279 and 285 m/s.

- **ADS-B fits this.** Its average was [295 m/s over the last 2 s and 284 over the last 3 s](#projecting-a-point), and a line through the last [five directly received heights](height-mode.md#checking-the-speed-of-descent) gives 281. The last second gives 315 m/s, which the replay used before. That figure rests on three heights in 25 ft steps, and an error of 0.1 s in their times would change it by about 10%.
- **The first dashcam now fits it too.** [Measured again](#check-against-the-dashcam), it gives 279 or 293 m/s. An earlier version of this page gave 332 and could not explain the difference.
- **The replay has changed.** Contact now comes 0.40 s after the last fix and not 0.36 s.

**Attitude.** The short edit enlarges the aircraft to about 50 pixels. We [tested whether that shows the bank](zoom-bank.md). With the nose on the path it allows 32–112° right, so it does not decide between the attitudes above.

**Time.** We suspected the copies ran slow, because every sixth frame is a repeat. They do not. The clock burnt into the picture advances once every 30 frames throughout 27 s. The camera took 25 pictures a second, and the repeats fill the gaps. The aircraft moves by even steps between the distinct pictures.

**Scale.** We fitted the lens and the car's path to eight utility poles, using the county aerial photo for their places. The aircraft played no part. Four things then checked the scale:

- The fitted car speed is 20.9 m/s. The dashboard display reads 46 mph (20.6 m/s), and leaving it out gives the same answer.
- One pole top is about 12.2 m high in the USGS laser survey, after allowing for a tip above its crossarm. The fit gives 13.1 m, which is 7% too high. Without this height the answer is 294 m/s.
- Distant headlights fix the horizon. An early fit without them put it 8 pixels too high.
- The clouds show how the camera turned from frame to frame. Without them the track fits less well, but the speed is the same.

Leaving out each of these, or using another lens formula, gives 282 to 294 m/s. The range comes from 400 repeats with shifted readings, pole places, horizon and heights, two lens formulas and some poles left out. It assumes that the aircraft flew straight in this second and a half and moved north at 42 m/s, as the last track implies. That motion is along the line of sight and hardly shows.

**Contact** comes 9.18 s into the longer copy, which agrees with the 9.24 ± 0.1 s used in the [lightning test](lightning-video.md). The bright fire appears about 0.4 s later. Buildings hide the first metres of the fire from this side, and strong compression delays small changes. **The clip therefore does not time the ignition.**

Dark, narrow shapes near each predicted pole and near the aircraft were located automatically, to a fraction of a pixel. Pole tops and the horizon were read by eye. The [readings and result](../public/data/second-camera-descent.json) contain no imagery. Run `python scripts/second_camera_descent.py 400` to repeat the fit.

The model clock reads approximately 17:49:33.15 UTC at contact. This is a presentation time on the archive clock.

The [mesh test](../tests/impact.test.js) compares transformed vertices with the elevation grid for both attitude settings. It checks internal geometry only. The view then carries on to the [crater](visual-evidence.md) without advancing the clock. During playback this is [one continuous shot](../src/arrival.js). The aircraft continues at the same velocity until the road hides it, the finished crater opens outwards from the contact point over 0.16 s of replay time, and the camera draws back to watch the [fire](light-and-fire.md) for 8.4 s before it moves in to the crater over 3.4 s. The slower replay speeds apply to the first 0.6 s after contact. The clock then eases to real time. The dashcam view keeps to the path of that car. **The camera movements are a display choice.** The aircraft stays rigid and the opening time is a display choice. A separate clock then runs for 40 s while [modelled debris](debris-field.md) lands. The [fire](light-and-fire.md) follows a recording. The sequence of structural collapse is not modelled. Seeking to contact, or a system setting for reduced motion, shows the crater and the resting debris directly. The following free projections, the observations, the fragment calculations and the audio reference times remain independent of this display choice.

## Projecting a point

The cyan segment joins the last two archive positions, 0.45 s apart. We interpolate linearly between them. The dashed amber segment begins at the last fix. Its appearance does not imply an observed impact. The orthophoto is a historical [Palm Beach County survey](terrain.md). On the profile, positive distance runs forward along the horizontal path, with the same scale for height.

Let H be the estimated height above site elevation and D the positive average rate of descent over the selected trailing interval, using the geometric channel. Its earlier endpoint can be interpolated. We calculate the time to H = 0 as H / D under a constant descent rate. The gravity-only vertical test uses 2H / (D + √(D² + 2gH)), with g = 9.80665 m/s², following the [constant acceleration equations](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/ballistic-flight-equations/). No aerodynamic forces are estimated for that vertical test. Height offsets shift the whole geometric series equally so D stays unchanged. They do not represent an error bound.

We compare three horizontal motions over the projected interval.

- **Last speed and track** continues the final ground velocity vector.
- **Continue the turn** uses the same speed and the mean change in ground track per second over the selected interval. For arc length L and signed turn angle A in radians, the displacement has length L × sin(A/2)/(A/2), bearing halfway between the initial and final tracks. Use L at zero angle.
- **Recent positions** continues the velocity obtained from the horizontal displacement between the two interval endpoints.

| Trailing interval | Downward speed (m/s) | Time to site elevation (s) | Last vector offset (m) | Continued turn offset (m) | Recent positions offset (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1 s | 315 | 0.386 | 4.6 | 3.9 | 4.0 |
| 2 s | 295 | 0.412 | 7.3 | 6.9 | 8.3 |
| 2.5 s | 287 | 0.423 | 8.6 | 8.2 | 10.0 |
| 3 s | 284 | 0.429 | 9.3 | 8.9 | 11.1 |
| 5 s | 289 | 0.420 | 8.3 | 7.9 | 16.8 |

The table holds the vertical rate fixed and uses zero height offset. The default 2.5 s interval matches the available half of the replay's five-second window at the end of the trace. The endpoints were calculated without a target constraint. All three methods give horizontal displacements of a similar order to the distance remaining.

## Why this cannot assign an impact time

- The last available [integrity snapshot](receiver-check.md) shows NIC 0. The position, height and velocity fields can update at different times. At the last horizontal speed, only 0.1 s corresponds to 12.3 m. A shared position or timing error can affect multiple receivers.
- The last two geometric values alone imply an unusually large downward speed of about 389 m/s. Using the preceding one to five seconds smooths short update steps. No chosen interval gives the exact instantaneous velocity.
- The point reporting a position, the first structural contact and the site coordinate can all differ. The Learjet was about 18 m long. [Ground marks](visual-evidence.md) describe an inferred body heading. Ground track describes motion. Neither establishes the attitude of the jet at the last fix.
- The [9.25 s time discrepancy](time-check.md) compares two clock readings at 325 ft. It is not a measurement of time left in flight. The [archive time fits the reported speeds](last-position-time.md), and the later time does not.

Run `python scripts/site_height.py` to repeat the NOAA request. The [calculation](../src/gap.js) runs locally. The [tests](../tests/site.test.js) check 150 settings including sign, trajectory continuity, turn radius, offsets and termination at the reference elevation.
