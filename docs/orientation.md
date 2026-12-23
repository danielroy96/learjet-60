# How the aircraft is oriented

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) gives one crew report of a 60° bank at 17:49:03 UTC. The [public track](../public/data/a9ab17.json) contains no usable body pitch, roll or heading series. A ground track can curve without uniquely identifying where the nose or wings pointed. The FDR had been removed and the recovered CVR was under evaluation.

## Two ways to view the same flight path

The 3D flight, roadside, weather, fragments and [cockpit](cockpit.md) views initially use **Modelled bank** where the estimate is available. It incorporates the observed curvature of the trajectory. Select **Flight path** in the attitude control or turn off **Modelled bank** in Map layers to align the nose with the ground track and geometric path angle and use zero roll as a reference. [Compare the two projections at contact](visual-evidence.md#two-directions-at-the-site). Top down always projects the ground track. The aircraft uses its actual length and span at every map zoom, with an additional, explicitly magnified detail window.

The default pose estimates the direction of force perpendicular to motion through the air. It assumes negligible sideslip and angle of attack, little aerodynamic side force, and a positive normal force aligned with the aircraft's top. Control problems, large angles, unusual manoeuvres, strong local winds, thrust and damaged surfaces can violate those assumptions. Opposite wing orientations can sometimes produce the same acceleration with opposite signs of normal force. An angle exceeding 90° cannot establish inversion.

The [bank report comparison](bank-check.md) quantifies the lateral component required for other assumed angles. It also checks the velocity reports directly under a sustained 60° force tilt assumption.

## Calculation

1. Resolve ADS-B groundspeed and true track into east and north velocity. For the reference calculation, estimate vertical velocity using an eight-second centred difference of geometric height. Shorten the interval at the ends. Estimate acceleration by differencing **ground** velocity at times four seconds either side of the selected instant and dividing by actual elapsed time.
2. Where the reports are sufficiently frequent, the display uses [local quadratic fits](pose-fit.md) to estimate velocity and acceleration. The fits give greater weight to closer observations. They use up to four seconds on either side for horizontal velocity and eight seconds on either side for geometric height. The estimates blend with the reference calculation as the density or duration of available observations decreases.
3. Subtract local hourly HRRR wind from the ground velocity vector, including vertical wind. The model nose follows this estimated air-relative velocity. We use the [same air grid](fragment-method.md) as the debris study. Add 9.80665 m/s² to the vertical component of **ground** acceleration to remove gravity. This estimates net non-gravitational force per unit mass in a local inertial approximation.
4. Define horizontal unit vector H along velocity through the air and γ as the slope of that velocity. R = (H north, −H east, 0) points right. U = (−H east sin γ, −H north sin γ, cos γ) points upward perpendicular to that motion. Project the specific force F onto those axes. The model roll is atan2(F · R, F · U), positive right. The model falls back to the flight path outside weather coverage or if the projected magnitude is 1 m/s² or less.

These are [force components](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/forces-in-a-climb/) and a [turning force](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/banking-turns/) expressed relative to the trajectory. The calculation imposes no constant-height constraint. In the special case of a coordinated level turn in calm air the calculation approaches atan(V times turn rate divided by g).

## Sensitivity and limits

At the bank call, the displayed fit gives about 82° right. Finite differences with three-, five-, eight- and twelve-second windows give approximately 104°, 88°, 83° and 80° respectively. All point right. None confirms the reported magnitude. The difference could include timing, quantised GNSS altitude, unknown cockpit indications or failure of the assumed force alignment. We leave the [clocks unshifted](time-check.md). The final samples are particularly uncertain given NIC 0 and shortened derivative windows.

[Unit tests](../tests/pose.test.js) exercise straight descents in crosswind and left and right constant-speed turns. These test the mathematics. They cannot reconstruct a flight recorder. Changing the displayed pose changes the illustration of the attachment point. The recorded path, fitted release times, modelled fall and landing errors are unchanged.

## First moments of a separation

For identified parts the 3D model starts the piece at the corresponding surface, under the same rotation and at the same size as the attached geometry. The offline solver tracks a point released at the jet reference position. We smoothly remove the visual attachment offset over at most ten seconds with zero added velocity at both ends. The display interpolates path samples every 5 ms for the first 0.1 s, then 25 ms to 0.5 s and 50 ms to 2 s. The additional samples describe the numerical solution. They add no new observations. Rotation of a broken piece is illustrative. The true separation impulse, angular velocity, mass, projected area and rotation are unknown.
