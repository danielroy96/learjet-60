# Did the pieces have to leave within a minute?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**The 60 s limit itself makes no difference. Assuming a single sequence does.** The [first release estimate](shared-release.md) assumes that all eight pieces left one after another within a minute. We had [listed that as untested](assumption-checks.md). Our [main estimate](combined-release.md) now lets the elevator leave separately.

- **Limits from 30 to 110 s give the same first release,** about 17:49:12. The published run gave 17:49:11.5, and repeat runs differ by a quarter of a second. The pieces fit best when they leave within about 20 s.
- **If the elevator could leave separately, the first release is about 2 s earlier:** 17:49:09.5, with a 90% range of 17:48:58–17:49:17.
- **If every piece could leave at any time, it is about 10 s earlier:** 17:49:02 (17:48:48–17:49:12).
- **Without gliding, every range tested still starts after the overspeed call at 17:48:39.** With gliding and fully independent times it can [start at 17:48:23](shared-release.md#all-eight-together).
- **A long glide can hide an early elevator release.** With steady glides, 4 of 160 made-up sets that began at 17:48:44 or 17:48:49 [looked like the real recovery sites](#could-a-long-glide-hide-it). At 17:48:54 it was 14 of 80, about one in six. Our first 40 sets there gave 4. None from the high point or the Mayday call did. With [every other error added as well](combined-release.md#would-an-early-elevator-show), 1 of 24 from the Mayday call did.
- **Glides that turned, or whose lift changed, did not hide more often.** We tried 168 of each. [At most one](#glides-that-turn) turning glide and [four](#lift-that-changes) with changing lift looked like the real sites, none of them from the high point or the Mayday call. With [both together](#turning-and-changing-lift-together), in 168 new sets, it was at most one.
- **Drag that changes does not add to this by itself, but low drag does.** If pieces glide at small angles half the time, [26 of 120 hid, against 12 of the same sets](stall-drag.md) with steady drag. The real sites still favor a late release.

These ranges describe the model. They are not probabilities of what happened, and they do not show why any piece separated.

## Different limits

No piece glides here. The score compares each case with the main one, averaged over the wind error. It is a logarithm, and higher is better.

| Assumption | First release (90% range) | Last release | Score against the main case |
|---|---|---:|---:|
| **Up to 60 s, the main case** | **17:49:12 (17:49:00–17:49:18)** | 17:49:28 | 0 |
| Up to 10 s | 17:49:19 (17:49:16–17:49:22) | 17:49:28 | −2.0 |
| Up to 20 s | 17:49:14 (17:49:08–17:49:19) | 17:49:28 | +0.4 |
| Up to 30 s | 17:49:12 (17:49:02–17:49:18) | 17:49:28 | +0.4 |
| Up to 110 s | 17:49:12 (17:49:00–17:49:18) | 17:49:28 | −0.2 |
| Exactly 20 s | 17:49:11 (17:49:06–17:49:16) | 17:49:28 | +1.3 |
| Exactly 40 s | 17:49:01 (17:48:52–17:49:11) | 17:49:27 | −1.4 |
| Exactly 60 s | 17:49:00 (17:48:47–17:49:11) | 17:49:26 | −4.3 |
| Exactly 100 s | 17:49:00 (17:48:47–17:49:11) | 17:49:26 | −7.0 |
| Every piece at its own time | 17:49:02 (17:48:48–17:49:12) | 17:49:28 | −7.8 |

"Exactly" fixes the period in which pieces may leave. They need not fill it.

**A long, even spread of releases fits much worse than a short one.** That is why raising the limit changes nothing. It does not rule out one early piece followed by a cluster, so we tested that next.

## Pieces that leave outside the sequence

Here some pieces have their own time anywhere from 17:47:40 to contact, and the rest keep one sequence.

| What may leave separately | First release (90% range) | Score against one sequence |
|---|---|---:|
| Both left elevator groups together | 17:49:09.5 (17:48:58–17:49:17) | −0.4 |
| Each left elevator group on its own | 17:49:06 (17:48:53–17:49:16) | −1.4 |
| Any one group, eight ways | 17:49:06 to 17:49:11 | −1.6 to −0.2 |
| Groups 6, 7 and 8 together | 17:49:10 (17:49:00–17:49:17) | **+2.1** |
| Elevator, groups 2–4 and groups 6–8, three sequences | 17:49:07 (17:48:56–17:49:15) | +0.5 |

- **The sites do not need a separate elevator release, but do not rule one out.** A gap of 0.4 is too small to choose.
- **The best of these has groups 6 to 8 leaving as a second burst,** which agrees with the [earlier finding](shared-release.md) that they left last. The gap is modest.
- **Other assumptions change little.** With HRRR wind, three times the side force, wider drag or the [estimated weights](elevator-mass.md), a separate elevator leaves at 17:49:09–17:49:11. The earliest range starts at 17:48:54.

### With gliding

| Glides | One sequence | Elevator groups apart, together | Elevator groups each on their own |
|---|---|---|---|
| Any direction | 17:49:13 (17:49:01–17:49:21) | 17:49:09 (17:48:56–17:49:18) | 17:49:06 (17:48:48–17:49:17) |
| Roughly straight ahead | 17:49:10 (17:48:59–17:49:18) | 17:49:06 (17:48:54–17:49:15) | 17:49:02 (17:48:43–17:49:14) |

Times are for the first release of any piece. **This is where the single sequence matters most.** With glides ahead, letting the elevator go separately moves the first release about 4 s earlier.

## Would we have noticed an early elevator?

We made up 48 sets of landing points. In each, the elevator groups left within 3 s of a chosen time, and the other six left between 17:49:12 and 17:49:32. Nothing glided. We then fitted each set both ways.

| Made-up elevator release | One sequence: range held the true time | Elevator apart: range held it | Score gain from letting it leave apart |
|---|---:|---:|---:|
| 17:48:15, high point | **0 of 8** | 8 of 8 | 4.5 to 10.4 |
| 17:48:29, Mayday | 3 of 8 | 8 of 8 | 5.3 to 8.6 |
| 17:48:39, overspeed call | 6 of 8 | 8 of 8 | 3.1 to 6.0 |
| 17:48:49 | 8 of 8 | 8 of 8 | 1.8 to 6.0 |
| 17:49:03, bank report | 8 of 8 | 6 of 8 | −0.4 to 3.7 |
| 17:49:12 | 6 of 8 | 4 of 8 | −1.5 to 0.3 |
| **The real recovery sites** | | | **−0.4** |

**The main estimate could have hidden an early elevator release, but the score would have shown it.** In all 32 sets with a release at 17:48:49 or earlier, letting the elevator go separately raised the score by at least 1.8. For the real sites it does not raise it at all. That is most like the made-up releases at 17:49:12, and at the edge of those at 17:49:03. There are only eight sets at each time.

**Both fits lean early when the elevator left late.** In the 17:49:12 sets, the middle estimates were typically 6–8 s too early, and up to half of the ranges missed the true time. The real release could be a little later than our range suggests.

## Could a long glide hide it?

*Added later on December 24.* The test above has no gliding. A piece that left early and glided could land where a late piece would fall, so we tested that in two ways. Only the elevator groups may glide here.

### Each release time at the real sites

We pinned the elevator groups to within 3 s of each time and let the other six leave in their own sequence. The table shows how far the score falls below the best time in its column.

| Elevator release | No glide | Any direction | Roughly ahead | Always a long glide ahead | Ahead, with estimated weights | Ahead, turning | Ahead, changing lift | Ahead, both |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 17:48:15, high point | no fit | −11.4 | −9.0 | −7.8 | −11.5 | −11.1 | −12.2 | −15.0 |
| 17:48:29, Mayday | no fit | −9.7 | −7.7 | −6.4 | −9.9 | −9.6 | −9.5 | −11.7 |
| 17:48:39, overspeed call | no fit | −8.1 | −6.6 | −5.5 | −8.8 | −8.3 | −7.8 | −9.7 |
| 17:48:49 | about −19 | −5.6 | −3.9 | −2.9 | −6.5 | −5.5 | −4.7 | −6.3 |
| 17:49:03, bank report | −3.7 | −1.7 | −0.3 | −0.2 | −1.4 | −0.9 | −0.4 | −0.9 |
| 17:49:08 | −1.0 | −0.6 | 0 | 0 | −0.3 | −0.1 | 0 | −0.1 |
| 17:49:12 | 0 | −0.1 | 0 | −0.5 | 0 | 0 | 0 | 0 |

"No fit" means that no simulated fall came close enough to score. A long glide lasts at least two minutes, or until landing. The [weights](elevator-mass.md) assume that the outboard section kept its lead. The last three columns, added later, let every glide [turn](#glides-that-turn), [change its lift](#lift-that-changes) or [do both](#turning-and-changing-lift-together).

**Gliding makes an early release possible, but it still scores much worse than a late one.** Even if we assume that both groups made a long glide ahead, the high point scores 7.8 below the best time. The score falls because few such glides come down near both sites. This agrees with the [earlier test of the elevator alone](shared-release.md#the-elevator-alone).

### Made-up long glides

We made up 48 more sets in which both elevator groups left early and glided roughly ahead for at least two minutes or until landing. Nothing else glided. Twelve sets left at each time. The last two columns show how much the score gains when the elevator may leave separately.

| Made-up release | One sequence: range held the true time | Elevator apart: range held it | Gain, gliding allowed | Gain, gliding not allowed |
|---|---:|---:|---:|---:|
| 17:48:15, high point | **0 of 12** | 12 of 12 | 2.6 to 8.7 | 2.5 to 8.5 |
| 17:48:29, Mayday | 5 of 12 | 12 of 12 | 4.0 to 6.8 | 3.3 to 9.2 |
| 17:48:39, overspeed call | 11 of 12 | 12 of 12 | 1.6 to 9.2 | **0.1** to 8.2 |
| 17:48:49 | 11 of 12 | 10 of 12 | 1.2 to 5.1 | **−1.3** to 5.0 |
| **The real recovery sites** | | | **0.2 to 0.3** | **−0.4 to −0.3** |

The two middle columns allow gliding. In one set, no fall without gliding could reach the sites, so it has no gain in the last column.

- **When the fit allows gliding, every one of these 48 gains more than the real sites do.** The margin is wide for the high point and the Mayday call. It is only about 1 at 17:48:49, so we [tested more there](#more-glides-near-174849).
- **When the fit ignores gliding, a long glide can hide a release at about 17:48:39–17:48:49.** One of the 48 sets gained less than the real sites, and another gained almost nothing.

### More glides near 17:48:49

*Added after the results above.* We made up 40 new sets at each of three times, fixed before running, and allowed gliding in every fit. We then ran the 12 closest sets and the real sites again for four times as long. The real sites gain 0.2. We count a set as looking like them if it gains 0.4 or less, a margin we chose after seeing the results.

| Made-up release | Typical gain | Lowest gain | Looks like the real sites | Elevator apart: range held the true time |
|---|---:|---:|---:|---:|
| 17:48:44 | 4.9 | 0.2 | **1 of 40** | 37 of 40 |
| 17:48:49 | 4.0 | 0.4 | **1 of 40** | 32 of 40 |
| 17:48:54 | 2.9 | −2.2 | **4 of 40** | 29 of 40 |

**Correction.** The first 48 sets suggested that a fit with gliding would always notice an early release. It does not. In the set from 17:48:44, the main estimate put the elevator at about 17:49:13, with a range that began 18 s after the true time. That is close to the answer for the real sites, and nothing in the score gave it away.

**So a long glide could have hidden a release at about 17:48:44–17:48:54.** In this test it takes a chance landing, roughly one time in 40 before 17:48:50 and one in 10 at 17:48:54. A [later batch](stall-drag.md#what-drives-it) of 120 steady sets gave 1, 1 and 10 of 40, so the rate at 17:48:54 is nearer one in six. These counts are small. They describe our made-up glides, not the chance that the real elevator glided. We did not add sets for the high point or the Mayday call, where 12 each cannot rule out something that happens once in every 10 or 20 cases.

### Glides that turn

*Added after the results above.* A piece rarely flies perfectly straight. We repeated the made-up sets with lift that follows the airflow and leans to one side, so each glide curves. Each group leaned by its own fixed angle, from 0.1° to 10° to either side, with small angles as common as large ones. Two in three or more turned through over 90° before landing. Winds, drags, glide times and the other six pieces matched the straight sets, and we made 12 more sets at each of the first two times.

We fitted every set with straight glides allowed, then half of them with turning allowed as well. Every set that gained less than 1.5 was run again for longer. The real sites gain 0.2 with straight glides and −0.1 with turning. The limit for looking like them stays at 0.4.

| Made-up release | Straight fit: lowest gain | Looks like the real sites | Turning fit: lowest gain | Looks like the real sites |
|---|---:|---:|---:|---:|
| 17:48:15, high point | 1.7 | 0 of 24 | 2.6 | 0 of 12 |
| 17:48:29, Mayday | 3.8 | 0 of 24 | 3.4 | 0 of 12 |
| 17:48:44 | 1.0 | 0 of 40 | 0.9 | 0 of 20 |
| 17:48:49 | 0.5 | 0 of 40 | 0.0 | **1 of 20** |
| 17:48:54 | 0.7 | 0 of 40 | 0.5 | 0 of 20 |

- **Turning did not make an early release easier to hide.** All six straight sets that had looked like the real sites gained more once they turned. The count depends on the limit. At 0.8 it would be 4 of 120 turning sets and 8 of the 120 straight ones.
- **One set from 17:48:49 still hid in the score.** With turning allowed it gained nothing. Its main estimate was about 17:49:00, with a range that began at about the true time, so the range did not rule the early release out.
- **At the real sites, turning counts slightly more against an early release.** A release at 17:48:49 scores 5.5 below the best time, against 3.9 with straight glides.
- **A straight fit is worse at timing a turning release.** With the elevator apart, its range held the true time in 120 of 168 sets.

**The conclusion above does not change.** A long glide could have hidden a release at about 17:48:44–17:48:54, and 168 turning sets cannot rule out rarer cases at any time. Each piece kept one lean and one lift-to-drag ratio for its whole glide. [Changing lift](#lift-that-changes) is a separate test. An [earlier study](turning-glide.md) shows that lean angles chosen to fit can bring both groups close to their sites from any release time we tried.

### Lift that changes

*Added after the results above.* A loose piece can wobble, stall and recover, so its lift may not stay the same. We repeated the 168 sets with straight glides whose lift-to-drag ratio changed in steps. Each step lasted 10 to 120 s, with short ones more common. The first kept the ratio from the straight test. After that, one step in four had no lift, and the rest drew a new ratio from 0.1 to 2. Drag stayed the same. A typical landing point moved by about 1 km.

We fitted every set with steady glides allowed, then half of them with changing lift allowed. As before, every set that gained less than 1.5 was run again for longer. The real sites gain 0.2 either way, and the limit stays at 0.4.

| Made-up release | Steady fit: lowest gain | Looks like the real sites | Changing fit: lowest gain | Looks like the real sites |
|---|---:|---:|---:|---:|
| 17:48:15, high point | 2.5 | 0 of 24 | 2.8 | 0 of 12 |
| 17:48:29, Mayday | 3.4 | 0 of 24 | 3.4 | 0 of 12 |
| 17:48:44 | −0.2 | **1 of 40** | −0.2 | **1 of 20** |
| 17:48:49 | −0.2 | **1 of 40** | −0.2 | **1 of 20** |
| 17:48:54 | −0.8 | **2 of 40** | −0.6 | **1 of 20** |

- **Changing lift hid an early release about as often as steady lift.** It was 4 of 120 sets from the three later times, against 6 of 120. At a limit of 0.8 it would be 7 against 8.
- **These are not new coincidences.** All four were among the six straight sets that had already hidden. The tests share the same winds and the same six other pieces, so their counts should not be added together.
- **Two of the four gave a badly wrong time.** The sets from 17:48:44 and 17:48:49 had main estimates of about 17:49:14 and 17:49:22. Their ranges began about 19 s and 25 s after the true times.
- **At the real sites, an early release still fits much worse.** A release at 17:48:49 scores 4.7 below the best time, against 3.9 with steady glides.

**The conclusion above still does not change.** Turning and changing lift [together](#turning-and-changing-lift-together) is the next test. Drag that changes when a piece stalls is a [separate one](stall-drag.md). It hides more only when the lifting parts have much less drag than we assumed.

### Turning and changing lift together

*Added after the results above.* The earlier tests shared one group of winds and other pieces, so their counts were linked. Here all 168 sets are new, with seeds fixed before running. Each glide leans to one side and changes its lift in steps, with the same limits as before.

We fitted every set with steady straight glides allowed, then half of them with both effects allowed. The real sites gain 0.2 in the first fit and −0.2 in the second. The limit stays at 0.4.

| Made-up release | Steady fit: lowest gain | Looks like the real sites | Fit with both: lowest gain | Looks like the real sites |
|---|---:|---:|---:|---:|
| 17:48:15, high point | 1.6 | 0 of 24 | 3.2 | 0 of 12 |
| 17:48:29, Mayday | 2.5 | 0 of 24 | 4.4 | 0 of 12 |
| 17:48:44 | 0.7 | 0 of 40 | 0.6 | 0 of 20 |
| 17:48:49 | 0.9 | 0 of 40 | 0.4 | 0 of 20 |
| 17:48:54 | 0.4 | 0 of 40 | 0.1 | **1 of 20** |

- **Hiding stays uncommon in new sets.** One of 60 later sets hid when the fit allowed both effects, and none of 120 when it did not.
- **Several came close, so the exact count means little.** Two from 17:48:54 gained 0.43 and 0.45 in the steady fit, and one from 17:48:49 gained 0.42 in the other. At a limit of 0.8 it would be 5 of 120 and 5 of 60.
- **The one that hid was not ruled out.** Its main estimate was about 17:49:07, with a range that began at about the true time.
- **At the real sites, an early release fits worst of all here.** A release at 17:48:49 scores 6.3 below the best time.
- **A steady fit still misjudges some times.** With the elevator apart, its range held the true time in 123 of 168 sets.

**The conclusion does not change.** A long glide could have hidden a release at about 17:48:44–17:48:54, and none of our tests hid one from the high point or the Mayday call.

## Method

[`scripts/release_spread.py`](../scripts/release_spread.py) uses the eight-piece model with everything else unchanged. We chose the cases before seeing results, apart from the earlier 60 s, independent-time and gliding cases.

- A piece allowed out of the sequence can leave at any moment, all equally likely before the sites are considered. Two or more leaving together have a sequence of their own, of up to 60 s.
- The scores already allow for the extra freedom, so a more flexible case does not win automatically.
- Two separate runs of each case agreed to within 2%, and their scores to within 0.3. For the pinned release times, scores agreed to within 0.5 with gliding and 2 without. The 48 long glides had one shorter run each, so their gains are good to a few tenths. For the 12 closest of the later sets, the longer runs agreed to within 0.1.
- For the turning sets, a short run was once wrong by about 0.6, and its two longer runs differed by 0.3. All the others agreed to within 0.2.
- The turning solver matches an exact steady spiral to within 0.6 m, and straight glides exactly when there is no lean or wind. The fit uses a shortcut for how wind moves each landing point. For a typical 3 m/s wind error it is off by 80 m for half of the turning glides and by over 430 m for one in ten. For straight glides those figures are 19 m and 184 m.
- The changing-lift solver agrees with a separate integration to within 0.2 m in 60 cases, and gives exactly the plain glide when the ratio never changes. Its wind shortcut is off by 11 m for half of the glides and by over 107 m for one in ten. Longer runs agreed with the short ones to within 0.2.
- With both effects, the solver agrees with a separate integration to within 0.2 m in 29 cases. It differs by design for a piece moving sideways at under 2 m/s, which keeps its last heading. The wind shortcut is off by 99 m for half of the glides and by over 450 m for one in ten. Longer runs agreed with the short ones to within 0.3.
- An earlier case labeled "up to 120 s" could not hold a sequence longer than 100 s. Limits here reach 110 s, close to the 113 s available.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/release_spread.py             # about 10 minutes
python3 scripts/release_spread.py --glides    # these two can run at the same time
python3 scripts/release_spread.py --invent 8 --steps 400
python3 scripts/release_spread.py --early --steps 200                # about 8 minutes
python3 scripts/release_spread.py --hidden 12 --steps 120            # about 9 minutes, needs eccodes
python3 scripts/release_spread.py --near 40 --steps 120              # about 23 minutes, needs eccodes
python3 scripts/release_spread.py --curving --steps 60               # about 11 minutes, needs eccodes
python3 scripts/release_spread.py --allowed turning --steps 60       # about 10 minutes, needs eccodes
python3 scripts/release_spread.py --changing --steps 60              # about 13 minutes, needs eccodes
python3 scripts/release_spread.py --allowed changing --steps 60      # about 12 minutes, needs eccodes
python3 scripts/release_spread.py --both --steps 60                  # 25 to 40 minutes each on a busy laptop
python3 scripts/release_spread.py --allowed both --steps 60
python3 scripts/turning_glides_check.py
python3 scripts/changing_lift_check.py
```

[Results](../public/data/release-spread.json) · [Tests](../tests/release-spread.test.js)
