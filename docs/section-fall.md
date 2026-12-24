# How would the elevator sections have turned as they fell?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**In this simulation the middle section of the left elevator never held itself edge-on.** That was the one case in our [weight estimates](elevator-mass.md) that allowed an early release, at about 17:48:55. The simulation does not support it.

- **The middle section** turned or tumbled in all 800 main falls. Its balance point is about 8% of its width ahead of the center. It would need to be about 25% ahead to hold edge-on in half of the falls.
- **The outboard section with its lead** stayed edge-on for most of the later fall in 64% of cases. Its balance point is about 49% ahead.
- **The outboard section without its lead** never held edge-on.
- **The release times hardly change.** The first piece leaves at about 17:49:10, with a 90% range of 17:49:02–17:49:17.

The weights, shapes and air forces are estimates, and these shares describe the model. They are not probabilities of what happened, and they do not show why the elevator came off.

## Results

Each section leaves at 17:49:09 with the aircraft's velocity, nearly edge-on and with a random spin. β is mass per drag area, taken from the time to reach the ground.

| Section | Edge-on for over 80% of the lower half | β, kg/m² (90% range) | Fall time, s | Landing shift from a plain drag body, m |
|---|---:|---:|---:|---:|
| Middle | 0% | 12 (4–18) | 390 (311–638) | 160 (27–901) |
| Outboard with the lead | 64% | 102 (41–578) | 130 (53–208) | 200 (36–1,045) |
| Outboard without it | 0% | 14 (5–23) | 355 (275–586) | 100 (24–360) |

The [earlier release fit](shared-release.md) knew nothing of these weights and asked for 9 kg/m² in the middle and 110 outboard. **The simulated values are close to both, if the outboard section kept its lead.**

Few sections glided for long. Fewer than 1% moved sideways at more than half their rate of descent over the lower half of the fall.

### What could change it

| Change, 240 falls each | Middle, edge-on | Outboard with lead, edge-on |
|---|---:|---:|
| None | 0% | 66% |
| Released at 17:48:55 | 0% | 66% |
| Any starting attitude | 0% | 64% |
| Skin bent three times as much | 0.4% | 46% |
| No lag in the air loads / lag of 4 | 0% / 0% | 63% / 70% |
| Full rotational damping | 0% | 63% |
| Rear 30% / 60% of the width torn off | 0% / 0% | 68% / 62% |
| Lowest edge-on drag | 0% | 61% |
| Half the time step | 0% | 65% |

| Middle section balanced ahead of its center by | 10% | 15% | 20% | 25% | 30% | 35% |
|---|---:|---:|---:|---:|---:|---:|
| Edge-on | 0% | 0% | 2% | 53% | 92% | 95% |

## Release times

We refitted all eight groups with the simulated β in place of the [assumed shares](elevator-mass.md#method) of tumbling, broadside and edge-on.

| Case, one sequence unless stated | First release (90% range) | Middle section | Outboard section |
|---|---|---:|---:|
| Assumed shares, lead kept | 17:49:09 (17:49:02–17:49:17) | 17:49:10 | 17:49:12 |
| **Simulated, lead kept** | **17:49:10 (17:49:02–17:49:17)** | 17:49:12 | 17:49:14 |
| Simulated, with a 10% edge-on share for the middle | 17:49:10 (17:49:02–17:49:17) | 17:49:12 | 17:49:14 |
| Simulated, lead lost | 17:49:10 (17:49:00–17:49:18) | 17:49:11 | 17:49:18 |
| Simulated, lead kept, one instant | 17:49:15 (17:49:09–17:49:19) | 17:49:15 | 17:49:15 |
| Simulated, lead kept, separate times | 17:49:05 (17:48:56–17:49:12) | 17:49:07 | 17:49:12 |

The best score with the lead kept is 3.8 higher, in logarithms, than with it lost. The assumed shares gave 1.4. This leans toward the lead staying on, but does not settle it.

For the two elevator groups alone, a release at the high point scores 47 below the best time without gliding. With long glides ahead it scores 13 below. The assumed shares gave 48 and 10.

## Method

[`scripts/section_fall.cpp`](../scripts/section_fall.cpp) follows a thin, rigid section in all six directions of movement, in still standard air. [`scripts/section_fall.py`](../scripts/section_fall.py) takes its mass, balance point and inertia from the [weight estimates](elevator-mass.md#method).

- **Force at right angles to the section.** This follows [Richards (2010)](https://people.eng.unimelb.edu.au/imarusic/proceedings/17/212_Paper.pdf), who measured it on flat rectangular plates. The force acts a quarter of the width from the leading edge at small angles and moves to the center as the plate turns broadside.
- **Rotation.** The point of action follows the angle with a lag of 0.5–2.5 half-widths of travel. Damping comes from thin-wing theory and from drag on the moving faces.
- **Unknowns.** Edge-on drag of 0.015–0.10, a bent-skin offset of about 2°, small twisting moments, and stall angles moved by up to 4°. These ranges are our judgment.

We fixed two choices before the refit. The spread of β was widened by a factor of 1.4, because of the tumbling error below. One case also kept a 10% edge-on share for the middle section.

## How far to trust it

- **Holding edge-on: good.** A plate should do this only when it balances ahead of its quarter line, 25% ahead of center. We tried 45 combinations of plate shape, lag and damping. None held with the balance point at 0% or 15%. At 30% some always did, from 3% to all of them.
- **Tumbling: weaker.** The model's plates often turn too slowly. Their drag on face area is 0.4–0.7 for plates 2.3–4 times longer than wide, against 0.24–0.47 from the [FAA figures](control-surfaces.md) used before. Square plates came out far worse, up to about 4. The simulated β for a tumbling section may therefore be too low.
- **Rigid sections in still air.** Flapping skin, gusts, compressibility and further break-up are left out. A section could also have carried other parts with it.
- **Landing shift.** The release fit allows for a steady side force, but does not use the shifts in the table directly.

## What would settle it

- Whether the lead was still in either outboard piece.
- The size, weight and balance point of the recovered middle section.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/section_fall.py --check     # plates with known behavior
python3 scripts/section_fall.py             # about 2 minutes
python3 scripts/section_fall.py --balance
python3 scripts/elevator_mass.py --simulated --release sequence   # these two can run at the same time
python3 scripts/elevator_mass.py --simulated --release alone
```

[Results](../public/data/section-fall.json) · [Tests](../tests/section-fall.test.js)
