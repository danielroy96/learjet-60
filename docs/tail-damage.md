# Could tail damage alone have let the nose drift down?

N722BD · November 1, 2026 · Added December 25, 2026 · UTC on the [archive time base](time-check.md)

**27 December update.** The [wing and tail calculation](tail-plan.md) and [sequence comparison](tail-load.md) test the transfer of these estimates to the Learjet. The nominal loss could approach neutral stability from a weaker starting point than the ones assumed here. No derivative has been measured for this flight.

## Finding

**Loss of the left elevator alone did not reproduce the onset under the wind-tunnel proxy.** A [sudden reduction of pitch stability](slow-change.md#a-sudden-loss-of-pitch-stability) to near neutral can produce a slow nose-down response. The question is whether removing one elevator could produce that reduction on N722BD. No applicable flight-test derivative was located.

- **About a quarter to a half of the tail's steadying effect, even for a Learjet that started out with little stability.** One that started with more would need to lose most of it.
- **The estimated fraction was 5% on a NASA transport model.** The [slope check](#what-the-nasa-test-shows) concerns static margin. The 3–7% range includes only assumed reading error. An earlier 16% proxy was based on planform area. Neither is a measured Learjet 60 derivative.
- The median effect of each modeled component loss other than a complete stabilizer half was less than a quarter. Some cases approached the required reduction under the weakest initial stability assumption.
- A single failed upper control rod could leave one elevator free if the [assumed linkage layout](#could-a-broken-linkage-free-the-elevators) applies. The assumed median reduction was 7% (3–12%).
- **A failed spring in the elevator linkage would cost only about 1% (0.2–4%).** Its push [does not fit the flight path](#could-the-spring-have-failed) either.
- Under the same scaling, removal of one stabilizer half reduced the tail contribution by about 52%. Whether that would have been sufficient depends on initial stability. None of the eight recovery groups was identified as stabilizer. One group was unidentified.

These figures come from other aircraft and from our own estimates. They do not identify a cause.

**27 December follow-up.** A [calculation using a Learjet 60 plan view](tail-plan.md) gave about 10.5% of the tail contribution to the pitching moment derivative for a missing left elevator. The NASA estimate of 5% applies to a different aircraft and to the static margin increment. The new pitch fits also include near-neutral cases.

## What the NASA test shows

[Shah (2008), Figures 4–5](https://ntrs.nasa.gov/api/citations/20080034656/downloads/20080034656.pdf#page=6), reports results for a 5.5% scale conventional twin-engine transport at a reference center of gravity of 25% mean aerodynamic chord. The experimental dynamic pressure was about 479 Pa (10 lb/ft²). [Frink et al. (2010), pp. 2, 5–6 and 10](https://fun3d.larc.nasa.gov/papers/AIAA-2010-500.pdf#page=10), compared predictions at Mach 0.20 with the **same experiment** at Mach 0.077 and chord Reynolds number 540,000. Their Figure 4 includes left elevator loss. Figure 5 gives separate results for stabilizer tip loss. These are low-speed comparisons on one geometry. The Learjet has a T-tail and was near Mach 0.74 at the high point.

| Tail | Margin, % of mean chord | Read from Figure 5 | Fraction of static margin increment lost |
|---|---:|---:|---:|
| Undamaged | 30 | 30 | |
| **Left elevator off** | **27.9 (27.3–28.6)** | | **5% (3–7%)** |
| Outer 12.5% of the left span lost | 28.1 | 29 | 5% |
| Outer 50% of the left span lost | 18.7 | 19 | 27% |
| Left stabilizer off | 8.7 | 8.5 | 52% |
| Both stabilizers off | −11.3, unstable | | 100% |

The plotted axes lack numerical scales. We normalized slopes to a 30% intact margin from Figure 5. The 12.5%, 50% and complete left stabilizer loss comparisons agree with that figure to within about one percentage point. Shah attributed the small elevator effect in part to the high aspect ratio of the remaining surface. This is one possible explanation.

Let $m=-\mathrm{d}C_m/\mathrm{d}C_L$ be the static margin in chord lengths. Subscripts $0$, $E$ and $B$ denote intact, left elevator removed and both horizontal stabilizers removed. The estimated fraction of the stabilizers’ margin increment lost was

$$
f_m = \frac{m_0-m_E}{m_0-m_B} \simeq \frac{30.0-27.9}{30.0-(-11.3)} = 0.051.
$$

A second reading of the original 548 × 443 pixel plot gave 4.8% using markers 2–6, numbered from the left. Refitting to markers 2–5, 3–6, 1–6 and 2–7 gave 3.6%, 4.9%, 4.9% and 7.4% respectively. These are sensitivity checks on the same plot. The original 3–7% interval reflects perturbations of the original five marker centers only.

**Transfer to a pitch model.** The flight-path calculation uses $C_{m_\alpha}=-m C_{L_\alpha}$ per radian. Define $r_i=C_{L_\alpha,i}/C_{L_\alpha,0}$. The corresponding fraction for that derivative is

$$
f_\alpha=\frac{m_0-m_E r_E}{m_0-m_B r_B}.
$$

Setting both ratios to unity yields the 5% proxy used in the original fits. For illustration, holding $r_B=1$ and setting $r_E$ to 0.95, 1.00 and 1.05 gives 8.5%, 5.1% and 1.7%. These deliberately chosen perturbations are neither measurements nor bounds. At the reference center of gravity the margin would reach zero after a loss of about 73% of its increment. This fraction changes with center of gravity.

**Moment offset.** At one selected lift coefficient the vertical distance between the curves corresponds to about 0.61 horizontal marker spacings under a local linear conversion. Assuming 2° per spacing gives an illustrative 1.2° nose-down offset. Figure 4 supplies neither an incidence calibration nor the trim state of N722BD. The value cannot be used as a measured trim change. The [independent 0.1–0.9° scenario](pitch-model.md#size-of-the-disturbance) removes a fraction of assumed tail load at fixed incidence. Static margin, equilibrium shift and remaining elevator control authority are different quantities.

## How much would a Learjet need to lose?

The band that fits in [the extended pitch model](slow-change.md) is slightly unstable, at +0.02 to +0.07 per radian. We divided the change needed by the estimated effect of the whole tail, 1.9 per radian (1.3–2.5). That assumes a tail moment derivative of magnitude 1.8–3.2 per radian with 60–90% of the change in angle reaching the tail. Parentheses below are the 5th and 95th percentiles under the stated assumptions. They are not limits on the accident aircraft.

| Stability before, per radian | Share of the tail's effect that must go |
|---|---:|
| −0.40, the weakest we allow | 24% (17–34%) |
| −0.64, Learjet 24 with its center of gravity well aft | 37% (27–53%) |
| −1.07, similar types | 60% (44–86%) |
| −1.8, implied by Learjet 55 forces | 100% (73% to more than all of it) |

| Event | Share it could take | Basis |
|---|---:|---|
| Left elevator gone | 5% (3–7%) | NASA model |
| Both elevators gone | 10% (7–13%) | Twice that |
| One elevator floating freely, after one broken rod | 7% (3–12%) | Half of the next row |
| Both elevators floating freely | 14% (5–24%) | Our estimate, see below |
| Left elevator gone and the right one floating | 12% (7–17%) | Both of the above |
| One delta fin gone | 9% (5–12%) | Our estimate, see below |
| Both delta fins gone | 17% (11–24%) | Our estimate |
| Center of gravity 4% of the chord farther aft | 12% (9–18%) | Our limit in the [earlier test](slow-change.md) |

- From −0.64 per radian, the upper reported percentile of each individual case in the table was below the lower reported percentile of the required change. A combination of changes could be sufficient.
- **From −0.40, several could just reach it:** floating elevators, both fins, a missing elevator with the other floating, or a load moving aft. Each needs the top of its range and the bottom of the range above.
- **The recovery sites point the other way for the fins.** Their skin pieces fit a [release at about 17:49:18–17:49:26](combined-release.md), more than a minute after the nose began to drop. Skin does not show when a whole fin went, or if one did.

## Does it still fit with these figures?

We ran two more cases in the [flight-path test](slow-change.md). The pass mark is 9.1.

| Case | Alone | With a thrust change | With full help |
|---|---:|---:|---:|
| Sudden loss of pitch stability, as before | 23.5 | 6.9 | 5.1 |
| The same, with half the pitch damping | 25.4 | 7.2 | 5.8 |
| **Left elevator loss using the margin proxy, from −0.40** | 88 | 43 | **30** |

- **Losing damping as well makes little difference.** Half the tail would take about half the damping with it.
- The elevator case allowed losses up to 0.23 per radian and a change in balance angle of up to 1.7°. These were scenario inputs. The result is conditional on this choice of limits and the assumed starting stability.

**Not tested: disturbed flow at the tail.** A broken surface shedding turbulent air could cost more stability than its missing area. We found no figures for that.

## Could a broken linkage free the elevators?

**One break is unlikely to free both.** We looked at how the elevators are connected.

| Part of the system | What the source shows | Aircraft |
|---|---|---|
| Upper push rods and bellcranks | One of each per elevator. They join at a yoke in the fin, and a single lower rod runs down from there ([Figure 5](https://ntrs.nasa.gov/api/citations/19840007536/downloads/19840007536.pdf#page=17)) | Learjet 55 |
| The same parts | Separate left and right bellcranks and upper push-pull tubes, each with a life limit of 20,000 hours ([status report](https://img1.wsimg.com/blobby/go/ba109db8-c2f4-4458-9db0-ed70b18fc08a/downloads/Status%20Report%20N357WP.pdf?ver=1657891369048#page=102)) | Learjet 60, serial 300 |
| Autopilot servo | Its cables pull on the yoke ([27-30-01, Figure 201](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=157)) | Learjet 35 |
| Spring in the linkage | Ties the elevators to the stabilizer ([27-30-00](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=144)), with about 300 lb of tension when caged ([27-30-01](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=158)) | Learjet 35 |
| The same spring | An "up/down spring assembly", which "improves pitch stability" ([training manual, p. 15-4](https://pdfcoffee.com/lj-60-pilot-training-manual-vol-2-pdf-free.html)) | Learjet 60 |

If the Learjet 60 is laid out like the older types, this follows:

- **A break above the yoke frees one elevator.** Its share is at most about 12%. The least that could be enough is 17%.
- **A break below the yoke cuts off the control columns.** The elevators stay joined to each other, the spring and the autopilot servo, so they are not fully free.
- **Losing the left elevator does not free the right one.** That needs a second fault.
- **Both would be free only if the yoke itself failed,** or both upper rods did.

**Free controls alone should not make an undamaged aircraft unstable.** The elevators have no power assistance, so they float whenever nobody holds the column and the autopilot is off. [14 CFR 25.173](https://www.law.cornell.edu/cfr/text/14/25.173) requires the speed to return near its trimmed value when the column is released in cruise. That rule tests changes in speed at steady flight, with every part of the linkage working.

**The spring looks too weak to have started it,** as the next section shows.

## Could the spring have failed?

**A failed spring is unlikely to have done it.** The Learjet 60 manual says the spring improves pitch stability, so losing it would cost some whenever nobody held the column. We estimated how much.

**The spring shows up in Bombardier's force figures.** Its [Learjet 55 table](pitch-model.md#size-of-the-disturbance) gives the pull needed at four trim settings and thirteen speeds. Air loads grow with the square of speed, and a spring does not. Separating the two leaves about **1.8 lb at the column per degree of trim (0–3)**. A tail that bends slightly would look much the same, so there may be less spring than this, or none in the table at all.

| At 17:48:12 | A failed spring | Needed |
|---|---:|---:|
| Share of the tail's effect lost | 1% (0.2–4%) | at least 17% |
| Change in the balance angle | 0.2° (0–0.8°) | about 3° |

- **The spring is weak next to the air loads.** At that speed they give about 23 lb per degree of trim.
- **There is a firm upper limit.** However strong the spring, losing it cannot cost more stability than freeing both elevators, at 5–24%.
- **With an autopilot or a pilot holding the elevators, stability would not change.**
- **The push could go either way.** It depends on the trim setting at which the spring is relaxed. For the Learjet 35 that is 5.5° leading edge down. We have no figure for the Learjet 60.

We then fitted three cases to the flight path. We fixed their limits first. The pass mark is 9.1.

| Case | Alone | With a thrust change | With full help |
|---|---:|---:|---:|
| Failed spring, from −0.40 | 755 | 752 | 537 |
| The same, with a push of any size | 98 | 49 | 38 |
| Both elevators freed completely, with a push of any size, from −0.64 | 85 | 41 | **30** |

**The last two are far more generous than a failed spring.** The second covers a part of the spring linkage coming loose and driving the elevators. On early Learjet 35s that linkage had one push rod to the stabilizer, and later ones have [a second for security](https://intaerotechamt.com/Lear/L35AMM/L35AMM-27.pdf#page=157). They still fail, because the change would have come all at once.

**What this does not rule out:** a loose part that pushed gradually, or a push that a pilot or autopilot partly resisted. Either would look like the [slow elevator movement](slow-change.md#the-candidates) that already fits. It would need to move both elevators by about 5–6°, far more than the spring's own push.

A [1982 NTSB report](https://libraryonline.erau.edu/online-full-text/ntsb/aircraft-accident-reports/AAR82-04.pdf#page=14) calls the pitch stability of the older Learjet 24 marginal. It says that type was given a much stronger spring and a bob weight to help stop pilots overcontrolling at high altitude. We know of no evidence that the spring failed on N722BD.

## What about ice on the tail?

**Learjet helped to test this in a wind tunnel, on a 15% scale business jet.** We could read only the [abstract](https://saemobilus.sae.org/papers/tail-icing-effects-aerodynamic-performance-a-business-jet-aircraft-2002-01-3007) of the 2002 paper.

- Ice shapes cut the lift at which the tail stalled by 5–33%. Rough sandpaper cut it by 4–9%.
- The elevator still worked at every angle tested, from −15° to +15°.
- When the tail did stall, the aircraft's pitching moment fell a lot. Stall came earlier with more flap.

The abstract gives no change in the static stability derivative in cruise. We could not use the reported tail-stall results to calculate that change.

## Estimates we made

- **Floating elevators, 4–25%.** An elevator free to move trails with the airflow, and the tail then does less. The loss depends on two hinge figures that are not published for the Learjet 60. A [Gates Learjet paper on Learjet 55 hinge forces](https://ntrs.nasa.gov/api/citations/19840007536/downloads/19840007536.pdf) turned out to cover the loads on the hinge fittings and gives neither. A [NACA example](https://ntrs.nasa.gov/api/citations/19930092564/downloads/19930092564.pdf) loses about 20%, which we have only from a search summary.
- **Delta fins, 10–25% for the pair.** Their area comes from our [3D model](aircraft.md), which was scaled from photographs. We treated them as one small delta wing drooped by 32°.
- **The spring.** We let the effect of trim change by up to 10% with speed, and assumed 0.5–3° of elevator per degree of stabilizer from the spring. The Learjet 60's could be half to twice as strong as the 55's. Cruise could be up to 4° from the relaxed setting.
- **The marker reading** has an assumed error of 3 pixels in an enlarged copy where the points are about 170 apart.

## Limits

- The conventional tail and wing of the NASA model differ from the Learjet 60. Effects of Mach number, Reynolds number, downwash and configuration could alter the scaling.
- The elevator's share depends on its width compared with the stabilizer. The Learjet's takes up about 32% of the tail chord. We do not have that figure for the NASA model.
- We do not know this aircraft's weight, center of gravity or stability.
- The linkage layout comes mostly from the Learjet 35 and 55. We have not seen a drawing of the yoke on a Learjet 60.
- Damage that also jams or deflects a surface acts like a [change in balance angle](slow-change.md#the-candidates), which other cases cover.

```sh
python scripts/tail_damage.py
python scripts/slow_change.py --part mechanisms --only "tail loss"
python scripts/slow_change.py --part mechanisms --only "wind-tunnel"
python scripts/elevator_spring.py
python scripts/slow_change.py --part mechanisms --only "failed elevator spring"
python scripts/slow_change.py --part mechanisms --only "both elevators freed"
```

[Results](../public/data/tail-damage.json) · [Spring results](../public/data/elevator-spring.json) · [Tests](../tests/tail-damage.test.js)
