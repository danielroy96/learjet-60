# Did the pieces have to start at the aircraft’s velocity?

[Open the velocity comparison](https://learjet60.danroy.uk/#view=analysis&section=impulse) · All times below are UTC on 1 November 2026.

**With the original range of drag responses, allowing an extra 30 m/s in any sampled direction moves the first shared fit only 0.75 s earlier.** At the top of the climb, even the 150 m/s stress test still leaves the outboard group nearly 10 km from its recovery marker. Relax the drag constraint too, and an early fit becomes possible. A [sustained glide](glide.md) is a separate way an early release could fit.

The [NTSB preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) supplies approximate locations for the middle section and two outboard pieces of the left elevator. It gives no release velocities, aerodynamic measurements or separation times for these pieces. [NTSB trajectory work on another accident, pp. 4–5](https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=.PDF&FileName=Trajectory+Study+22+-+Exhibit+No.+22A+-+Trajectory+Study-Master.PDF&ID=40058932#page=5) discusses how the breakup process and changes in falling mode can affect the results. We use that methodological caution only.

## Calculation

Start with the [ordinary fall model](fragment-method.md), including position, velocity, gravity, local NOAA HRRR winds, air density and quadratic drag. At the instant of release add a vector to the initial ground velocity. It can change any component, including the vertical one. From then on there is no extra force. The increment is relative to the aircraft. It does not change the reconstructed aircraft path. The sensitivity test leaves fracture dynamics unresolved. It places no constraints on the energy or momentum exchanged with the rest of the aircraft.

- Test 0, 10, 30, 60, 100 and 150 m/s. Each positive magnitude uses 162 directions covering a sphere obtained by subdividing an icosahedron twice. Each speed ceiling includes all smaller samples.
- Test the same 125 mass-per-drag-area values as the [tip weight comparison](fragment-method.md#how-much-does-elevator-construction-matter). Each group may use its own β = mass / (drag coefficient × area). We compare caps of 100, 300 and 10,000 kg/m². The last value allows very little deceleration and is deliberately extreme.
- Start both groups at the same time. Sample the GNSS high at 17:48:14.95, every whole second from 17:48:15 to 17:49:32, and the last fix at 17:49:32.75. Refine to quarter-second spacing between 17:48:56 and 17:49:20. That gives 152 times and 15,409,000 trajectories, each scored against both targets.
- In **Independent**, choose each group’s closest landing separately. In **Identical**, both groups must share one velocity change. Choose the change minimising the larger of their misses. Both calculations still allow different β. We report the larger error for the pair. A time qualifies when each group lands within 500 m of its marker. We preserve gaps between qualifying runs.
- Recheck the GNSS high with 642 directions including all 162 original directions. The early-release errors in the following table use this finer calculation. Timing ranges use the same 162-direction grid at every time.

## Without sustained lift, β up to 300 kg/m²

| Allowed extra velocity | Crest misses for independently chosen changes, middle / outboard | Best shared release with independent changes | Times meeting both 500 m tests |
| ---: | ---: | ---: | --- |
| 0 m/s | 5.27 / 10.78 km | 17:49:09.50 | 17:49:07.75–11.25 |
| 10 m/s | 5.19 / 10.69 km | 17:49:09.25 | 17:49:07.50–11.25 |
| 30 m/s | 5.03 / 10.54 km | 17:49:09.25 | 17:49:07.00–11.25 |
| 60 m/s | 4.83 / 10.32 km | 17:49:08.75 | 17:49:06.25–11.25 |
| 100 m/s | 4.58 / 10.06 km | 17:49:08.50 | 17:49:05.75–11.25 |
| 150 m/s | 4.30 / 9.77 km | 17:49:08.50 | 17:49:05.75–11.25 |

At this cap the qualifying times are the same for identical and independent velocity changes. The closest individual results can still differ. Reducing the cap to 100 kg/m² leaves **no qualifying shared time**, even with the largest velocity change tested. That makes the [actual construction, balance weights and exposed area](control-surfaces.md) important. A later shared release near 17:49:09 is conditional on those assumptions too.

## What overturns that result?

In the [extreme case](https://learjet60.danroy.uk/#view=analysis&section=impulse&kickSpeed=5&kickCap=10000), an early release at 17:48:14.95 can reach both sites using different velocity increments. The finer direction grid gives the following example.

| Group | β (kg/m²) | Added east, north, up (m/s) | Magnitude | Miss |
| --- | ---: | --- | ---: | ---: |
| 1 · Middle | 1,610 | +30.9, −80.9, −50.0 | 100 m/s | 8 m |
| 5 · Outboard | 8,032 | +45.2, −137.4, −39.6 | 150 m/s | 60 m |

The jet’s ground velocity was about 226 m/s east and 37 m/s south at that point. These increments are substantial compared with the jet’s own velocity. The selected β values are respectively more than five and 26 times the base cap. We have no evidence for such forces, masses or effective areas. The smaller of those misses is below the radius of the original map dot. A close fit supplies no further precision.

Requiring an identical initial push gives a larger crest miss of about 655 m in the same extreme test. Some releases shortly after the crest still pass. A finer search or different aerodynamics could change which side of 500 m a result falls on.

## Checks and reproduction

No trajectory left the model domain in the main scan or the 401,375-run higher-resolution check. Repeating the selected independent fits at five times and the finer crest check with half the integration step changed the horizontal endpoints by less than 0.36 m. Direction sampling matters much more for the extreme low-drag fit. The outboard crest miss at the largest setting improved from 244 to 60 m on the finer grid. These searches give examples and conditional ranges. They establish neither a continuous minimum nor probabilities.

After the [base calculation](fragment-method.md#numerical-checks-and-reproduction), run `python scripts/separation_speed.py` from the project root, then `npm test`. The [data file](../public/data/separation-speed.json) includes detailed cases at five instants, the denser direction check, sample times, best shared times and all qualifying intervals. The script reuses the same computed landings to compare both targets and both velocity constraints. The dashboard's 3D trajectories keep the original inherited velocity.
