# When did the recovered pieces leave the aircraft?

N722BD · November 1, 2026 · UTC on the [archive time base](time-check.md)

**Replaced on December 25, 2026.** Our main estimate now [allows every known doubt at once](combined-release.md). It puts the first release at 17:49:06, with a 90% range of 17:48:48–17:49:18. This page describes the first, simpler version, whose range was too narrow.

## Finding

**If the pieces fell without gliding, the first left at about 17:49:11 and the last at about 17:49:28.** The central 90% ranges are 17:49:00–17:49:18 and 17:49:24–17:49:31.

- **Without gliding, the start is after the first two distress calls.** In every such variation, the range for the first release begins after the overspeed call at 17:48:39. It can include the bank report at 17:49:03.
- **Gliding changes little if the pieces left in one sequence of up to a minute.** The middle estimate for the first release stays between 17:49:08 and 17:49:14.
- **Gliding allows an earlier start if each piece could leave at its own time.** The range then begins as early as 17:48:23, before the Mayday call at 17:48:29.
- **Groups 6, 7 and 8 fit best as the last to leave,** about 10 s after the others. A stronger side force weakens that.
- **One shared instant fits less well but is not excluded.** It would be about 17:49:18.
- **The order of the two left elevator groups is not resolved.**
- **An elevator release near the high point is possible but needs a particular glide.** The outboard pieces would need about three minutes or more of steady lift in the right direction. Very few of the glides tested do that.

The six-times side force case was added after seeing the first results. These ranges describe the model under its stated assumptions. They are not probabilities of what happened, and they do not show why any piece separated.

## What is new

The [earlier comparison](group-releases.md) tested one wind field at a time and counted a miss of 500 m as a fit. Here all eight locations are fitted together. They share one unknown wind error and one typical drag value, so a wind that helps one piece must also suit the others.

There are eight locations and at least nine pieces, because group 5 is two fragments. They are treated as eight objects.

## Release times

| Group | Piece | Middle estimate | 90% range |
|---|---|---:|---:|
| 1 | Left elevator, middle | 17:49:12 | 17:49:01–17:49:20 |
| 2 | Right delta fin skin | 17:49:16 | 17:49:04–17:49:23 |
| 3 | Aileron skin | 17:49:18 | 17:49:09–17:49:24 |
| 4 | Delta fin skin | 17:49:18 | 17:49:09–17:49:24 |
| 5 | Left elevator, outboard | 17:49:16 | 17:49:10–17:49:20 |
| 6 | Skin | 17:49:26 | 17:49:21–17:49:30 |
| 7 | Right delta fin, lower skin | 17:49:27 | 17:49:22–17:49:30 |
| 8 | Unidentified | 17:49:26 | 17:49:22–17:49:31 |

First to last takes 10–26 s, with a middle estimate of 16 s. Groups 6 to 8 fall where the archive's position integrity had dropped to zero, from 17:49:26.

The outboard elevator no longer needs the 300 kg/m² limit that the earlier fits reached. Its range is 35–249 kg/m². That is high for a bare elevator section, but [about right for one that kept its lead balance weight](elevator-mass.md). The earlier three-time example falls inside these ranges for every group except this one, which it placed 0.5 s before the range begins, at 17:49:09.5.

## How far the answer depends on the assumptions

| Change | First release, middle (90% range) | Last release, middle |
|---|---|---:|
| Main case | 17:49:11 (17:49:00–17:49:18) | 17:49:28 |
| HRRR wind instead of radar | 17:49:12 (17:48:54–17:49:18) | 17:49:28 |
| 17 UTC forecast | 17:49:08 (17:48:55–17:49:16) | 17:49:28 |
| HRRR with twice the wind error | 17:49:06 (17:48:44–17:49:18) | 17:49:27 |
| Half the wind error | 17:49:12 (17:49:04–17:49:18) | 17:49:28 |
| No side force | 17:49:10 (17:49:01–17:49:14) | 17:49:27 |
| Side force three times larger | 17:49:14 (17:49:02–17:49:22) | 17:49:28 |
| Side force six times larger (rough) | 17:49:19 (17:49:10–17:49:24) | 17:49:29 |
| Drag limit 100 / 1,000 kg/m² | 17:49:12 / 17:49:11 | 17:49:28 / 17:49:28 |
| Each time independent, no sequence | 17:49:02 (17:48:49–17:49:12) | 17:49:28 |
| One location left out, eight ways | 17:49:10 to 17:49:14 | 17:49:27 to 17:49:29 |

**The last release barely moves. The first depends most on the wind and on assuming a single sequence.** Treating the pieces as one sequence pulls the times together. Without it the first release is about 9 s earlier. A [later test](release-spread.md) found that the 60 s limit does not matter, and that letting only the elevator leave separately moves the first release about 2 s earlier.

### Could everything have left at once?

The logarithm of the score advantage for a sequence is 8.3 in the main case and 6.7 with HRRR wind. It falls to 2.3 if each piece meets its own wind error of 3 m/s, and to 0.6 if side force reaches 30% of drag. At 0.6 the two fit about equally. The answer depends on how the pieces flew, which is unknown.

### The elevator

The outboard group's time minus the middle section's is +3 s, with a range of −3 to +14 s. They could have left together. Both ranges fall after the [nose-down effect shrank](pitch-recovery.md) at about 17:48:33–42.

## What if the pieces glided?

Added December 24, 2026. The first version of this estimate left gliding out and named it as the largest gap.

[`scripts/shared_glide.py`](../scripts/shared_glide.py) lets any piece glide, using the lift model of the [earlier glide tests](glide-duration.md). A glide has a lift-to-drag ratio (L/D) of 0.1–2, starts 0–30 s after release and lasts from 10 s until landing. Gliding and not gliding get equal weight. No source shows that any piece glided.

Direction matters. "Any direction" spreads glides evenly around the compass. "Ahead" keeps them within about 25° of the aircraft's track at release. We added it after the first runs because a piece keeps the aircraft's motion at first.

### All eight together

| Assumption | First release, middle (90% range) | Last release, middle |
|---|---|---:|
| No glide | 17:49:11 (17:49:01–17:49:18) | 17:49:28 |
| Any direction, up to 60 s | 17:49:11 (17:48:59–17:49:20) | 17:49:28 |
| Any direction, any length | 17:49:14 (17:49:02–17:49:21) | 17:49:28 |
| Ahead, up to 60 s | 17:49:10 (17:49:00–17:49:18) | 17:49:28 |
| Ahead, any length | 17:49:10 (17:49:00–17:49:18) | 17:49:28 |
| Ahead, every piece glides | 17:49:09 (17:48:57–17:49:17) | 17:49:27 |
| Ahead, HRRR wind | 17:49:08 (17:48:52–17:49:17) | 17:49:27 |
| **Each time independent, any direction** | 17:49:00 (**17:48:37**–17:49:12) | 17:49:28 |
| **Each time independent, ahead** | 17:48:58 (**17:48:23**–17:49:11) | 17:49:29 |

The first seven rows assume one sequence of up to 60 s. Groups 6 to 8 must leave late, so that assumption also holds the elevator late. **It cannot test an elevator that left well before everything else.** The next section does, and so does a [later test of the sequence](release-spread.md).

### The elevator alone

Here both left elevator groups leave together and the other pieces are ignored. The score is how far the logarithm falls below its best time. It measures how well the assumptions explain both locations, including how rare a suitable glide is. It is not a probability.

| Release | No glide | Any direction, up to 3 min | Ahead, any length | Ahead, any length, heavy pieces |
|---|---:|---:|---:|---:|
| 17:48:15, high point | −18.7 | −17.3 | −8.4 | −5.9 |
| 17:48:29, Mayday | −16.0 | −13.1 | −7.3 | −5.1 |
| 17:48:39, overspeed call | −14.0 | −10.5 | −6.4 | −4.2 |
| 17:48:49 | −11.5 | −7.3 | −4.0 | −2.4 |
| 17:49:03, bank report | −3.7 | −2.6 | −0.4 | −0.2 |
| 17:49:08–17:49:16 | 0 to −1.1 | 0 to −1.0 | 0 to −0.2 | 0 to −0.9 |

"Heavy" means a typical 30–300 kg/m². **Every assumption fits best with a release at 17:49:08 or later, though 17:49:03 is nearly as good for glides straight ahead. Long, straight glides by heavy pieces weaken that preference most.**

The next table shows how rare the needed glides are, with radar winds and no extra wind error. It counts glides landing within 1 km of the outboard site, out of 65,536 at each time.

| Release | Share, any direction | Share, ahead | Shortest lift that worked |
|---|---:|---:|---:|
| 17:48:15 | 0.02% | 0.06% | 208 s |
| 17:48:29 | 0.04% | 0.07% | 162 s |
| 17:48:39 | 0.08% | 0.12% | 137 s |
| 17:48:49 | 0.15% | 0.34% | 82 s |
| 17:49:08 | 2.2% | 7.0% | 10 s, the shortest tested |

The best glide from the high point lands 39 m from the outboard site and 11 m from the middle site. **Early release is therefore possible in this model, as the [earlier tests](glide.md) found.** It needs more to go right. A piece balanced to glide steadily would make it less of a coincidence.

**Later estimates of the [weight and balance of each section](elevator-mass.md) make it less likely.** The middle section is probably too light, and balanced too far back, for a long steady glide. In a [simulation of the falls](section-fall.md), about 5% of middle sections and fewer than 1% of outboard ones glided for long. A section that [tumbled steadily](tumbling.md) could also move sideways about as fast as it fell. It would fall slowly, though, and that fits an early release worse.

**A later test with [all eight pieces and made-up glides](release-spread.md#could-a-long-glide-hide-it) agrees.** An early release still scores well below a late one. In a few of the made-up cases, though, a long glide hid it.

### Checks

- **Solver.** It reproduces the four published examples, which miss by 466, 493, 139 and 117 m. Quartering the step moved 99% of landings by less than 2 m.
- **Wind response.** The quick wind correction differs from a full rerun by 18 m at the median and 180 m at the 90th percentile.
- **Known answers.** In 24 invented sequences with gliding pieces, the 90% ranges held 173 of 192 piece times.
- **Directions.** The script stops if any quarter of the compass is under-sampled.

## Method

[`scripts/shared_release.py`](../scripts/shared_release.py) uses the [existing trajectory solver](fragment-method.md). The main assumptions were set before any release time was computed.

| Quantity | Main case | Shared by all pieces? |
|---|---|---|
| Wind | HRRR plus the mean [radar difference](wind-check.md) | Yes |
| Wind error | 3 m/s each way, alike over about 2.5 km of height | Yes |
| Vertical air motion | 1 m/s | Yes |
| Typical mass per drag area | 3–30 kg/m² | Yes |
| Spread about that | A factor of 1.4 to 4, up to 300 kg/m² | Yes |
| Own wind error | 1.5 m/s | No |
| Steady side force | 10% of drag, any direction | No |
| Plotted position | 100 m | No |
| Sequence | Start from 17:47:40, lasting 1–60 s | Yes |

1. Simulate falls for 187 release times and 73 drag values, then measure how each landing point moves with wind at eight heights, vertical wind and side force.
2. Sample the shared wind error. For each sample, sum over drag, release time, start and length.
3. Draw release times that agree with all eight locations.

The wind error, own wind, side force and drag ranges were our judgment. [Later checks](assumption-checks.md) support the wind and the [typical drag](wreckage-drag.md), but not the 2.5 km height scale, which matters little. The side force is probably too small for light pieces that [tumble steadily](tumbling.md). A larger one gives a later release. No measurements of the fragments are available. A [separate test](elevator-mass.md) uses estimated weights for the two elevator groups. Combining each piece's own errors gives landing scatter of about 320–980 m.

## Checks

- **Known answers.** We invented 32 sequences from the same assumptions and refitted them. The 90% ranges held 238 of 256 piece times, 30 of 32 first releases and 31 of 32 last releases. This tests the calculation, not the assumptions.
- **Trajectory solver.** For 480 sampled landings, rerunning the full solver moved the landing point by 27 m at the median and 222 m at the 95th percentile. Both are smaller than the landing scatter.
- **Sampling.** Separate chains agree within 1%.

## Limits

- The main estimate has no gliding. The glide tests hold L/D and direction fixed, which a real piece may not.
- Pieces that broke up later in the fall or changed drag are not modeled. A piece that broke off a larger one would show when the larger one left.
- Pieces start with the aircraft's velocity and no push. Aircraft position and speed are taken as exact, which is weakest after 17:49:26. A [slower final descent](late-pieces.md) moves the last three pieces by a quarter of a second at most.
- The archive clock and the preliminary report differ by [9.25 s](time-check.md). That would move every time together.
- The recovery points are read from a figure. Movement on the ground after landing is not included.
- The radar profile is regional. [Scans over the fall area](assumption-checks.md#the-wind) agree with it to about 2 m/s, but a gust could differ.

```sh
export LJ_CACHE=/path/to/prepared/cache   # atmosphere, launches and 17 UTC forecast
python3 scripts/shared_release.py --responses --steps 450 --chains 2
python3 scripts/shared_release.py --only "main,one instant,separate times,side force 0.6" --steps 700 --chains 3
python3 scripts/shared_release.py --recover 32 --steps 500
python3 scripts/shared_release.py --compare --steps 300
python3 scripts/shared_release.py --confirm
python3 scripts/shared_glide.py --prepare
python3 scripts/shared_glide.py --steps 260
python3 scripts/shared_glide.py --elevators
python3 scripts/shared_glide.py --recover 24 --steps 220
```

[Results](../public/data/shared-release.json) · [Glide results](../public/data/shared-glide.json) · [Tests](../tests/shared-release.test.js) · [Glide tests](../tests/shared-glide.test.js)
