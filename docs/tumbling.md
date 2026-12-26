# How fast does a tumbling piece fall?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Our falling-piece model lost the steady spin that real plates keep, so tumbling pieces could fall about twice as fast as they should.** We tuned it to published drop tests and ran the elevator sections again.

- **The middle section still never held edge-on.** That was the main result of the [simulation](section-fall.md), and it stands.
- **Steady tumbling is about half as fast as wobbling.** A middle section spinning steadily end over end would have about 2.5 kg of mass per square meter of drag area. A wobbling one would have about 11. Sinking speed follows the square root of that figure.
- **The first release moves about 3 s later,** to 17:49:13, with a 90% range of 17:49:04–17:49:18. It was 17:49:10 with the earlier simulation. The [published estimate](shared-release.md), which uses no weights, is 17:49:11.

These are model results. They are not probabilities of what happened, and they do not show why the elevator came off.

## Correction

We had written that the model fell too slowly, because its drag was above the [FAA figures](control-surfaces.md) for tumbling plates. **That was the wrong way round.** The FAA figures average a plate over random attitudes. A plate that spins steadily also makes lift, and measured drops show that its drag is about five times higher or more, so it sinks at less than half the speed.

## What the drop tests show

[Wang and others (2013)](https://web.xidian.edu.cn/rfhu/files/20140306_205453.pdf) filmed stiff cards tumbling in still air. They also plot earlier drops by Dupleich (1941). Most of our sections have a similar shape and somewhat more inertia for their width. Drag here is on face area, from the sinking speed.

| Length over width | Drag, from Wang | Drag, from Dupleich | Sideways speed over sinking speed |
|---:|---:|---:|---:|
| 1 | | 1.8 | 0.6 |
| 2 | 1.8–2.1 | 2.4–3.3 | 0.6–1.0 |
| 3 | 2.3–2.6 | 2.7–5.2 | 0.8–1.3 |
| 4 | 2.6–3.3 | 3.7 | 1.0–1.3 |

The FAA figures give 0.24–0.47, and our earlier model gave 0.4–0.7 for plates 2.3–4 times longer than wide.

## What was wrong

Started exactly level, the old model tumbled at about the right speed. **With a tilt of a few degrees it fell into a slow wobble within 3 m.** Only 1–8% of its cards were still tumbling level by the lower half of that drop. The published drops were straight and steady.

We added two effects to the [model](../scripts/section_fall.cpp): the lift that a spinning plate makes, and the push that brings it to a steady spin. We then tuned five settings to one set of Wang's drops and tested them on another.

| | Before | Tuned |
|---|---:|---:|
| Mean squared miss, drops used for tuning | 6.9 | 1.4 |
| **Mean squared miss, drops held back** | **6.5** | **1.7** |
| Tilted cards still tumbling level after 3 m | 1–8% | 100% |

One unit is a miss of 5% in speed, 10% in spin or 15% in glide. The main remaining error is too much glide for short plates. Rather than one best setting, each simulated fall draws from 40 that fit about equally well.

## What we still do not know

**Over 12 m, the tuned model also drops into a wobble.** The drops we used were 3 m high, so they cannot say whether that is right. One [later paper](https://www.jstage.jst.go.jp/article/jfst/4/1/4_1_168/_pdf) says that plates dropped from 600–3,000 m in 1969 could tumble whatever their starting attitude. That favors steady tumbling, but we have not seen the original report, and it does not cover torn pieces.

We therefore use both. The wobble comes from the tuned model. The steady spin comes straight from the published sinking speeds, with room for sideways travel. The main case gives each half the weight. **That share is a judgment, made before the refit.** The table below also shows all of one and all of the other.

## Release times

All eight groups, in one sequence, with the [estimated weights](elevator-mass.md) and the lead kept:

| How the middle section tumbled | First release (90% range) | Middle section | Outboard section |
|---|---|---:|---:|
| Earlier simulation | 17:49:10 (17:49:02–17:49:17) | 17:49:12 | 17:49:14 |
| **Half steady, half wobbling** | **17:49:13 (17:49:04–17:49:18)** | 17:49:16 | 17:49:15 |
| Always wobbling | 17:49:10 (17:49:02–17:49:16) | 17:49:12 | 17:49:14 |
| Always steady | 17:49:14 (17:49:07–17:49:19) | 17:49:18 | 17:49:16 |
| Always steady, with more sideways travel | 17:49:14 (17:49:06–17:49:19) | 17:49:20 | 17:49:16 |

Best scores differ by 0.4 at most, so **the recovery sites do not say how it tumbled.**

The same physics applies to the skin pieces. If all eight are given a lighter typical range of 1–10 kg/m², in place of 3–30, the first release is at 17:49:14 (17:49:04–17:49:20). With more sideways travel as well, it is at 17:49:17. In every refit here, slower-falling pieces gave a later release, not an earlier one. The two lighter ranges were tried after the main case.

## Limits

- The cards were 3–4 cm wide. Ours are about 35 cm wide and moved far faster. The same later paper reports a disagreement about scale: one author measured faster spin at higher speed, and another put that down to friction in the test bearings.
- The cards were flat, balanced and rigid. Torn sections are not.
- We read Dupleich's values from a small chart.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/tumbling.py              # tune, under a minute
python3 scripts/section_fall.py          # falls, about 5 minutes
python3 scripts/section_fall.py --balance
python3 scripts/elevator_mass.py --simulated --release sequence --steps 600   # about 3 minutes
python3 scripts/tumbling.py --release
```

**Reproduction check, 26 December.** Two functions in the published script had the same name. The later definition prevented the plate calibration from starting. After renaming the release-time fit, a clean run reproduced the stored plate data, calibrated coefficients and held-out results exactly. The two eight-site fits reproduced the median first and last times. Other time summaries changed by at most 0.25 s, one time step. The scale and material limitations above remain.

[Results](../public/data/tumbling.json) · [Tests](../tests/tumbling.test.js)
