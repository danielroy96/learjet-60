# What could have moved the nose down so slowly?

N722BD · November 1, 2026 · Added December 24, 2026, extended December 25 · UTC on the [archive time base](time-check.md)

## Subsequent check, December 26

The [earlier-start and solver comparison](onset-timing.md) found that five of 27 selected reference fits started the disturbance before the model began integrating. Starting the simulation before the gap, using individual velocity messages and refitting at a shorter time step preserved the main distinction. A gradual change and a sudden transition to slight static instability produced similar trajectories. A single abrupt change that retained stability fit poorly. The numerical results below describe the original 23 s calculation.

## Finding

**Several proposed changes reproduced the descent. The flight data could not distinguish them reliably.** Between about 17:48:12 and 17:48:31 the angle at which the aircraft would balance moved by about 3° nose down. This page tests what could do that at the right size, speed and shape.

- **Every explanation needs help from something else.** A steady change alone leaves a misfit of 27. Made-up flights score 2–10. Losing forward push from about 17:48:21, through less thrust or more drag, brings it to 8.5. The size and duration of the change stay about the same. Rising air of 20 m/s or more would also do it, but the climb suggests only about [5 m/s](pitch-model.md#the-two-minutes-before).
- **Still possible, with that help:** a slow stabilizer trim run, repeated short trim movements, an elevator that moved slowly, at least three separate steps, or [one sudden loss of pitch stability](#a-sudden-loss-of-pitch-stability).
- **A slow movement does not prove a slow cause.** An aircraft that suddenly lost its pitch stability would drift nose down by itself after a small push. We missed this at first.
- **Does not fit:** any single sudden change that leaves the pitch stability intact, whatever its size. That includes losing the left elevator in one step, from neutral or already deflected. A fast trim run, thrust alone, and a realistic shift of the center of gravity also fail.
- **Damage to the left elevator in stages from neutral is too weak.** Three steps fit only if they total about 3°. The [estimate](pitch-model.md) for losing that elevator from neutral is 0.1–0.9°.
- **Slow ice on the tail fits only at the edge of our limits.** We found no source for ice that could act that fast.
- **None of the survivors explains the partial return after 17:48:31 by itself.** Each needs a second change, or a nose-up effect that grows with Mach.
- **The survivors cannot be told apart from this data.** Wreckage or a cockpit recording could do it.

These misfits are not probabilities. **Nothing here identifies a cause, shows that the trim or elevator moved, or says anything about the crew's actions.**

## Correction to earlier pages

While building this test we found an omission in four scripts: `pitch_model.py`, `pitch_recovery.py`, `combined_upset.py` and the model fits in `lift_history.py`. We have now corrected all four, run them again and updated their pages. They had added the wind to the airspeed to get groundspeed. They had left out that a change of wind also changes the airspeed for a moment. In the weather model the tailwind falls by 1.2 m/s over the first 23 s and by 2.4 m/s by 17:48:43.

| Case | Earlier equations | Corrected |
| --- | ---: | ---: |
| Steady change, misfit | 20.6 | **27.1** |
| Steady change, balance angle | −3.2° | −2.8° |
| One sudden change, misfit | 86.1 | **100.0** |

The conclusions that rested on these equations hold, but their numbers shift. The measured lift and drag in the lift history do not use them. This page uses the corrected equations throughout.

## What closes the gap?

We gave a steady change one extra effect at a time. The pass mark of 9.1 was fixed before the runs. It was the worst score of the correct answer in an [earlier set of made-up flights](combined-upset.md#can-the-data-tell-the-mixtures-apart). Run again with the corrected equations, that set gives 7.7. By that mark a steady change with lost thrust alone would narrowly miss, at 8.5. We kept the mark we had fixed.

| Extra effect | Misfit | Balance change | Reasonable? |
| --- | ---: | ---: | --- |
| None | 27.1 | −2.8° | |
| **Thrust falling by 0.085 of weight over 8 s** | **8.5** | −3.5° | Possible. Not measured |
| Thrust falling by 0.06 / 0.04 / 0.02 of weight | 9.4 / 12.5 / 18.3 | −2.8 to −4.0° | Possible |
| Drag law, up to 15% more drag at Mach 0.80 | 20.2 | −3.2° | Yes |
| Drag law, wide | 8.6 | −2.7° | No. It gives 2.6 times the drag at Mach 0.80, a normal cruise speed |
| Tailwind falling by 5 / 10 / 15 m/s | 21.6 / 15.8 / 10.9 | −3.4 to −3.8° | 5 m/s, yes |
| Tailwind rising by 5 / 10 / 15 m/s | 25.5 / 23.6 / 21.6 | −3.3 to −4.1° | 5 m/s, yes |
| Rising air, 5 / 10 / 20 m/s | 19.3 / 13.2 / 7.0 | −2.8 to −3.0° | 5 m/s, yes |
| Side wind of 10 or 20 m/s | 27.2 / 27.4 | −2.8 to −3.0° | |
| Trim change with Mach, up to 15° per unit | 24.6 | −3.2° | Yes |
| Pitch stability that changes with Mach | 25.6 | −4.3° | Yes |
| Thrust falling and 5 m/s of rising air | 5.5 | −2.7° | Possible |

- **The common need is less net forward push from about 17:48:21.** The data cannot say whether thrust fell or drag rose. A fixed pitch stability of −0.64, −1.07 or −1.8 per radian gives the same answer, 8.8–9.0.
- **It does not change the main requirement.** With any of these the balance angle still moves by 2.6–4.3°, over 16–20 s from 10% to 90%.
- **None replaces the change at the aircraft.** Without it, the best misfit is 55, from a trim change with Mach four times our limit. Every single effect of reasonable size scored above 2,000.
- **Rough air does not explain the gap.** In 72 made-up flights with a plain steady change, the correct answer scored 2.5–7.4 with up to 1.5 m/s of turbulence, and at most 10.1 with 3 m/s.

## The candidates

Three levels of help were tried: none, a thrust change, and full help. Full help adds gusts of up to 5 m/s and the drag law within 15%.

| Candidate | Size and rate the fit needs | What is plausible | Misfit: alone / thrust / full | Verdict |
| --- | --- | --- | ---: | --- |
| Trim run, slow rate | 2.6–2.9° of stabilizer at 0.11–0.13°/s for 22–26 s | 0.11–0.17°/s, 2.5–4.7° left to the stop. *Rate borrowed, Learjet 35A* | 27.1 / 8.5 / 5.2 | **Fits with help** |
| Trim run, fast rate | 3.3° in 9 s | 0.38–0.79°/s. *Borrowed* | 76.7 / 34.5 / 25.2 | Does not fit |
| Short trim movements | 1.6–3.7° in total, in bursts near 3 s, moving at least half the time | Same rates | 26.7 / 8.1 / 6.3 | **Fits with help** |
| Elevator drifting | −3.4 to −3.9° of balance angle in 22–28 s, or about 5–6° of both elevators | Travel is enough. No rate published | 27.1 / 8.5 / 6.4 | **Fits with help** |
| Elevator settling after a sudden force | 5–6°, with a 30 s delay | The delay is at our limit. No source | 31.7 / 8.9 / 7.1 | Fits with help, at a limit |
| Elevator under a constant force | −2.5 to −3.0° | Hinge moments not published | 36.1 / 9.4 / 6.0 | Fits only with full help |
| One sudden change, any size, stability kept | −2.1° or more | | 100 / 51 / 42 | Does not fit |
| **Sudden loss of pitch stability** | All of it and 3–15% more, with a push of 0.1–0.2° | [See below](#a-sudden-loss-of-pitch-stability) | 23.5 / 6.9 / 5.1 | **Fits with help** |
| Left elevator lost from neutral | At least 3° | 0.1–0.9°. *Learjet 55 figures* | 826 / 822 / 592 | Does not fit |
| Left elevator in three stages from neutral | At least 3° | 0.1–0.9° in total | 1,011 / 984 / 690 | Does not fit |
| Two steps, any size | −1.6° and −1.5°, 11 s apart | | 26.5 / 11.7 / 10.4 | Does not fit, narrowly |
| Three steps, any size | −1.2°, −0.9° and −1.2°, 6 and 14 s after the first | More than three times the neutral estimate | 20.5 / 4.9 / 3.6 | **Fits with help**, not from neutral |
| Ice on the tail, slowly | −1.7° and a 31–38% loss of pitch stability in 23 s | Our limits: 1.7° and 50%. No source for the speed | 26.8 / 10.8 / 5.2 | Fits only with full help, at a limit |
| Ice leaving the tail at once | −1.2° and a 50% loss of stability | Same limits | 91 / 45 / 36 | Does not fit |
| Wing losing up to 10% of its lift | About 80% of its lift | 10% | 4,078 / 3,516 / 2,397 | Does not fit |
| Center of gravity moving forward | 17% of the chord or more | 4% | 311 / 286 / 201 | Does not fit |
| Thrust change alone | | Thrust line up to 0.7 m above the center of gravity. *Assumed* | 301 / 301 / 193 | Does not fit |
| Mach tuck after a small change | 23–25° per unit of Mach from Mach 0.74 | About 11° at most, see below | 87 / 59 / 19 at 11° | Does not fit |

### A sudden loss of pitch stability

*Added December 25, 2026.* Our first cases let at most half the pitch stability go. A wider search of an [older case](pitch-model.md#results) found a better answer beyond that limit.

**With the pitch slope slightly unstable, a small disturbance can grow gradually.** This one sudden event fits slightly better than a steady change: 23.5 without help and 6.9 with a thrust change. It starts at about 17:48:09–17:48:11.

**The closest fits occupied a narrow range.** The following cases fixed the remaining stability and allowed a thrust change. A [later comparison](tail-plan.md#3-flight-path-comparison) included the earlier measurements and additional forces. Near-neutral stability also reproduced much of the motion in that comparison.

| Stability left, per radian | Misfit |
| --- | ---: |
| −0.10, weakly stable | 38 |
| −0.05 | 31 |
| 0, neutral | 13 |
| **+0.03 to +0.06, slightly unstable** | **7** |
| +0.10 | 88 |
| +0.20 | about 3,000 |

The band is the same whether the aircraft began at −0.64 or −1.07. An event would have to remove almost exactly the stability the aircraft had. That makes it less natural than a steady change, but we cannot rule it out.

**Could losing the left elevator do it?** The [NASA margin proxy](tail-damage.md#what-the-nasa-test-shows) gives about 5% of the stabilizers’ contribution to static margin on a conventional transport. Scaling it to a Learjet derivative assumes similar geometry and equal lift slopes. The modeled loss was about 0.06–0.14 per radian. Even allowing 0.23 per radian from the weakest tested start, misfits of 88, 43 and 30 exceeded the study comparison value of 9.1. The original area proxy gave a larger change.

- Scaling the contribution to stability by an assumed 16% share of tail area gave a loss of 0.17–0.46 per radian. Neither scaling has been verified for a Learjet 60 at this Mach number.
- Even with the largest loss, the aircraft would have to start near −0.40. The misfits are then 23.7, 6.9 and 5.4. From −0.50 they are 67, 30 and 13. From −0.64, the weakest value we have for a similar Learjet, they are 90, 44 and 33.
- The [recovery positions](shared-release.md) favor a much later release of the elevator pieces.

**Other ways to lose stability** also look too small one at a time, unless the aircraft started out weakly stable. The [same page](tail-damage.md#how-much-would-a-learjet-need-to-lose) covers free elevators, lost delta fins and a load moving aft. It also shows that one broken control rod would free only one elevator, and that a failed spring in the linkage does not fit. We found no figures for disturbed flow at the tail.

### Other notes on the candidates

**Losing the left elevator while it was deflected.** A loss in one step that keeps the stability fails whatever its size, because it is sudden. If it went in steps, a total of 3° equals about 10° (6–16°) of nose-up deflection on that elevator beforehand. The aircraft would already have been well out of trim. That estimate uses Learjet 55 figures.

**Mach tuck.** With no limit on its strength, tuck after a small change scores 6.8 with a thrust change. It would have to be more than twice as strong as normal stability can offset. [14 CFR 25.173](https://www.law.cornell.edu/cfr/text/14/25.173) and [25.175](https://www.law.cornell.edu/cfr/text/14/25.175) require a stable response to speed in cruise. That limits it to about 11° per unit (9–12°). Damage could break that assumption. Starting only above Mach 0.77 also fails, at 29 or more.

**Center of gravity.** A shift of 1% of the chord takes about 178 kg·m. That is one 80 kg person moving 2.2 m. Fuel burned in 22 s is about 14 lb at the average climb rate of 38 lb a minute. Neither comes close.

**Ice.** Even 0.2 g/m³ of liquid water, all of it freezing on, adds only about 1 mm in 22 s. Ice already present could still change its effect as speed and angle change. A [wind-tunnel test Learjet took part in](tail-damage.md#what-about-ice-on-the-tail) found that ice made a business jet's tail stall at 5–33% less lift. We could not find what it did to the stability.

## After 17:48:31

By 17:48:43 about 60% of the change [had gone](pitch-recovery.md). We carried each survivor on to that time, with the bank taken from the flight path. The elevator settling after a sudden force behaves like the first column but scores up to 50 points worse, so it is left out here.

| What happened next | Slow trim run, elevator drift or short bursts | Three steps | Sudden loss of pitch stability | Elevator under constant force, full help | Tail ice, full help |
| --- | ---: | ---: | ---: | ---: | ---: |
| Nothing more | 242 | 241 | 269 | 98 | 225 |
| Effect shrinks as dynamic pressure rises | 115–116 | 107 | 210 | 98 | 97 |
| Pitch stability grows with Mach | 113–114 | 96 | 78 | 69 | 79 |
| Nose-up effect with Mach, up to 15° per unit | 70 | 63 | 50 | 50 | 46 |
| Nose-up effect with Mach, any size | 49 | 46 | 50 | 49 | 46 |
| One sudden return | 56 | 51 | 49 | 52 | 55 |
| Trim running back at the slow rate | 49 | | | | |
| Slower return, up to 15 s | 48–49 | 45 | 49 | 49 | 46 |

- **A second change is needed.** Rising speed and normal stability do not produce the return.
- **The return looks gradual rather than sudden,** by 3–11 points, except after a sudden loss of stability, where it makes no difference. This is a hint only. In made-up flights after a trim run, the wrong one of these two scored 5–11 worse.
- **A nose-up effect with Mach does as well as a separate event.** In made-up flights the two often scored within 1 of each other. The Learjet 60's Mach trim moves the nose up as Mach rises, but its schedule is not published. We cannot say whether it is strong enough.
- **The model is incomplete here.** The best score is 45. Made-up flights reached 14–29. The return period therefore does not identify a mechanism, and small differences in this table mean little.

## Can the survivors be told apart?

The eight candidate mechanisms were compared on 48 synthetic flights, with and without light turbulence. At the reported precision the generating mechanism was the **unique best fit in 7 of 48 cases**. It tied with one other mechanism in 2 more. Giving each tied fit half credit yields 8 of 48, compared with 6 expected from a uniform choice. The earlier count of 9 included both ties at full credit. At least six candidates came within 4 score units of the best in every flight. These trials share the simulator and its assumptions. They do not estimate the probability of identifying the cause of this accident.

The observations below could distinguish some of the modeled mechanisms. Several observations may be required.

| Observation | Trim run | Short trim movements | Elevator moving slowly | Damage in steps | Ice on the tail |
| --- | --- | --- | --- | --- | --- |
| **Trim clicker** on a cockpit recording | Possible sustained indication | Short groups or none | No indication required | No indication required | No indication required |
| **Trim actuator length.** *Learjet 55 scale* | About 17.7–18.3 in, or 17.2–17.5 in if it later ran back by 60% | Same | About 16.9 in, the cruise setting | About 16.9 in | About 16.9 in |
| **Trim motors, brake and speed controller** | Fault or command on one motor | Repeated commands | Normal | Normal | Normal |
| **Actuator screw and backup rod** | Intact threads | Intact threads | Intact | Intact, unless the stabilizer itself came loose | Intact |
| **Left elevator hinge fractures** | Overload late in the dive | Overload late in the dive | Overload, or a worn or jammed linkage | Older or stepwise fractures | Overload late in the dive |
| **Elevator cables, linkage and pitch servo** | Normal | Normal | Jam, disconnect or servo fault | Damage near the hinge | Normal |
| **Noise or vibration near 17:48:12** | None expected | None expected | Possible | Expected, in steps | Possible buffet |

A sudden loss of stability would leave the trim silent, with the actuator near its cruise setting. It could come with a noise or a shudder near 17:48:10 and with damage at the tail.

The [27 December recorder analysis](trim-signal.md) compares two assumed alert delays, initial motor response and movement accumulated only within the observation window. In the original short-burst study, 1.6–3.7° describes programmed travel, which can extend beyond the observations. The actuator may have moved again after 17:48:43. The cruise setting could also lie between 16.4 and 17.4 in.

**Engine records would test the shared need.** Every survivor needs less thrust or more drag from about 17:48:21. Any stored fan speeds for 17:48:15–17:48:30 would show which. We do not know whether this aircraft's engine computers kept them.

## Published evidence

**Learjet 60**

- The [Pilot's Manual](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=156) says that the primary motor serves pilot trim and Mach trim. The secondary motor serves secondary trim and the autopilot. Mach trim works above about Mach 0.70 with the autopilot off.
- The [flight manual](https://archive.org/details/afm_20241222/page/n156/mode/1up) gives the cruise-side trim rate as about one-fourth of the low-speed rate. It gives no rate in degrees per second.
- [Another page](https://archive.org/details/afm_20241222/page/n392/mode/1up) says that ice on the stabilizer can slow the trim, shake the elevator and change its forces.
- A voluntary report from April 2023 in [NASA's collection](https://asrs.arc.nasa.gov/docs/rpsts/upsets.pdf), number 1988714, describes a shudder and a sudden pitch-down at FL410 with the autopilot on. We read only an extract. It is unverified and does not show a shared cause.

**Borrowed from other Learjets**

- The [Learjet 35A manual](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=283) sets the slow, fast and secondary trim times.
- A [Learjet 24 accident report](https://libraryonline.erau.edu/online-full-text/ntsb/aircraft-accident-reports/AAR82-04.pdf) gives pull forces of 50–60 lb in a nose-down trim fault, and 85 lb at the stop at 300 kt.
- On a Learjet 45, a [broken stabilizer actuator screw](https://www.govinfo.gov/content/pkg/FR-2003-04-21/html/03-9430.htm) caused severe vibration and then a sudden nose-down pitch.
- On the Learjet 55, a [stabilizer anti-ice fault](https://www.govinfo.gov/content/pkg/FR-1999-08-02/html/99-19297.htm) could cause severe buffeting of the controls.

None of these shows that the same thing happened to this aircraft.

**Not found:** the Learjet 60 trim rate in degrees per second, its Mach trim schedule, its elevator hinge moments, the change in stability from tail ice on a Learjet, or engine thrust near 35,000 ft. A 1983 Gates Learjet paper, [Elevator and Rudder Hinge Forces on the Learjet Model 55](https://ntrs.nasa.gov/citations/19840007536), could narrow the elevator cases. We have not read it.

## Method and limits

[`scripts/slow_change.py`](../scripts/slow_change.py) extends the [pitch model](pitch-model.md). Each case refits the airframe values, starting state and its own parameters to 17 reports from 17:48:10 to 17:48:33. The scales are 12 m, 1.0 m/s and 2.5 m/s. The longer fits use 29 reports to 17:48:43 and let the drag law vary more. The new solver matches the corrected `combined_upset.py` to 1 × 10⁻¹¹. A separate Python model with a different search gives 27.5 for a steady change, 100.1 for a sudden one and 9.2 for a steady change with lost thrust.

**Fixed before the runs:** the pass mark, most candidates and their limits.

**Changed after seeing results:**

- the tighter drag law, once the first one gave unrealistic drag
- the three levels of help, once thrust closed the gap and 5 m/s of wind did not
- the list of fits that ask for too much to carry on: strong Mach tuck, a large shift of the center of gravity, and a large loss of wing lift
- the sudden loss of pitch stability, with the four cases that use it, and the table of stability left
- the way stability gained with Mach adds to what is left. It had multiplied it, which matters only for tail ice and for the new case
- the two Mach tuck cases with limits, fixed sizes of thrust and stability, and the sudden return and trim run back after 17:48:31
- three steps instead of two in the made-up returns, because two steps missed the pass mark

**Limits**

- The angle of attack, pitch, thrust and control positions were not recorded. All are inferred.
- Several survivors are the same curve under another name. The model sees a moment at the tail and not its source.
- The pass mark comes from the earlier equations. The corrected ones give 7.7. Two steps miss the mark by only 1.3, so that exclusion is weak.
- Thrust reaches our upper limit of 0.13 of weight in several fits. Held to 0.11, near what the [earlier climb](climb-performance.md) needed, a steady change still scores 8.5.
- Only the adsb.lol archive was fitted. The aircraft flies in a vertical plane, apart from the inferred bank after 17:48:31.
- Combined events, such as damage that also moved the trim, were not tested.

```sh
python scripts/slow_change.py --check
python scripts/slow_change.py --workers 2
node --test tests/slow-change.test.js
```

**Reproduction, 26 December.** An independent execution of the same code reproduced all 93 reported mechanism fits, the 36 later trial comparisons and the scores for the real trajectory. Some of the saved parameter vectors had previously been rounded to nine significant digits. Using full precision changed scores by at most 0.2 in one of the 48 synthetic trials. Repeating trial 6201 with each vector reproduced both versions. The result file now retains the full fitted vectors. The counts above were the same in both runs.

[Results](../public/data/slow-change.json) · [Tests](../tests/slow-change.test.js)
