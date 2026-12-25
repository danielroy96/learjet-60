# Could tail damage alone have let the nose drift down?

N722BD · November 1, 2026 · Added December 25, 2026 · UTC on the [archive time base](time-check.md)

## Finding

**Losing the left elevator is unlikely to have done it.** An aircraft that suddenly lost its pitch stability could [drift nose down by itself](slow-change.md#a-sudden-loss-of-pitch-stability), as this one did from about 17:48:12. This page asks how much of the tail would have to go.

- **About a quarter to a half of the tail's steadying effect, even for a Learjet that started out with little stability.** One that started with more would need to lose most of it.
- **The left elevator accounts for about 5% (3–7%).** We measured that from a figure in a [NASA wind-tunnel study](https://ntrs.nasa.gov/api/citations/20080034656/downloads/20080034656.pdf#page=6) of a different aircraft. We had assumed 16%, from its area.
- **No single event we looked at takes more than about a quarter of the tail's effect.** Some could be enough only if the aircraft started out weaker than any similar Learjet we have figures for.
- **One broken control rod would free one elevator, not both.** That takes away about 7% (3–12%), which is too little [on any starting stability we allow](#could-a-broken-linkage-free-the-elevators).
- **A failed spring in the elevator linkage would cost only about 1% (0.2–4%).** Its push [does not fit the flight path](#could-the-spring-have-failed) either.
- **Losing the left half of the stabilizer would be enough,** at about 52%. None of the eight recovery groups is identified as stabilizer, though one is unidentified.

These figures come from other aircraft and from our own estimates. They do not identify a cause.

## What the NASA test shows

The model was a twin-engine airliner at 5.5% scale. Its Figure 4 plots pitching moment against lift with parts of the tail removed. The slope of each line gives the stability. We read the marker positions by eye and set the undamaged slope to the 30% margin in Figure 5.

| Tail | Margin, % of the mean chord | Printed in Figure 5 | Share of the tail's effect lost |
|---|---:|---:|---:|
| Undamaged | 30 | 30 | |
| **Left elevator off** | **27.9 (27.3–28.6)** | | **5% (3–7%)** |
| Outer 12.5% of the left span lost | 28.1 | 29 | 5% |
| Outer 50% of the left span lost | 18.7 | 19 | 27% |
| Left stabilizer off | 8.7 | 8.5 | 52% |
| Both stabilizers off | −11.3, unstable | | 100% |

**Our reading agrees with the values printed separately in Figure 5** to about 1 point. The paper also says that the elevator costs less than its area suggests, because the long, narrow stabilizer left behind still works well.

**That aircraft would need to lose about 73% of its tail's effect to become neutral.**

**Without the elevator, the balance angle also moved nose down,** by about 1.2°. The figure has no scale, so we took neighboring points as 2° apart. Our [earlier estimate](pitch-model.md#size-of-the-disturbance) for the Learjet was 0.1–0.9°. About 3° is needed.

## How much would a Learjet need to lose?

The band that fits is slightly unstable, at +0.02 to +0.07 per radian. We divided the change needed by the effect of the whole tail, 1.9 per radian (1.3–2.5). That is a tail moment of 1.8–3.2 with 60–90% of the change in angle reaching the tail.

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

- **From −0.64 or stronger, no single event here is enough.** Two at the top of their ranges could be, such as free elevators and both fins.
- **From −0.40, several could just reach it:** floating elevators, both fins, a missing elevator with the other floating, or a load moving aft. Each needs the top of its range and the bottom of the range above.
- **The recovery sites point the other way for the fins.** Their skin pieces fit a [release at about 17:49:18–17:49:26](combined-release.md), more than a minute after the nose began to drop. Skin does not show when a whole fin went, or if one did.

## Does it still fit with these figures?

We ran two more cases in the [flight-path test](slow-change.md). The pass mark is 9.1.

| Case | Alone | With a thrust change | With full help |
|---|---:|---:|---:|
| Sudden loss of pitch stability, as before | 23.5 | 6.9 | 5.1 |
| The same, with half the pitch damping | 25.4 | 7.2 | 5.8 |
| **Left elevator lost at the NASA figures, from −0.40** | 88 | 43 | **30** |

- **Losing damping as well makes little difference.** Half the tail would take about half the damping with it.
- **The left elevator fails with these figures too.** We allowed up to 0.23 per radian of stability and 1.7° of balance angle, both above the NASA values, and the weakest start.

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

**This points to ice mattering most near a tail stall, not in cruise.** With the flaps up the tail should carry little load. The abstract does not give the change in stability, which is the figure this page needs. The full paper would.

## Estimates we made

- **Floating elevators, 4–25%.** An elevator free to move trails with the airflow, and the tail then does less. The loss depends on two hinge figures that are not published for the Learjet 60. A [Gates Learjet paper on Learjet 55 hinge forces](https://ntrs.nasa.gov/api/citations/19840007536/downloads/19840007536.pdf) turned out to cover the loads on the hinge fittings and gives neither. A [NACA example](https://ntrs.nasa.gov/api/citations/19930092564/downloads/19930092564.pdf) loses about 20%, which we have only from a search summary.
- **Delta fins, 10–25% for the pair.** Their area comes from our [3D model](aircraft.md), which was scaled from photographs. We treated them as one small delta wing drooped by 32°.
- **The spring.** We let the effect of trim change by up to 10% with speed, and assumed 0.5–3° of elevator per degree of stabilizer from the spring. The Learjet 60's could be half to twice as strong as the 55's. Cruise could be up to 4° from the relaxed setting.
- **The marker reading** has an assumed error of 3 pixels in an enlarged copy where the points are about 170 apart.

## Limits

- The NASA model has a low tail and swept wing of a different shape. The Learjet 60 has a T-tail. The test was at low speed.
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
