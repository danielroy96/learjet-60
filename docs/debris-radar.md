# Did the airport weather radar see the falling pieces?

N722BD · November 1, 2026 · Added December 25, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**We cannot tell, so this neither supports nor weakens the release times.** The West Palm Beach airport weather radar, TDJT, is about 17 km from the site and scanned the area through the whole fall. We searched its public scans for the eight recovered pieces along the paths our model expects. The accident scans look no different from other times and directions.

**That result means very little, because the search would almost never have worked.** We hid eight made-up pieces in other scans, and it found them only 2.6% of the time. It gives a false alarm 1% of the time.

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

We put eight made-up pieces at a time into the control scans, 820 times in each case, and applied a copy of the radar's filter to them.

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

[A paper from MIT Lincoln Laboratory](https://ams.confex.com/ams/pdfpapers/155381.pdf) says that this type of radar and the main NOAA network both filter out isolated targets such as aircraft. The recorded scans confirm it. We counted how often a single gate stands above both of its neighbors, and how often one sits below them by the same amount.

| Difference from both neighbors | Spikes | Dips |
|---|---:|---:|
| 7–8 dB | 70,555 | 104,859 |
| 8–9 dB | 37,639 | 61,856 |
| 9–10 dB | 16,538 | 36,019 |
| **10–11 dB** | **561** | **19,957** |
| 11–12 dB | 217 | 11,867 |

Spikes stop almost completely at 10 dB, while dips carry on smoothly. A target that falls between two gates can still get through.

## Other radars

- **Miami's main radar, KAMX,** is about 113 km away. Rain over the fall area measured about 18–24 dBZ in its scans after the accident. An average elevator piece would add about 22 dBZ, and much less between flashes.
- **The Fort Lauderdale and Miami airport radars** are the same type as TDJT and more than three times as far away, so their beams are wider and their echoes weaker.

We did not search any of them.

## What this means for our ratings

We had hoped for the first independent check on where a piece was at a known time. There is none, so the [ratings](combined-release.md#how-sure-are-we) rest on the model alone. The records that could still help are FAA air traffic radar, which is built to see small targets, and the measured weights of the pieces.

## Limits

- The made-up pieces are flat plates with a faint echo from their edges. Real pieces have ribs, bends and torn edges. They could be brighter, but the table shows that this helps little.
- The copied filter removes gates more than 10 dB above both neighbors, or 24 dB above those two gates away. The real one may do more.
- A piece that glided, or that broke up on the way down, would not follow these paths.
- The radar also removes echoes that barely move toward or away from it. We ignored that, which flatters the hit rate.

```sh
export LJ_CACHE=/path/to/prepared/cache LJ_RADAR=/path/to/level2/files   # needs metpy
python3 scripts/debris_radar.py --power    # 2 minutes, after about 3 minutes of preparation
python3 scripts/debris_radar.py --limits   # 2 minutes
python3 scripts/debris_radar.py --real     # 1 second
```

[Results](../public/data/debris-radar.json) · [Tests](../tests/debris-radar.test.js) · [Radar files](https://registry.opendata.aws/noaa-nexrad/)
