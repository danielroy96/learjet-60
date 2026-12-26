# How heavy were the left elevator sections?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Estimated weights support a release during the dive, not before the nose dropped.** With them, the first release of any piece is at about 17:49:09 and the 90% range is 17:49:02–17:49:17. The [earlier estimate](shared-release.md), which assumed nothing about weight, gave 17:49:11 and 17:49:00–17:49:18. The [main estimate](combined-release.md#with-the-estimated-weights), which allows more doubts, gives 17:49:08.5 (17:48:50.5–17:49:17.5) with these weights.

- **A Learjet 60 elevator weighs about 9 kg, and about 3 kg of that is a lead weight at its tip.** These are our estimates. We found no published weight for the assembly.
- **The outboard section was probably the heavy one.** If it kept the lead, it weighed about 4.6 kg and tended to fall edge-on, like a dart. That explains the high mass per drag area that every earlier fit wanted there.
- **The middle section was light and should have tumbled.** It has no lead, so it balances too far back to hold itself edge-on.
- **The exception, and what became of it.** If the middle section did fly edge-on, it could have left about 15 s earlier, at 17:48:44–17:49:01. A later [simulation of the falls](section-fall.md) does not support that. In it the middle section never held edge-on.

The report does not say whether the lead was found with either outboard piece. These are model results. They are not probabilities of what happened, and they do not show why the elevator came off.

## What we know about the weight

| Evidence | What it shows | Aircraft |
|---|---|---|
| [Structural repair manual](control-surfaces.md) | Lead-alloy weights at the forward edge of the tip cover | Learjet 60 |
| [Dealer listing without the tip cover](https://baspartsales.com/products/2434000-151-learjet-elevator-assembly-lh) | A block bolted across the front of the tip frame, with round trim washers behind it | Part 2434000-151 |
| [Dealer](https://baspartsales.com/products/2434000-177-learjet-60-elevator-assembly-lh) [listings](https://baspartsales.com/products/2434000-177-learjet-60-elevator-assembly-lh-with-green-repairable-tag-core-bas-621-261123-01-kx112326aj-03) of complete elevators | Stated weights of 20–24 lb (9–11 kg) | Learjet 60, one from serial 60-259 |
| [Maintenance manual, 27-00-00, pp. 216–218](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=38) | The elevator must be slightly nose-heavy about its hinge, by 10.0–10.5 in-lb | Learjet 35, a stand-in |

**The dealer weights are weak evidence.** Many of that shop's listings carry round figures, and they may include packing. We therefore allowed 7.5–11 kg. The Learjet 35 manual also says that each elevator's weight is written on its inboard rib. We could not read one in the photos.

## Two estimates of the lead

1. **By balance.** The lead must balance the rest of the elevator about the hinge. We took the outline from a [dealer photo](https://baspartsales.com/products/2434000-177-learjet-60-elevator-assembly-lh) and the 2.1 m span from the [plan view](control-surfaces.md). This gives **2.9 kg (2.1–3.7)**, about 0.24 m ahead of the hinge.
2. **By size.** The block in the photo without a tip cover, scaled by the frame around it, gives **3.9 kg (2.1–5.7)** if it is lead.

They agree. We use the first.

## The two recovered groups

The report gives no fracture positions. We cut the elevator at random places, 10–40% and 50–90% of the way out.

| Section | Mass, kg | Mass per face area, kg/m² | β tumbling, kg/m² | β edge-on, kg/m² | Balance margin |
|---|---:|---:|---:|---:|---:|
| Middle | 2.5 (1.3–3.9) | 7.6 (5.7–9.9) | 22 (15–32) | 196 (79–480) | −0.17 (−0.22 to −0.12) |
| Outboard with the lead | 4.6 (3.5–6.0) | 22 (15–38) | 65 (40–117) | 592 (217–1,614) | +0.22 (0.09–0.30) |
| Outboard without it | 1.7 (1.0–2.8) | 8.5 (6.3–11.4) | 25 (17–36) | 220 (88–543) | See [results](../public/data/elevator-mass.json) |

β is mass divided by drag coefficient and area. The drag coefficients are those in the [construction notes](control-surfaces.md), with 0.015–0.10 for edge-on flight.

**Balance margin** is how far the balance point lies ahead of the quarter-chord line, where lift acts on a thin section at small angles, as a share of the mean width. A positive value tends to keep a section edge-on. A negative one makes it turn broadside and tumble. Torn edges and bent skin could change this. The [simulation](section-fall.md#what-could-change-it) tries both.

The earlier fit, which knew nothing of these weights, had already asked for 110 kg/m² (35–249) outboard and 9 kg/m² (2.5–33) in the middle. **That is the pattern expected if the lead stayed with the outboard section.** The fit prefers lead kept over lead lost only slightly, by 1.4 in the logarithm of the best score, so it does not settle it.

## Release times with these weights

All eight groups, no gliding, one sequence:

| Assumption | First release (90% range) | Middle section | Outboard section |
|---|---|---:|---:|
| No weight information, as before | 17:49:11 (17:49:00–17:49:18) | 17:49:12 | 17:49:16 |
| **Lead kept** | **17:49:09 (17:49:02–17:49:17)** | 17:49:10 | 17:49:12 |
| Lead kept, outboard always tumbling | 17:49:13 (17:49:02–17:49:18) | 17:49:14 | 17:49:17 |
| Lead kept, outboard always edge-on | 17:49:08 (17:49:01–17:49:15) | 17:49:10 | 17:49:11 |
| Lead lost | 17:49:10 (17:49:01–17:49:16) | 17:49:11 | 17:49:13 |
| Lead kept, separate times | 17:49:03 (17:48:51–17:49:11) | 17:49:05 | 17:49:09 |
| Both sections always edge-on | 17:48:55 (17:48:44–17:49:01) | 17:48:55 | 17:49:08 |

**Reproducibility check, December 26.** The table retains the original calculation. Running the sampler at [347f737](https://github.com/danielroy96/learjet-60/blob/347f737/scripts/shared_release.py) reproduced the archived results byte for byte. The [revised sampler](https://github.com/danielroy96/learjet-60/commit/491e392) changed which draws were used. In the extreme case with both sections edge-on, the median first release moved from 17:48:54.75 to 17:48:55.12 and the upper endpoint from 17:49:01.50 to 17:49:02.25. These differences reflect numerical sampling. The precision of the fitted times is much lower than the displayed fractions of a second.

### The elevator alone, with gliding

Here the two groups leave together and the others are ignored, as in the [earlier test](shared-release.md#the-elevator-alone). The figures show how far the logarithm of the score falls below its best time.

| Release | No glide, no weights | No glide, lead kept | Long glide ahead, no weights | Long glide ahead, lead kept | Long glide ahead, both edge-on |
|---|---:|---:|---:|---:|---:|
| 17:48:15, high point | −18.7 | −48.2 | −8.4 | −9.7 | −3.0 |
| 17:48:29, Mayday | −16.0 | −36.6 | −7.3 | −8.7 | −2.5 |
| 17:48:39, overspeed call | −14.0 | −28.5 | −6.4 | −7.8 | −1.6 |
| 17:48:49 | −11.5 | −17.6 | −4.0 | −5.6 | 0 |
| 17:49:03, bank report | −3.7 | −3.5 | −0.4 | −1.1 | −0.2 |

**The weights nearly close the path without gliding, and narrow the one with it.** The case that favored an early release most was a pair of heavy pieces on long, straight glides. The middle section is probably too light for that.

## Method

[`scripts/elevator_mass.py`](../scripts/elevator_mass.py) draws 200,000 elevators from these ranges, all our judgment unless a source is named:

- hinge line 3–6 cm behind the leading edge, 0.5–1.5 kg of hinge fittings on it, and up to twice as much skin and spar mass per area in the forward third;
- nose-heavy by 0–0.3 kg·m, which includes the Learjet 35 limit of 0.12;
- photo height stretched by 1.00–1.25, because the camera looked down at an angle.

It then gives each section a mix of tumbling, broadside and edge-on. Sections without lead get 45%, 45% and 10%. The outboard section with lead gets 45%, 10% and 45%. **We set these shares before refitting, and worked out the balance margins afterwards.** The case with both sections edge-on was added after the first results. The other six groups keep the earlier assumptions. The [simulated falls](section-fall.md) later replaced these shares. The first release is then about 4 s later, at 17:49:13.

Running the unchanged case through the edited code gave the published scores exactly.

## What would settle it

- Whether the lead was still in either outboard piece.
- The measured weights and fracture positions of the three pieces.
- A weight from the inboard rib of any Learjet 60 elevator, which a maintenance shop could read.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/elevator_mass.py
python3 scripts/elevator_mass.py --release sequence   # these two can run at the same time
python3 scripts/elevator_mass.py --release alone
```

[Results](../public/data/elevator-mass.json) · [Tests](../tests/elevator-mass.test.js)
