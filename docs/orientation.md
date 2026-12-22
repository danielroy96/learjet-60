# How the aircraft is oriented

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) gives one crew report of a 60° bank at 17:49:03 UTC. The [public track](../public/data/a9ab17.json) contains no usable body pitch, roll or heading series. A ground track can curve without uniquely identifying where the nose or wings pointed. The FDR had been removed and the recovered CVR was under evaluation.

## Two ways to view the same flight path

Flight replay initially points the nose along the ground track, pitches it by the geometric trajectory angle and keeps the wings level as a visual reference. This is a convention for reading the path. Select the attitude control or use Map layers to try a conditional model of the roll. The Fragments and [Cockpit](cockpit.md) views initially use the conditional model. Top down always projects the ground track. The aircraft uses its actual length and span at every map zoom, with an additional, explicitly magnified detail window.

The second pose estimates the direction of force perpendicular to motion through the air. It assumes negligible sideslip and angle of attack, little aerodynamic side force, and a positive normal force aligned with the aircraft's top. Control problems, large angles, unusual manoeuvres, strong local winds, thrust and damaged surfaces can violate those assumptions. Opposite wing orientations can sometimes produce the same acceleration with opposite signs of normal force. An angle exceeding 90° cannot establish inversion.

## Calculation

1. Resolve ADS-B groundspeed and true track into east and north velocity. Estimate vertical velocity using an eight-second centred difference of geometric height. Shorten the interval at the ends.
2. Subtract local hourly HRRR wind interpolated to the estimated position and time, including vertical wind. The model nose follows this velocity. We use the [same air grid](fragment-method.md) as the debris study.
3. Difference the **ground** velocity at times four seconds either side of the selected instant. Divide by actual elapsed time and add 9.80665 m/s² to the vertical component to remove gravity. This is an estimate of net non-gravitational force per unit mass in a local inertial approximation. Two stages of differencing mean the vertical estimate can use observations up to eight seconds before and after the displayed time.
4. Define horizontal unit vector H along velocity through the air and γ as the slope of that velocity. R = (H north, −H east, 0) points right. U = (−H east sin γ, −H north sin γ, cos γ) points upward perpendicular to that motion. Project the specific force F onto those axes. The model roll is atan2(F · R, F · U), positive right. The model falls back to the flight path outside weather coverage or if the projected magnitude is below 1 m/s².

These are [force components](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-in-a-climb/) and a [turning force](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/banking-turns/) expressed relative to the trajectory. The calculation imposes no constant-height constraint. In the special case of a coordinated level turn in calm air the calculation approaches atan(V times turn rate divided by g).

## Sensitivity and limits

At the bank call, three-, five-, eight- and twelve-second windows give approximately 104°, 88°, 83° and 80° respectively. All point right. None confirms the reported magnitude. The difference could include timing, quantised GNSS altitude, unknown cockpit indications or failure of the assumed force alignment. We leave the [clocks unshifted](time-check.md). The final samples are particularly uncertain given NIC 0 and shortened derivative windows.

[Unit tests](../tests/pose.test.js) exercise straight descents in crosswind and left and right constant-speed turns. These test the mathematics. They cannot reconstruct a flight recorder. Changing the displayed pose changes the illustration of the attachment point. The recorded path, fitted release times, modelled fall and landing errors are unchanged.

## First moments of a separation

For identified parts the 3D model starts the piece at the corresponding surface, under the same rotation and at the same size as the attached geometry. The offline solver tracks a point released at the jet reference position. We smoothly remove the visual attachment offset over at most ten seconds with zero added velocity at both ends. The display interpolates path samples every 5 ms for the first 0.1 s, then 25 ms to 0.5 s and 50 ms to 2 s. The additional samples describe the numerical solution. They add no new observations. Rotation of a broken piece is illustrative. The true separation impulse, angular velocity, mass, projected area and rotation are unknown.
