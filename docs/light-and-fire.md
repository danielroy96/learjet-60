# Light, weather and fire at Greenacres

[Dashcam view](https://learjet60.danroy.uk/#view=site&cam=ground&dash=1) · [Measurements](../src/dashcam.js) · [Light](../src/sceneLight.js) · [Fire](../src/fire.js) · [Small fires](../src/groundFire.js) · Tests for [light](../tests/light.test.js) and [small fires](../tests/ground-fire.test.js)

The replay draws thick cloud, a wet road and the fire after contact. This page lists what each part is based on. **The outline, colours and timing of the fire follow one recording. Everything the camera did not see is a model or an illustration.** The recording shows a fatal accident. No frame of it is reproduced here.

## Evidence

| Source | What it gives |
| --- | --- |
| [Dashcam, Aki Kuusisto, via WVLT](https://www.youtube.com/watch?v=F3XYRpe90sw) | Sky, wet road, outline and colour of the fire, and the camera’s response, for 11.8 s after contact |
| [Second camera, WPEC / PalmBeachGremlins](https://www.youtube.com/watch?v=4rOrvv-g5vg) | The sky hardly darkens in this recording. Later: grey textured overcast, wet road, small ground fires |
| [Roadside video of the crater](https://www.youtube.com/watch?v=8z_ip_KqB_M) | Small flames in the crater and to its west some minutes later |
| [GOES-19 cloud optical depth](https://noaa-goes19.s3.amazonaws.com/index.html) | 113, 117 and 126 at 17:41, 17:46 and 17:51 UTC |
| [Florida Automated Weather Network](https://fawn.ifas.ufl.edu/data/) | Sunlight at the ground, every 15 minutes |
| [MRMS radar rain rate](mrms.md) | About 0.6 mm/h at the site at 17:48 and 0.3 at 17:50. Cells of 11–17 mm/h within 5 km |
| [KDJT report, 17:53 UTC](weather-observations.md) | Light rain, 10 miles visibility, overcast at 6,000 ft |

The Wellington sunlight station, about 19 km west, recorded 5.0 and 7.4 W/m² in the two readings around the accident. On neighbouring days the same readings were 430–877 W/m². It was about as dark as the last minutes before sunset. Fort Lauderdale recorded 122.5 and 63 W/m², so it was brighter to the south. This agrees with the bright gap low in the southern sky of the dashcam. The HRRR model gave 105–109 W/m² at the site, with no direct sunlight. We follow the station and the satellite for the thickness of the cloud, and the recording for the picture.

## The dashcam

The camera faces backwards from a car driving north on Military Trail. We fitted its lens, its path and the places of the utility poles together, from 484 readings in 21 frames of the [sharpest copy that we found](https://www.youtube.com/watch?v=NGWC0Rm7Ohs&t=10). The lens bends straight lines near the edge of the frame, and the fit includes that.

| Quantity | Fit |
| --- | ---: |
| Horizontal field of view | About 83° |
| Position at contact | 61.5 m north of the report coordinate |
| Line across the road | 13.8 m east of it |
| Speed north | 16.3 m/s at contact, 17.4 at 3 s, 13.7 at 11.8 s |
| Lens height | 1.59 ± 0.25 m |

The poles agree to 0.8 px across a frame 1,280 px wide and 1.4 px at their tops (root mean square). An earlier fit without the lens distortion was 9 to 21 px out. It put the car 9 m too far north and gave a field of 63°. The clock burnt into the video has not been checked and is not used. We set the first sign of the impact equal to [modelled contact](final-gap.md). The view before contact assumes the speed at contact.

**The replay shows this view without the distortion.** A straight view 83° wide would stretch its sides, so we show the middle 76°. Shapes near the edges therefore differ from the video as broadcast.

### Poles, signs and cars

The [roadside objects](../src/terrainPoles.js) come from the same fit.

- **Poles:** 17 poles are placed and sized from the video. Six farther south are traced from the county orthophoto with assumed heights. The shapes of the crossarms follow the video, and the wires hang between them with an assumed sag.
- **The pole beside the crater:** it leaned about 6° to the west within a tenth of a second and still leaned at 7 s. The replay repeats this. The video does not show what pushed it.
- **Signs:** eight signs are placed from pairs of frames. We leave them blank because their words are not evidence.
- **Cars:** two cars follow the dashcam in the outer lane, about 116 and 147 m behind it at contact. Their distances come from the spacing of their headlights. Their shapes are generic. Other traffic is left out.

## The aircraft in the picture

The aircraft crosses the frame in about 0.1 s and moves about 1.3 m while the shutter is open. The dashcam view therefore [averages eleven moments](../src/smear.js) of one exposure. We set the exposure to 1/250 s so that the blur on the wings looks similar. The recording does not state it. Thick cloud also passes a neutral light, so the aircraft appears grey there and not blue. The other views draw it sharp.

## Fire and smoke

With the camera known, edges in the picture become metres. We assume that the fire stands in a plane through the crater, across the line of sight.

| After contact | Top (m) | West edge (m) | East edge (m) |
| ---: | ---: | ---: | ---: |
| 0.08 s | 7 | 7 | 6 |
| 0.28 s | 21 | 26 | 8 |
| 0.8 s | 29 | 54 * | 6 |
| 1.8 s | 42 | 61 | 2 |
| 3.5 s | 60 | 72 | −5 |
| 4.8 s | 78 * | 84 | −15 |
| 11.8 s | 152 * | 157 | −54 |

\* Estimates. The top leaves the frame at 3.6 s, and later heights continue the rise. From 0.4 to 0.8 s the west edge lies at the edge of the frame, so it is a lower limit. A negative east edge lies west of the crater. These sizes are about a quarter larger than in our earlier version, because the camera stood closer and its lens was wider than we had thought.

The [renderer](../src/fire.js) fills this outline with flame and smoke. A smaller plume over the crater is separate, as in the recording. The first flames shoot up and west from the crater, above a pale sheet of dust that runs along the ground at about 195 m/s. From about 0.3 s the fire is widest at the ground. It is white-hot in the first second, turns salmon and red from the top down, and is mostly hidden by dark smoke after 5 s. A last patch glows near the crown until about 6 s. The rolling texture, embers, depth away from the camera, ground flames and everything after 11.8 s are illustrative. The side away from the dashcam repeats the side that was recorded. Smoke clears in the last 5 s of the 40 s clock so that the crater can be inspected. A link straight to the crater shows no fire.

### Small fires on the ground

As the fireball burns out, between about 3.5 and 7 s, its ground flame gives way to [separate small fires](../src/groundFire.js). Each one is a volume with its own place, size, shape and flicker, and it stands on the modelled ground.

- **From the roadside video:** the general size of the flames, their pale centres and orange edges, the charred soil and the warm light on the ground around them. Seventeen fires in and near the crater were placed by eye from this video. They are not surveyed positions. The video was filmed some minutes later, and we assume that fires stood in similar places at the start.
- **Illustrative:** the other 56 fires. They stand in uneven groups along the [trails of loose material](debris-field.md) to the west. Their number, positions, lifetimes and every flicker are our choice. Thin smoke, soot and embers are too.

More than half of the illustrative fires go out within 20 s, probably sooner than real ones would. All of them fade in the last 5 s of the clock.

### Light from the fire

Light falls with the square of the distance and reaches the ground, buildings, trees and aircraft model. The wet road mirrors the fire in a long streak, whose colour over time follows the recording. A short-lived haze around the flash stands for light scattered in the lens and the wet glass. Buildings and trees cast no shadows from it.

The dashcam also darkened as its exposure adjusted. At 1.1 s its picture of the sky had lost all of its red, 88% of its green and 81% of its blue. **The sky itself did not go dark.** The second camera shows this. The replay applies the dashcam’s response in every view, according to how much of the frame the fire fills. If it fills 70% or more of the share that it filled in the dashcam at that moment, the full response applies.

## Sky and road

- **Sky:** a [table](../src/dashcam.js) holds the cloud brightness every 4° across and 3° up, from 40° east to 40° west of south and from 1° to 22° above the horizon. Each value is a median over six frames in 9 s, which removes poles and wires. Other directions ease to the average. Fine cloud texture is illustrative.
- **White cloud:** the brightest cloud was fully white in the recording, so its true level is unknown. It stayed up to 36% brighter than the rest of the sky as the camera darkened. The replay keeps that difference.
- **Height:** light increases towards the cloud tops. We combine the satellite optical depth with the HRRR profile, and use a two-stream estimate of the light that gets through. The display follows its logarithm, as an eye or camera adapts.
- **Clouds in flight:** [HRRR clouds](cloud-render.md) are now on from the start in Follow. They can be switched off.
- **Survey imagery:** the aerial survey was flown in sunshine. We reduce its colour and contrast, soften its shadows and take out their blue tint. On Military Trail we also cover the survey’s cars and shadows with the even tone of the pavement around them. The image files are unchanged, and the daytime maps still show them. Faint shadows remain on grass and in car parks, and so do parked cars.
- **Rain:** none is drawn. No streaks can be seen in the footage. The wet road and its reflections are shown instead.

## Comparison with the recording

We rendered the dashcam view at nineteen moments and compared each picture with the recording at the same time, after taking the lens distortion out of the recording. The page’s own shading and labels were hidden. Values are display levels from 0 to 255, as medians over the same areas in both pictures. Hot area means pixels brighter than a fixed limit in red, in the part of the frame with the fire. White share is the part of it close to white.

| After contact | Hot area, recording / replay (px) | White share, recording / replay | Middle colour, recording | Middle colour, replay |
| ---: | ---: | ---: | --- | --- |
| 0.08 s | 6,900 / 10,200 | 0.70 / 0.65 | 250, 249, 248 | 248, 248, 250 |
| 0.12 s | 8,200 / 10,700 | 0.64 / 0.72 | 250, 249, 245 | 249, 248, 250 |
| 0.15 s | 15,200 / 17,300 | 0.62 / 0.67 | 251, 249, 243 | 251, 249, 250 |
| 0.22 s | 50,700 / 46,200 | 0.44 / 0.62 | 242, 195, 160 | 255, 251, 246 |
| 0.28 s | 105,900 / 115,300 | 0.53 / 0.71 | 252, 247, 220 | 255, 255, 252 |
| 0.38 s | 215,600 / 176,100 | 0.58 / 0.90 | 254, 254, 250 | 255, 255, 255 |
| 0.52 s | 208,700 / 200,700 | 0.75 / 1.00 | 254, 254, 254 | 255, 255, 255 |
| 0.78 s | 152,100 / 173,300 | 0.89 / 1.00 | 254, 254, 254 | 255, 255, 255 |
| 1.28 s | 95,200 / 119,100 | 0.60 / 0.67 | 254, 253, 248 | 255, 252, 226 |
| 1.79 s | 103,700 / 128,200 | 0.39 / 0.27 | 244, 204, 168 | 249, 188, 142 |
| 2.49 s | 92,600 / 111,700 | 0.31 / 0.21 | 241, 191, 156 | 246, 187, 141 |
| 3.49 s | 90,400 / 96,900 | 0.12 / 0.03 | 235, 163, 134 | 228, 143, 109 |
| 4.09 s | 64,900 / 67,600 | 0.10 / 0.05 | 213, 120, 106 | 216, 126, 98 |
| 4.79 s | 15,000 / 15,700 | 0.19 / 0.04 | 207, 111, 92 | 210, 138, 106 |
| 5.79 s | 5,800 / 7,100 | 0.65 / 0.23 | 253, 253, 254 | 203, 126, 96 |

After 5 s most of the hot area is white in the recording. We take it to be mainly bright sky, not fire. The first burst was about half the recorded area in our earlier version. It is now too large, by about 50% at 0.08 s and 30% at 0.12 s. From 0.15 to 0.8 s the area is within 20%. The fire is 20 to 25% too large between 1.3 and 2.5 s, and within 10% from 3.5 to 4.8 s. Its white core is too large from 0.2 to 0.5 s and too small at 3.5 and 4.8 s.

| After contact | Middle of the sky, recording | Replay | Centre of the road, recording | Replay | East lanes, recording | Replay |
| ---: | --- | --- | --- | --- | --- | --- |
| 0.02 s | 246, 243, 244 | 255, 255, 255 | 113, 115, 110 | 112, 113, 115 | 80, 83, 78 | 65, 65, 66 |
| 0.15 s | 245, 243, 243 | 255, 255, 255 | 129, 119, 112 | 148, 127, 125 | 93, 90, 85 | 81, 69, 67 |
| 0.22 s | 246, 244, 244 | 255, 255, 255 | 172, 125, 114 | 191, 146, 138 | 138, 98, 86 | 102, 80, 74 |
| 0.28 s | 246, 244, 244 | 250, 247, 246 | 233, 155, 129 | 255, 194, 171 | 177, 119, 99 | 163, 115, 99 |
| 0.38 s | 216, 212, 216 | 229, 219, 224 | 246, 222, 179 | 255, 236, 202 | 222, 164, 146 | 222, 150, 126 |
| 0.52 s | 129, 148, 160 | 166, 159, 170 | 218, 158, 127 | 214, 145, 128 | 142, 96, 72 | 111, 74, 64 |
| 0.78 s | 30, 62, 88 | 12, 47, 70 | 61, 46, 42 | 79, 52, 48 | 28, 19, 14 | 12, 6, 5 |
| 1.28 s | 16, 42, 64 | 3, 24, 42 | 23, 17, 18 | 43, 25, 24 | 0, 0, 0 | 1, 1, 0 |
| 1.79 s | 59, 88, 108 | 40, 65, 84 | 30, 23, 26 | 30, 14, 18 | 0, 0, 0 | 1, 0, 0 |
| 2.49 s | 134, 171, 190 | 128, 169, 189 | 54, 58, 63 | 47, 52, 62 | 24, 24, 28 | 24, 32, 40 |
| 3.49 s | 194, 224, 241 | 196, 230, 246 | 85, 98, 104 | 82, 103, 114 | 42, 51, 54 | 44, 57, 63 |
| 4.79 s | 244, 252, 253 | 231, 251, 255 | 108, 119, 119 | 89, 97, 99 | 54, 61, 58 | 69, 76, 78 |
| 5.79 s | 251, 251, 251 | 251, 254, 255 | 108, 112, 109 | 97, 98, 100 | 52, 54, 52 | 68, 69, 70 |
| 7.19 s | 255, 255, 255 | 255, 255, 255 | 108, 111, 107 | 117, 117, 119 | 56, 59, 55 | 78, 78, 80 |
| 9.19 s | 255, 255, 255 | 255, 255, 255 | 108, 111, 106 | 100, 100, 101 | 47, 51, 47 | 72, 72, 73 |

**The centre of the road** now agrees within 22 levels in red at every moment. It was up to 49 levels too light in the flash and 30 too dark afterwards. The lanes to the east of the camera, on the left of the picture, are 14 to 36 levels too dark at 0.22, 0.28 and 0.52 s, and 15 to 25 too light after 4.8 s. The sky is 37 levels too light at 0.52 s.

These numbers come from the picture that the model was adjusted to. They show how close the fit is and are not an independent test.

## Limits

- No recording that we found shows the top of the smoke after 3.6 s.
- One camera gives an outline, not a volume. The shape seen from any other side is a guess.
- The video was compressed and edited by broadcasters. Its colours are not measurements of temperature or brightness.
- The size of the fire says nothing here about the fuel on board, the cause or the order of failures.
- Trees and buildings come from the aerial survey. Their outlines differ from the video, and some trees and parked cars in it are missing.
- Raindrops and dirt on the car’s glass are left out.
