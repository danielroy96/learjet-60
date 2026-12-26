# N722BD · Visibility of the left elevator in a simulated image

**Independent sensitivity study · December 23, 2026 · Rerun December 24 with the slower [final descent](final-gap.md) and the revised contact point**

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=silhouette) · [Banked example](https://n722bd.danroy.uk/#view=analysis&section=silhouette&imageRoll=1&imageShutter=0) · [Measurements from recordings](visual-evidence.md)

## 1. Question and evidence

How would the projected outline change if the middle and outboard sections of the left elevator were absent from the same airplane at the same position and attitude?

The [NTSB preliminary report, pp. 4–6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) describes the steep descent, ground impression and recovery of three left elevator pieces at two locations. The [November 3 media briefing](https://www.youtube.com/watch?v=_7aLwIMptyc&t=270s) addressed separation before impact. The timing relative to the onset of the descent remains unresolved.

This test compares **synthetic images**. No recorded frame was used to select the camera position, calibrate the lens, set the exposure or determine the attitude. No altered photograph was used. A test of visibility in a particular camera would require the original sequence, camera and lens data, surveyed landmarks, timing, and an estimate of camera motion and image processing.

## 2. Geometry and assumptions

- The [same aircraft mesh as the replay](../src/aircraft.js) was evaluated twice. The reference geometry included all modeled components. The comparison omitted only the two left elevator sections associated with groups 1 and 5 in the [recovery analysis](recovery-map.md). The outboard section represents two pieces found together. Retaining the other panels in both images isolates the effect of these sections. The model does not locate the actual fracture edges.
- The selected instant was 0.20 s after the last archived fix, midway through the [assumed final segment](final-gap.md). The aircraft was translated along the model path during exposure. Orientation remained fixed. The bank angles were 0° and 59.16° from the [alternative motion model](orientation.md). Neither represents a measurement of bank at impact.
- The [roadside observers](observer.md) were 150 m north and 160 m south of the site reference. Each camera used either the wide fixed aim or the level aim with the same 99° vertical field of view. Each image was projected onto a 1,920 × 1,080 pixel grid. A fixed 88 × 112 pixel window around the midpoint contained the aircraft throughout every exposure.
- Each observer, aim and bank combination was evaluated at five settings. The instantaneous image is a limit at zero exposure duration. The remaining durations were 1/500, 1/120, 1/60 and 1/30 s. They are test inputs. The camera was stationary with simultaneous exposure over the entire frame.

## 3. Method

The calculation projects every mesh triangle using [equations 6–8](observer.md#24-image-projection). For each instant, the union of the triangles defines the area covered by an opaque airframe. A portion of an elevator section that projects entirely onto another part of the airplane contributes no change in the external silhouette.

Let $P_j$ be pixel $j$, $S_c(t)$ the projected silhouette of configuration $c$, and $T$ the exposure duration. The fraction of the pixel covered during a uniform exposure centered at $t_0$ is

$$
C_{jc}(T)=\frac{1}{T\,|P_j|}
\int_{t_0-T/2}^{t_0+T/2}\! |S_c(t)\cap P_j|\,dt .
$$

At $T=0$ the calculation uses the area fraction at $t_0$. For fitted and removed configurations $F$ and $R$, respectively, define the projected area, reduction in projected area and largest single-pixel change by

$$
A_F=\sum_j C_{jF},\qquad
\Delta A=\sum_j(C_{jF}-C_{jR}),\qquad
D=100\max_j(C_{jF}-C_{jR}).
$$

With unit pixel area, $A_F$ and $\Delta A$ are expressed in square pixels. $D$ is expressed in percentage points of coverage. A reduction of 1 square pixel can be distributed over many partly covered pixels. It does not imply that a single pixel went from fully covered to uncovered. The highlighted close-up uses a threshold of one percentage point of coverage change and a twofold enlargement. Measurements precede color mapping, enlargement and display rounding.

## 4. Results

**Table 1. Simulated outline and exposure sensitivity.** Travel is the image displacement of the model center during 1/60 s. Areas and fractional losses are for that exposure. The last two columns compare the largest change in one pixel at the nominal alignment. Digits are retained to distinguish calculations.

| Station | Aim | Bank (°) | Travel (px) | $A_F$ (px²) | $\Delta A$ (px²) | Loss (%) | Instant $D$ (pp) | 1/60 s $D$ (pp) |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| North | Fixed | 0 | 15.12 | 364.25 | 1.11 | 0.31 | 52.05 | 6.09 |
| North | Fixed | 59.16 | 15.12 | 581.36 | 4.32 | 0.74 | 87.79 | 7.53 |
| North | Level | 0 | 14.42 | 329.62 | 1.10 | 0.33 | 48.63 | 6.05 |
| North | Level | 59.16 | 14.42 | 528.39 | 4.39 | 0.83 | 92.31 | 7.51 |
| South | Fixed | 0 | 16.14 | 330.26 | 0.96 | 0.29 | 36.35 | 5.13 |
| South | Fixed | 59.16 | 16.14 | 534.23 | 4.49 | 0.84 | 87.11 | 7.63 |
| South | Level | 0 | 16.05 | 322.12 | 1.04 | 0.32 | 34.11 | 5.22 |
| South | Level | 59.16 | 16.05 | 523.03 | 4.83 | 0.92 | 89.82 | 7.64 |

All 40 cases were recomputed for the [registered projection](final-gap.md#horizontal-registration) on 26 December. The reduction ranged from 0.29% to 0.92% of the fitted silhouette area. A longer exposure distributed the change across more pixels. At the nominal alignment $D$ ranged from 34.1 to 92.3 percentage points in instantaneous images, 5.1 to 7.6 at 1/60 s and 2.6 to 3.8 at 1/30 s.

The width of the visible wings changed with the assumed bank and viewing direction even though the wings remained fitted. The result illustrates the ambiguity of an indistinct outline. The simulation cannot determine the configuration depicted in a particular recording or when either elevator section separated.

## 5. Checks and limitations

To test sensitivity to sensor alignment the same projected areas were accumulated on the original grid and on grids shifted half a pixel horizontally, vertically and on both axes. At the northern fixed station with zero bank, the instantaneous peak ranged from 34.30 to 52.05 percentage points. The peak at 1/60 s ranged from 6.02 to 6.09. These are ranges over selected alignments. They have no statistical confidence level.

The nominal quadrature used 64 × 64 subpixel centers per instantaneous pixel and 16 × 16 per pixel for finite exposures, with 16, 64, 128 and 256 time midpoints in order of increasing duration. Repeating all cases with 80 × 80 and 20 × 20 subdivisions, respectively, and twice as many time samples changed $\Delta A$ by at most 0.0045 px² and $D$ by at most 0.21 percentage points across the tested alignments, comparing rounded output. This checks numerical convergence under the stated assumptions.

The calculation excludes changes in illumination, internal markings, reflections, weather, objects between camera and aircraft, optics beyond the pinhole projection, rolling shutter, sharpening and compression. Camera motion can increase or reduce relative motion. The areas describe the ideal projected geometry. They are neither a measure of recorded brightness nor a detection probability. They cannot rank the competing [separation sequences](hypotheses.md).

## 6. Reproduction

[Projection and integration script](../scripts/elevator-image.mjs) · [Numerical data](../public/data/elevator-image.json) · [Tests](../tests/elevatorImage.test.js)

Run the following commands from the repository root with the project dependencies installed.

~~~sh
node scripts/elevator-image.mjs
node scripts/elevator-image.mjs --refine
node --test tests/elevatorImage.test.js
~~~

The first command writes the numerical data and the three-panel comparison images. The refinement command reads the saved metrics and reports the largest numerical changes without replacing the baseline.
