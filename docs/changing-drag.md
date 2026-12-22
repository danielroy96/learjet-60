# Can a changing drag force rescue an early release?

**Changing drag alone falls short in the modelled wind.** We tested the suggestion that a fragment initially cuts through the air edge-on, then turns broadside or tumbles. We also considered the reverse change. The question matters because the [base calculation](fragment-method.md) gives each piece one effective mass per drag area for its entire fall.

The [NTSB preliminary report, Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) places the left elevator’s outboard pieces at one approximate location, group 5. That location supplies the strongest check on an early separation. [Explore the drag comparisons](https://learjet60.danroy.uk/#view=analysis&section=drag&utc=1) or [watch the example trajectories](https://learjet60.danroy.uk/#view=fragments&release=1&run=change&showAll=0&speed=1&longFall=1&utc=1).

- For a release at **any instant from 17:48:00 to 17:48:16.99 UTC**, even allowing drag to change arbitrarily leaves the outboard group **more than 2 km** from its marker in this calculation. This covers the local geometric high at 17:48:14.95 and the end of the pressure-altitude peak.
- Extending that interval through **17:48:29**, the Mayday time on the replay clock, still excludes the entire **1.5 km** neighbourhood of the outboard marker.
- Across the **continuous interval 17:44:32.75–17:48:39 UTC**, the same calculation excludes a landing within **500 m** for the outboard group. That interval runs from the start of the final five-minute view through the reported overspeed time on the replay clock. It includes the local geometric high, the end of the pressure-altitude peak and the Mayday.
- These are **conditional exclusions**. A release can still fit if the assumptions change. A [sustained glide](glide.md) is one such example. We cannot determine when damage first affected a hinge or control, whether the two groups left together or what initiated the descent.

## Conditions for the calculation

The piece inherits the reconstructed position and velocity of the jet. Gravity and [drag directly opposite motion through the air](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/what-is-drag/) are the only forces. Drag can vary as often and as much as desired. There is no velocity kick at separation, lift, side force, steering or later impulse.

We use the [same HRRR wind field, flight clock and local ground plane](fragment-method.md#forward-calculation) as in the replay. A trajectory must remain inside that wind grid and cross the plane by 19:00 UTC, the end of the weather data. At the high, this allows almost 72 minutes of flight. The calculation compares **first ground contact** with the approximate mapped recovery location. It cannot account for subsequent drift in water, bounce, transport or map errors.

These assumptions are restrictive. In particular, the 3 km hourly weather fields cannot resolve gusts in a thunderstorm. The vertical velocity in the interpolated hourly analysis is extremely small. A [second calculation with the 17 UTC forecast](forecast.md#allowing-time-varying-drag) admits much stronger upward motion and also excludes the two-kilometre circle during the high. A real gust, a force at an angle to the airflow, a period of partial attachment or a different release velocity could change the result. Even a tumbling plate can generate lateral forces. The recovered pieces’ mass, orientation and motion remain unknown.

## Why the direction matters

At the high, the jet was about 9.30 km west and 8.38 km north of the reported impact site. Its horizontal velocity was about 226 m/s east and 37 m/s south. The [registered outboard marker](recovery-map.md) lies 1.30 km east and 1.59 km north of the site. A piece would need to travel **10.60 km east and 6.78 km south**. Drag can change how long the piece keeps moving with the jet, and how long the wind carries it. It cannot independently point either contribution at the target.

The written report says roughly 1.3 statute miles north-northeast. If read literally as 1.3 × 1,609.344 m at 22.5° true, this gives 801 m east and 1,933 m north, about 604 m from the registered dot. The 2 km exclusion at the high covers both descriptions. That difference illustrates why model misses of a few tens of metres should be interpreted cautiously.

The check asks whether the most favourable possible combination of initial speed and wind could provide enough displacement. It deliberately gives the fragment more freedom than the actual forward solver. A failed test rules out that region **under the stated assumptions**. Passing the test would establish only that the check is inconclusive.

### A quick check for the first ten minutes

Measure speed along **188° true**, eight degrees west of south. At the high the aircraft was moving mostly east. The component along this line was only **5.19 m/s**. The fastest wind along that line anywhere in the whole model grid was **7.41 m/s**. Gravity has no horizontal component. Drag pulls the fragment’s velocity towards the local wind, so it can never exceed that maximum along the line.

The outboard marker requires **5,243 m** in that direction. Even 600 seconds at the most favourable wind speed gives only **4,446 m**, a shortfall of about **797 m**. This simple calculation excludes arrival within 500 m during the first ten minutes. It makes no assumption about vertical wind beyond remaining inside the grid. The more general check below also addresses much longer falls.

### 1. Put a ceiling on inherited motion

Use seconds since separation and SI units. Write velocity as **v**, local wind as **w**, and the drag acceleration as −k(**v** − **w**). For the usual [quadratic drag law](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/), k = ρ |**v** − **w**| / (2β). The argument needs only nonnegative, integrable k. It places no upper or lower limit on β.

Let a(t) = exp(−∫₀ᵗ k(s) ds). It lies between zero and one and never increases. Solving the velocity equation by an integrating factor gives the following expression in any horizontal direction.

```text
v(t) = a(t) v(0) + ∫₀ᵗ [a(t)/a(s)] k(s) w(s) ds
```

The wind weights are nonnegative and sum to 1 − a(t). The up component has an additional gravity term −g ∫₀ᵗ a(t)/a(s) ds, which is at most −g t a(t). The largest upward wind anywhere on the grid is 0.005379 m/s. Round up to W = 0.006 m/s. With vertical launch speed u and g = 9.80665 m/s²,

```text
v_up(t) ≤ W + (u − W) a(t) − g t a(t).
```

Let τ be the landing time after release, T its allowed maximum and H the initial height above the site. Define A as the integral of a(t) from 0 to τ. Since 0 ≤ a ≤ 1, the smallest possible integral of t a(t) over the same interval for given A occurs when all that weight is concentrated from 0 to A. This gives ∫ t a(t) dt ≥ A²/2. Equivalently, integrate (t − A) times the difference between a(t) and the indicator of [0,A]. That product is nonnegative everywhere.

Integrating up velocity to the first ground crossing now gives

```text
0 ≤ H + W T + (u − W) A − g A²/2
A ≤ B = [u − W + √((u − W)² + 2g(H + W T))] / g.
```

At the high, H ≈ 11,399.825 m, u ≈ 0.1834 m/s and T ≈ 4,305.05 s. Rounding the upper bound outwards gives **B = 48.291 s**. This is the maximum integrated contribution of inherited speed. A piece carried by the wind could be aloft much longer.

The same inequality bounds the height at any earlier time by H + W T + max(0, u − W)²/(2g). For all intervals considered, that bound is below 11,500 m. No higher wind levels are required.

### 2. Bound the region the piece could have visited

Assume provisionally that the fragment reaches within R metres of its marker **q**. Let **p** be the launch point and **x** any position on the path, all in horizontal metres. Split the displacement into **b** before that point and **c** after it. For any compass direction **d** and any two-component vector **λ**, the following identity holds.

```text
d · x = (d − λ) · p + λ · landing + (d − λ) · b − λ · c
```

The landing term is at most **λ** · **q** + R |**λ**|. For any velocity **s**, define its contribution as the larger of (**d** − **λ**) · **s** and −**λ** · **s**. This permits the whole contribution to be assigned to whichever segment helps most. Let U be the maximum of this function over the possible launch velocities. Let M be its maximum over wind velocities and zero.

From step 1, both segments together have initial-speed weight A and wind weight τ − A. Consequently,

```text
d · x ≤ max[(d − λ) · p] + λ · q + R |λ| + T M + B max(0, U − M).
```

We apply the inequality east, west, north and south, starting with the entire wind grid. Each result tightens a box containing **every** point of any qualifying path. Rounding outwards to full grid cells retains all the wind samples needed for interpolation. Repeat with just the winds available in that box. The weather interpolation is a convex combination of surrounding grid values in space and time, so it suffices to maximise over their vertices.

A linear programme chooses useful **λ** values. **Any** choice is valid. The verifier recalculates every inequality over all relevant wind vertices using the rounded multipliers, independently of the optimiser and the convex hull used to speed up the search. It adds a metre of slack before outward rounding. Each box is in kilometres relative to the impact site.

| Test at the high with R = 2 km | West to east | South to north |
|---|---:|---:|
| Entire grid | −90 to +39 | −48 to +57 |
| First restriction | −39 to +30 | −18 to +30 |
| Second | −30 to +21 | −6 to +18 |
| Third | −24 to +15 | −3 to +15 |
| Fourth | −18 to +9 | 0 to +12 |

### 3. Test whether the marker is reachable

Project the launch position, initial velocity, winds and target onto **162° true**, measured clockwise from north. This is one useful direction among the 360 whole degrees checked. Let V be the upper bound on initial speed along that direction and F the maximum projected wind or zero, whichever is larger. The maximum landing projection is the launch projection plus T F + B max(0, V − F).

| Quantity | Upper bound or position |
|---|---:|
| Initial position projected from the impact site | −10,842.0 m |
| Launch velocity in that direction | +104.9742 m/s |
| Most favourable wind in the final box | +0.4546 m/s |
| Maximum landing projection | −3,837.8 m |
| Marker projection | −1,114.3 m |

The gap of about 2,724 m exceeds the assumed 2,000 m radius. This contradicts the assumption that the piece arrived within that radius. The conclusion is a miss **over 2 km**. The larger gap used in the argument depends on the initial radius and cannot be quoted as an unconditional miss distance.

### 4. Cover times between recorded positions

For the 500 m test the script divides the replay from 17:44:32.75 through 17:48:39 into eight contiguous intervals, subdividing only when the enclosing estimates are too loose. It encloses all interpolated launch states in each interval. Latitude, longitude, height, speed and track use the same linear interpolation as the forward calculation. A five-second height derivative also changes slope at altitude observation times shifted by ±2.5 seconds. The calculation checks those knots, all interior observations and both interval ends. It bounds sine and cosine over the track range, including any internal extrema, and combines both extremes with the speed range. It rounds outwards by 1 cm on position, 0.0001 m/s on velocity and 0.001 s on B for arithmetic safety. These allowances say nothing about measurement accuracy.

The weather search in each interval starts at or before its earliest release. The most favourable bound still falls short of the outboard marker by more than 500 m in every interval. That excludes **drag alone** as a way to fit both groups during this part of the replay. It leaves earlier damage, different forces, other weather and later separation open.


## How easily do those exclusions change?

Each sensitivity test below starts **at the geometric high** and uses a 500 m radius. Each changes the specified assumptions independently. The largest tested values that still yield an exclusion are useful checks on the calculation. They are neither predicted flight durations nor physical limits. A test that becomes inconclusive cannot demonstrate that an early separation fits.

### Larger upward winds

The [NOAA description of HRRR vertical motion, p. 50](https://vlab.noaa.gov/documents/26605319/30015678/noaa_32904_DS1_HRRR_PType.pdf/3fd1de24-e60e-3dd2-9373-d52e7acab1de?t=1686160225728#page=50) explains the conversion between pressure velocity and upward speed. The tiny value in the extracted hourly field is not a measurement of the air moving past the jet. We allowed any updraft up to W at every instant, with W set to 0.006, 0.5, 2, 5, 10 or 20 m/s. The box search admits all wind heights the piece might then reach, up to the 14 km top of the grid. A path leaving this volume lies outside the test.

For a separate comparison, we adjusted the model’s horizontal wind by the mean difference at each height in the [five TDJT radar profiles](wind-check.md). We used the [stored comparison](../public/data/wind-check.json) at three decimal places. This adjustment estimates a regional discrepancy and is held constant across the grid and over time.

| Maximum time aloft after release | Largest tested W still excluding the 500 m circle, HRRR | Same check with radar adjustment |
|---|---:|---:|
| 15 min | 20 m/s | 20 m/s |
| 20 min | 20 m/s | 10 m/s |
| 30 min | 10 m/s | 5 m/s |
| 60 min | 0.5 m/s | 0.006 m/s |
| Until 19:00 UTC, about 72 min | 0.006 m/s | 0.006 m/s |

A longer time limit gives wind more opportunity to influence the landing. The bound is deliberately generous. It credits the most helpful projected wind for the entire available time, even if that wind occurs only once at a single height.

### Horizontal wind changes

We also held W at 2 m/s and allowed **each horizontal wind component** of the original HRRR field to vary independently in either direction at every instant. For a component limit C and an arbitrary test vector **h**, the largest extra wind projection is C (|hₓ| + |hᵧ|). This term is included in every restriction of the box and in the final landing check.

The component limits tested were 0, 0.5, 1, 2, 5 and 10 m/s. With a maximum flight time of 20 minutes, up to ±2 m/s on each axis still excludes the 500 m neighbourhood. At ±5 m/s the check becomes inconclusive. The results at 5, 10, 15 and 30 minutes retain the exclusion up to the tested limits of ±10, ±5, ±2 and ±1 m/s respectively. The actual wind error is unknown.

### An initial push

In the original wind we allowed **each of the three initial velocity components** to differ by up to 30 m/s in either direction. This includes every possible direction of a 30 m/s velocity change and even some larger changes. The ceiling on inherited motion increases from 48.291 s to 51.448 s. The 500 m exclusion still holds for a flight lasting until 19 UTC. This does not cover the much larger changes used in the [extreme separation-speed test](separation-speed.md).


## What happens in specific trajectories?

The bound addresses even continuous changes in drag. The following forward integrations ask a different question. If the fragment settles into a new orientation once in flight, how much would the **best sampled common release** change? A separate calculation tests how speed alone can change drag.

### How we scored the numerical tests

- Release one representative piece for each of sites 1 and 5 at the same instant. The latter marker groups two outboard pieces together. There is no evidence requiring a common separation.
- Start at **153 sampled times**. Include the local geometric high at 17:48:14.95, the end of the pressure-altitude peak at 17:48:16.99, each whole second from 17:48:15 through 17:49:32, quarter seconds from 17:48:56 through 17:49:19.75 and the final archived fix at 17:49:32.75. The finer sampling covers the period of the original close fit.
- Here β is mass / (drag coefficient × reference area), in kg/m². At a given airspeed and density, doubling β halves the drag acceleration. A **lower drag** switch increases β. A **higher drag** switch decreases β.
- Each switch uses one of 24 elapsed times, from 0.05 s to 1,600 s, listed in the [data](../public/data/changing-drag.json). Exclude changes at or after first ground contact. Copy the exact time, position and velocity into the next phase, without an impulse. Drag changes instantly. A physical transition would take time and might also generate lift.
- At each release time, choose the closest landing to each marker independently. Then minimise the **larger** of those two misses. The forward integrator receives no target coordinates. A 500 m radius around each marker is an exploratory comparison inherited from the [base study](fragment-method.md). It is not a measured error distribution.
- Each reported range covers successive **tested times** satisfying the 500 m comparison, including its first and last sample. Only the analytical exclusions above address all intermediate launch times.

### One switch with independent drag values

The broad comparison uses the original 77 logarithmically spaced values of β from 1 through 300, plus 48 values above 300 through 10,000. Apply the stated upper limit to **both** phases. The highest limit deliberately probes near-ballistic behaviour. The smaller 100 limit selects the 62 values at or below 100, with 97.32 the highest actually tested. In this comparison, each allowed change mode includes the option of keeping β constant. Each piece can use different β values and a different switch time.

Across **37,604,517 landings** the outboard group at the high gains no appreciable improvement from a switch. The middle group can get closer with extreme β. Here are results for an unchanged β and for one optional change in either direction.

| Upper limit β | Change | Miss at high, groups 1 / 5 | Best sampled release, UTC | Larger miss | Samples within 500 m of both sites, UTC |
|---|---|---:|---:|---:|---:|
| 100 | None | 7,126 / 12,590 m | 17:49:12.75 | 773 m | None |
| 100 | Either | 7,126 / 12,590 m | 17:49:15.00 | 631 m | None |
| 300 | None | 5,267 / 10,777 m | 17:49:09.50 | 142 m | 17:49:07.75–11.25 |
| 300 | Either | 5,267 / 10,777 m | 17:49:10.25 | 22 m | 17:49:07.50–18.50 |
| 10,000 | None | 1,931 / 5,238 m | 17:49:09.25 | 101 m | 17:49:06.00–11.25 |
| 10,000 | Either | 1,616 / 5,238 m | 17:49:07.00 | 2 m | 17:48:55.00–17:49:18.75 |

For β up to 300, allowing drag to **decrease** extends the last qualifying sample to 17:49:18.50. Allowing drag to **increase** moves the first qualifying sample to 17:49:07.50. At the best shared release, the middle piece changes β from 3.58 to 7.04 after 480 s. The outboard piece stays at 300 throughout.

With the extreme upper limit of 10,000, an increase in drag can also fit both groups at 17:48:55.00, about 40 seconds after the high. At that first qualifying sample the closest outboard trajectory changes β from about 9,296 to 1 after 30 s. This would require an enormous change in effective drag area. Fitting extra free parameters to two map markers can lead to tiny residuals. The figures cannot support metre-level claims about the real landing locations.

### Changes consistent with two idealised plate orientations

For a more constrained example, use a broadside plate and a randomly tumbling plate of the **same mass and face area**. The [construction and drag notes](control-surfaces.md#an-independent-check-on-drag) explain the [NASA broadside coefficient](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/) and [FAA tumbling plate approximations, §§6.4.3–4](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104).

For face area S, the broadside drag area is 1.28 S. The tumbling approximation for an extremely thin plate uses a reference area 4 S / π² and low-speed coefficients of 0.75 for width/length above 0.2 or 0.95 for width/length of 0.05. This gives two fixed ratios of tumbling to broadside β.

| Plate assumption | Ratio |
|---|---:|
| Wider plate | 4.211 |
| Slender plate | 3.324 |

Use the original tumbling β grid up to 300, retaining values large enough to give broadside β ≥ 1, and include the exact lower boundary. This gives 58 linked pairs for the wider shape and 61 for the slender shape. Require one change per piece. We compare **both becoming broadside**, **both starting to tumble** and **either direction independently**, keeping one ratio across both pieces. The low-speed estimates here only set the scale of a possible change. The separate comparison below examines speed dependence.

The replay uses the smallest larger miss among tests where the two groups change drag in the **same direction**, with the same ratio. The absolute values of β and the elapsed times of the two changes remain independently fitted.

| Plate assumption | Change | Best sampled release, UTC | Larger miss | Samples within 500 m of both sites, UTC |
|---|---|---:|---:|---:|
| Wider | Broadside to tumbling | 17:49:11.00 | 74 m | 17:49:07.75–14.25 |
| Wider | Tumbling to broadside | 17:49:09.50 | 169 m | 17:49:07.75–11.25 |
| Slender | Broadside to tumbling | 17:49:10.00 | 78 m | 17:49:07.75–13.75 |
| Slender | Tumbling to broadside | 17:49:09.50 | 150 m | 17:49:07.75–11.25 |

Letting the two pieces change in opposite directions as an additional option gave the same best scores and ranges as broadside to tumbling. These results use **666,052** landings. The calculations from the high remain over 10 km from site 5 in all six cases.

#### A replay example

The selected pair leaves the jet **56.05 s after the local geometric high**, with about 5,816 m of height remaining above the site. These are fitted model states. Jump to the [outboard change](https://learjet60.danroy.uk/#view=fragments&piece=5&t=64151.2&run=change&showAll=0&speed=0.25&longFall=1&utc=1) or the [middle section change](https://learjet60.danroy.uk/#view=fragments&piece=1&t=64631&run=change&showAll=0&speed=1&longFall=1&utc=1).

| Group | β broadside → tumbling, kg/m² | Change after release | Height at change | First contact, UTC | Miss |
|---|---:|---:|---:|---:|---:|
| 1 · Middle | 2.43 → 10.24 | 480 s | 2,105 m | 17:59:44.8 | 74 m |
| 5 · Outboard | 71.24 → 300 | 0.20 s | 5,779 m | 17:50:20.1 | 74 m |

The small misses come at a cost. This pair holds the middle section broadside for **eight minutes** and changes the outboard piece within **one fifth of a second**. The outboard β is at the upper search limit. Under the broadside convention these β values correspond to about **3.1 versus 91 kg per m² of face area**. We do not know if either description applies to these particular pieces. The [original map symbols](recovery-map.md) and recovery uncertainty limit what we can infer from such small residuals.

#### Does the result depend on an eight-minute wait?

Restrict the same integrations to a common delay, or require each piece to change within 15 s but permit different delays. These are additional sensitivity choices. The timing thresholds are independent of the accident chronology.

| Plate and change | Common delay at best fit | Larger miss | Larger miss if both change within 15 s |
|---|---:|---:|---:|
| Wider, broadside to tumbling | 0.05 s | 165 m | 155 m |
| Wider, tumbling to broadside | 60 s | 250 m | 638 m |
| Slender, broadside to tumbling | 0.05 s | 158 m | 158 m |
| Slender, tumbling to broadside | 60 s | 229 m | 526 m |

With both sections going from broadside to tumbling, requiring the changes to happen together restores the original 17:49:09.50 optimum for both plate assumptions. The 0.05 s delay is the shortest tested, so these fits approach the constant-tumbling case. Restricting both changes to the first 15 s also yields close fits for that direction. The opposite direction under the same 15 s restriction leaves at least one group outside 500 m at every sampled time. The eight-minute wait therefore improves the fitted residuals in the illustrated case, while other short waits can still meet the exploratory 500 m criterion.

#### How abruptly could the pieces slow down?

At the selected release the model gives an air-relative speed of 301.3 m/s and density of 0.665 kg/m³. The [dynamic pressure](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) ½ρV² is about **30.2 kPa**. Dividing this by β gives the drag acceleration. This assumes immediate exposure of a broad face to the full airflow. For the very light middle plate, that implies an extremely brief initial acceleration of **about 1,265 g**. The quantities here apply only to the assumed **free fragments**. They tell us nothing about aircraft or occupant loads.

The size of the initial spike depends strongly on that exposure assumption. To test it, increase the fraction of computed drag linearly from zero to one over a specified duration. Keep the release, both drag-area changes and all other parameters fixed. No measurements of the initial wake, rotation or shielding by the airframe are available here.

| Time to full exposure | Peak drag acceleration in first 8 s, groups 1 / 5 | Landing miss, groups 1 / 5 |
|---|---:|---:|
| Immediate | 1,265 / 43 g | 74 / 74 m |
| 0.05 s | 406 / 40 g | 71 / 80 m |
| 0.20 s | 203 / 34 g | 65 / 109 m |
| 0.5 s | 129 / 16 g | 57 / 155 m |
| 1 s | 91 / 8 g | 49 / 204 m |
| 2 s | 65 / 6 g | 39 / 288 m |

The calculated accelerations change markedly. All six cases still land within the exploratory 500 m radius without refitting. These are hypothetical drag histories. This calculation cannot determine whether either piece could remain intact, maintain a broadside orientation or experience such loads.

An adaptive eighth-order integration resolves the first eight seconds and restarts at each change in drag or its slope. Peak checks use 0.1 ms sampling through the first two seconds and 5 ms thereafter through eight seconds, including both sides of each transition. The original solver continues the fall. Refining both stages moved endpoints by at most 0.011 m.

### Smooth changes with airspeed

A separate run uses no abrupt change. For each of the original 77 low-speed β values from 1 through 300 and the same release times, compare constant drag coefficient with the two patterns of Mach dependence in [FAA *Flight Safety Analysis Handbook*, Tables 6-3 and 6-4](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=105).

Compute Mach number using speed relative to the local wind divided by the [speed of sound](https://www.grc.nasa.gov/www/BGH/sound.html), approximated as √(1.4 × 287.05 × temperature in kelvin). Use piecewise linear interpolation of the tabulated coefficients, holding the Mach 0.3 coefficient below that speed as a modelling choice. Scale the drag acceleration by the current coefficient divided by the Mach 0.3 coefficient. The highest calculated fragment Mach at any integration stage was 0.972. Use a second RK4 implementation with wind, temperature, density and drag recomputed at every stage, including the constant-coefficient control.

| Drag coefficient | Larger miss at the high | Smallest larger miss | Largest endpoint shift from the matched control |
|---|---:|---:|---:|
| Constant | 10,777 m | 142 m | 0 m |
| Wider tumbling plate | 10,796 m | 154 m | 27 m |
| Slender tumbling plate | 10,797 m | 155 m | 28 m |

Across **35,343 trajectories** all three calculations favour **17:49:09.50**. All put both groups within 500 m at the same tested times from 17:49:07.75 through 17:49:11.25. The last column compares each landing with the control at the same release time and the same low-speed β. It describes only the effect of using these **generic** drag curves. No measured Mach curve is available for a recovered elevator fragment.

### What this can tell us about the sequence

A large contrast between the early and late drag-only tests survives changes in drag area and these coefficient laws. The outboard location is difficult to explain with free fall from the high under the stated weather and force assumptions. A later start of such free flight is consistent with the aircraft having already descended substantially. That finding concerns when fragments became **free**. It cannot tell us whether earlier damage or loss of control authority caused the descent, or whether the descent caused the damage.

The switch times describe changes in assumed drag **after** release. They are not additional separations. A momentarily broadside piece could turn again, and even a tumbling fragment could produce directed motion. A fragment with a [sustained glide](glide.md) can reach the outboard marker from an early release in a different model. None of these fits gives a probability for a particular cause.

### Verification and reproduction

Halving the integration step for the selected solutions moved landings by at most 0.32 m in 1,254 checks of the broad sweep and 0.22 m in 2,291 checks of the plate restrictions. The replay pair uses another halving of the step. Neither replay endpoint moved by more than 0.02 m on that last change. In the Mach comparison, halving the step on the selected trajectories moved landings by at most 0.13 m. These figures address numerical convergence only. The physical uncertainty is far greater.

The [changing drag results](../public/data/changing-drag.json) include the following.

- `bound` contains the launch intervals, projection multipliers and extremal wind vectors for each step of the principal analytical exclusions. The `stress` and `horizontal` entries report separate sensitivity tests.
- `switch` contains sampled release times in UTC seconds from midnight, candidate elapsed delays, the broad `cases`, the constrained `plates` and the additional `timing` tests. The `trialSpec` identifies the replay choice. Each `trial` path contains elapsed seconds, east, north and height in metres relative to the site. The matching `relative` vectors point along velocity relative to the local air in east, north and up coordinates. Subtract interpolated wind from the full precision state, normalise and round to five decimals. They provide a reference for the illustrative broadside orientation. The two β fields bracket one change at `switchDelay` seconds after release.
- `mach` contains the three speed-dependence checks in the same release order. The `worst` arrays throughout give the larger of the two minimum horizontal misses in metres at each sampled release.
- `pressureRamp` contains the fixed-pair exposure tests. Each duration multiplies the drag acceleration by the lesser of elapsed time divided by duration and one. Zero duration applies full drag immediately.

Use the environment in the [base calculation](fragment-method.md#numerical-checks-and-reproduction) and the published [radar comparison](wind-check.md). After running `scripts/hrdata.py` and `scripts/local_air.py`, run from the repository root with the same `LJ_CACHE` setting.

```sh
python scripts/changing_drag.py
python scripts/changing_drag_bound.py --verify
node --test tests/changingDrag.test.js
```

The [driver](../scripts/changing_drag.py) builds temporary copies of the [base solver](../scripts/drift.cpp) and [Mach-dependent solver](../scripts/changing_drag_mach.cpp). The initial sweep takes time. Subsequent runs reuse matching cached selections. The [bound checker](../scripts/changing_drag_bound.py) can verify the principal published inequalities directly against the original wind grids without the forward simulations. The [JavaScript tests](../tests/changingDrag.test.js) also recompute the inequalities from the public wind envelopes and flight positions. The flight-derived data are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
