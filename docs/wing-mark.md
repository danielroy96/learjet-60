# N722BD · Right wing impression and terminal attitude

27 December 2026 · [Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=imprint&utc=1) · [Ground evidence](debris-field.md) · [Measurement protocol](evidence-review.md#right-wing-impression-and-the-terminal-attitude)

## Factual information

The [NTSB preliminary report, p. 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) described an impression of the right wing and winglet adjacent to the crater as consistent with a magnetic heading of 011° at impact. Applying the [WMM2025 declination](https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json) of −7.534° gives 003.466° true. The three decimals identify the numerical input. The report does not describe a survey of the impression or the procedure used to infer heading.

The last reported ground track was 289.9° true. Heading and ground track are different quantities. The nominal [replay attitude](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.15&contact=1&roll=1) at first contact has a nose azimuth of 305° true, a pitch attitude of −67° and a right bank of 60°. **The displayed nose azimuth differs from the reported heading by about 58°.** The replay was fitted using the reported direction as a perpendicular to the span viewed from above. The agency has not identified that construction as its method. This assumption is tested below.

## 1. Which line would the wing trace?

The wing is still above the road when the model nose first reaches ground level. For a point on a rigid aircraft, let $\mathbf r=(r_E,r_N,r_U)$ be the east, north and up coordinates at nose contact. Let $\mathbf v$ denote the terminal velocity, with $v_U<0$. With a horizontal road at $r_U=0$ and constant attitude and velocity, the crossing delay and position of the point are

$$
\tau=-\frac{r_U}{v_U},\qquad
\mathbf r_{\mathrm{road}}=\mathbf r+\tau\mathbf v.
$$

The difference between two such points gives the projected line. The bearing of the forward perpendicular to an inboard-to-outboard line with horizontal components $(d_E,d_N)$ is

$$
\alpha=\left[\operatorname{atan2}(d_E,d_N)-90^\circ\right]\bmod 360^\circ .
$$

For the [three-dimensional model](../src/wingStations.json), the inboard station used was 2.090 m right of center, the main wing reference was at 6.076 m and the outermost station was at 6.661 m. These dimensions are illustrative. The computation retains height, aft displacement and winglet curvature. Earlier versions omitted the fore-and-aft coordinate when illustrating the mark on the road. Including that coordinate changes the main leading-edge perpendicular by about 1.5° and moves the winglet endpoint approximately 0.23 m. The camera fitting procedure previously used a line joining corresponding wingtips viewed vertically, independent of the road illustration.

**Table 1. Same replay pose in each row.** Bearing is the perpendicular, in degrees true. The last column gives the smaller angular difference from 003.466°.

| Line | Bearing | Difference |
| --- | ---: | ---: |
| Span, viewed from above at nose contact | 002.9° | 0.6° |
| Span, projected along the velocity | 005.2° | 1.7° |
| Main leading edge, projected | 005.1° | 1.7° |
| Main trailing edge, projected | 003.7° | 0.2° |
| Straight line from inboard leading edge to upper winglet tip, projected | 354.1° | 9.3° |

For a level road the main leading edge projected from (3.25 m east, 3.01 m north) to (7.48 m east, 2.63 m north) relative to the reported site coordinate. The winglet endpoint was at about (8.08 m east, 3.51 m north). The [aerial reading](debris-field.md#measurements-from-above) suggested a roughly eastward mark extending to about 7.5 m east. This comparison uses a site registration derived in part from the same images. The aerial location is approximate.

At the replay velocity of 284.42 m/s down, the main leading edge near the bend would reach the road plane 24.8 ms after modeled nose contact, and the top of the winglet after 29.4 ms. The [time estimate](final-gap.md) of 0.40 s was originally rounded using 283 m/s. The speed used here follows from the displayed height difference divided by that interval. Actual forces, rotation and deformation during contact are unknown. These projections do not give impact times of individual structures or a predicted fracture sequence.

## 2. Fitting the camera readings again

The [joint calculation](zoom-bank.md#all-the-evidence-together) uses the same landmarks, orientation measurements, camera calibration and last-track constraints as before. The [first and second readings](final-roll.md) of the first camera were evaluated separately with a full-frame readout time of 20 ms and with instantaneous exposure of the whole frame. The four combinations use the same recordings. They are sensitivity cases. The second camera contributes four apparent components of wing and nose orientation learned from simulated images. There are no new camera files.

For each trial attitude the projection uses the **fitted** horizontal velocity and 284.4 m/s down. The main comparison retained the assumed 3° scale for the three-dimensional difference between the nose and path directions and the 2° scale for the reported heading. Greater uncertainty in the latter was tested with a 10° scale. The calculation retained the existing robust residual function. Bank was then fixed at 5° increments and the remaining parameters fitted again. The displayed range includes the interpolated values with scores less than two units above the lowest score. These ranges are descriptive and have no assigned confidence level.

**Table 2. Right bank in degrees across both readings and both readout settings.** The last column spans the four individual ranges.

| Construction used with the reported heading | Best fits | Combined extent |
| --- | ---: | ---: |
| Overhead span | 57.8–60.2 | 47.5–80 |
| Span projected to road | 55.6–57.4 | 45–76.5 |
| Leading edge | 54.8–56.5 | 44–77.5 |
| Trailing edge | 56.9–59.0 | 46.5–79 |
| Through winglet tip | 63.6–68.4 | 51–94 |
| Leading edge, 10° scale | 48.3–50.9 | 35–73 |
| Trailing edge, 10° scale | 48.7–51.2 | 35–74 |
| Through winglet tip, 10° scale | 48.7–52.1 | 35.5–80 |
| Heading comparison omitted | 45.7–50.1 | 33–72 |

**The replay retains the 60° right bank.** When the nose, pitch and bank were all held at the replay values the score increased by less than one unit in every main leading- and trailing-edge fit. The effect of changing the assumed weight of the impression was greater than that of changing the choice of main wing edge.

## 3. Interpretation as nose azimuth

The heading was first applied to the nose as a weighted observation. The 2° case returned nose azimuths between 312.6° and 317.4° true. The robust loss function reduced the influence of large residuals. Consequently this fit permitted substantial disagreement with the reported heading. A second test **held nose azimuth at 003.466° true** at contact.

The following comparison removed the 3° nose-to-path condition, avoiding a penalty for a large departure from the direction of travel. The last-track and position constraints remained. Each pair of columns uses identical observations. The scores for fixed and varying attitude include different terms and should be compared within pairs only.

**Table 3. Effect of holding the nose at the reported direction.** Lower scores indicate closer agreement.

| First-camera reading and readout | Fixed, free heading | Fixed, held heading | Varying, free heading | Varying, held heading |
| --- | ---: | ---: | ---: | ---: |
| First, 20 ms | 3.06 | 52.13 | 3.13 | 28.37 |
| First, instantaneous | 6.77 | 57.29 | 6.31 | 34.55 |
| Second, 20 ms | 2.46 | 58.15 | 2.52 | 33.22 |
| Second, instantaneous | 9.48 | 63.87 | 8.58 | 39.95 |

In the varying-attitude comparison, nose azimuth, pitch and bank could change linearly in time. It includes the earlier and later readings from the second camera. Fifteen additional initial rate combinations were used for each of the eight fits. The main departure from a steady pose when the contact heading was held came from a change in nose direction. The three-dimensional angle between the nose directions 0.20 s apart was 17.4–18.8° with the heading held and 0.6–2.7° with it free. These are fitted rotations. None was measured directly.

**The disagreement between the reported heading and the modeled nose azimuth remains unresolved.** These tests cannot establish the interpretation used by investigators. Camera distortion, image processing, errors in landmark placement, rotation outside the sampled frames, changes in the flight path, wing deformation and contact with the actual road surface could affect the results. A surveyed outline of the impression, its relationship to the crater and the investigators' derivation of heading would permit a better comparison. The [earlier 48–80° interval](visual-evidence.md#effect-of-roll-in-a-steep-descent) remains specific to the original assumptions.

## Reproduction

Run from the repository root with the dependencies of the camera studies. All input measurements are stored in the project. The [56 fixed-attitude calculations](../public/data/wing-mark.json) include the velocity components, fitted parameters, residuals and the bank profiles. The [eight rotating cases](../public/data/wing-rates.json) include scores from each start. The [cross-check](../tests/wing-mark.test.js) evaluates the Python results using the JavaScript scene conventions and separately compares the wing positions against the aircraft's rotation matrix and replay velocity.

~~~sh
python scripts/wing_mark.py
python scripts/wing_rates.py
node --test tests/wing-mark.test.js tests/impact.test.js tests/debrisField.test.js
~~~
