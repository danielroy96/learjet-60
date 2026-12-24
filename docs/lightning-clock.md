# Can lightning static check the radio clock?

N722BD · November 1, 2026 · Times in UTC

## Finding

**No match. The radio clock remains unchecked, and the 9.25 s difference in the [last position](time-check.md) remains unexplained.** One loud burst does fall during the large flash of 17:49:39.66–40.21. Chance could easily produce that, so it is not evidence for either clock.

The test covers the radio clock only. Even a match would not have dated the last position or the impact.

## Rule, fixed before the recording was decoded

Known beforehand: the recording's length, its position on the NTSB clock (17:47:22.3), and that one burst shorter than half a second sits in an otherwise quiet passage ([radio method](radio.md)). The satellite flash times had also been read.

- **Lightning.** Every GOES-19 flash from 17:46 to 17:51 with light within 50 km of Palm Beach International Airport, the reported receiver site. There are 19.
- **Score A.** Power in the top third of the recorded audio band, relative to its running one-second median, while the receiver is open.
- **Score B.** Receiver openings of 0.02–0.6 s with at least 0.3 s of muting on each side.
- **Search.** Recording start from 15 s before to 15 s after the current placement, in 10 ms steps.
- **False matches.** 2,000 sets with the same flashes and gaps in shuffled order. Each set is searched over the full range.
- **A match needs all three:** a peak seen in under 0.5% of shuffled sets, for either score; static at three or more separate flashes; and no second peak, more than 0.5 s away, seen in under 5% of sets.

One burst cannot pass. On synthetic audio about six flashes fell while the receiver was open. The rule passed in 37 of 40 trials when strong static accompanied every flash, 8 of 40 when it accompanied half, and 0 of 40 with none. **A failure to match would therefore be weak evidence.** The check on the real recording below was added afterwards.

## Result

The [longer radio copy](radio.md) lasts 146 s. The receiver was open for 76% of it and digitally silent otherwise.

| | Score A, high-band noise | Score B, short openings |
|---|---:|---:|
| Best start, relative to the current placement | −15.0 s | −14.9 s |
| Shuffled sets scoring as high | 4.4% | 0.6% |
| Limit | 0.5% | 0.5% |
| Shuffled sets scoring as high as the current placement, ±1 s | 81% | 99.9% |
| Shuffled sets scoring as high as a placement 9.25 s earlier, ±1 s | 99% | 100% |
| Shuffled sets passing the whole rule | 0.1% | 0% |

Both best starts lie at the edge of the search. They would put every published call about 15 s too late, and neither passes.

**What the recording could have shown.** We added artificial static to the real recording at the flash times, 30 trials per row. Speech in it is near −17 dBFS.

| Static level | Flashes with static | Passes |
|---|---:|---:|
| −10 dBFS | all | 30 / 30 |
| −20 dBFS | all | 23 / 30 |
| −30 dBFS | all | 0 / 30 |
| −10 dBFS | half | 6 / 30 |

Static about as loud as speech at every flash is therefore unlikely. Fainter static, or static at only some flashes, would have been missed.

## The burst at 17:49:40

*Examined after the test, so this is description only.*

Three short openings stand alone. On the current placement they fall at 17:49:13.33–13.41, 17:49:32.20–32.58 and 17:49:40.05–40.36. The third is as loud as speech and has a flat, noise-like spectrum. It overlaps the brightest flash near the receiver in this period, with light 13 km away.

- **Chance.** One of the three bursts touches a flash in 27% of shuffled sets if the clock may be off by 0.5 s, and in 41% if it may be off by 1 s. The placement is good to about 1 s.
- **Other flashes.** Seven flashes occurred with the receiver fully open, four of them with light within 18 km. None shows raised noise. Another at 17:49:25.29, 18 km away, did not open the muted receiver.
- **Other causes.** A short transmission or receiver noise would look similar.

The second burst falls close to the archive's last position at 17:49:32.75. No flash matches it. Its source is unknown, and it should not be read as a sound from the aircraft.

## Limits

- The copy is 8 kHz audio at about 14 kbit/s. Almost all its power lies below 2.5 kHz, so score A shares its band with speech.
- The publisher describes the copy as uncut. We could not compare it with the LiveATC original.
- The receiver position is assumed to be the airport. GOES-19 can miss flashes and places light only to within several kilometres.
- One of 115,178 satellite groups within 150 km had no time and was left out.

**What would settle it.** The full LiveATC block from 17:30 to 18:00 would span 78 flashes within 50 km, against about ten here. A continuous video showing both a flash and the impact would test the last-position time directly.

## Reproduction

Download the GOES-19 `GLM-L2-LCFA` files for hours 16–18 UTC on day 305 from [NOAA](https://noaa-goes19.s3.amazonaws.com/index.html#GLM-L2-LCFA/2026/305/17/). Convert the recording to WAV. Its source page contains distressing material, and no reuse licence was found, so neither the audio nor a direct link is included. The reviewed file has SHA-256 `fa7bf731c6e50665e93d81fc1d0173167f72fab1e246740152f9c69dd2e7ea1a`.

```sh
python scripts/lightning_clock.py flashes GLM_DIR groups.npy
python scripts/lightning_clock.py power groups.npy
python scripts/lightning_clock.py test groups.npy audio.wav
```
