# Could a glide with changing drag hide an early release?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Drag that changes does not hide an early elevator release more often by itself. Low drag does.** Our earlier [glide tests](release-spread.md#could-a-long-glide-hide-it) kept each piece's drag the same throughout. Here it rises when a piece stalls and falls when it glides.

- **Same average drag, no clear change.** Of 120 made-up sets from 17:48:44–17:48:54, 11 to 14 looked like the real recovery sites. With steady drag, 12 of the same sets did.
- **Much less drag while gliding, about twice as many.** If pieces glide at small angles half the time, 26 of the 120 did.
- **No set from the high point or the Mayday call did,** in 48 tries.
- **The real sites still favor a late release.** With this freedom allowed, a release at 17:48:49 scores 4.1 below the best time, and the high point 9.6 below.
- **Hiding at 17:48:54 is more common than we first reported.** With steady glides we found 4 of 40, and 10 of 40 in the new sets. Together that is 14 of 80, or about one in six.

These counts describe made-up glides. They are not the chance that the real elevator glided, or that it left early. They do not show why any piece separated.

## How drag was linked to lift

Every made-up glide changes its lift-to-drag ratio in steps, as in the [earlier test](release-spread.md#lift-that-changes). Drag now follows it. We used one published plate model throughout, the [same one as before](plate-glide.md#experimental-basis-and-limits): Li and others (2022), equations 5.1 and 5.2.

| Lift over drag | Drag coefficient, shallow angle | Drag coefficient, steep angle |
|---:|---:|---:|
| 0, stalled | | 1.9 |
| 0.5 | 0.10 | 1.52 |
| 1 | 0.10 | 0.95 |
| 2 | 0.11 | 0.39 |

The stalled value agrees with [drop tests](tumbling.md#what-the-drop-tests-show) of steadily tumbling plates, 1.8–2.1 for plates twice as long as wide. Each ratio can come from two angles. A stalled piece therefore has 1–5 times the drag of one at the steep angle, and about 19 times the drag of one at the shallow angle.

**The main rule, fixed before any run:** a stalled piece keeps the drag we draw for it, because the [wreckage values](wreckage-drag.md) behind that range describe falling pieces. A lifting part takes the lower drag that goes with its ratio, at the shallow or the steep angle with equal chance. Mass per drag area never passes 300 kg/m².

This makes lifting pieces slippery. Their typical mass per drag area over the glide is about 60–90 kg/m², against about 10 with steady drag.

## Made-up glides

We made 168 new sets. None shares a wind, a drag or other pieces with an earlier test. As before, we fitted each with steady glides allowed, ran every set that gained less than 1.5 twice more for longer, and counted a gain of 0.4 or less as looking like the real sites.

| Made-up release | Typical gain | Lowest gain | Looks like the real sites |
|---|---:|---:|---:|
| 17:48:15, high point | 5.2 | 1.2 | 0 of 24 |
| 17:48:29, Mayday | 4.2 | 1.2 | 0 of 24 |
| 17:48:44 | 3.2 | −0.7 | **5 of 40** |
| 17:48:49 | 3.3 | −0.5 | **4 of 40** |
| 17:48:54 | 0.7 | −3.0 | **17 of 40** |

**In 18 of these 26 sets, the main estimate's range still held the true time.** In the other eight it began too late, by up to about 20 s.

### What drives it

The count was far above the 0 to 6 of 120 in earlier tests. We added three cases to find out why. Each uses the same winds and other pieces, and its rule was fixed before it ran.

| Rule | 17:48:44 | 17:48:49 | 17:48:54 | All |
|---|---:|---:|---:|---:|
| Steady lift and drag | 1 | 1 | 10 | **12 of 120** |
| Changing, but centered on the drawn drag | 1 | 1 | 9 | **11 of 120** |
| Changing, steep angles only | 2 | 1 | 11 | **14 of 120** |
| Main rule | 5 | 4 | 17 | **26 of 120** |

- **Part of the rise is the new sets.** Plain steady glides hid 12 times here and 6 times in the [first 120](release-spread.md#more-glides-near-174849). Counts like these vary a lot from one batch to the next.
- **The rest comes from low drag, not from the change.** The two rules that keep typical drag near the drawn value match steady glides. Of the sets hidden by the main rule, 9 were also hidden by steady glides and 17 were not. Three went the other way.

### Letting the fit change drag too

We refitted half of the sets, and the real sites, with changing drag allowed under the main rule. Nine of 60 later sets gained 0.4 or less, against 13 of the same 60 when the fit allowed only steady glides. The real sites gain 0.55 in this fit, slightly more than the 0.2 with steady glides.

| Elevator release at the real sites | Below the best time |
|---|---:|
| 17:48:15, high point | −9.6 |
| 17:48:29, Mayday | −7.5 |
| 17:48:39, overspeed call | −6.4 |
| 17:48:49 | −4.1 |
| 17:49:03, bank report | −0.3 |
| 17:49:08 | 0 |
| 17:49:12 | −0.4 |

Scores are logarithms. These falls are close to those with steady glides ahead.

## How likely is a low-drag glide?

We do not know. It needs a broken section to hold an angle of about one degree for much of a long glide. In our [simulated falls](section-fall.md) the middle section never held edge-on. The outboard section, if it kept its lead weight, did so in about six falls in ten. The main rule is therefore generous, more so for the middle section.

## Limits

- The plate model comes from small plates at low speed. We have not checked it at the size or speed of these pieces, and we leave out compressibility, which matters most for the fastest glides.
- Drag changes at once, and a stalled part ignores the direct effect of spin on the path.
- Every glide keeps one heading. Turning is a [separate test](release-spread.md#glides-that-turn).
- The three comparison cases were added after we saw the main result.
- The limit of 0.4 was chosen in an earlier test. At 0.8, the main rule gives 33 of 120, against 15 with steady glides.

## Checks

- The solver agrees with a separate integration to within 0.3 m in 60 cases, and gives exactly the earlier changing-lift result when drag stays the same.
- The fit uses a shortcut for how wind moves each landing point. For a typical 3 m/s wind error it is off by 13 m for half of these glides and by over 73 m for one in ten. With steady drag, those figures are 14 m and 103 m.
- Longer runs agreed with the short ones to within 0.3 for the main rule and 0.6 at worst elsewhere. One pair of longer runs differed by 0.7, far from the limit. The rest agreed to within about 0.3.

```sh
export LJ_CACHE=/path/to/prepared/cache
python3 scripts/stall_drag.py --check               # under a minute, needs eccodes
python3 scripts/stall_drag.py                       # about 15 minutes on an idle 10-core laptop
python3 scripts/stall_drag.py --case steady         # also centered and steep, about 12 minutes each
python3 scripts/stall_drag.py --allowed             # about 14 minutes
```

[Results](../public/data/stall-drag.json) · [Tests](../tests/stall-drag.test.js)
