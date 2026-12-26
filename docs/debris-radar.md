# Did the airport weather radar see the falling pieces?

N722BD · November 1, 2026 · Added December 25, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**No statistically distinct return could be attributed to a fragment.** The TDJT airport weather radar, about 17 km from the site, scanned the area during the modeled descent of the fragments. The score for the accident scans was −0.34, below the 4.48 threshold. The absence of a detection provides little evidence for or against a particular release time.

The search exceeded its threshold in **21 of 820 trials (2.6%)** with eight simulated targets under the nominal scattering model. Two of the 164 control configurations (1.2%) also exceeded the threshold. Those controls were used to set the threshold. They reused 15 volumes at different times and bearings. These percentages describe the experiment and cannot establish an operational false alarm rate.

- **The pieces get few looks.** The beam is about 160 m across at that distance and each layer of sky is scanned only every few minutes. The eight pieces together pass close to the middle of a beam about four times.
- **Flat pieces flash.** A tumbling sheet sends back a strong echo for a small part of each turn and very little in between.
- **The radar removes small targets.** It is built to delete aircraft and birds, and [its own data shows that](#the-radar-deletes-small-targets).

We had expected a tumbling elevator section to stand out clearly from the rain. That was wrong. It came from the average echo, which a few bright flashes dominate.

## The search

We fixed the method, the areas and the pass mark before looking at the accident scans.

1. **Paths.** We flew 320,000 falls from the flight path, released at any time from 17:48:15 to 17:49:28, with different drag and wind errors. For each piece we kept falls that land close to where it was found. They tumble and do not glide.
2. **Looks.** For each fall we found the ray and gate that would hold it in every sweep, and how well the beam was centered on it.
3. **Score.** We compared the echo there with its surroundings, and asked how much more often such an echo occurs with a piece than without. We averaged over all the falls for a piece and added up the eight.
4. **Controls.** The radar repeats the same pattern every six minutes. We ran the same search at 164 other combinations of time and direction, using scans from 17:01 to 18:31. None is at the real place within 12 minutes of the accident.
5. **Pass mark.** A sighting had to beat 99% of the controls.

| | Score | |
|---|---:|---|
| Middle 90% of controls | −1.9 to +1.5 | |
| Pass mark | 4.5 | |
| **Accident scans** | **−0.3** | Beats 33% of controls |

No single piece passed its own mark either.

## Would it have worked?

We inserted eight simulated targets at a time into control scans, 820 trials per condition. We approximated suppression of isolated reflectivity peaks using the thresholds below. Repeated insertions in the same underlying scans are dependent.

| Made-up pieces | Found |
|---|---:|
| **Flat plates of about 0.3 m²** | **2.6%** |
| Ten times as reflective | 4.5% |
| A hundred times as reflective | 6.5% |
| Flat plates, if the radar had no filter | 4.0% |
| A steady echo that never flickers | 17% |
| A steady echo and no filter | 28% |

**Even the kindest case fails about seven times in ten.** The last three rows were added after we saw the first three, and before the real search. They show that the method can find something, and that the radar is what limits it.

## The radar deletes small targets

[MIT Lincoln Laboratory, section 3](https://ams.confex.com/ams/pdfpapers/155381.pdf#page=2), describes suppression of isolated point targets by TDWR and WSR-88D radars. The two-gate thresholds in this simulation are study assumptions. The paper does not specify the operational TDJT settings for these scans. We compared a gate with both neighbors along range. Bins were open at the lower edge and closed at the upper edge for differences reported in half-decibel steps.

| Difference from both neighbors | Spikes | Dips |
|---|---:|---:|
| >7 to 8 dB | 70,555 | 104,859 |
| >8 to 9 dB | 37,639 | 61,856 |
| >9 to 10 dB | 16,538 | 36,019 |
| **>10 to 11 dB** | **561** | **19,957** |
| >11 to 12 dB | 217 | 11,867 |

Positive peaks declined sharply above 10 dB. Depressions decreased more gradually. The asymmetry is consistent with suppression of isolated peaks. It does not identify the full operational filter.

## Other radars

- **Miami's main radar, KAMX,** is about 113 km away. Rain over the fall area measured about 18–24 dBZ in its scans after the accident. An average elevator piece would add about 22 dBZ, and much less between flashes.
- **The Fort Lauderdale and Miami airport radars** are the same type as TDJT and more than three times as far away, so their beams are wider and their echoes weaker.

We did not search any of them.

## What this means for our ratings

We had hoped for the first independent check on where a piece was at a known time. There is none, so the [ratings](combined-release.md#how-sure-are-we) rest on the model alone. The records that could still help are FAA air traffic radar, which is built to see small targets, and the measured weights of the pieces.

## Limits

- The made-up pieces are flat plates with a faint echo from their edges. Real pieces have ribs, bends and torn edges. They could be brighter, but the table shows that this helps little.
- The simplified filter interpolates over a gate more than 10 dB above both immediate neighbors or more than 24 dB above both neighbors two gates away. The latter threshold is unverified.
- A piece that glided, or that broke up on the way down, would not follow these paths.
- The radar also removes echoes that barely move toward or away from it. We ignored that, which flatters the hit rate.

```sh
export LJ_CACHE=/path/to/prepared/cache LJ_RADAR=/path/to/level2/files   # needs metpy
python3 scripts/debris_radar.py --power    # 2 minutes, after about 3 minutes of preparation
python3 scripts/debris_radar.py --limits   # 2 minutes
python3 scripts/debris_radar.py --real     # 1 second
```

[Results](../public/data/debris-radar.json) · [Tests](../tests/debris-radar.test.js) · [Radar files](https://registry.opendata.aws/noaa-nexrad/)
