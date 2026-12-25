# How would the elevator sections have turned as they fell?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

*Updated later on December 24. We [tuned the tumbling](tumbling.md) to published drop tests and ran everything again.*

## Finding

**In this simulation the middle section of the left elevator never held itself edge-on.** That was the one case in our [weight estimates](elevator-mass.md) that allowed an early release, at about 17:48:55. The simulation does not support it.

- **The middle section** turned or tumbled in all 800 main falls. Its balance point is about 8% of its width ahead of the center. It would need to be about 25% ahead to hold edge-on in half of the falls.
- **The outboard section with its lead** stayed edge-on for most of the later fall in 62% of cases. Its balance point is about 49% ahead.
- **The outboard section without its lead** never held edge-on.
- **The release moves slightly later.** The first piece leaves at about 17:49:13, with a 90% range of 17:49:04–17:49:18. With assumed shares it was 17:49:09.

The weights, shapes and air forces are estimates, and these shares describe the model. They are not probabilities of what happened, and they do not show why the elevator came off.

## Results

Each section leaves at 17:49:09 with the aircraft's velocity, nearly edge-on and with a random spin. β is mass per drag area, taken from the time to reach the ground.

| Section | Edge-on for over 80% of the lower half | β, kg/m² (90% range) | Fall time, s | Landing shift from a plain drag body, m |
|---|---:|---:|---:|---:|
| Middle | 0% | 11 (7–18) | 410 (315–509) | 390 (68–2,404) |
| Outboard with the lead | 62% | 110 (55–655) | 124 (50–178) | 170 (30–1,069) |
| Outboard without it | 0% | 17 (11–28) | 322 (250–410) | 250 (55–802) |

**These tumbling pieces wobble. A piece that spins steadily end over end falls at about half the speed.** From [published drop tests](tumbling.md), its β would be about 2.5 (1.5–4.8) for the middle section and 3.4 (1.8–6.4) for the outboard one without lead. The release times below use half of each.

The [earlier release fit](shared-release.md) knew nothing of these weights and asked for 9 kg/m² in the middle and 110 outboard. **The simulated values are close to both, if the outboard section kept its lead.**

Few wobbling sections glided for long. About 5% of middle sections, and fewer than 1% of outboard ones, moved sideways at more than half their rate of descent over the lower half of the fall. A steadily spinning piece could move sideways about as fast as it falls.

### What could change it

| Change, 240 falls each | Middle, edge-on | Outboard with lead, edge-on |
|---|---:|---:|
| None | 0% | 70% |
| Released at 17:48:55 | 0% | 68% |
| Any starting attitude | 0% | 69% |
| Skin bent three times as much | 0.4% | 51% |
| No lag in the air loads / lag of 4 | 0% / 0% | 68% / 69% |
| Full rotational damping | 0% | 68% |
| Rear 30% / 60% of the width torn off | 0% / 0% | 69% / 65% |
| Lowest edge-on drag | 0% | 66% |
| Half the time step | 0% | 69% |
| Before the tumbling was tuned | 0% | 66% |

| Middle section balanced ahead of its center by | 10% | 15% | 20% | 25% | 30% | 35% |
|---|---:|---:|---:|---:|---:|---:|
| Edge-on | 0% | 0% | 1% | 48% | 89% | 94% |

## Release times

We refitted all eight groups with the simulated β in place of the [assumed shares](elevator-mass.md#method) of tumbling, broadside and edge-on.

| Case, one sequence unless stated | First release (90% range) | Middle section | Outboard section |
|---|---|---:|---:|
| Assumed shares, lead kept | 17:49:09 (17:49:02–17:49:17) | 17:49:10 | 17:49:12 |
| Simulated, before tuning | 17:49:10 (17:49:02–17:49:17) | 17:49:12 | 17:49:14 |
| **Simulated, lead kept** | **17:49:13 (17:49:04–17:49:18)** | 17:49:16 | 17:49:15 |
| Simulated, with a 10% edge-on share for the middle | 17:49:13 (17:49:03–17:49:18) | 17:49:15 | 17:49:15 |
| Simulated, lead lost | 17:49:16 (17:49:07–17:49:22) | 17:49:18 | 17:49:21 |
| Simulated, lead kept, one instant | 17:49:17 (17:49:12–17:49:21) | 17:49:17 | 17:49:17 |
| Simulated, lead kept, separate times | 17:49:06 (17:48:49–17:49:14) | 17:49:09 | 17:49:11 |

The best score with the lead kept is 1.4 higher, in logarithms, than with it lost. Before tuning the gap was 3.8. **That earlier support for the lead staying on has weakened, and it settles nothing.**

For the two elevator groups alone, a release at the high point scores 50 below the best time without gliding. With long glides ahead it scores 12 below. The assumed shares gave 48 and 10.

## Method

[`scripts/section_fall.cpp`](../scripts/section_fall.cpp) follows a thin, rigid section in all six directions of movement, in still standard air. [`scripts/section_fall.py`](../scripts/section_fall.py) takes its mass, balance point and inertia from the [weight estimates](elevator-mass.md#method).

- **Force at right angles to the section.** This follows [Richards (2010)](https://people.eng.unimelb.edu.au/imarusic/proceedings/17/212_Paper.pdf), who measured it on flat rectangular plates. The force acts a quarter of the width from the leading edge at small angles and moves to the center as the plate turns broadside.
- **Rotation.** The point of action follows the angle with a lag of 0.5–2.5 half-widths of travel. Damping comes from thin-wing theory and from drag on the moving faces. A spinning plate also makes lift and is pushed toward a steady spin. These settings are [tuned to drop tests](tumbling.md).
- **Unknowns.** Edge-on drag of 0.015–0.10, a bent-skin offset of about 2°, small twisting moments, and stall angles moved by up to 4°. These ranges are our judgment.

We fixed two choices before the refit. The spread of β was widened by a factor of 1.4, to allow for errors in the model. One case also kept a 10% edge-on share for the middle section.

## How far to trust it

- **Holding edge-on: good.** A plate should do this only when it balances ahead of its quarter line, 25% ahead of center. We tried 75 combinations of plate shape and settings, 30 of them tuned. None held with the balance point at 0% or 15%. At 30% some always did, from 3% to all of them.
- **Tumbling: weaker.** The tuned model matches 3 m drops, but falls into a wobble over longer ones. We do not know how often real sections would do that, so the refit uses both kinds of tumbling.
- **Correction.** We first wrote that the model's tumbling drag was too high, because it was above the [FAA figures](control-surfaces.md). Published drops show the opposite for steady tumbling. The first version's drag was often too low, so β may have been too high.
- **Rigid sections in still air.** Flapping skin, gusts, compressibility and further break-up are left out. A section could also have carried other parts with it.
- **Landing shift.** The release fit does not use the shifts in the table directly. It allows a side force of 10% of drag, raised to 30% for a section that may tumble steadily.

## What would settle it

- Whether the lead was still in either outboard piece.
- The size, weight and balance point of the recovered middle section.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/section_fall.py --check     # plates with known behavior
python3 scripts/section_fall.py             # about 5 minutes
python3 scripts/section_fall.py --balance
python3 scripts/elevator_mass.py --simulated --release sequence --steps 600   # these two can run at the same time
python3 scripts/elevator_mass.py --simulated --release alone
```

[Results](../public/data/section-fall.json) · [Tests](../tests/section-fall.test.js)
