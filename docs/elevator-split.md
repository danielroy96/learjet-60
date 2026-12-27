# Could one elevator section have separated early and broken up later?

N722BD · Greenacres, Florida · 1 November 2026 · Independent trajectory study

**December 27 follow-up.** The assembly in this example is lighter per unit area than all of the later construction estimates with the balance weight retained. [Compare the same masses under prescribed glide and free rotation](assembly.md).

[Inspect the assumed split in the height view](https://learjet60.danroy.uk/#view=analysis&section=split&splitCase=staged&splitAt=64372.45&splitView=height&utc=1) or [the modeled arrival of group 5](https://n722bd.danroy.uk/#view=analysis&section=split&splitAt=64475.496&splitView=5&utc=1). The share control retains the clock, selected model and projection.

**The recovery locations alone do not establish when the left elevator fractured.** In one fitted simulation, an assembly released at the local geometric high remained airborne as a single piece for 277.5 s. After it split, the two groups reached the ground 338 m and 327 m from the mapped recoveries. A direct release during the dive reproduced the same sites within 142 m and 138 m, with the same drag parameters for the two groups and no period of sustained lift.

The later case requires fewer assumptions about the flight of a detached assembly. The earlier case requires a long, directionally stable glide and a second fracture for which there is no identified trigger. Neither calculation establishes whether damage or a loss of elevator effectiveness preceded the descent. The aircraft flight path is an input in both cases.

[Compare the paths on a common clock](https://learjet60.danroy.uk/#view=analysis&section=split) · [NTSB investigation ERA27MA026](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx)

## Evidence and question

The [NTSB preliminary report, pages 4–6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) identifies a middle section of the left elevator at site 1 and two outboard pieces at site 5. The [map registration](recovery-map.md) places the markers about 5.55 km apart. Their original plotting errors, any movement after landing and the individual trajectories of the outboard pieces are unknown.

The [earlier two-site comparison](fragment-method.md#how-much-does-elevator-construction-matter) released the two groups separately from the aircraft at the same instant. This study allows the material to leave the aircraft together, then divide in flight. The term *parent* means only this hypothetical assembly. The model does not require the entire elevator to detach. It represents the two outboard fragments as one group throughout.

## Matched releases

The comparison holds each group's ballistic coefficient β fixed after division. The values come from the previous common-time drag fit during the dive. The parent flight was then fitted to the same recovery locations. A miss is the horizontal distance from first contact with a reference plane at the main accident site's elevation to the mapped marker. The 500 m comparison radius is an exploratory choice with no assigned probability.

| Modelled sequence | Aircraft release, UTC | Division, UTC | Middle miss, m | Outboard miss, m |
|---|---:|---:|---:|---:|
| Early, immediate division | 17:48:14.95 | 17:48:14.95 | 12,346 | 10,777 |
| Early, parent tumbling throughout | 17:48:14.95 | 17:52:52.45 | 12,071 | 13,004 |
| Early, parent gliding after 15 s | 17:48:14.95 | 17:52:52.45 | 338 | 327 |
| During the dive, immediate division | 17:49:09.50 | 17:49:09.50 | 142 | 138 |

The early immediate result differs from the previous 5,267 m middle-section miss because that calculation refitted β at the early release. Here both groups retain their later fitted values, including the outboard value at the 300 kg/m² search limit. This comparison cannot establish a minimum miss for any release time.

The model clock follows the [adsb.lol archive for 1 November](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0). Its [timing offset](time-check.md) relative to the preliminary report remains unresolved. Decimal seconds identify computational inputs and outputs. No fragment separation or contact was timed to this precision.

## Flight of the hypothetical parent

The assembly inherited the reconstructed position and velocity at 17:48:14.95 UTC. After 15 s of tumbling it began a 262.5 s glide in a vertical plane oriented 134.3° true. At the imposed split it was 1,306 m east and 1,873 m north of the main site, 8,436 m above the reference plane. Both groups inherited that position and velocity without an impulse. The outboard group reached the plane at 17:54:35.50 UTC and the middle section at 18:06:11.84 UTC.

The calculated dynamic pressure was **8.87 kPa** on release, **0.49 kPa** at the split and **28.44 kPa** at the separate direct release during the dive. At the split the model airspeed was 44.3 m/s and the air density was 0.501 kg/m³. The split pressure was about 5.5% of the early release value. The trajectory solver evaluates the gridded atmosphere at the release position. The separate [aircraft worksheet](https://learjet60.danroy.uk/#view=analysis&section=methods&utc=1) interpolates rounded one-second [weather samples](../public/data/air.json) along the aircraft trajectory and gives 28.42 kPa at the later release. Both results round to 28.4 kPa. The calculation imposes a fracture at that instant without predicting one. Dynamic pressure alone does not give bending stress, hinge load, fatigue life or flutter onset.

**The parent was in nearly steady flight immediately before the proposed split.** The resultant aerodynamic force per unit face area, $q\sqrt{C_L^2+C_D^2}$, was 51.50 N/m². The weight per unit area, $\sigma_\mathrm{p}g$, was 51.44 N/m². Including the directions of lift, drag and gravity gives a net acceleration of 0.051 m/s². The computed motion provides no evidence of a sudden load increase at that time. The model omits internal stresses, oscillation and progressive damage.

Two checks isolate the effects of lift and drag.

- Retaining tumbling drag throughout kept the parent aloft until division but left both landings more than 12 km from their markers.
- Keeping the lower glide drag while removing lift caused the parent to reach the plane at 17:50:43.26 UTC, about 129 s before the proposed split. The calculation stopped there.

## Forces and mass balance

All aerodynamic coefficients refer to face area $A$. For mass $m$ and drag coefficient $C_D$, the mass per unit area and the ballistic coefficient are

$$
\sigma = \frac{m}{A}, \qquad \beta = \frac{\sigma}{C_D}.
$$

Assume that the outboard group accounts for a fraction $f = 0.40$ of the parent's face area. Adding masses and face areas with no material loss gives

$$
\sigma_\mathrm{p} = (1-f)\sigma_1 + f\sigma_5 = 5.245\,\mathrm{kg/m^2}.
$$

| Modelled body and condition | σ, kg/m² | $C_D$ | β, kg/m² | L/D |
|---|---:|---:|---:|---:|
| Parent tumbling | 5.245 | 0.30396 | 17.26 | 0 |
| Parent gliding | 5.245 | 0.02062 | 254.39 | 4.994 |
| Middle section broadside | 5.742 | 1.28000 | 4.49 | 0 |
| Outboard group aligned with flow | 4.500 | 0.01500 | 300.00 | 0 |

This is one decomposition of the two fitted β values. No measured mass, area fraction, aerodynamic coefficient or balance-weight retention is available for these groups in the preliminary report. The assumed outboard loading is lower than that of the middle section. The [elevator construction](control-surfaces.md) makes retained tip weights particularly relevant to that assumption.

For the parent, the [square-plate correlation given by Ortiz, Rival and Wood, equations 1a–b and Table 1](https://www.mdpi.com/1996-1073/8/4/2438) gives the lift and drag coefficients at an imposed angle of attack $\alpha = 3.34^\circ$.

$$
C_L = \sin\alpha \cos\alpha (1.59\cos\alpha + \pi\sin\alpha), \qquad
C_D = 0.015 + 0.53 C_L^2.
$$

For the aligned outboard group the same correlation at zero angle gives $C_D = 0.015$. The broadside value comes from [NASA's low-speed flat-plate comparison](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/). The [FAA tumbling approximation](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104) gives $C_D = 0.75 \times 4/\pi^2$ for the chosen thin plate at Mach 0.3. Each coefficient is held constant within its phase. Their applicability to these damaged components, especially immediately after a high-speed release, is unknown. See the [plate study](plate-glide.md#experimental-basis-and-limits) for limits on shape, speed, scale and stability.

For ground-relative velocity $\mathbf{v}$, wind $\mathbf{w}$ and air density $\rho$, the air-relative velocity and dynamic pressure are

$$
\mathbf{u} = \mathbf{v} - \mathbf{w}, \qquad q = \tfrac{1}{2} \rho \lVert\mathbf{u}\rVert^2.
$$

The translational equation in east, north and up coordinates is

$$
\frac{\mathrm{d}\mathbf{v}}{\mathrm{d}t}
= \mathbf{g} + \frac{q}{\sigma}
\left(-C_D\frac{\mathbf{u}}{\lVert\mathbf{u}\rVert} + C_L\mathbf{n}\right).
$$

Here $\mathbf{g} = (0,0,-9.80665)\,\mathrm{m/s^2}$. The lift unit vector $\mathbf{n}$ points along $\mathbf{b}\times\mathbf{u}$, where $\mathbf{b}=(\cos\psi,-\sin\psi,0)$ and $\psi$ is the bearing of the glide plane. This keeps lift perpendicular to the relative velocity. The model imposes the bearing and angle of attack. It does not integrate the rotational motion that would be needed to maintain them.

## Sensitivity to the assumed flight modes

All rows keep the fitted times, positions at release and mass distribution fixed except for the stated change. Results use the same history up to the first altered force. No case in these tables was refitted.

| Change after the split | Early gliding parent, middle / outboard miss, m | Direct release during dive, middle / outboard miss, m |
|---|---:|---:|
| Baseline | 338 / 327 | 142 / 138 |
| Increase middle drag coefficient gradually over 1 s | 344 / 327 | 195 / 138 |
| Increase middle drag coefficient gradually over 5 s | 368 / 327 | 292 / 138 |
| Double outboard $C_D$ to 0.030 | 338 / 656 | 142 / 839 |
| Both groups tumble | 2,940 / 2,961 | 2,718 / 3,208 |

The baseline switches the middle section to broadside drag instantly. Its initial drag acceleration $q/\beta$ is about 109 m/s² at the staged split and 6,340 m/s² in the direct diving release. These are transient decelerations of an unrestrained model fragment. They give no estimate of the acceleration of the aircraft or the load at failure. The two gradual changes increase $C_D$ linearly from 0.02062 to 1.28 at zero lift. They test drag alone. Doubling outboard drag or imposing tumbling changes the result more than either brief transition.

| Change to parent or weather | Middle miss, m | Outboard miss, m |
|---|---:|---:|
| Glide bearing −1° | 157 | 539 |
| Glide bearing +1° | 538 | 147 |
| Split 10 s sooner | 475 | 601 |
| Split 10 s later | 621 | 468 |
| Raise parent zero-lift $C_D$ from 0.015 to 0.020 | 712 | 547 |
| Use the 17 UTC forecast | 1,850 | 319 |
| Use radar-adjusted winds | 4,758 | 1,148 |

The direct diving release also depends on the atmosphere. With the [forecast](forecast.md) it misses by 1,602 m and 178 m. With the [radar-adjusted wind field](wind-check.md) it misses by 3,047 m and 438 m. The radar input estimates winds and contains no track of the fragments.

These results show that an early release followed by a later split can fit two recovery locations under restrictive conditions. They do not measure how often either set of conditions would occur. Component dimensions, mass distribution, fracture surfaces, damage to the hinges and evidence of the order of failures would help assess whether the proposed assembly could have remained together and flown in the required attitude.

## Calculation and reproduction

The glide angle, bearing and duration were selected after examining both targets. An exploratory search varied them to reduce the larger of the two misses, allowing L/D up to 5. The recorded example uses rounded inputs near a solution, with the two post-split β values fixed to their original grid entries. The [script](../scripts/elevator_split.py) reproduces the example and its controls. It makes no claim of optimality.

The [aircraft and atmospheric inputs](fragment-method.md#forward-calculation) use the local elevation correction, a five-second geometric height derivative and NOAA HRRR fields from 17 to 19 UTC. The [DOP853 solver](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html) samples the four-dimensional field at each integration stage. Relative and absolute tolerances are 2 × 10⁻⁹ with a maximum step of 2 s. Each force change restarts integration with continuous position and velocity. Reducing the maximum step to 0.55 s and separately repeating the staged flight with the [fourth-order Runge–Kutta implementation](../scripts/drift.cpp) each changed the split and contact positions by less than 0.001 m and contact times by less than 0.00001 s. These are numerical consistency checks. The weather, mapped positions and aerodynamic assumptions have much larger uncertainties.

After [preparing the air fields](glide-duration.md#data-and-reproduction), run at the repository root with the same Python environment and `LJ_CACHE` directory.

```sh
python3 scripts/elevator_split.py
node --test tests/elevatorSplit.test.js
```

In the [data file](../public/data/elevator-split.json), `release`, `split` and `touch` are UTC seconds since midnight. Pressure fields use kPa. Each plotted row gives elapsed seconds from original aircraft release, metres east, metres north and metres above the reference plane. Both child paths include the exact common split sample. Direct releases have an empty parent path. The separate `noLift` control reaches the ground without a split. The original [adsb.lol data](https://www.adsb.lol/docs/open-data/historical) and derived flight database are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
