# How heavy is wreckage for its drag?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Published values for real wreckage support the drag range behind our release times.** We assumed that a typical piece has 3–30 kg of mass for each square meter of drag area, centered on 9.5. Skin from a Boeing 747 has a median of 10.3. Fragments of the space shuttle Columbia have a median of about 11.

Refitting with ranges taken from that wreckage puts the first release between 17:49:06.5 and 17:49:13. The [published estimate](shared-release.md) is 17:49:11. Every 90% range still starts after the overspeed call at 17:48:39.

**None of these are Learjet 60 pieces.** They show that our assumption is reasonable, not what the recovered pieces weigh.

## What we found

Mass per drag area, or β, sets how fast a piece falls and how far the wind carries it. Reports usually give it in lb/ft². One lb/ft² is 4.88 kg/m².

| Source | Pieces | Lowest | Middle | Highest |
|---|---|---:|---:|---:|
| China Airlines 611, skin | 7 | 8.5 | 10.3 | 18.6 |
| China Airlines 611, doors and nearby skin | 6 | 24 | 44 | 98 |
| China Airlines 611, all but engines and forward body | 15 | 8.5 | 24 | 122 |
| Columbia, middle two thirds | about 15,400 | 3.4 | 11 | 73 |
| **Our assumed typical value** | | **3** | **9.5** | **30** |

All values are in kg/m². Our model also lets single pieces lie well outside the typical range.

- **China Airlines 611** was a Boeing 747 that broke up at about 35,000 ft in 2002. The [Taiwanese report, table 2.9-1](https://www.ttsb.gov.tw/media/3090/ci611_report_english_vol_1.pdf#page=251) lists each piece. Investigators chose the values from the recovered pieces, then found that the calculated paths passed within 1,000 ft of the recovery positions on average.
- **Columbia** broke up during reentry in 2003. The [Accident Investigation Board, volume II, figure 2-6](https://govinfo.library.unt.edu/caib/news/report/pdf/vol2/part16.pdf#page=9) charts pieces with at least two known dimensions. We read the bar heights from the chart. They add up to within 1% of the stated 15,470 pieces. Many weights were estimated, and the pieces include light heat-shield tiles.

**These are estimates by investigators, not drop tests.** We found no measured fall speeds for comparable pieces.

## A check on tumbling drag

For four 747 pieces the report gives both weight and size, so we can work back to a drag coefficient on face area:

| Piece | Drag coefficient |
|---|---:|
| Large skin with door frame | 0.23 |
| Door L5 | 0.24 |
| Cargo door skin | 0.36 |
| Frame and skin | 0.59 |

The [FAA figures](control-surfaces.md) we use for tumbling plates give 0.24–0.47. The report's authors may have used similar handbook figures, so this is not fully independent.

**Correction, later on December 24.** We wrote here that our [elevator simulation](section-fall.md#how-far-to-trust-it), at 0.4–0.7, probably fell a little too slowly. [Published drop tests](tumbling.md) show that a plate tumbling steadily has a drag coefficient of about 2–3 for shapes like ours, so it falls at about half the speed our model gave. The 747 values may describe irregular tumbling, or simply repeat the handbook.

## Release times with the published values

We fixed four ranges from the tables before refitting:

| Typical mass per drag area | First release (90% range) | Last release |
|---|---|---:|
| **Ours, 3–30 kg/m²** | **17:49:11.5 (17:49:00–17:49:18)** | 17:49:27.75 |
| 747 skin, 8.5–18.6 | 17:49:11 (17:49:01–17:49:17.5) | 17:49:27.75 |
| 747 skin scaled to Learjet sheet, 3.0–10.5 | 17:49:13 (17:49:04–17:49:19) | 17:49:28.25 |
| Columbia, 11 with its wide spread | 17:49:12 (17:49:02.5–17:49:18) | 17:49:28 |
| All 747 pieces, 24 | 17:49:06.5 (17:48:58–17:49:13) | 17:49:26.5 |

The last row includes large doors and an entire tail, so it is a deliberately heavy case. The scaled row is the closest to a small jet. It reduces the 747 skin values by the ratio of [Learjet aileron sheet](control-surfaces.md#an-independent-check-on-drag) to the weight per area of one 747 piece.

The best scores differ by less than 2 in logarithms, so **the recovery sites do not choose between these ranges.**

## Correction

Earlier today we wrote that we had found no measured values for comparable pieces. The 747 table was in a paper we had already opened, as a blurred image that we took to be unreadable. The full report has it as text.

## Limits

- We took each Columbia bar's label as the middle of its range. If the labels mark an edge instead, the median is 8 or 15.
- 747 skin is thicker than Learjet skin, and the pieces were much larger.
- Shuttle debris was heated and broken in different ways.
- Two NTSB studies, for TWA 800 and SilkAir 185, may hold more values. The NTSB's old links to them now lead to its docket home page.
- The weights of the recovered N722BD pieces would replace all of this.

```sh
python3 scripts/wreckage_drag.py
LJ_CACHE=/path/to/prepared/cache python3 scripts/wreckage_drag.py --release   # about 90 seconds
```

[Results](../public/data/wreckage-drag.json) · [Tests](../tests/wreckage-drag.test.js)
