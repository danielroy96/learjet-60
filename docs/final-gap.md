# The short gap between the archive and ground level

[Move the marker through the gap](https://learjet60.danroy.uk/#view=analysis&section=gap). The purpose is to check the geometry of two different sources. **No point after the final fix has been measured in this reconstruction.** The ADS-B track and its CSV and GeoJSON exports end at the last archived fix. The replay includes a short, explicitly modelled interval to first contact. The separate analysis below projects a reference point to the surveyed site elevation without forcing a match.

## Height and position

The last [adsb.lol entry](../public/data/a9ab17.json) at 17:49:32.75 UTC gives 26.632675° N, 80.112674° W and 325 ft geometric height. Relative to the [NTSB site coordinate](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf), the offset is about 40.1 m east and 17.5 m south, or 43.8 m horizontally. The chord toward the site points about 294° true. The last recorded ground track is 289.9° true at 238.2 kt.

The [FAA explains geometric altitude](https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq) as height above an ellipsoid. A simple subtraction of the road's height above a sea-level datum from 325 ft would mix reference surfaces.

1. The [USGS road cell](terrain.md) is 5.18 m NAVD88 at the site coordinate.
2. The [NOAA VDatum service](https://vdatum.noaa.gov/docs/services.html) converts it to −22.515 m ellipsoidal height using GEOID18 and a local NAD83(2011) source at epoch 2010.0. We use ITRF2014 at epoch 2026.83 as a metre-scale proxy for WGS 84. The [NGA describes the alignment](https://earth-info.nga.mil/?action=wgs84&dir=wgs84). We keep the NTSB latitude and longitude as the horizontal origin, using the conversion only to estimate the local vertical reference. See the [query and result](../public/data/site-height.json). The quoted conversion uncertainty covers neither the airborne record nor the choice of road cell.
3. The last height estimate is 325 × 0.3048 − (−22.515) = 121.575 m above site elevation. We describe this as **about 122 m**. The larger replay scene and preceding trajectory solver use the regional approximation (325 + 93 − 17) × 0.3048 = 122.225 m. The 0.65 m difference is small compared with a 25 ft step in the archive.

## First contact in the replay

[Last observation](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75) · [Nose contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.11&contact=1) · [Site after impact](https://n722bd.danroy.uk/#view=flight&cam=follow&t=64173.11)

Select **At contact** in the Flight replay inspection view to scrub the final 2 s. Select **Last fix** to position the slider at the archive boundary. The amber portion covers the recorded track and interpolation between fixes. Cyan identifies the [projection](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.93&contact=1). With focus on the slider, the arrow keys advance or retreat by 0.01 s. This increment controls the presentation clock only.

The replay assumes that the reported aircraft position corresponds to the reference point in the [aircraft model](aircraft.md). With **Flight path**, the final orientation is held constant over the remaining interval. With **Modelled bank**, the aircraft turns from the last estimate, 59.2° right, to [74.6° right](visual-evidence.md#two-directions-at-the-site) with its nose along the path at contact. That attitude agrees with the wing impression in the NTSB report. It is a constraint on the picture and not an estimate from the track. With either attitude option, the lowest part of the model is the nose, approximately 8.48 m below that reference point. This construction permits first contact while the reference point is still above the surface.

Let $h_0$ denote height above site elevation, $h_c$ the reference height at contact, and $w$ the magnitude of the mean vertical velocity over the last second of archived geometric heights. The nominal time to contact is

$$
\Delta t=\frac{h_0-h_c}{w}
=\frac{122.225\ \mathrm{m}-8.48\ \mathrm{m}}{314.96\ \mathrm{m\,s^{-1}}}
=0.361\ \mathrm{s}\approx 0.36\ \mathrm{s}.
$$

For local coordinates east, south and up in metres, the initial point is $\mathbf r_0=(40.13,17.51,122.22)$. The selected endpoint is $\mathbf r_c=(4.18,-2.70,8.48)$. This offsets the centre so that the model’s right wing meets the road along the [wing mark seen in aerial video](debris-field.md#measurements-from-above). The nose then arrives inside the crater, about 3.5 m from the report coordinate. The horizontal part $\mathbf v$ of the velocity is the last one reported, 238.2 kt at 289.9° true. Held for the rounded interval $T=0.36\ \mathrm{s}$, it would pass 7.6 m from the endpoint. The replay takes up that difference $\boldsymbol\delta$ smoothly. For elapsed time $\tau$ and $u=\tau/T$, the horizontal position is

$$
\mathbf r(\tau)=\mathbf r_0+\mathbf v\,\tau+(3u^2-2u^3)\,\boldsymbol\delta,
\qquad 0\leq\tau\leq T,
$$

and the height falls evenly. The path therefore leaves the last fix and reaches the ground with the reported speed and track, 68.8° below horizontal. A miss of 7.6 m is 0.06 s of flight at that speed, and the last position carried no stated accuracy. The small correction provides no evidence of a manoeuvre.

### Check against the dashcam

Four frames of the [dashcam recording](https://www.youtube.com/watch?v=NGWC0Rm7Ohs&t=10), 1/30 s apart, show the aircraft before and at contact. We read the image positions of the nose, windshield, fin, engines and wing edges by eye. We then fitted the motion and attitude of the model to them through the [fitted camera](light-and-fire.md#the-dashcam). Northward motion is along the line of sight and hardly shows, so it was held near the ADS-B value.

The first fit leaves the direction of the nose free. The second holds it near the flightpath, as the replay does.

| Quantity | Nose free, middle and 5–95% range | Nose held near the path | Replay at contact |
| --- | ---: | ---: | ---: |
| Slope below horizontal | 68° (66–70) | 68° (66–69) | 68.8° |
| Track | 291° (281–297) | 289° (281–295) | 289.9° |
| Horizontal speed (m/s) | 133 (126–145) | 137 (127–147) | 122.5 |
| Downward speed (m/s) | 332 (306–358) | 330 (309–355) | 316 |
| Nose azimuth | 282° (259–305) | Held | 289.9° |
| Pitch below horizontal | 70° (67–72) | Held | 68.8° |
| **Right bank** | 87° (65–110) | **75° (68–84)** | 74.6° |
| Nose meets the road, east (m) | 0.9 (0.2–1.7) | 0.8 (0.1–1.5) | 0.3 |
| Nose meets the road, north (m) | 5.3 (3.3–7.3) | 5.3 (2.5–8.1) | 3.7 |

**The recording supports the bank of 74.6° if the nose pointed along the path.** Without that assumption it allows anything from about 65° to 110°. The bank was chosen from the [wing mark](visual-evidence.md#two-directions-at-the-site) before this fit was made, and nothing in the replay was changed to suit the fit. An earlier fit gave only 47–145°, because its camera was less exact. We also reported the nose 1.2 m east of the recorded one. That came from the older camera and from ignoring the exposure. The replay’s nose is now about 0.5 m west and 1.6 m south of the middle of the fit, inside its range.

The ranges come from 100 repeats for each column, with shifted readings, shifted camera and an exposure between 1/500 and 1/160 s. The exposure is not known. It matters because the aircraft moves about 1.3 m in 1/250 s, so the ends of each streak belong to different moments. The place where the nose meets the road is also tied loosely to the crater. The track and northward motion were tied loosely to the ADS-B data, so those rows are not independent. The replay is slower across the ground than both fits. **This is our reading of a compressed video. The NTSB has not published its analysis of these recordings.**

An earlier version drew a straight line from the last fix to the crater. That gave 298.7° and 70.0°, which is steeper than the frames show. Neither the antenna position, body attitude nor first point of contact is known to this precision.

### Check against the second camera

A dashcam in another car shows the aircraft from the south. Our first measurement used a [short edit](https://www.youtube.com/watch?v=J87iMlvpYTM), and gave 278 m/s downward over the last 0.4 s. A [longer copy](lightning-video.md#a-longer-copy-from-the-second-camera) shows the whole frame and follows the aircraft for 1.4 s, through about 385 m of descent. We measured it again on 24 December 2026.

| Quantity | Longer copy, best and 5–95% range | Short edit | Replay, last 0.36 s |
| --- | ---: | ---: | ---: |
| Downward speed (m/s) | **283 (267–296)** | 278 (245–288) | 316 |
| Speed west across the view (m/s) | 111 (105–116) | 117 (104–121) | 115 |
| Place where the line reaches the contact height (m east) | −4 (−9 to 2) | 2.2 (1.9–3.3) | 4.2 |

**The longer copy confirms the lower speed, about 10% below the replay.** The two halves of the track give 279 and 285 m/s.

- **ADS-B fits this.** Its average was [295 m/s over the last 2 s and 284 over the last 3 s](#projecting-a-point). The replay uses the last second, 315 m/s. That figure rests on three heights in 25 ft steps, and an error of 0.1 s in their times would change it by about 10%.
- **The first dashcam does not.** Its [332 m/s (306–358)](#check-against-the-dashcam) covers the last tenth of a second only. Its clock also runs true, so timing does not explain the difference. We have not resolved it. The longer copy has the longer track.
- **The replay is unchanged.** At 283 m/s contact would come about 0.40 s after the last fix and not 0.36 s.

**Time.** We suspected the copies ran slow, because every sixth frame is a repeat. They do not. The clock burnt into the picture advances once every 30 frames throughout 27 s. The camera took 25 pictures a second, and the repeats fill the gaps. The aircraft moves by even steps between the distinct pictures.

**Scale.** We fitted the lens and the car's path to eight utility poles, using the county aerial photo for their places. The aircraft played no part. Four things then checked the scale:

- The fitted car speed is 20.9 m/s. The dashboard display reads 46 mph (20.6 m/s), and leaving it out gives the same answer.
- One pole top is about 12.2 m high in the USGS laser survey, after allowing for a tip above its crossarm. The fit gives 13.1 m, which is 7% too high. Without this height the answer is 294 m/s.
- Distant headlights fix the horizon. An early fit without them put it 8 pixels too high.
- The clouds show how the camera turned from frame to frame. Without them the track fits less well, but the speed is the same.

Leaving out each of these, or using another lens formula, gives 282 to 294 m/s. The range comes from 400 repeats with shifted readings, pole places, horizon and heights, two lens formulas and some poles left out. It assumes that the aircraft flew straight in this second and a half and moved north at 42 m/s, as the last track implies. That motion is along the line of sight and hardly shows.

**Contact** comes 9.18 s into the longer copy, which agrees with the 9.24 ± 0.1 s used in the [lightning test](lightning-video.md). The bright fire appears about 0.4 s later. Buildings hide the first metres of the fire from this side, and strong compression delays small changes. **The clip therefore does not time the ignition.**

Dark, narrow shapes near each predicted pole and near the aircraft were located automatically, to a fraction of a pixel. Pole tops and the horizon were read by eye. The [readings and result](../public/data/second-camera-descent.json) contain no imagery. Run `python scripts/second_camera_descent.py 400` to repeat the fit.

The model clock reads approximately 17:49:33.11 UTC at contact. This is a presentation time on the archive clock.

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
- The [9.25 s time discrepancy](time-check.md) compares two clock readings at 325 ft. It is not a measurement of time left in flight.

Run `python scripts/site_height.py` to repeat the NOAA request. The [calculation](../src/gap.js) runs locally. The [tests](../tests/site.test.js) check 150 settings including sign, trajectory continuity, turn radius, offsets and termination at the reference elevation.
