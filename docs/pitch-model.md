# N722BD · What could have pushed the nose down?

[Interactive study](https://learjet60.danroy.uk/#view=analysis&section=pitch&utc=1) · November 1, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Estimated pitch decreased by 19° in 17 s.** On the [model series](../public/data/pitch-model.json), relative pitch was −0.19° at 17:48:14 and −19.22° at 17:48:31. The difference was −19.03°. The hundredths identify the calculation, not the accuracy of the reconstruction. The zero is trimmed level flight. Neither the initial attitude relative to the horizon nor the pitch change was recorded directly. The [lift history](lift-history.md) constrains the response.

- **A gust alone does not fit.** A stable aircraft turns into the gust and regains its lift. Vertical wind changes up to 60 m/s failed.
- **One sudden change fits poorly if the aircraft keeps its pitch stability.** Two sudden changes about 12 s apart, or a steady change lasting about 24 s, fit much better and about equally.
- **One sudden change that also removed the pitch stability fits as well.** The nose would then drift down slowly after a small push. Our first search missed this.
- **The disturbance was small.** It equals roughly 2.2° of stabilizer movement (1.4–3.0°), or 4.9° of both elevators (2.8–7.9°).
- **A continuous trim run at the slow rate would fit.** The movement needed averages about 0.13° per second. The slow trim rate of a Learjet 35A is about 0.11° per second. The fast rate and a Learjet 23 autopilot trim rate fit poorly.
- **Loss of an undeflected left elevator produced too little moment in this model.** The estimated balance shift was 0.1–0.9° under the assumed initial tail load, compared with about 3° inferred.

**Correction, December 25, 2026.** The first version of this model left out one effect. When the wind along the path changes, the airspeed changes with it for a moment. The tailwind falls by 1.2 m/s in this interval. We corrected the equations and ran every fit again. Most misfits rose by up to about 35%. A steady change went from 21 to 28 and one sudden change from 88 to 102. Those conclusions did not change.

**A second correction, the same day, does change one.** The first search gave a sudden change with less stability afterwards a misfit of 81. A better search gives 30, and [24 with a stronger one](slow-change.md#a-sudden-loss-of-pitch-stability). A slow movement of the nose therefore does not show that its cause was slow.

**Candidate causes** are tested one by one in [a later study](slow-change.md). It finds that every candidate also needs some loss of forward push or other help, and that two sudden changes then fit less well than a steady one.

No cause is identified. A good fit does not show that the trim moved. Slow trim movement, a control input, ice, a jam and damage in stages all remain possible. The study says nothing about whether recovery was possible or about the crew's actions.

## Method

[`scripts/pitch_model.py`](../scripts/pitch_model.py) flies a rigid aircraft in a vertical plane from 17:48:10 to 17:48:33. It uses the winds, density and observations in the [lift study](lift-history.md). Pitch rate $r$ follows

$$
I_y\dot r = qS\bar c\left[C_{m_\alpha}\left(\alpha-\alpha_t(t)\right)+C_{m_r}\frac{\bar c\,r}{2V}\right].
$$

$\alpha$ is the angle of attack relative to level flight, including any vertical wind. $\alpha_t$ is the angle at which the aircraft would balance. A trim change, elevator movement, ice or damage enters through $\alpha_t$. The equation does not distinguish between them.

Every case refits the airframe values below, the starting state and the disturbance. The misfit is the sum of squared errors in height, groundspeed and vertical rate, scaled by 12 m, 1.0 m/s and 2.5 m/s. Those scales are our choice. **Scores are not probabilities.**

| Input | Range | Basis |
|---|---|---|
| Mass | 8,000–9,500 kg | Assumed |
| Mean aerodynamic chord | 2.02–2.05 m | [Type certificate data sheet A10CE](https://openairdocs.org/files/sha256/87/08/8708c9528b545749c9f7ca7d05c3c0d490bfb7f1a01e8d69e81e39e7575a8d2d), 80.09 in |
| Pitch radius of gyration | 2.8–3.2 m | Scaled by length from [Learjet 25 flight tests](https://gcp-web.sjsu.edu/researchfoundation/docs/AIAA_2017_Berger.pdf) and a Learjet 24 data set |
| Lift slope | 5.0–6.5 per rad | Same types, 5.64 and 5.84 |
| $C_{m_\alpha}$ | −2.6 to −0.4 per rad | Same types, −0.64 to −1.07. Widened to include about −1.8 implied by the Learjet 55 forces below |
| Pitch damping | −30 to −12 per rad | Same types, about −19 to −22 |
| Thrust / weight, lift / drag | 0.03–0.13, 11–16 | Assumed |

No published aerodynamic model of the Learjet 60 was found. Its [wing design paper](https://saemobilus.sae.org/papers/aerodynamic-tailoring-learjet-model-60-wing-932534) is behind a paywall and we have not read it. The derivatives above come from smaller Learjets with a similar layout. The trim effect comes from the Learjet 55, the closest relative, and is checked against Learjet 60 records.

## Results

| Disturbance | Misfit, first version | Misfit, corrected |
|---|---:|---:|
| Steady change with rising air | 9 | 11 |
| Two sudden changes, 12 s apart | 20 | 26 |
| Trim running at 0.15°/s for 25 s | 21 | 28 |
| Trim running at 0.11°/s for 24 s | 21 | 28 |
| Steady change for 24 s | 21 | 28 |
| One small sudden change that also removes pitch stability | 81, wrong | 30 |
| One sudden change, wind falling by 20 m/s | 72 | 80 |
| Trim running at 0.44°/s for 6 s | 72 | 86 |
| One sudden change | 88 | 102 |
| Trim running at 0.027°/s for 27 s | 966 | 948 |
| Gust alone, up to 60 m/s | 9,161 | 8,641 |
| No disturbance | 11,099 | 10,906 |

Each case ran from two random starts and shows the better result. The first version was also fitted to a second archive, with the same order of leading cases. We no longer had that file, so the corrected equations have been fitted only to the open one. The rising-air case has two more adjustable values than the plain steady change. It asks for rising air of 20 m/s, the most we allowed, within 3 s of the onset, which is stronger than the energy check below suggests. It supports rising air at the start but does not measure it.

**A [later study](combined-upset.md) varied the gust from 40 m/s sinking to 40 m/s rising.** With normal pitch stability, the change needed at the aircraft stayed between −2.4° and −4.0° and still had to be slow. Rising air of 20–40 m/s near the start fits best, but the data cannot measure a gust's size or direction.

## Size of the disturbance

Working back from the measured lift gives the balance angle directly. It changed by −3.0° (−3.6 to −2.5°) by 17:48:31, at about 0.12° per second.

**Stabilizer effect.** Bombardier calculated Learjet 55 pitch forces for the [NTSB investigation ERA25MA106](https://ntsb.box.com/shared/static/o4fwjk0ekhp1xbsc624gzbs88kgzknoo.pdf). The tables give the pull needed for level flight at four trim settings and thirteen speeds, with flaps up, at 20,830 lb and a center of gravity of 16.85% of the chord. A linear fit in trim setting and lift coefficient matches all 52 values within 0.5% of their range. **Each degree of stabilizer changes the balanced lift coefficient by 0.139.**

The upset needs a lift coefficient change of about −0.30. We adjusted the Learjet 55 value for a center of gravity from 5% to 25%, a longer fuselage and higher Mach number. That gives 0.10–0.21 per degree. The adjustment assumes a tail moment of 1.8–3.2 per radian, based on a value near 2.3 from a [NASA wind-tunnel test](https://ntrs.nasa.gov/api/citations/19720002382/downloads/19720002382.pdf). The Bombardier figures are for low speed.

**Does a Learjet 55 stand in for a Learjet 60?** Three records support it.

- They have the same wing chord in the [type certificate data sheet](https://openairdocs.org/files/sha256/87/08/8708c9528b545749c9f7ca7d05c3c0d490bfb7f1a01e8d69e81e39e7575a8d2d), and stabilizer travel of about 10°.
- The trim actuator recovered from Learjet 60 N999LJ measured [16.38 in, which Learjet matched to about 5.8°](https://ntsb.box.com/shared/static/9yoijv0gu2qrz6ji824p2k72jcfe8fwu.pdf#page=22). The [Learjet 55 actuator limits](https://ntsb.box.com/shared/static/fql0e9xzs8hdp45mvy9eb4sg4ku38p7f.pdf) of 18.77 in at 1° and 13.87 in at 11° give 5.9° for that length.
- The marked takeoff trim range of the Learjet 60, 5.7–8.75°, spans about 0.11° per 1% of center of gravity. A [Learjet 55 checklist](https://ntsb.box.com/shared/static/ofll5muw9a2xiearts334j1y2evv4mw8.pdf) gives 0.12°. We assume that the ends of the marked range match the certified center of gravity limits.

**Trim speed.** We found no published rate in degrees per second for the Learjet 60. The [Pilot's Manual, p. 5-15](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=156) says the primary motor runs slowly below the 6.5° mark, which covers cruise. The [Learjet 35A/36A maintenance manual](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=283) describes a similar system with a speed controller and monitor. It requires 65–69 s from stop to stop at the slow rate and 14–20 s at the fast rate. Its secondary motor takes no more than 68 s. With 7.5° of travel, those are about 0.11 and 0.44° per second. The same slow time over the Learjet 60's 10° would give 0.15° per second. **The Learjet 60 uses the same ratio.** Its [flight manual, FM-123, Change 37, pp. 2-14 and 2-15](https://archive.org/details/afm_20241222/page/n156/mode/1up) says that the rate on the cruise side of the index is about a quarter of the rate on the other side. In cruise the fast rate should occur only if the speed controller fails. The monitor should then light the PITCH TRIM light. The time from stop to stop is still not published. Two times found online belong to a Cessna Citation 650 and a Swearingen Metro. The autopilot value of 0.0267° per second is from a [Learjet 23](https://libraryonline.erau.edu/online-full-text/ntsb/aircraft-accident-reports/AAR83-01.pdf#page=13).

**Travel left.** The Learjet 55 figures and the Learjet 60 takeoff range suggest a cruise setting near 4.8° (3.8–5.9°). That leaves roughly 3.6° (2.5–4.7°) before the nose-down stop. The slow-rate case uses 2.7°.

**How this could be tested.** The [same page](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=156) says a clicker sounds in the headsets and cockpit speakers after about a quarter of a second of continuous stabilizer movement with the flaps up. The [flight manual](https://archive.org/details/afm_20241222/page/n156/mode/1up) checklist says about 1 second. These are approximate times from different checks. The [continuous and intermittent fits](trim-signal.md) illustrate their effect. A cockpit recording could help if a working alert was detectable on a recovered channel. Examination of the actuator could constrain its position at impact. Neither input is currently available.

**Force on the controls.** Extending the Bombardier figures to the speed at 17:48:31 gives about 33 lb of pull per degree of unwanted trim. This is far outside the tabulated range and leaves out Mach effects, damage and changing load. We draw no conclusion from it about recovery.

**Left elevator.** The scenario removes 16% of the tail load, an area proxy based on one half of a surface occupying 32% of the tail chord. It assumes an undeflected elevator and tail lift coefficient of −0.02 to −0.10. This estimates an instantaneous moment offset. The [NASA wind-tunnel comparison](tail-damage.md#what-the-nasa-test-shows) concerns a different quantity, the change in static margin of another aircraft. An elevator under load, a jam, disconnection or flutter could give a different response. In the [Learjet 36 occurrence](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=3), a cabin occupant reported a bang and shudder during recovery. The crew discovered the missing right elevator after landing. The time of its separation was not independently established by that report.

**Autopilot.** The [Learjet 60 Pilot’s Manual, p. 5-52](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=198), specifies pitch authority to 10° nose down and 20° nose up. At about 17:48:25 the modeled change from the reference reached −10°. This cannot establish when or whether an absolute attitude limit was reached. Both the initial pitch relative to the horizon and autopilot status are unknown.

**Recovery.** The balance angle rose again after 17:48:31, to −1.2° by 17:48:43. Something then supplied a nose-up moment. [A later study](pitch-recovery.md) tests what could have done so. Elevator, trim and a sudden change at the tail all remain possible.

## The two minutes before

**Speed.** Estimated Mach fell from 0.783 at 17:45:56 to 0.714 at 17:47:35, at nearly constant pressure altitude. True airspeed fell by about 41 kt. The crew first reported moderate turbulence at 17:46:09. A [limitations table](https://tomgorski.com/asr/LR-60/LR60_Limit_A_Z.pdf#page=2) gives Mach 0.73 for turbulent air. The slowdown may have been deliberate. Added drag from ice, a thrust change or a wind change missing from the weather model could contribute.

**Energy.** From 17:48:00 to 17:48:15 the aircraft gained energy equivalent to 14.8 m/s of climb (9.8–19.6). [Its earlier climb](climb-performance.md) through the same levels averaged 6.4 m/s at higher weight. Allowing for the lower weight gives perhaps 9 m/s, which is our estimate. The rest suggests rising air of roughly 5 m/s, with large uncertainty. A horizontal gust could also contribute.

## Is there evidence of a strong downdraft?

**No, but no sensor sampled the aircraft's position at the right moment.** Three separate checks point the same way.

- **Radar.** A deep, wide column of sinking air needs air to converge above it. The Fort Lauderdale terminal radar scanned 13.1 km, about 1.8 km above the aircraft, 45 s before the high point. Within 3 km of the path the wind component along the beam was spreading apart, by 0.1 to 2.4 × 10⁻³ per second. A 40 m/s downdraft would need about −7.5 × 10⁻³. That figure assumes no vertical motion at a 14.7 km cloud top and equal inflow from all sides.
- **Satellite.** The [GOES-19 infrared scan](https://noaa-goes19.s3.amazonaws.com/index.html#ABI-L2-CMIPC/2026/305/17/) of 17:46–17:49 shows flat cloud tops near −68 °C around the aircraft. It has no cold peak from a strong updraft and no sign of collapse. Colder tops were 45–90 km away. The scans are 5 minutes apart.
- **Published measurements.** [Airborne radar over deep storms](https://doi.org/10.1175/2009JAS3132.1) found peak downdrafts from a few to about 15 m/s, with one near 20 m/s. A [1964 NASA flight program](https://ntrs.nasa.gov/citations/19640021084) in severe Oklahoma storms recorded brief down gusts of 32–38 m/s near 39,000 ft.

One small area about 5 km north-northeast of the high point did show strong convergence at 13.1 km. It was absent at 9.6 km and had reversed three minutes later. The calculation uses one wind component at one height, so its sign is uncertain. A brief gust could have started the upset without appearing in any of these records.

[`scripts/vertical_wind.py`](../scripts/vertical_wind.py) repeats the radar calculation.

## Limits

- No attitude, control position, weight, center of gravity or thrust was recorded in public data.
- The inferred pitch assumes still vertical air. A 20 m/s vertical wind would alter it by about 5°.
- Controls are fixed. Crew inputs, the autopilot and Mach effects on stability appear only as part of the inferred disturbance.
- The model has no roll. It ends before the turn develops.
- We chose the cases and interval after studying the accident.
- An earlier version used trim data from a Learjet 23 or 24. It gave a smaller stabilizer movement and let the 0.027°/s case fit. The Learjet 55 figures rule that out.

Run from the project root with NumPy and SciPy:

```sh
python3 scripts/pitch_model.py
python3 scripts/vertical_wind.py
```

[Results](../public/data/pitch-model.json) · [Interface](../src/controls/analysis/PitchStudy.vue) · [Tests](../tests/pitch-model.test.js)
