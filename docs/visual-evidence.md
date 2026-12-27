# N722BD · What the video and ground evidence can establish

Reviewed 22–23 December 2026. **Part of the left elevator separated before impact.** The public evidence does not time the first fracture or show whether the middle and outboard sections came away together.

## The final descent

The [NTSB preliminary report, pp. 4–5](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) says the recordings show a fast, steep nose-down descent consistent with ADS-B. Video analysis was continuing. We could not verify a public camera recording with a calibrated clock and a visible, identifiable part detaching. [WPBF’s account of the released 911 calls](https://www.wpbf.com/article/florida-greenacres-learjet-plane-crash-911-calls/74362590) describes reports of sound, smoke and sparks after the crash. They cannot resolve the [9.25-second discrepancy](time-check.md) between the last published positions.

How steep was the path? Using [adsb.lol positions](../public/data/a9ab17.json) ending at 17:49:32.75 UTC, we compared geometric height lost with the straight horizontal distance between the endpoints of each interval.

| Interval ending at last fix | Height lost | Horizontal distance | Angle below horizontal |
|---|---:|---:|---:|
| 2 s | 591 m | 242 m | 67.7° |
| 2.5 s | 719 m | 298 m | 67.5° |
| 3 s | 851 m | 352 m | 67.5° |
| 5 s | 1,447 m | 586 m | 67.9° |

We interpolated the starting fixes linearly, used the [local map scale](fragment-method.md) and took the arctangent of height lost divided by horizontal distance. These are slopes across a curving path. The final navigation integrity category was zero. **The data support a steep descent but give no precise pitch or bank at impact.**

## Video and ground contact

**Content advisory.** The external video links in this section show a fatal accident. The reconstruction contains no recording of the impact and no post-impact audio.

- [10 Tampa Bay News, credited to Aki Kuusisto](https://www.youtube.com/watch?v=NGWC0Rm7Ohs&t=10). At approximately 10.59–10.66 s in this broadcast copy the aircraft crosses the image rapidly. Its outline varies between successive images against a light sky and dark utility lines. At approximately 10.69 s the aircraft is obscured at road level. A bright region expands in the next images. These are player offsets in one edit. The on-screen clock reads about 13:51:50 without a verified time base. Neither the overlay nor the offsets were used to synchronise the aircraft, ATC or ignition. Motion blur and saturation prevent frame-accurate identification of first contact.
- [CBS 12 News / WPEC, credited to PalmBeachGremlins](https://www.youtube.com/watch?v=4rOrvv-g5vg). The initial view shows a steep motion down and to the left of the image. A broadcast caption obscures the lower part of the path. There is no calibrated camera location, focal length, exposure interval or continuous native recording available in this copy. A [shorter edit without the caption](https://www.youtube.com/watch?v=J87iMlvpYTM) shows more of the road. We used it later to [locate the camera](light-and-fire.md#the-second-camera) and to check the [flight path](final-gap.md#check-against-the-second-camera). The image measurements below came first and do not use that location.
- [Roadside compilation, 8–16 s](https://www.youtube.com/watch?v=8z_ip_KqB_M&t=8). A change of shot separates the dashcam recording from the roadside view. The latter shows broken surfacing, a sharp irregular rim and exposed granular material. The roadway is also visible in [Palm Beach Post footage](https://www.youtube.com/watch?v=8rXzRftNQm0). These are qualitative references for the appearance of the surface. The edit provides no time interval from contact to the roadside photographs or footage. Copies of the same camera view count as one observation.

### Motion in the WPEC image

The [interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=video) uses the WPEC copy listed above. The objective was to measure the direction of travel **in that image** and determine how the measurement depended on image contrast and the choice of reference point.

#### Image selection and measurement

The displayed player image was 363 × 645 pixels. The origin was the upper left pixel, with $x$ positive right and $y$ positive down. The analysis used five player seeks in the first 0.14 s. The search area was restricted to the sky, $240\leq x<354$ and $174\leq y<326$. The silhouette in the next image, at 0.172 s, reached the lower limit adjacent to a caption. That image was excluded. No sharpening or frame synthesis was applied.

For each pixel the [measurement script](../scripts/measure-frames.mjs) formed a weighted sum of the displayed 8-bit channel values. For a chosen threshold $T$, the mean of the selected pixel coordinates defined the point $\mathbf{p}_i$.

$$
Y'=0.2126R'+0.7152G'+0.0722B',\qquad
S_i=\{(x,y)\ \text{in the search area}\mid Y'_i(x,y)<T\},\qquad
\mathbf{p}_i=\frac{1}{|S_i|}\sum_{(x,y)\in S_i}(x,y).
$$

**Table 1. Centroids in the WPEC player image at $T=160$.** Offsets refer to the edited clip. Pixel decimals are retained for reproducibility. They do not represent camera resolution or absolute accuracy.

| Position | Player offset (s) | Selected pixels | $x$ (px) | $y$ (px) |
|---|---:|---:|---:|---:|
| A | 0.005 | 355 | 323.44 | 205.59 |
| B | 0.038 | 251 | 310.22 | 234.88 |
| C | 0.072 | 254 | 299.17 | 263.86 |
| C | 0.105 | 254 | 299.17 | 263.86 |
| D | 0.138 | 226 | 287.70 | 291.08 |

Two seeks produced the same measured position C at all four thresholds. The plotted sequence includes C once. The equality of these measurements does not imply that the entire image repeated. The mask centroid depends on the visible outline, exposure and background. It cannot be assigned to a fixed point on the aircraft.

The displacement from A to D was 35.74 px left and 85.49 px down. The inclination relative to the image horizontal was

$$
\theta=\operatorname{atan2}(\Delta y,|\Delta x|)
      =\operatorname{atan2}(85.49,35.74)\approx67.3^\circ.
$$

Thresholds of 130, 145, 160 and 175 gave 67.46°, 67.31°, 67.31° and 67.28°, respectively. **This is a sensitivity check on contrast only.** The range does not bound the uncertainty in the angle of flight.

#### Motion of the reference features

Three image patches around roadside poles were selected in A. For each patch, the script searched D at integer offsets within ±6 px horizontally and ±20 px vertically. It retained the offset $\mathbf{b}$ with the smallest root mean square difference in $Y'$. All three minima were inside the search limits. The angle was recalculated using $\mathbf{p}_D-\mathbf{p}_A-\mathbf{b}$ for each patch separately.

**Table 2. Sensitivity of the measured angle to the local reference, $T=160$.** The start coordinates are inclusive and the end coordinates are exclusive.

| Patch in A | Start (px) | End (px) | Best offset (px) | RMS difference | Relative image angle |
|---|---:|---:|---:|---:|---:|
| Left pole | (20, 395) | (34, 438) | (−4, +14) | 5.47 | 66.1° |
| Inner right pole | (291, 488) | (305, 531) | (0, 0) | 1.92 | 67.3° |
| Outer right pole | (327, 473) | (347, 541) | (+2, +2) | 10.88 | 65.7° |

The patch offsets differed. Parallax, blur and compression could each affect the match. One translation cannot account for all three results. The dashboard therefore displays the original image displacement. It makes no correction for vehicle motion and no inference of speed from the player offsets.

#### Comparison with the observer model

The [camera calculation](observer.md#24-image-projection) projects the same site-constrained descent at 0, 0.13, 0.27 and 0.40 s after the last archived position. The simulation uses a 1,920 × 1,080 px viewport, a 99° vertical field of view and no zoom or user rotation. The projected point is the aircraft model origin. The four model times have no established correspondence with A through D.

**Table 3. Model results with the same aircraft trajectory and two camera directions at each station.**

| Station | Camera | Δx (px) | Δy (px) | Angle below image horizontal |
|---|---|---:|---:|---:|
| North | Wide fixed | +270.7 | +308.4 | 48.7° |
| North | Level | +130.2 | +321.4 | 67.9° |
| South | Wide fixed | −260.9 | +323.9 | 51.2° |
| South | Level | −147.8 | +356.6 | 67.5° |

The [registered segment](final-gap.md#horizontal-registration) descends 113.8 m over 49.0 m horizontally in all four cases, 66.7° below local horizontal. Changing camera direction alone altered the image angle by up to 19.2°. Moving to the opposite side reversed horizontal direction. The 26 December revision changes these four synthetic views. It leaves the WPEC measurements unchanged. A numerical similarity cannot establish a trajectory, camera location, aircraft attitude or impact time.

[Pixel measurements](../public/data/video-screen.json) · [Projection code](../src/videoProjection.js) · [Tests against the 3D camera](../tests/videoProjection.test.js)

To recalculate the image tables from five local lossless captures of the same player view in table order, run

~~~sh
node scripts/measure-frames.mjs A.png B.png C.png repeat-C.png D.png
~~~

The distributed data contain measurements only. Player scaling, video edits, colour conversion and compression may affect reproducibility.

### Site model

The [preliminary findings](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) describe an approximately elliptical opening about 19 by 15 ft (5.8 by 4.6 m) spanning a sidewalk and the westernmost lane. Investigators found displaced soil to the west. The [replay](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15) moves to the crater without a cut at [modelled nose contact](final-gap.md). The brief opening is an animation, not a reconstruction of how the crater formed. Both views use one clock value. The inspection view represents the physical features reported after impact. It has no assigned elapsed time. [Modelled debris](debris-field.md) moves on a separate clock.

The [rendering](../src/craterProfile.js) puts the centre 0.3 m east and 3.7 m north of the report coordinate on the [surveyed roadway](terrain.md), with the 19 ft axis running east–west. Both come from [two frames of aerial video](debris-field.md#measurements-from-above) matched to lane markings. The opening lies in the outside lane and crosses the curb, and the sidewalk beside it is broken. The trails of pale fill to the west and the largest slabs follow the same frames. **The nominal 1.2 m relief, the cracks, the shapes of the slabs and single stones are display choices.** The public material reviewed did not provide a surveyed rim, depth profile or scaled wing impression. News reports say that the crater filled with rainwater before it was excavated. The model shows it dry.

The materials follow an [NTSB photograph taken during the site examination](https://commons.wikimedia.org/wiki/File:ERA27MA026-img1.jpg), which shows pale limestone fill, grey sand, thick dark pavement and flat light under cloud. The nearest weather report, 3.2 NM away three minutes later, gave an overcast ceiling at 6,000 ft ([report, p. 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7)). Most of the light on the crater is therefore diffuse. The photograph was not used to measure size or depth. Shadows elsewhere on the ground belong to the earlier aerial survey. The [light, wet road and fire](light-and-fire.md) follow a dashcam recording.

The faint mark east of the crater represents the reported impression of the right wing and winglet. The [27 December revision](wing-mark.md) projects the complete sweep, height and leading-edge coordinates from the 3D model along the velocity reached in the replay. We trace the front of the [aircraft model’s](aircraft.md) right wing along the projected path to the road, at true size and in the [attitude described below](#two-directions-at-the-site). It ends about 8 m east of the report coordinate, where the aerial video shows a mark of similar length and direction. The report gives no outline, length or position beyond “immediately adjacent” to the crater. The dashed ellipse in the overhead view shows the nominal footprint. It does not locate specific wreckage. Later excavation changed the site. No energy, mass, velocity or impact orientation was inferred from the simulated profile.

### Claims about the aircraft outline

[Lead Stories](https://hoax-alert.leadstories.com/2026/11/fact-check-florida-learjet-crash-sharp-photo-wing-engine-cowling-tail.html) traced claims of a missing wing, altered engine cowling and distorted tail to an apparently enhanced still. We excluded it. The adjacent images in the Kuusisto sequence show changing wing visibility. The NTSB described a right wing and winglet impression adjacent to the crater. The available observations do not establish loss of an entire wing or the condition of either engine cowling. They also cannot exclude smaller failures.

[AAP FactCheck](https://www.aap.com.au/factcheck/flight-data-debunks-baseless-florida-jet-crash-conspiracy/) documented claims about the apparent length relative to utility poles. A nearby pole and the aircraft can occupy different ranges. Their projected lengths also depend on orientation relative to the viewing direction. A direct size ratio in a single frame cannot establish aircraft dimensions. The simulation uses the [17.90 m aircraft envelope](aircraft.md). Neither a silhouette nor an enhanced still was used to resize the jet.

In a separate [silhouette test](elevator-image.md), omitting both mapped left elevator sections changed less than 1% of the projected area across the eight viewing conditions and five exposures tested. This measures a hypothetical change in an ideal image. It supplies no part-specific time of failure.

## Two directions at the site

An impression of the right wing and winglet beside the crater was consistent with **011° magnetic** at impact, according to the [NTSB, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4). The [British Geological Survey WMM2025 calculation](https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json) for 1 November at 26.632833° N, 80.113077° W and approximately sea level gives declination −7.534°. [Adding this signed value](https://www.ncei.noaa.gov/products/magnetic-declination) gives **003.5° true** to one decimal place. This conversion adds no precision to the reported heading.

The last recorded ground track was **289.9° true**. The [site-constrained projection](final-gap.md) keeps that track to contact. Neither value measures heading. The 73.6° difference between the earlier track and the inferred heading does not demonstrate a change of course.

### Effect of roll in a steep descent

We compared the orientation of the line joining corresponding wingtips in an orthographic view from above. Let $\psi$ be nose azimuth clockwise from true north, $\theta$ pitch (positive nose up) and $\phi$ roll (positive right wing down). In horizontal coordinates aligned with the nose, the components of the unit right span vector to the right and aft are $\cos\phi$ and $-\sin\theta\sin\phi$. The bearing $\alpha$ of the forward perpendicular to the projected span and the bearing $B_R$ from the left tip to the right tip are

$$
\begin{aligned}
\alpha &= \left[\psi+\operatorname{atan2}(-\sin\theta\sin\phi,\cos\phi)\right]\bmod 360^\circ,\\
B_R &= (\alpha+90^\circ)\bmod 360^\circ .
\end{aligned}
$$

Angles are in degrees. The perpendicular is a construction. It need not coincide with the heading of the aircraft. The first two rows are the [replay poses](orientation.md) at the last fix, from different velocity estimates. The third is the default pose at modelled contact.

| Attitude | Nose azimuth | Pitch | Right bank | Rightward span | Perpendicular | Angular difference from 003.466° |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Level-wing reference](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1&roll=0) | 289.9° | −66.9° | 0° | 019.9° | 289.9° | 73.6° |
| [Default force model](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64172.75&contact=1&roll=1), last fix | 292.0° | −68.8° | 59.2° | 079.3° | 349.3° | 14.1° |
| [Default replay at contact](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1&roll=1), fitted | 305.0° | −67.0° | 60.0° | 092.9° | 002.9° | 0.6° |

**The agreement in the last row is an input.** The pose is a rounded [joint fit](zoom-bank.md) to both dashcams and the last track, with the span in plan assumed square to the reported heading. The replay turns smoothly from the second row to the third over the modelled 0.4 s. The nose swings by about 5° and the bank changes by less than 1°. No observed part of the flight is affected. Other combinations of pitch, bank and sideslip could leave the same mark. A rough [fit to the dashcam frames](final-gap.md#check-against-the-dashcam) gives a bank of 44–78° right if the nose is held near the path. If it is not, the range is 28–87°. We first published 68–84° and 65–110°, which were too narrow and too steep. **Until 24 December 2026 the replay used 74.8°, with the nose on the path.** That bank followed from the wing mark alone. At the replay's speed [the first dashcam fits it clearly worse](final-gap.md#the-bank-at-the-slower-speed). All the evidence allows 48–80°. The nose is about 6° off the path in the new pose, and nothing measures that directly. The [default estimate](../src/performance.js) uses air-relative motion and assumes negligible angle of attack, sideslip and side force. The NTSB heading was excluded from that estimate, which came within 14.1° of it. At the last fix, varying the finite-difference window from 3 to 12 s gives right bank estimates of about 59° to 85°. The shortened windows and low navigation integrity limit the interpretation of those values.

Right bank during a steep descent can put the right wing below the left and account for much of the angular difference **if** the reported heading was derived from a direction perpendicular to the projected span. The preliminary report does not specify that method. The plan view is an instantaneous projection. Both wingtips are still above the roadway at simulated nose contact. The actual impression could depend on wing sweep, winglet shape, continuing motion, deformation and the surface struck. No scaled outline or timing of individual ground contacts was available. Neither impact roll nor yaw can be recovered from this comparison alone.

**27 December follow-up.** The [moving-wing comparison](wing-mark.md) gave best banks of 55–59° for the main wing edges and 64–68° for the line to the winglet tip. All main-edge fits included 60° within their individual sensitivity intervals. Holding the nose at the reported heading gave substantially larger camera discrepancies. The roughly 58° difference between the replay nose and the reported heading is unresolved.

The [geometric calculation](../src/siteGeometry.js) is checked against the [rotated 3D aircraft](../tests/site.test.js). Select **Evidence → Angles** at the end of the replay to compare the two poses.

## Which components left the aircraft in flight?

The [3 November NTSB briefing](https://www.youtube.com/watch?v=_7aLwIMptyc&t=270s) addressed pre-impact separation. [AAP](https://aap.com.au/factcheck/flight-data-debunks-baseless-florida-jet-crash-conspiracy/) locates that statement 4 minutes 30 seconds into the briefing. [Aviation International News](https://www.ainonline.com/aviation-news/business-aviation/2026-11-04/damaged-elevator-secured-learjet-crash-investigation) reports the investigator’s confirmation about the left elevator. The [December recovery map](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) places the three pieces at two locations. Neither a playback offset nor a recovery location supplies a release time.

The [NTSB’s November updates](https://www.ntsb.gov/investigations/Pages/era27ma026.aspx), also recorded by the [Boca Post](https://bocapost.com/palm-beach-county-news/ntsb-clears-areas-around-military-trail-learjet-crash-site-as-crater-excavation-continues/), describe an engine fragment recovered during excavation and debris on nearby roofs. By 8 November investigators had identified material from both engines and wings, the cockpit, both stabilisers, the left elevator, ailerons and several flap tracks. That inventory gives no part-by-part coordinates or failure order. The [fragment trials](fragment-method.md) therefore use only the numbered recovery groups.
