# Flight deck view

[Left seat, final eight seconds](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64164.75) · [Right seat, bank report](https://n722bd.danroy.uk/#view=flight&cam=cockpit&deckRight=1&deckView=forward&t=64143) · [Camera plan](camera-plan.md)

## 1. Factual information

A [historical listing for N722BD](https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60) identified two Collins EFD-871 displays and two MFD-871 displays. A [photograph of Learjet 60 serial 267, page 3](https://www.element-aviation.com/wp-content/uploads/2024/07/Learjet-60-267-Export_compressed.pdf#page=3) provided a reference for panel arrangement and windshield proportions. Equipment, trim and display configuration may have differed on the accident flight. The model uses original geometry and graphics.

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) indicates that the flight data recorder had been removed. No cockpit video, continuous attitude record, flight control position history or recorded instrument indications were available for this reconstruction.

## 2. Camera geometry

In the aircraft model, positive axes point to the right, up and aft, respectively. The radome tip is at longitudinal coordinate −8.95 m. The nominal eye locations, in metres, are assumed values selected within the [exterior geometry](../src/jetFuselage.js).

$$
\mathbf r_{\mathrm{L,R}} =
\begin{bmatrix} \mp 0.388 \\ 0.436 \\ -5.600 \end{bmatrix}
\quad\mathrm{m}.
\tag{1}
$$

The horizontal spacing is 0.776 m. Both points are 3.35 m aft of the nose. These coordinates describe the model and do not indicate the accuracy of the seat or eye positions. No attempt was made to determine the actual seat adjustment, posture or direction of gaze of either crewmember.

Let $\mathbf p$ be the aircraft reference position in local scene coordinates (km), and let $\mathbf R$ transform aircraft coordinates to scene coordinates. The eye position $\mathbf p_e$ and the unit direction $\mathbf d_e$ along the optical axis are

$$
\begin{aligned}
\mathbf p_e &= \mathbf p + 10^{-3}\mathbf R\mathbf r_{\mathrm{L,R}},\\
\mathbf d_e &= \mathbf R\mathbf R_h
\begin{bmatrix}0\\0\\-1\end{bmatrix}.
\end{aligned}
\tag{2}
$$

The scale factor converts metres to kilometres. $\mathbf R_h$ accounts for the selected framing and user input. The exterior and flight deck are rendered with the same viewing angles and aspect ratio. The near and far clipping planes differ to preserve detail at both scales. The side frames and windshield seals use the same curved surfaces as the exterior model.

| Framing | Vertical field at aspect ratio 1.8 | Inboard yaw | Downward tilt |
| --- | ---: | ---: | ---: |
| Forward | 47° | 0° | 0° |
| Wide | 74° | 7° | 9° |
| Panel | 81° | 23° | 26° |

The field of view adjusts for aspect ratio and zoom. The framing choices have no effect on aircraft position or orientation. Drag to look around. Use the mouse wheel or pinch to zoom. Double-click or press Home with the scene focused to recenter.

## 3. Orientation and instrument presentation

The default [orientation model](orientation.md) uses the air-relative velocity and the direction of the estimated normal specific force. Where reports are sufficiently frequent, the display uses [local quadratic fits](pose-fit.md) over ±4 s for horizontal velocity and ±8 s for geometric height. It returns to finite differences over 8 s where coverage is sparse, shortening the intervals at the ends of the data. The model assumes negligible angle of attack, sideslip and aerodynamic side force. With insufficient data or a projected specific force of 1 m/s² or less, the model reverts to a level-wing reference. The reference uses ground track and an angle derived from geometric climb rate over 5 s and groundspeed. Selecting either orientation leaves the trajectory unchanged. A change in the calculated bank does not establish a measured roll rate or an inverted attitude.

The display graphics use estimated path angle and bank, ground speed, geometric height, ground track and prior positions. The speed is in knots and the height is relative to the WGS84 ellipsoid in feet. Neither field is an indication of the airspeed or pressure altitude seen by the pilots. Switches, instruments, annunciators and controls are illustrative. The display switch changes the rendering only. No warning sequence, control input, system failure or crew action is inferred.

## 4. Limitations

The [cloud reconstruction](cloud-render.md) uses meteorological analyses. Small-scale structure and visibility through the windshield are uncertain. Local terrain detail depends on survey coverage. The view does not account for precipitation on the glass, window contamination, eye adaptation or the optical properties of the windscreen.

The final archived position was at 17:49:32.75 UTC. The preliminary report gives 17:49:42 UTC for a 325 ft return. The difference is 9.25 s. The final archive point has an unknown navigation integrity radius. A [modelled 0.36 s interval](final-gap.md) extends the pilot view to nose contact. At contact the camera cuts to an external site illustration. The pilot view includes no post-impact reconstruction. See the [timing assessment](time-check.md).

The [optional ATC audio](radio.md) plays an edited public recording in full, with its removed passages restored as silence and one offset to the flight clock. The controller’s last calls continue over the ground view. The reconstruction provides no cockpit sound, warning tones or impact sound.

## 5. Verification

[Geometry tests](../tests/cockpit.test.js) transform the camera position and orientation back to the aircraft frame for both seats, all three framings and a range of flight conditions. [Browser tests](../scripts/visual.mjs) check the pilot controls, clock, event jumps, keyboard operation, bookmarked views and the transition back to the external timeline. These checks establish internal consistency of the visualization. They cannot validate the pilots' actual line of sight.
