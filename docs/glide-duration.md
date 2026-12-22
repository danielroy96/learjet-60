# How long would the elevator pieces have to glide?

**An early release can fit both mapped locations with less than three minutes of directed lift in this model.** In the hourly wind analysis, with a 15 s wait before gliding, the first tested limit that puts both pieces within 500 m is **165 s of lift**. With the same choices available at a later release, both locations fit **under drag alone**. The different results help distinguish the aerodynamic assumptions each explanation needs. They do not identify the cause of the descent.

These are **examples on a finite search grid**. The 165 s result is a demonstrated possibility for the selected model. A different shape, flight mode, weather field, parameter range or finer grid could give a different result. No source establishes that these actual elevator pieces could sustain such flight.

[Try the duration comparison](https://learjet60.danroy.uk/#view=analysis&section=duration) or [inspect the outboard group as lift ends](https://n722bd.danroy.uk/#view=fragments&run=glide165&piece=5&longFall=1&showAll=0&cam=follow&t=64274.95&speed=5). The green portion of the timeline shows the selected group under lift. The circles at either end mark its transitions. Its orientation is illustrative.

## Why refitting changes the comparison

The [earlier glide study](glide.md) released both groups at the local geometric high. One successful pair waited 15 s before gliding, shared a bearing of 130° true and a lift-to-drag ratio (L/D) of 1.15, and glided all the way to the ground. The middle piece sustained lift for about 1,137 s and the outboard piece for about 256 s. Stopping lift after 120 s while keeping those parameters fixed gave misses of 8,281 and 4,800 m.

We tested whether other choices work with a shorter time under lift. Each row compares the [middle section at site 1 and two outboard pieces represented together at site 5](recovery-map.md). A miss is the horizontal distance between first contact with the local ground plane and the mapped marker.

| At the geometric high, after a 15 s wait | Middle miss | Outboard miss |
|---|---:|---:|
| Original parameters, glide to contact | 139 m | 117 m |
| Original parameters, stop at 120 s | 8,281 m | 4,800 m |
| Refit the shared bearing and L/D and each drag parameter for 120 s | 594 m | 2,855 m |
| Choose each piece’s bearing, L/D, drag parameter and glide duration independently, up to 120 s | 11 m | 2,855 m |
| Same independent choices, up to 150 s | 11 m | 1,186 m |
| Same independent choices, up to 165 s | 11 m | 398 m |
| Same independent choices, up to 180 s | 11 m | 37 m |

**The outboard location is the harder one to reach.** Refitting helps substantially even at 120 s. The small middle-section miss in the last four rows uses 90 s of lift. The extra time allowance can be used by the other piece independently. Each value is the best sampled miss at its stated limit. Choosing more parameters after seeing the recovery locations makes small misses easier to obtain.

## What the example trajectories show

For release at **17:48:14.95 UTC** and the first successful 165 s limit, choose the *lowest sampled L/D* that gets each piece inside 500 m. Break ties by the smaller miss. This gives different parameters and larger misses than optimising distance alone.

| Quantity | Site 1 · Middle | Site 5 · Outboard |
|---|---:|---:|
| Mass per effective drag area β | 300 kg/m² | 300 kg/m² |
| Bearing of the vertical glide plane | 126° true | 134° true |
| L/D | 0.50 | 1.75 |
| Time under lift | 138.83 s | 165 s |
| Height above site when lift ends | 0 m | 4,671 m |
| Total time from release to first contact | 153.83 s | 242.62 s |
| Miss | 466 m | 493 m |

Both examples inherit the aircraft’s motion and initially fall under gravity and drag. They begin gliding together 15 s later at about 10,632 m above the site. The middle piece reaches the ground before the 165 s limit. The outboard piece loses lift at 17:51:14.95 UTC, keeps its velocity at that instant and falls for another 62.62 s under gravity and drag.

**Both use the maximum β.** It is unknown whether either real piece could combine that much mass per drag area with the fitted lift, direction and stability. The [construction notes](control-surfaces.md) explain why skin, supporting structure and any retained balance weights matter. Real lift and drag coefficients are related to shape, angle of attack and speed. We have no measured aerodynamic data for either recovered group. The calculation lets β and L/D vary independently when fitting each flight, then keeps each fixed during its glide.

### Weaker lift and longer duration

The middle piece first reaches the 500 m circle at the 75 s limit. The outboard piece needs more time on this grid. The lowest tested ratios that work tend to fall as the time allowance grows.

| Upper limit on directed lift | Middle L/D | Outboard L/D |
|---|---:|---:|
| 75 s | 1.05 | No fit |
| 120 s | 0.55 | No fit |
| 150 s | 0.50 | No fit |
| 165 s | 0.50 | 1.75 |
| 180 s | 0.50 | 1.35 |
| 195 s | 0.50 | 1.15 |
| 210 s | 0.50 | 1.10 |
| All tested times including glide to contact | 0.50 | 1.10 |

These numbers describe the same release, 15 s delay and 300 kg/m² ceiling in the hourly analysis. A piece can stop gliding earlier than the selected limit. A new set of fitting choices can supply each entry.

### Does the result require separate directions?

A stricter comparison gives both pieces the **same direction, L/D and exact time under lift**. Only β can differ. In a targeted search after seeing the wider results, one 165 s case still lands inside both circles. The initial delay remains 15 s.

| Lift duration | True bearing | L/D | β, middle / outboard in kg/m² | Miss, middle / outboard |
|---|---:|---:|---:|---:|
| 120 s | 134° | 1.85 | 170 / 300 | 594 / 2,855 m |
| 150 s | 134° | 1.90 | 126 / 300 | 636 / 1,186 m |
| 165 s | 133° | 2.00 | 112 / 300 | 462 / 458 m |
| 180 s | 132° | 1.95 | 98 / 282 | 362 / 344 m |

For the 165 s case, both pieces still have more than 5 km of height to lose when lift stops. The outboard β and the common L/D are at their search ceilings. This particular example needs sustained favourable flight from both groups. There is no evidence requiring them to behave alike.

## Compare release times under the same rules

The earlier time is the local geometric high. The later time, **17:49:09.50 UTC**, comes from the [existing shared drag-only fit](fragment-method.md). It was chosen with knowledge of the markers. This comparison gives the two fixed times identical aerodynamic options and the same search procedure. The later time’s prior selection prevents treating this as an independent statistical test.

The table gives the **first sampled duration limit** at which *each* site can be approached within 500 m with independent choices for the pieces. Zero means gravity and drag already work. The wait precedes the stated duration. All times in the three rightmost columns are seconds.

| Release | β ceiling, kg/m² | Wait | [Hourly analysis](fragment-method.md) | [Radar adjustment](wind-check.md) | [17 UTC forecast](forecast.md) |
|---|---:|---:|---:|---:|---:|
| High | 300 | 15 s | 165 | 195 | 180 |
| High | 300 | 0 s | 195 | 240 | 195 |
| Later | 300 | 15 s | 0 | 0 | 60 |
| Later | 300 | 0 s | 0 | 0 | 60 |
| High | 100 | 15 s | 360 | 480 | 390 |
| High | 100 | 0 s | 390 | 480 | 390 |
| Later | 100 | 15 s | 30 | 60 | 60 |
| Later | 100 | 0 s | 30 | 60 | 60 |

This includes the exact β ceiling of 100 as a test value. The earlier fixed-β grid’s closest value below 100 was about 97.3. The weather alternatives all use HRRR data. They share sources and assumptions and offer no independent votes for one explanation.

In the hourly analysis, the later release with a 300 ceiling misses by about **142 and 138 m without any lift**. The radar adjustment gives **158 and 438 m**. In the forecast the drag-only middle piece misses by **965 m**, while the outboard piece misses by **178 m**. Some lift can bring the middle piece inside the circle in the forecast case.

A wait before gliding can actually reduce the amount of time for which the fitted lift must persist. The glide starts with a different velocity, height and location after that wait. In this force model lift acts perpendicular to motion through the air and can redirect the large inherited speed early in the fall. Starting immediately and starting after 15 s are different trajectories. The wait itself is a chosen scenario, with no observational support for its precise length.

## How fragile is the illustrated pair?

Change one choice, keep the 165 s limit and leave the other fitted inputs alone. Here the starting values are the **independent, lowest-L/D examples** with 126° and 134° bearings. These results illustrate sensitivity, and cannot establish the accuracy of the actual wind or direction.

| Change without refitting | Middle miss | Outboard miss |
|---|---:|---:|
| None | 466 m | 493 m |
| Both bearings −2° | 505 m | 563 m |
| Both bearings +2° | 494 m | 663 m |
| Both β values reduced by 10% | 630 m | 1,086 m |
| Radar-adjusted wind | 1,047 m | 1,771 m |
| Forecast wind | 643 m | 880 m |

Even a two-degree shift can put a piece outside the selected radius. The 500 m circle is an exploratory scale inherited from previous studies. It is not a measured uncertainty interval. The symbol sizes in the preliminary map and possible movement after contact limit the meaning of metre-scale differences.

### What this means for the sequence

The locations can accommodate either a later separation with little or no directed lift, or a release around the high with minutes of sustained directed lift. Real pieces might tumble, flutter, change direction or glide. [Laboratory work by Li and colleagues on weighted plates](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B) shows how balance can affect these modes. Their plates cannot establish the behaviour of these broken control surfaces.

The [changing-drag calculation](changing-drag.md) excludes an early fit under drag alone in the modelled winds. This separate study shows why allowing directed lift matters and why a failed test at one fixed set of parameters cannot settle the chronology. No comparison here determines whether the elevator had already been damaged or compromised while attached. It cannot tell whether an elevator problem initiated the descent or high descent loads caused an eventual separation.

## Method and limits

The [forward solver](../scripts/glide_duration.cpp) uses the [same drag and directional lift law](glide.md#what-we-changed) as the original study. The starting velocity is inherited from the same interpolated aircraft track. There is no separation impulse. The weather varies with horizontal position, height and time. First ground contact uses the local site plane. No water transport, rebound or later movement is simulated.

With velocity relative to air **v**, density ρ and mass per effective drag area β, drag acceleration is −ρ |**v**| **v** / (2β). Gravity is 9.80665 m/s² downwards. One uninterrupted period of lift is allowed. Its magnitude is L/D times drag, with direction in a fixed vertical plane and perpendicular to **v**. For a unit horizontal bearing **h**, vertical unit vector **k** and **u** equal to (**h** × **k**) × **v**, the lift direction is **u** / |**u**|. The model disables lift for a vanishing projection. At the end of lift, position, velocity and time carry over exactly. There is no steering toward a marker.

In a [steady glide in still air](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/vector-balance-of-forces-glider/), L/D gives horizontal distance per unit height lost. Using air-relative velocity and integrating forces lets a transient trajectory depart from that slope. The fitted bearing sets the plane of the lift calculation. It does not force the ground track.

### Search design

The [search script](../scripts/glide_duration.py) uses the following choices for both releases. Each set of wind, wait and release assumptions gets the same procedure. No landing can be counted unless it stays in the weather grid and reaches the ground by 19 UTC.

1. Start with drag only for the original 77 β values from 1–300 kg/m² and the additional exact value of 100. Evaluate 23 positive time limits from 15 to 1,200 s, plus a trial allowing lift through ground contact. The [data file](../public/data/glide-duration.json) lists every time. The earlier and later releases use either immediate lift or an initial 15 s of drag alone.
2. Sample β = 100 and 300 at every 5° of true bearing and every 0.05 in L/D from 0.05 through 2. Sample β = 1, 3, 10, 30, 60, 175 and 250 at 15° and 0.25 steps. Include the fitted parameter triples from the previous shared-direction calculations in all fields. The grid has denser coverage at the two β ceilings, where many long-distance solutions occur.
3. For each site, β ceiling, sampled glide time and ratio, identify the closest sampled landing. Refine bearings by up to 2° in 1° steps and β by factors of 0.90, 1 and 1.10 inside the allowed range. At candidates away from the two main ceilings, also sample offsets of up to 10° in 5° steps and up to 0.10 in L/D in 0.05 steps. Score the resulting trials for both groups and both β ceilings. Only the fitting process sees the target coordinates.
4. Keep the best candidates in each category for numerical rechecks. At any selected time limit, allow each piece to use any retained trial whose *actual* time under lift fits the limit. This includes earlier stops and a flight that reaches the ground during the glide. The two groups share a release and wait. Each has independent β, bearing, L/D and glide duration.
5. In a separate targeted comparison, sample the region around the successful shared directions. Use 125° through 140° in 1° steps, L/D from 1.50 through 2.00 in 0.05 steps and β from 80 through 300 in steps of 2. For each of four exact glide times, minimise each miss across β, then choose the shared bearing and L/D minimising the larger miss. This adds 78,144 trajectory evaluations.

This procedure searches only part of a continuous parameter space. Additional solutions may lie between samples. The first passing time and ratio are results for the tested choices. A failed search at any particular cap cannot exclude all shorter or weaker real glides. Neither the count of fitting cases nor the small differences in their misses can be turned into odds for a sequence of events.

### Numerical checks

- The main search evaluated **2,474,547 trajectories**, including controls and local refinements. Of these, 588 returned no valid landing in the finite grid and time range. There were 34,291 retained candidates for finer integration.
- The main fourth-order calculation updates local weather at the estimated midpoint of a step, shortening steps during rapid deceleration and at transitions. We successively halved the integration step on the retained cases. When the air-relative velocity projected onto the glide plane is very small, the lift direction can change rapidly. On one refinement, an endpoint moved by as much as 113 m. A further 326 cases required additional checks because of endpoint sensitivity or proximity to the 500 m criterion.
- We kept only cases whose last step halving changed the landing point by less than 0.1 m and less than a third of the remaining margin to the criterion. Three immediate-glide trials failed to settle within the permitted refinements. All three concerned 15 s of lift at bearings of 190–191° and had kilometre-scale misses. Those trials were excluded.
- Two hundred forty constant-density checks tested [steady flight](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/vector-balance-of-forces-glider/) to contact and after one third of the calculated flight time. Position errors were under 0.00001 m. The initial reruns of the previous full glide and its 120 s cutoff reproduced the reported misses within 0.01 m.
- For the two displayed paths a separate [adaptive eighth-order integration](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html) recomputed the wind and acceleration at each stage, using the vector cross product for lift. It agreed with the published endpoints within 0.006 m and the rounded path samples within 0.08 m. This tests implementation of the chosen equations. The physical uncertainties remain much larger.

## Data and reproduction

The [JSON file](../public/data/glide-duration.json) contains 24 comparison rows. Each row identifies its release, wind, wait and β ceiling. The `miss` array gives smallest tested misses in metres for sites 1 and 5 at successive duration limits. The `first` array gives the lowest passing L/D for each group at those limits, with null for no sampled fit and zero for a drag-only fit. A null duration allows all tested cases, including glide to contact. The `example` pair uses the first passing cap in `firstIndex` and the lowest passing L/D for each piece.

The [replay sampler](../scripts/glide_duration_path.cpp) emits elapsed seconds, metres east, metres north and height in metres above the site. Release and contact times in the JSON use UTC seconds since midnight. Additional entries store the common-direction control, perturbations and validation results.

Use the [existing Python and C++17 environment](fragment-method.md#numerical-checks-and-reproduction). After the [original glide runs](glide.md#validation-and-reproduction), [radar wind profiles](wind-check.md) and [forecast field](forecast.md) are available, use the same `LJ_CACHE` directory and run from the repository root.

```sh
python scripts/glide_duration.py
node --test tests/glideDuration.test.js
```

The script builds a temporary solver and caches numerical selections outside the site. The flight-derived data are available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
