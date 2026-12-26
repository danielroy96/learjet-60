# Could a broken elevator fly like a plate?

**Published plate aerodynamics can reproduce an early separation in the calculation. The result depends strongly on how the pieces face the airflow.** In one test, imposing alignment with the air before and after a glide puts both landings within 500 m of the mapped sites. Letting the same pieces tumble outside the glide can add several kilometres to the misses. With tumbling there is still an early solution if the pieces have very low drag during the glide.

The [NTSB preliminary report, Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies a middle section of the left elevator at site 1 and two outboard pieces at site 5. It gives no masses, centres of gravity, in-flight attitudes or separation times for these pieces. We represent the two outboard pieces together and match the [mapped locations](recovery-map.md) to first ground contact. The 500 m radius is an exploratory comparison scale.

**Later separation requires less sustained lift across these tests.** This supports the [preference for separation during the dive](combined-release.md#how-sure-are-we) if the pieces tumbled for most of their fall. It cannot establish what started the descent. Damage, a jam or a loss of control effectiveness could precede the final fracture.

[Move all three examples along the same clock](https://learjet60.danroy.uk/#view=analysis&section=plate) or [follow the outboard group as it stops gliding](https://n722bd.danroy.uk/#view=fragments&run=plate120&piece=5&cam=follow&t=64229.95&longFall=1&showAll=0&speed=5).

## What changes when drag follows attitude?

The [165 s example](glide-duration.md#what-the-example-trajectories-show) starts at the local geometric high at **17:48:14.95 UTC**. It keeps the same drag parameter β throughout. Each piece flies without lift for 15 s and then develops lift in a fixed vertical plane. The middle section reaches the ground after 139 s of lift. The outboard group loses lift after 165 s with about 4.7 km still to fall.

For this test the piece keeps its mass and face area. Its angle to the relative airflow determines the lift and drag coefficients during the glide. The name for this relationship is a *polar*. With mass per face area σ and coefficients measured on that area,

- **β = σ / Cᴅ** sets how readily the air slows the piece. Higher β means less deceleration at the same airspeed and density.
- **L/D = Cʟ / Cᴅ** sets the strength of lift relative to drag.

First keep the example’s original glide β of 300 kg/m², lift-to-drag ratios of 0.50 and 1.75 and true bearings of 126° and 134°. Keeping β constant throughout gave misses of **466 and 493 m**. Now solve each polar for the required angle of attack and hence σ. For the time outside the glide, compare random tumbling against perfect alignment with the airflow at zero angle of attack. Both give zero mean lift by assumption.

| Same glide settings, lower angle solution | Angle, middle / outboard | σ, kg/m² | Miss if tumbling outside glide | Miss if aligned outside glide |
|---|---:|---:|---:|---:|
| Li et al. plate | 0.55° / 2.04° | 29.80 / 31.33 | 1,712 / 2,330 m | 463 / 403 m |
| Square plate | 0.27° / 0.94° | 4.51 / 4.62 | 2,643 / 5,214 m | 464 / 450 m |
| Rectangular plate, aspect ratio 2 | 0.17° / 0.58° | 4.51 / 4.58 | 2,643 / 5,226 m | 465 / 463 m |

The middle piece reaches the ground under lift in the original example. Its entire change in miss comes from the **first 15 seconds**. For the square outboard case, changing only the first 15 s to tumbling gives a 2,708 m miss. Changing only the final descent gives 3,036 m. The effects interact as each trajectory enters different air at a different time.

Some ratios have a second solution at a steeper angle. At 29.78° the Li outboard case with tumbling misses by just 357 m, but maintaining β = 300 in the glide then needs σ ≈ 142 kg/m². The equivalent steep-angle middle case needs 456 kg/m² and misses by 1,411 m. All nine solutions inside the published angular ranges appear in the [data](../public/data/plate-glide.json).

In the aligned column the outside-glide β values rise to about 300.4–316.2 kg/m². **Even imposing the original ceiling of 300 throughout**, refitting the aspect-ratio-2 case with σ = 4.5 kg/m² for both pieces gives misses of **16 and 495 m**. This requires the pieces to start exactly edge-on, hold effective angles of 0.18° and 0.66° during lift, and return the outboard group to edge-on flight. The polar supplies the forces at those angles. It gives no assurance that a freely rotating fragment could follow that sequence. The 5 m margin at site 5 is smaller than the 35 m change between two readings of the recovery map.

## A matched test at two release times

Now assume tumbling outside the glide and allow each group to change its loading, angle, bearing and glide time independently. Keep a 15 s wait, β ≤ 300 kg/m² in both phases, σ ≤ 32 kg/m² and L/D ≤ 2. The later release at **17:49:09.50 UTC** is the [shared drag fit](fragment-method.md). It occurs 54.55 s after the early release. Both use the hourly HRRR analysis and inherit the aircraft velocity without an added impulse.

| Polar | Early miss with up to 165 s of lift, middle / outboard | Least sampled lift to pass, early | Least sampled lift to pass, later |
|---|---:|---:|---:|
| Li et al. | 9 / 2,067 m | 120 / 210 s | 0 / 30 s |
| Square | 37 / 4,978 m | 150 / 250 s | 0 / 30 s |
| Aspect ratio 2 | 46 / 4,995 m | 150 / 250 s | 0 / 60 s |

The limiting site is the **outboard group**. The 250 s entries are rounded times to contact. Zero means drag alone sufficed. The closest landing within a time limit can come from a different trial than the shortest passing glide. Relaxing σ to 100 kg/m² lets the later release pass at both sites under drag alone, with misses of 142 and 138 m. The β ceiling still limits the tumbling loading to about 91 kg/m².

At the early release, raising the permitted L/D to 5 and σ to 100 while retaining β ≤ 300 still gave no match within 165 s. A separate search between grid points brought the smallest outboard miss down to about 558 m for a square plate. That narrow gap is sensitive to modelling choices. **None of these searches establishes a minimum duration or rules out earlier separation.**

## A low-drag counterexample

The upper limit of 300 for β is a modelling choice. A smooth plate travelling nearly edge-on can exceed it without a particularly large mass. Removing that limit, still with σ ≤ 32 and L/D ≤ 2, gives the following early square-plate example. It tumbles for 15 s, develops lift for **120 s**, then resumes tumbling about 1.7 km above the site.

| Quantity | Middle | Outboard |
|---|---:|---:|
| Mass per face area | 8 kg/m² | 20 kg/m² |
| Angle of attack during lift | 0.535° | 0.940° |
| L/D | 1.00 | 1.75 |
| Bearing of lift plane | 118.03° true | 127.40° true |
| β under lift | 529 kg/m² | 1,300 kg/m² |
| β while tumbling | 26 kg/m² | 66 kg/m² |
| Modelled miss | 1 m | 9 m |

These small residuals reflect fitting several choices after seeing each target. The outboard piece has about **20 times** the effective drag area while tumbling as during lift. The transition is imposed instantly, with continuous position and velocity. The calculation does not show that such a mode change happened.

Changing the two angles by −0.25° sends this pair 2,288 and 1,523 m from the targets. Adding 0.005 to the glide drag coefficient at unchanged lift gives 1,633 and 1,557 m. The [radar-adjusted winds](wind-check.md) give 636 and 599 m, while the [17 UTC forecast](forecast.md) gives 303 and 243 m. Those checks hold all other choices fixed.

Refitting can compensate for additional drag. We varied the square plate’s zero-lift drag coefficient Cᴅ₀, still allowing L/D through 2 and up to 165 s of lift without an added β ceiling. The higher values represent hypothetical drag penalties. We have no measurement of an actual penalty for damage or fittings.

| Cᴅ₀ | Early outboard miss, σ ≤ 15 | Early outboard miss, σ ≤ 32 |
|---:|---:|---:|
| 0.015 | 43 m | 9 m |
| 0.020 | 225 m | 3 m |
| 0.030 | 1,311 m | 74 m |
| 0.050 | 3,609 m | 55 m |
| 0.075 | 5,219 m | 1,346 m |
| 0.100 | 6,260 m | 2,679 m |

At the later release both sites fit within 7 m across these refits. Non-monotonic small misses are expected on a finite grid. The key uncertainty for an early glide is how much drag the outboard pieces had per kilogram and whether they could hold a useful orientation long enough.

## Experimental basis and limits

**Glide forces.** The first polar uses [Li et al., equations 5.1, 5.2, 5.4 and 5.6](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B). It blends low-angle and separated flow over 0–90°. Their fixed-plate experiments inferred normal forces in water at Reynolds numbers around 2,000–4,000. Their drag model includes a low-angle constant of 0.1 from earlier work. It does not directly measure friction on an elevator.

The other two polars use the Torres–Mueller correlations as given in [Ortiz, Rival and Wood, equations 1a–b and Table 1](https://www.mdpi.com/1996-1073/8/4/2438). With angle α, Cʟ = sin α cos α (Kₚ cos α + π sin α) and Cᴅ = Cᴅ₀ + K Cʟ². The square uses Kₚ = 1.59 and K = 0.53 through 28°. Aspect ratio 2 uses 2.59 and 0.374 through 13°. We start with the reported typical Cᴅ₀ of 0.015. These correlations describe measured forces on supported wings. Applying them below one degree to rough, broken, freely rotating structures is speculative.

**Tumbling.** The [FAA Flight Safety Analysis Handbook, §§6.4.3–4 and Tables 6-3–4](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104) gives a randomly tumbling plate approximation. For a plate wider than one fifth of its length, neglecting edge thickness, we use the Mach 0.3 coefficient 0.75 on 4/π² times face area. This gives Cᴅ ≈ 0.304 on full face area. We hold it fixed across speeds to isolate the orientation assumption. The handbook lists Mach-dependent values and different values for narrow strips. The dimensions and shapes of the recovered pieces are unknown.

**Mass.** The [Learjet construction notes](control-surfaces.md) describe skins, ribs, fittings and forward tip weights. The recovered groups have no published mass per area. As scale references only, [NASA’s ACEE summary, Table II](https://ntrs.nasa.gov/api/citations/19780019240/downloads/19780019240.pdf#page=5) lists two 4.1 m² elevators on a Boeing 727. [Boeing’s comparison for NASA, Table 6](https://ntrs.nasa.gov/api/citations/19840019654/downloads/19840019654.pdf#page=87) gives 117.1 kg for the paired metal structure subtotal and 257.4 kg for the system including balance components and hardware. Dividing by 8.2 m² gives about 14 and 31 kg/m². The 15 and 32 limits bracket these scales. No complete system weight can establish the loading of a detached Learjet fragment. The 5 and 100 limits explore lighter and heavier cases.

**Balance.** [Li et al., Figure 1](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B) show different front weightings producing tumbling, bounding, gliding and diving in paper models. The [equilibrium and stability analysis of Pomerenk and Ristroph, §§5–6](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/aerodynamic-equilibria-and-flight-stability-of-plates-at-intermediate-reynolds-numbers/AF2C977896CFFD86B7B70039963C8948) gives a test for their planar model. With negligible buoyancy, steady oblique flight requires the pressure centre to coincide with the centre of mass along the chord. For the two low-angle Li solutions in the first table this means centres of mass about **20.1% and 20.6% of chord from the leading edge**. A uniform sheet with a point weight added at that edge would need about 60% and 59% of its total mass in the weight. That illustration depends entirely on the assumed distribution. The pressure centre moves aft as angle increases at both solutions, a necessary but insufficient stability condition in that study. The square and rectangular force fits give no equivalent balance test here.

**Scale.** For illustration, use a 0.4 m chord from the approximate [intact elevator dimensions](control-surfaces.md). At the end of the first 15 s, local air-relative speed is 110 m/s in the original example and 37 and 57 m/s in the 120 s pair. Using local density and temperature with [Sutherland’s air viscosity law, Table 5-2](https://doc.comsol.com/6.3/doc/com.comsol.help.cfd/cfd_ug_fluidflow_high_mach.08.43.html) gives Reynolds numbers of 1.15 million, 0.38 million and 0.58 million respectively. These exceed the [10²–10⁴ range discussed for the Li model](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/aerodynamic-equilibria-and-flight-stability-of-plates-at-intermediate-reynolds-numbers/AF2C977896CFFD86B7B70039963C8948) and the 64,000–210,000 range in [Ortiz et al.’s separate tunnel series, Table 2](https://www.mdpi.com/1996-1073/8/4/2438). The real chords, thickness, exposed edges and rotational inertia are unknown. Neither angle nor stability is measured for N722BD.

## Computation and reproduction

The [forward solver](../scripts/plate_glide.cpp) uses the [existing wind interpolation and directional lift law](glide-duration.md#method-and-limits) with separate β values inside and outside one glide. It has no target coordinates. There is no attitude integration, steering, rebound, water transport or additional fragmentation. Wind varies with time, position and height. Trials leaving the weather volume or failing to reach ground by 19 UTC are excluded.

The [search](../scripts/plate_glide.py) finds all sampled L/D roots by bracketing sign changes on 9,000 angular intervals within each polar’s range. It tests 21 fixed loadings from 1 to 100 kg/m² plus the loading giving β = 300 at each angle when admissible. It excludes glide β below 1. For each configuration and 14 positive glide limits including contact, it samples true bearings every 15° and proposes five more near each site’s best direction using quadratic interpolation of squared miss. Every proposal is flown again. Both sites can use any retained trial that meets the limits on actual time under lift, mass and β.

- The main grid made 2,866,472 evaluations including repeated bearings. Of these 1,894 had no valid contact. We added 81 drag controls per release and polar. All 169,046 retained trials passed finer integration checks. The last step halving moved each endpoint less than 0.1 m and less than a third of its remaining margin to 500 m. No pass classification changed during refinement.
- For selected outboard comparisons we also used [differential evolution](https://docs.scipy.org/doc/scipy/reference/generated/scipy.optimize.differential_evolution.html) over continuous angle, loading, duration and bearing in each admissible angular interval. The separate aligned search fixed the loading giving β = 300 at zero angle. It sampled low-angle solutions by L/D in 0.05 steps and bearings from 110–145° in 0.25° steps, then refined around each best result at 0.005 and 0.05° respectively.
- A separate [adaptive eighth-order calculation](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html) evaluated the local atmosphere at each integration stage and used a vector cross product for lift. For both 120 s examples it agreed with the main endpoints within 0.002 m. This checks the numerical implementation. The physical uncertainty is far larger.
- The [JSON](../public/data/plate-glide.json) lists the sampled limits. In `cases`, `pair` gives each site’s closest result at up to 165 s and `first` gives the shortest passing lift time across all retained durations. A null means no passing trial. `beta` applies under lift and `otherBeta` outside it. Each rule lists the β ceiling, null if removed, and the L/D ceiling. The `inverse`, `aligned`, `offGrid`, `floor` and `sensitivity` entries hold the separate checks. Times of contact use UTC seconds since midnight. Positions are metres east and north relative to the reported main site.

### Replays

The [replay generator](../scripts/plate_replay.py) takes the two low-drag square solutions, the same angles and bearings with 0.005 extra drag, and the aligned rectangular case. It integrates all six trajectories independently using DOP853, sampling winds and density during the integration. The solver stops on hitting the reference plane. The simulated miss for each group agrees with the separate C++ calculation within 0.01 m, including rounding. This checks the calculations only. Recoveries were read from map symbols, so metre-scale landing errors carry no comparable geographic precision.

The [replay data](../public/data/plate-replay.json) contain time after separation, local east, north and height in metres and parallel air-relative velocity samples in m/s. The [renderer](../src/partPose.js) orients the illustrative elevator section along that velocity plus the assumed incidence in the lift plane. The local chord follows the velocity when aligned with zero lift. The drawing eases across switches in the force law. Tumbling rotation is illustrative. We do not solve the pitching moment or use the displayed mesh shape as a measured aerodynamic surface.

After [generating the duration study](glide-duration.md#data-and-reproduction), use the same Python environment and `LJ_CACHE` directory at the repository root.

```sh
python scripts/plate_glide.py
python scripts/plate_replay.py
python scripts/separation.py
node --test tests/plateGlide.test.js tests/plateReplay.test.js tests/separation.test.js
```

The script compiles a temporary C++17 library and caches numerical selections outside the site. Flight-derived data are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
