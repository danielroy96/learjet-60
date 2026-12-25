# N722BD · What could have shrunk the nose-down effect?

November 1, 2026 · UTC on the [archive time base](time-check.md) · Follows the [pitch model](pitch-model.md)

## Finding

After 17:48:31 the nose-down effect became smaller. **The timing rules out some explanations but cannot choose between those that remain.**

- **Something changed.** An aircraft left with the same nose-down effect would have been pulling about 0.5 g at 17:48:43. The flight path shows 1.3 g. Rising speed and normal stability do not close that gap.
- **The change began around 17:48:33–35 if it was steady, or came at 17:48:36–38 if it was sudden.** It was mostly over by about 17:48:42.
- **Still possible:** nose-up elevator, nose-up trim, or a sudden change in the tail. Each fits about as well as the others.
- **Mach tuck works the wrong way.** It pushes the nose down as speed rises.
- **Little support from timing for losing the left elevator.** The [estimate from recovery locations](shared-release.md) puts that at 17:49:01 or later unless the piece glided, and losing it from neutral would push the nose down.

A nose-up elevator input is one possibility among several. **Nothing here shows what the crew did or whether recovery was possible.** Pull forces are not estimated.

## How the effect changed

The balance angle is the angle of attack, relative to level flight, at which the aircraft would settle. We recalculated it with the bank included, because the aircraft was starting to roll.

| UTC | Balance angle | 5th–95th percentile |
|---|---:|---:|
| 17:48:32 | −2.9° | −3.5 to −2.5° |
| 17:48:36 | −2.5° | −2.9 to −2.1° |
| 17:48:40 | −1.6° | −2.0 to −1.2° |
| 17:48:43.5 | −1.2° | −1.5 to −0.9° |

About 60% of the effect went. The change of 1.7° equals roughly 1.3° of stabilizer movement on the Learjet 55 figures. The effect did not disappear, and it grew again after 17:48:46 as the bank steepened.

## Method

[`scripts/pitch_recovery.py`](../scripts/pitch_recovery.py) runs the pitch model from 17:48:10 to 17:48:46 with three changes.

- The lift is tilted by the bank inferred from the flight path. That bank assumes no sideslip.
- The force along the path is taken from the [lift history](lift-history.md). Our simple drag law missed the sharp rise in drag after 17:48:34, and the first fits did not converge.
- Track is fitted as well as height, groundspeed and vertical rate.

Every case has the same steady nose-down change first, then its own explanation. All are refitted twice. The misfit counts 131 values. **Scores are not probabilities.** Groundspeed alone contributes about 110 points or more to every good case.

| What happened after the nose-down change | Misfit |
|---|---:|
| Steady nose-up change, 6 s | 183 |
| Trim running back at 0.44°/s | 183 |
| Trim running back at 0.15°/s | 184 |
| Nose-up effect growing with Mach above 0.85 | 188 |
| Trim running back at 0.11°/s | 190 |
| Two sudden nose-up changes | 192 |
| One sudden nose-up change | 192 |
| Mach trim working from the start | 239 |
| Effect shrinking as dynamic pressure rises | 440 |
| Rising air, up to 40 m/s | 524 |
| Nothing | 680 |

**Correction, December 25, 2026.** The first version of these fits left out one effect. When the wind along the path changes, the airspeed changes with it for a moment. We corrected the equations and ran every fit and trial again. The seven leading cases rose by 9–12 and the others by 19–53. The conclusions did not change.

**Can the reports separate the leaders?** No. We flew four of them past the real report times with invented noise, three times each, and refitted all four. The wrong explanations scored at most 12 points worse than the true one, and sometimes better. One more scored 15 worse, probably because its search stopped early. The top seven cases here span 9 points.

**Do the exclusions hold?** Yes. "Nothing" and "shrinking with dynamic pressure" stayed far behind with 30% more or less bank, and with the fit ending 4 s earlier or 6 s later.

## Each explanation

**Nose-up elevator.** Fits as a steady or a sudden change. The model sees a moment at the tail, not a hand on the control wheel. The autopilot moves the same elevator. Its [state is unknown](pitch-model.md).

**Trim reversal.** A slow rate fits, but at 0.11°/s it needs a stabilizer at the strong end of our range. With the central Learjet 55 strength the misfit is 196 at 0.15°/s and 225 at 0.11°/s. The lower rate is from the Learjet 35A manual. The higher one covers the Learjet 60's longer travel in the same time. The fast rate also fits, but the [flight manual](pitch-model.md#size-of-the-disturbance) gives only the slow one at a cruise setting.

**Mach trim.** This is a new candidate. The [Learjet 60 Pilot's Manual](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=149) says that with the autopilot off, the system adds nose-up trim as Mach rises above about 0.70. It uses the primary trim motor, which [runs slowly in cruise](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=152). Working throughout, it fits less well. If the autopilot disconnected partway, it would look like a slow trim run back. The trim schedule is not published, and nothing shows whether the system operated.

**Mach effects on the airframe.** The NTSB's [Learjet 24 report](https://libraryonline.erau.edu/online-full-text/ntsb/aircraft-accident-reports/AAR82-04.pdf#page=17) says that beyond the Mach limit the wing's center of pressure moves aft and pushes the nose down. The best fit needs the opposite, a nose-up effect of about 73° per unit of Mach. Most of the change also came while estimated Mach rose only from 0.87 to 0.89. We found no Learjet 60 data at these speeds, so an unusual response is not excluded.

**Damage.** A sudden change of about 2° nose-up fits. Losing the left elevator from neutral would be nose-down and [at most 0.9°](pitch-model.md#size-of-the-disturbance). A part that had been holding the nose down, or a jam that freed itself, could act the other way. No evidence shows either.

**A stick puller.** Early Learjets had one, which pulled the control column back near the Mach limit. Estimated Mach passed that limit at about 17:48:31. The Learjet 60 manual describes only a [warning horn](https://cdn.sprinkle.com/library/pdfs/gap-filler/929-poh-8e4d3a6328a8.pdf#page=163), so we did not include one.

## What would separate them

- **Cockpit recording:** the trim clicker, autopilot disconnect tone and overspeed horn, with times.
- **Trim actuator length:** a trim run that reversed should end near the cruise setting. The present estimate of the change is too rough to test against without it.
- **Elevator and tail wreckage:** signs of a jam or an early failure.
- **Mach trim schedule and trim rate** for the Learjet 60, from chapter 22 or 27 of its maintenance manual.

## Limits

- No attitude, control position, trim position or autopilot state was recorded in public data.
- We chose the cases and the interval after seeing the change.
- Lift slope and stability stay constant with Mach. Both should change above Mach 0.8, which could alter the size of the effect more than its timing.
- Bank is inferred from the same flight path. With 30% more bank every misfit rises by about 120–175 points.
- Only the open archive was used.

```sh
python3 scripts/pitch_recovery.py
python3 scripts/pitch_recovery.py --recover
python3 scripts/pitch_recovery.py --vary
```

[Results](../public/data/pitch-recovery.json) · [Tests](../tests/pitch-recovery.test.js)
