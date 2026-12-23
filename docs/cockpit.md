# Flight deck view

[Left seat, final eight seconds](https://learjet60.danroy.uk/#view=flight&cam=cockpit&t=64164.75) · [Parked, in the Aircraft tab](https://learjet60.danroy.uk/#view=aircraft&cam=cockpit) · [Right seat, bank report](https://n722bd.danroy.uk/#view=flight&cam=cockpit&deckRight=1&deckView=forward&t=64143) · [Camera plan](camera-plan.md)

## 1. Factual information

A [historical listing for N722BD](https://www.aircraft.com/aircraft/218513241/n722bd-2004-learjet-60) identified two Collins EFD-871 displays and two MFD-871 displays. [Earlier photographs of the same airframe](https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60), serial 271 when registered as N954WS, show its cockpit. Section 3 lists what each source contributed. Equipment, trim and display configuration may have differed on the accident flight.

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf) indicates that the flight data recorder had been removed. No cockpit video, continuous attitude record, flight control position history or recorded instrument indications were available for this reconstruction.

## 2. Camera geometry

In the aircraft model, positive axes point to the right, up and aft, respectively. The radome tip is at longitudinal coordinate −8.95 m. The nominal eye locations, in metres, are assumed values selected within the [exterior geometry](../src/jetFuselage.js).

$$
\mathbf r_{\mathrm{L,R}} =
\begin{bmatrix} \mp 0.388 \\ 0.440 \\ -5.500 \end{bmatrix}
\quad\mathrm{m}.
\tag{1}
$$

The horizontal spacing is 0.776 m. Both points are 3.45 m aft of the nose. These coordinates describe the model and do not indicate the accuracy of the seat or eye positions. No attempt was made to determine the actual seat adjustment, posture or direction of gaze of either crewmember.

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

In the Aircraft tab the same eye points are used with $\mathbf R=\mathbf I$ and $\mathbf p=\mathbf 0$, and the scene is in metres. The aircraft is level and at rest over a plain surface, in the state normal before taxi.

## 3. Cockpit model

| Source | Used for |
| --- | --- |
| [Serial 271 as N954WS](https://aircraftexchange.com/jet-aircraft-for-sale/details/845/2004-bombardier-learjet-60) | Equipment and its position on the panel, glareshield outline, windshield trim, curtain rail, sidewalls, seat covers and colours |
| [Serial 267, pages 3 and 13](https://www.element-aviation.com/wp-content/uploads/2024/07/Learjet-60-267-Export_compressed.pdf#page=3) | Close detail of the panel, pedestal, compass post, control wheels and breaker panels |
| [Learjet 60 Pilot's Manual, PM-123, Figures 1-10 to 1-13](https://sprinkle.com/aircraft/manuals/learjet-11/learjet-60-929/poh/learjet-60-pilots-manual-101425) | Position and proportions of panel and pedestal units, and the order and names of the circuit breakers |
| [AREMAC photographs of a Learjet 60](https://aremacphotography.com/learjet-60-south-florida/) | Undersides and a third viewing angle |

The drawings supply the layout of the instrument panel and pedestal. Their scales are estimates of 1.037 and 0.829 mm per drawing unit. Matching known points in three photographs to that layout gave the position and lens of each camera. The glareshield, windshield trim and seats were then placed along the lines of sight from those cameras. Depth along a line of sight is weakly constrained, and dimensions that no source shows are estimates. The windows use the [exterior surface](../src/jetFuselage.js), so the interior trim is adjusted to meet it near the side windows.

The [geometry](../src/deckModel.js), [panel artwork](../src/deckArt.js) and [breaker legends](../src/deckBreakers.js) are original. No photograph is included in the application. Placards that cannot be read in the sources use generic wording. The breaker panels follow the manual and may differ from the installation on this serial number.

### Typical states

No record shows the position of any switch or lever, or any engine or system indication. The model shows what is [normal for each phase of flight](../src/deckState.js). None of it is evidence about this aircraft or its crew.

| Item | Basis |
| --- | --- |
| Switches, annunciators, gear, flaps and spoilers | Normal procedures in the Airplane Flight Manual, FM-123. Ice protection is on in cloud at 10 °C or below, and continuous ignition is on in heavy rain |
| Engine readings and electrical loads | Assumed typical figures. Cruise fuel flow is matched to 1,090 lb/h for both engines at FL430 in a published flight report |
| Fuel | 7,700 lb at takeoff, assumed, less the typical flow along the archived profile |
| Cabin altitude | A constant 9.2 psi differential, down to sea level |
| Radio frequencies and transponder code | Placeholders |
| Trim, oxygen and hydraulic pressure | Assumed mid-range values |

Phases change at fixed times chosen from the archived height profile. After the last pressure altitude peak, at 17:48:16.99 UTC, every system keeps its earlier state. The autopilot lights go out there because its state is unknown. No system failure is shown. Selector knobs, circuit breakers and control wheels have one position throughout.

[Interior light](../src/deckLight.js) is computed once from the sky visible through the windows at each point, with a separate shadow for the Sun. It illustrates daylight and is not a measurement of brightness in the cockpit.

## 4. Orientation and instrument presentation

The default [orientation model](orientation.md) uses the air-relative velocity and the direction of the estimated normal specific force. Where reports are sufficiently frequent, the display uses [local quadratic fits](pose-fit.md) over ±4 s for horizontal velocity and ±8 s for geometric height. It returns to finite differences over 8 s where coverage is sparse, shortening the intervals at the ends of the data. The model assumes negligible angle of attack, sideslip and aerodynamic side force. With insufficient data or a projected specific force of 1 m/s² or less, the model reverts to a level-wing reference. The reference uses ground track and an angle derived from geometric climb rate over 5 s and groundspeed. Selecting either orientation leaves the trajectory unchanged. A change in the calculated bank does not establish a measured roll rate or an inverted attitude.

The [flight displays](../src/deckInstruments.js) use these values:

| Indication | Source |
| --- | --- |
| Attitude | Path angle and modelled bank. Angle of attack is not included |
| Altitude | Archived pressure altitude. After it froze, geometric height multiplied by the last ratio of the two |
| Airspeed and Mach number | Track and modelled wind and temperature from 17:44:33 UTC. Before then, groundspeed in a standard atmosphere, limited to Mach 0.77 |
| Heading | Track corrected for modelled wind, with approximate magnetic variation |
| Radio altitude | Geometric height above flat ground, below 2,500 ft near the site |
| Course and distance | Direct from the present position to Freeport (MYGF) |

Three indications react to those values:

- The airspeed readout turns red and flashes when the modelled airspeed is more than 3 kt above the [operating limit](../src/operating.js).
- PULL UP lights and the master warning lights flash when the descent rate exceeds a standard ground proximity limit of 1,482 ft/min plus 2.3 times the radio altitude, below 2,450 ft.
- Red chevrons appear on the attitude display at extreme pitch or bank.

They show how the equipment would be expected to respond to the reconstructed path. No recording shows that any of them occurred. Weather radar returns, traffic and stall warnings are left out. The clock colon also flashes. All flashing stops with the reduced motion setting. The display switch turns off displays and lights and changes the rendering only. No control input, system failure or crew action is inferred.

## 5. Limitations

The [cloud reconstruction](cloud-render.md) uses meteorological analyses. Small-scale structure and visibility through the windshield are uncertain. Local terrain detail depends on survey coverage. The view does not account for precipitation on the glass, window contamination, eye adaptation or the optical properties of the windscreen.

The final archived position was at 17:49:32.75 UTC. The preliminary report gives 17:49:42 UTC for a 325 ft return. The difference is 9.25 s. The final archive point has an unknown navigation integrity radius. A [modelled 0.36 s interval](final-gap.md) extends the pilot view to nose contact. At contact the camera cuts to an external site illustration. The pilot view includes no post-impact reconstruction. See the [timing assessment](time-check.md).

The [optional ATC audio](radio.md) plays an edited public recording in full, with its removed passages restored as silence and one offset to the flight clock. The controller’s last calls continue over the ground view. The reconstruction provides no cockpit sound, warning tones or impact sound.

## 6. Verification

[Geometry tests](../tests/cockpit.test.js) transform the camera position and orientation back to the aircraft frame for both seats, all three framings and a range of flight conditions. They also check that every switch in the state model exists on the panel, that alerts appear only where the reconstructed path meets their conditions, and that systems hold after the peak. [Browser tests](../scripts/visual.mjs) check the pilot controls, phase label, clock, event jumps, keyboard operation, bookmarked views, the parked cockpit in the Aircraft tab and the transition back to the external timeline. These checks establish internal consistency of the visualization. They cannot validate the pilots' actual line of sight.
