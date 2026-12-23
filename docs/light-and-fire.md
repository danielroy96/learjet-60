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

The camera faces backwards from a car driving north on Military Trail. We fitted its lens, position and speed to utility poles in seven frames.

| Quantity | Fit |
| --- | ---: |
| Horizontal field of view | 63.3° |
| Position at contact | 70.6 m north of the report coordinate, ±2 m |
| Line across the road | 13.9 ± 0.5 m |
| Speed | 17.8 ± 0.7 m/s north |
| Lens height | 1.9 m |

Most poles agree to 9 px in a frame 1,280 px wide. The worst differs by 21 px. The clock burnt into the video has not been checked and is not used. We set the first sign of the impact equal to [modelled contact](final-gap.md). The view before contact assumes the same speed.

## The aircraft in the picture

The aircraft crosses the frame in about 0.1 s and moves about 1.3 m while the shutter is open. The dashcam view therefore [averages eleven moments](../src/smear.js) of one exposure. We set the exposure to 1/250 s so that the blur on the wings looks similar. The recording does not state it. Thick cloud also passes a neutral light, so the aircraft appears grey there and not blue. The other views draw it sharp.

## Fire and smoke

With the camera known, edges in the picture become metres. We assume that the fire stands in a plane through the crater, across the line of sight.

| After contact | Top (m) | West edge (m) | East edge (m) |
| ---: | ---: | ---: | ---: |
| 0.28 s | 22 | 28 | 6 |
| 0.8 s | 25 | 39 | 4 |
| 1.8 s | 33 | 45 | 1 |
| 3.5 s | 49 | 53 | −5 |
| 4.8 s | 62 * | 64 | −12 |
| 11.8 s | 130 * | 123 | −48 |

\* The top leaves the frame at 3.9 s. Later heights continue the rise and are estimates. A negative east edge lies west of the crater.

The [renderer](../src/fire.js) fills this outline with flame and smoke. A smaller plume over the crater is separate, as in the recording. The flames start as a wedge that is low on the east side. They are white-hot in the first second, turn salmon and red from the top down, and are mostly hidden by dark smoke after 5 s. A last patch glows near the crown until about 6 s. The rolling texture, embers, depth away from the camera, ground flames and everything after 11.8 s are illustrative. The side away from the dashcam repeats the side that was recorded. Smoke clears in the last 5 s of the 40 s clock so that the crater can be inspected. A link straight to the crater shows no fire.

### Small fires on the ground

As the fireball burns out, between about 3.5 and 7 s, its ground flame gives way to [separate small fires](../src/groundFire.js). Each one is a volume with its own place, size, shape and flicker, and it stands on the modelled ground.

- **From the roadside video:** the general size of the flames, their pale centres and orange edges, the charred soil and the warm light on the ground around them. Seventeen fires in and near the crater were placed by eye from this video. They are not surveyed positions. The video was filmed some minutes later, and we assume that fires stood in similar places at the start.
- **Illustrative:** the other 56 fires. They stand in uneven groups along the [trails of loose material](debris-field.md) to the west. Their number, positions, lifetimes and every flicker are our choice. Thin smoke, soot and embers are too.

More than half of the illustrative fires go out within 20 s, probably sooner than real ones would. All of them fade in the last 5 s of the clock.

### Light from the fire

Light falls with the square of the distance and reaches the ground, buildings, trees and aircraft model. The wet road mirrors the fire in a long streak, whose colour over time follows the recording. A short-lived haze around the flash stands for light scattered in the lens and the wet glass. Buildings and trees cast no shadows from it.

The dashcam also darkened as its exposure adjusted. At 1.1 s its picture of the sky had lost all of its red, 88% of its green and 81% of its blue. **The sky itself did not go dark.** The second camera shows this. The replay applies the dashcam’s response in every view, according to how much of the frame the fire fills. If it fills 70% or more of the share that it filled in the dashcam at that moment, the full response applies.

## Sky and road

- **Sky:** a [table](../src/dashcam.js) holds the cloud brightness every 3° across and 2° up, from 30° east to 30° west of south and from 1° to 19° above the horizon. Each value is a median over six frames in 12 s, which removes poles and wires. Other directions ease to the average. Fine cloud texture is illustrative.
- **White cloud:** the brightest cloud was fully white in the recording, so its true level is unknown. It stayed up to 36% brighter than the rest of the sky as the camera darkened. The replay keeps that difference.
- **Height:** light increases towards the cloud tops. We combine the satellite optical depth with the HRRR profile, and use a two-stream estimate of the light that gets through. The display follows its logarithm, as an eye or camera adapts.
- **Clouds in flight:** [HRRR clouds](cloud-render.md) are now on from the start in Follow. They can be switched off.
- **Survey imagery:** the aerial survey was flown in sunshine. We reduce its colour and contrast, soften its shadows and take out their blue tint. On Military Trail we also cover the survey’s cars and shadows with the even tone of the pavement around them. The image files are unchanged, and the daytime maps still show them. Faint shadows remain on grass and in car parks, and so do parked cars.
- **Rain:** none is drawn. No streaks can be seen in the footage. The wet road and its reflections are shown instead.

## Comparison with the recording

We rendered the dashcam view at twelve moments and compared each picture with the recording at the same time. The page’s own shading and labels were hidden. Values are display levels from 0 to 255, as medians over the same areas in both pictures. Hot area means pixels brighter than a fixed limit in red, in the part of the frame with the fire. White share is the part of it close to white.

| After contact | Hot area, recording / replay (px) | White share, recording / replay | Middle colour, recording | Middle colour, replay |
| ---: | ---: | ---: | --- | --- |
| 0.1 s | 9,100 / 4,900 | 0.64 / 0.49 | 250, 248, 246 | 247, 230, 194 |
| 0.3 s | 132,300 / 144,500 | 0.53 / 0.61 | 253, 249, 224 | 255, 254, 231 |
| 0.8 s | 118,600 / 125,000 | 0.91 / 0.99 | 255, 255, 255 | 255, 255, 255 |
| 1.3 s | 80,900 / 85,700 | 0.60 / 0.66 | 254, 253, 246 | 255, 250, 223 |
| 1.8 s | 86,600 / 79,100 | 0.40 / 0.31 | 244, 205, 167 | 250, 208, 164 |
| 2.5 s | 80,700 / 76,300 | 0.29 / 0.19 | 239, 182, 147 | 239, 175, 136 |
| 3.5 s | 73,500 / 72,600 | 0.09 / 0.04 | 230, 146, 120 | 217, 135, 105 |
| 4.1 s | 50,400 / 48,300 | 0.10 / 0.02 | 212, 114, 98 | 206, 126, 100 |
| 4.8 s | 10,100 / 9,300 | 0.25 / 0.06 | 218, 124, 106 | 207, 128, 99 |
| 5.8 s | 4,800 / 2,400 | 0.81 / 0.76 | 254, 254, 254 | 251, 254, 255 |

After 5 s most of the hot area is white in the recording. We take it to be mainly bright sky, not fire.

| After contact | Middle of the sky, recording | Replay | Road beside the fire, recording | Replay |
| ---: | --- | --- | --- | --- |
| 0.2 s before | 235, 232, 232 | 235, 235, 238 | 56, 56, 52 | 37, 37, 38 |
| 0.8 s | 24, 47, 69 | 11, 44, 66 | 151, 113, 97 | 197, 153, 133 |
| 1.8 s | 49, 71, 91 | 36, 59, 78 | 162, 76, 57 | 173, 95, 74 |
| 2.5 s | 121, 159, 179 | 118, 156, 177 | 129, 51, 38 | 158, 68, 51 |
| 3.5 s | 182, 213, 232 | 181, 212, 229 | 85, 44, 38 | 88, 45, 36 |
| 4.8 s | 234, 245, 250 | 213, 232, 238 | 55, 49, 46 | 46, 35, 36 |
| 7.2 s | 254, 254, 254 | 235, 235, 238 | 45, 46, 41 | 40, 40, 40 |

The bright part of the first burst covers about half the recorded area. The fire at 0.3 and 0.8 s is 5 to 10% too large. The centre of the road is too light during the flash and up to about 30 levels too dark between 4.8 and 6 s. The crown of the fire has no white core at 4.8 s, as it does in the recording.

These numbers come from the picture that the model was adjusted to. They show how close the fit is and are not an independent test.

## Limits

- No recording that we found shows the top of the smoke after 3.9 s.
- One camera gives an outline, not a volume. The shape seen from any other side is a guess.
- The video was compressed and edited by broadcasters. Its colours are not measurements of temperature or brightness.
- The size of the fire says nothing here about the fuel on board, the cause or the order of failures.
- Traffic, signs and wires in the recording are not reproduced.
