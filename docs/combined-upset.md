# Could a gust and a smaller change have shared the upset?

N722BD · November 1, 2026 · Added December 24, 2026 · UTC on the [archive time base](time-check.md)

## Finding

The first loss of lift ran from about 17:48:12 to 17:48:31. Earlier pages tried a gust and a change at the aircraft mostly one at a time. Here we tried them together, with gusts from 40 m/s sinking to 40 m/s rising.

- **A gust does not replace the change at the aircraft.** In the [model with pitch stability](pitch-model.md), the change still needed is −2.4° to −4.0° of balance angle, whatever the gust. Without a gust it is −3.1°.
- **In that model the change still has to be slow, if the aircraft keeps its pitch stability.** Every sudden change then fits badly, even with the most helpful gust. The best steady changes last 24–25 s. [A later test](slow-change.md#a-sudden-loss-of-pitch-stability) found an exception: a small sudden change that also removes the pitch stability.
- **Some vertical wind improves the fit, and rising air near the start improves it most.** The misfit falls from 27 with no gust to 5–7 with 20–40 m/s of rising air. Sinking air helps less, and only if it arrives 11–15 s after the change begins.
- **The flight data cannot size the gust.** In made-up flights with a known gust, both rising and sinking air often fitted equally well.
- **The simple [lift model](lift-history.md) does allow a trade.** There, 20 m/s of sinking air with lift falling to 59% fits better than a loss to 20% alone. That model lets the lost lift return after a gust, but it has no nose movement. The trade disappears once the aircraft can pitch.

**This does not identify a cause.** The misfits are not probabilities. They do not say what changed at the aircraft, and they say nothing about the crew's actions.

**Correction, December 25, 2026.** The first version of this page left out one effect. When the wind along the path changes, the airspeed changes with it for a moment. We corrected the equations and ran everything again, so every number here is new. With no gust, a steady change went from 21 to 27 and a sudden one from 86 to 100. The conclusions did not change.

## What we tried

Each fit is free to choose the airframe values, starting state, time and size of the change, and the start, growth and end of the gust. Only the gust's size is fixed. Misfits use the same reports and scales as the two earlier pages: 12 m, 1.0 m/s and 2.5 m/s. Lower is better.

| Gust, m/s | Steady change: misfit | Change still needed | Sudden change: misfit | Gust alone |
|---|---:|---:|---:|---:|
| 40 sinking | 11.2 | −4.0° | 39 | 8,863 |
| 30 sinking | 12.9 | −3.8° | 51 | 8,992 |
| 20 sinking | 16.1 | −3.9° | 65 | 9,299 |
| 10 sinking | 21.2 | −3.8° | 82 | 10,100 |
| None | 27.1 | −3.1° | 100 | |
| 10 rising | 13.2 | −3.2° | 71 | 10,511 |
| 20 rising | 7.0 | −3.2° | 55 | 10,261 |
| 30 rising | **4.9** | −2.8° | 51 | 10,129 |
| 40 rising | 5.6 | −2.4° | 54 | 10,096 |

This is the model with pitch stability. The simple lift model gives the following. "Lift left" is the share of level-flight lift that remains.

| Gust, m/s | Steady loss: misfit | Lift left | Sudden loss: misfit | Lift left | Gust alone |
|---|---:|---:|---:|---:|---:|
| 40 sinking | 13.6 | 62% | 13.5 | 67% | 39 |
| 20 sinking | 17.7 | 59% | 20.6 | 59% | 409 |
| 10 sinking | 24.0 | 29% | 39 | 31% | 1,315 |
| None | 27.6 | 20% | 83 | 42% | |
| 10 rising | 15.8 | 22% | 35 | 48% | 3,649 |
| 20 rising | 7.4 | 52% | 7.9 | 51% | 3,668 |

**Timing.** We also fixed the start and length of sinking gusts of 10, 20 and 30 m/s in the first model. A gust that began with a steady change, or 5 s after it, made the fit worse than no gust in all 18 cases, with misfits of 29–97. Only a lasting gust that began 10 s after the change helped clearly, with 15–22.

## Can the data tell the mixtures apart?

We flew known mixtures through the model with pitch stability and gave them the real report times, rounding and delays of up to 0.45 s. Each used the change that fitted the real flight best beside that gust.

- **Slow or sudden: yes.** For 72 made-up flights with a slow change, a sudden one that kept the stability never came below 16.0. The right kind stayed at 7.0 or below. A flight with a sudden change can be copied by a short steady one, but the real fits ask for 24–25 s.
- **Gust size: no.** We fitted 36 made-up flights at every gust size, without any hint of the answer. The true size came within 1 of the best misfit in all 36. So did gusts of the opposite direction in 21. For example, all three flights with a steady change and 30 m/s of sinking air also fitted 20 m/s of rising air.
- **Gust or no gust: only if it is strong.** Leaving out a real gust of 20–30 m/s raised the misfit by 3–18. For 10 m/s it was 1–5.

**The real record has something that a plain steady change does not.** Its misfit of 27.1 is far above the made-up flights, whose correct mixture scored 2–8. Vertical wind is one way to close that gap. A change with two different speeds and no gust closes part of it, to 21.0. [A later test](slow-change.md) found that less thrust or more drag from about 17:48:21 closes most of it too. Side winds and along-track gusts of 5 m/s do not.

## Are such gusts likely?

- [Published measurements](pitch-model.md#is-there-evidence-of-a-strong-downdraft) give peak downdrafts of a few to about 15 m/s over deep storms, one near 20 m/s, and brief down gusts of 32–38 m/s in severe storms.
- The aircraft's [energy](pitch-model.md#the-two-minutes-before) suggests rising air of roughly 5 m/s before the high point. The best fits here ask for four to eight times that. With 5 m/s the misfit is 19.4.
- No sensor sampled the air at the aircraft. The radar and satellite records show no strong downdraft, but could miss a brief gust.

So the fits support some rising air near the start. They do not show that it reached 20–30 m/s.

## Method and limits

[`scripts/combined_upset.py`](../scripts/combined_upset.py) repeats the equations of the two earlier scripts in C++ and matches both to better than a billionth of a meter or meter per second. The gust grows over 0.5–15 s, holds for up to 25 s and then fades. It can begin from 10 s before the change to 15 s after it.

- We fixed the gust sizes, shapes and made-up mixtures before running. The two-speed change and the fits without a hint were added after seeing the first results.
- Each real fit used 48 starting points, chosen from 8,192 random ones in two runs. With a change, the runs agreed to within 7.5, and to within 0.4 for steady changes in the first model. The made-up fits used 12 points and one run, so their misfits can be slightly high.
- Our first recovery test started one search at the true answer. That made it look as if the gust could be measured to within a few m/s. We do not rely on it for gust size.
- The noise in the made-up flights is assumed. It leaves out turbulence, so real data separate the mixtures less well than this.
- The airframe values are stand-ins from other Learjets, thrust is constant, and there is no roll. Controls are fixed. The interval ends at 17:48:33.
- Only the open archive was used. We did not repeat this with the second archive.

```sh
python3 scripts/combined_upset.py             # about 30 minutes with two workers on a busy laptop
python3 scripts/combined_upset.py --second    # about 18 minutes more
```

[Results](../public/data/combined-upset.json) · [Tests](../tests/combined-upset.test.js)
