# How the debris field could have formed

[Watch the model](https://learjet60.danroy.uk/#view=flight&cam=follow&t=64173.11&debrisView=1) · [Code](../src/debrisModel.js) · [Results](../public/data/debris-field.json) · [Tests](../tests/debrisField.test.js)

The NTSB has published an outline of the main debris field and a list of places where fragments were found. It has not published how the field formed. This page collects the public evidence, tests a simple physical model against it and explains what the replay shows after contact. **The motion after contact is a model. No recording or measurement gives the path of any piece.**

## Evidence

| Source | What it gives | Use here |
|---|---|---|
| [Preliminary report, pp. 4–6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) | Crater about 19 by 15 ft. Dirt displaced to the west. Fragments on the road, in the canal, in and just west of the crater, at businesses to the northwest, north-northwest and southeast, in the community to the west and at a school. An outline around the majority of the wreckage | Size of the crater and the target for the fit |
| [Same report, p. 7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7) | Surface wind 080° at 16 kt, gusting 28 kt, 3.2 NM away | Wind |
| [NTSB briefing 1, from 13:50](https://www.youtube.com/watch?v=9utTZTQbKz8&t=830) | Field of about 0.5 by 0.4 miles, with rather small pieces | Scale and sizes. This is wider than the outline of the majority |
| [NTSB briefing 2, from 11:51](https://www.youtube.com/watch?v=_7aLwIMptyc&t=711) | The pieces found so far were almost entirely very small. Those in the crater were expected to be small too | Sizes |
| [NTSB updates](https://www.ntsb.gov/investigations/Pages/era27ma026.aspx) | Part of an engine dug out of the crater. Debris on roofs | Samples can land on roofs |
| [Palm Beach Post aerial video](https://www.youtube.com/watch?v=OFGF2Zkn8jg&t=45) | The crater, wing mark and thrown material from above, before excavation | Positions near the crater |
| [Dashcam, Aki Kuusisto](https://www.youtube.com/watch?v=F3XYRpe90sw) | About six frames of the first 0.2 s | Direction and speed of the first material |

The outline is 607 m long and 359 m wide and covers 14.2 hectares. It reaches 569 m west of the report coordinate and only 38 m east. Its [18 vertices](recovery-map.md) follow the published shading.

The [elevator and other parts lost in flight](fragment-method.md) fell separately, up to 3.8 miles away. They are not part of this model.

### Measurements from above

We matched two frames of the aerial video, at 45.0 and 47.5 s, to lane markings in the 2026 county survey. With fixed objects on the lawn included, the ends of the lane dashes agree to 0.23 m root mean square, with a worst case of 0.47 m. The bases of two utility poles north of the crater agree to 0.12 m. Two poles and a sign bed to the south differ by 0.6 to 1.4 m. Positions on the lawn are therefore good to a metre or so. Heights are ignored, so the tops of slabs lean slightly.

| Feature | Position from the report coordinate |
|---|---|
| Water-filled bowl | Centre 0.3 m east, 3.7 m north. About 5.6 m east–west and 5.0 m north–south |
| Broken ground beside it | West from the bowl through the sidewalk, to about 7.5 m west |
| Wing mark | Runs almost due east from the bowl at 2.7 m north, to about 7.5 m east |
| Main trail | West on a bearing of about 274°, visible to about 30 m |
| Northern trail | Narrow, on a bearing of 303–317°, to about 20 m west |
| Southern trail | Short, on a bearing of about 252°, with a large slab about 15 m west |
| Slabs at the curb | About 11 m north and 3 to 5 m south |

The bowl agrees with the 19 by 15 ft in the report, and its longer axis runs east–west. The video was recorded after the emergency response, so vehicles, water and people may have moved loose material. We publish these measurements and no frame of the video.

### Measurements from the dashcam

The dashcam looked south, so west is to the right. We set its scale from the [fitted camera](light-and-fire.md#the-dashcam) and assume that the sheet ran across the line of sight, level with the crater. A low, pale sheet ran west, and its front was 9.5, 13.5, 20.5, 27 and 39 m from the crater at 0.05, 0.08, 0.12, 0.15 and 0.22 s. That is about 195 m/s. A darker plume rose towards the west. The soft edge of the dust, the moment of contact and the exposure together leave an error of roughly 10 to 20% in the speed.

## Model

Each sample is a point released at the crater at contact. It moves under gravity, drag, wind and rising air.

$$
\frac{d\mathbf v}{dt}=-\frac{\rho\,|\mathbf v-\mathbf w|(\mathbf v-\mathbf w)}{2\beta}-g\,\hat{\mathbf z}
$$

Here $\beta$ is the ballistic coefficient, mass divided by drag area. Crumpled skin has a low value and drifts. A dense fitting has a high value and flies far. $\rho$ is 1.17 kg/m³.

- **Launch.** 60% of the samples start in a low sheet at about 12° and the rest in a plume at about 55°, as in the dashcam frames. Speeds range up to 215 m/s in the sheet and half of that in the plume.
- **Wind.** The reported 16 kt from 080° at 10 m, growing with height, with a random gust for each sample. It blows towards 260°.
- **Rising air.** An upward flow of 14 m/s within about 25 m of the crater, for 5.5 s before it fades. The size and time follow [published fireball correlations](https://doi.org/10.1016/0379-7112(81)90018-7) for about two tonnes of fuel, which is our estimate and not a reported figure. The strength is assumed.
- **Ground.** In the replay, samples land on the surveyed ground and on the surveyed roofs. The fit uses level ground.

We fitted four numbers to the outline: the middle and spread of the direction, the shape of the range of speeds, and the median $\beta$. The score is the overlap between the outline and the densest modelled ground that holds 90% of the samples. It is the shared area divided by the combined area, so 1 is a perfect match. A penalty applies when fewer than 85% of the samples land inside.

## Results

Four searches from different random starts gave similar scores.

| Direction | Spread | Speed shape | Median β (kg/m²) | Overlap |
|---:|---:|---:|---:|---:|
| 283.9° | 26° | 0.61 | 38 | 0.68 |
| 285.0° | 33° | 0.66 | 37 | 0.67 |
| 279.6° | 30° | 0.55 | 32 | 0.67 |
| 286.4° | 31° | 1.05 | 52 | 0.69 |

The replay uses rounded values from the middle of these: 284°, 30°, 0.65 and 35 kg/m². We then changed one thing at a time.

| Case | Overlap | Inside the outline | Area (ha) |
|---|---:|---:|---:|
| Reference | 0.68 | 88% | 15.7 |
| No wind | 0.67 | 89% | 14.6 |
| Gust speed throughout | 0.68 | 88% | 16.8 |
| No rising air | 0.68 | 89% | 15.4 |
| Half the weight for size | 0.56 | 94% | 8.2 |
| Twice the weight for size | 0.52 | 82% | 27.4 |
| Thrown evenly in every direction | 0.31 | 66% | 27.4 |
| Thrown along the last recorded ground track, 289.9° | 0.68 | 88% | 15.7 |

**The direction of the throw explains most of the shape.** The fitted middle lies within about 10° of the last recorded ground track, which the [modelled path](final-gap.md) keeps to contact. A model thrown evenly in all directions scores less than half as well. This agrees with the displaced soil, the trails seen from above and the first dashcam frames, which all point west.

**The wind helped but was not essential.** It moved a typical sample about 30 m farther west and the lightest 1% by about 150 m. The fit without it is almost as good. We expected the long western end of the outline to be light material that had drifted downwind. In this model the samples that travel more than 300 m west are mostly dense ones instead, with a median β of about 250 kg/m².

**The front of the modelled sheet agrees with the video.** It is 9.8, 17.3, 22.8, 28.3 and 40.6 m from the crater at the five times above, which is 0.3 to 3.8 m ahead of the visible dust. Our earlier version seemed too fast, because the scale of the video was wrong and made the distances too short. The top speed of 215 m/s was kept. The replay draws the dust sheet at its measured distance and brings the solid pieces into view between 0.12 and 0.6 s.

Half of the samples are down within 5 s, 90% within 10 s and 99% within 19 s. About 45% land within 100 m of the crater and 76% within 200 m.

### Steep impacts elsewhere

In [laboratory impacts into sand](https://arxiv.org/abs/2404.16677), more material went downrange than uprange when the path was inclined. The ratio ranged from about three at 80° to about eight at 50°. The path here was about 69°. Those tests used small projectiles and dry sand, so they support the direction and not the amount.

Two older accidents show how much a field can differ. A [Learjet 35 near Aberdeen in 1999](https://www.ntsb.gov/investigations/AccidentReports/Reports/AAB0001.pdf) struck soft ground steeply after its fuel ran out. Most of the wreckage outside the crater lay within about 75 ft, almost all of it to one side. [United 585 in 1991](https://www.ntsb.gov/investigations/AccidentReports/Reports/AAR0101.pdf) struck at about 80° nose down, and pieces were found mainly downrange, one of them 553 ft away. Hard pavement, fuel and a shallower path would each favour a wider field here. The comparison is qualitative.

## In the replay

After [modelled contact](final-gap.md) the replay clock stops and a second, modelled clock runs for 40 s. The crater opens, stones follow arcs to their places near the crater, and 2,400 samples follow the paths above. Select **Debris** to see the whole field with the NTSB outline. The slider moves the second clock.

**Measured:** the outline, the crater's reported size, its position and axis, and the main trails and slabs near it.

**Modelled:** the paths, resting places and timing of the samples.

**Illustrative:** the number, sizes, shapes and colours of the samples, the dust, single stones, and the depth of the crater. In the wide view each sample is drawn much larger than its size so that it can be seen.

The [fire and smoke](light-and-fire.md) are a separate model, matched to a dashcam. Wreckage and the emergency response are left out.

## Limits

- The outline encloses most of the wreckage. It gives no density, weight or type of piece. Different mixtures of speed and weight can fill the same area.
- Light pieces shed in the last seconds of flight could also have lengthened the field to the west. The public evidence cannot separate them from pieces thrown by the impact.
- Pieces bounced, slid, struck buildings and trees, and could be moved by people or vehicles. The model stops each sample where it first lands.
- One launch point and two launch angles stand in for a complex break-up. The fitted speeds are not a measurement of the forces or the energy of the impact.
- The NTSB may publish a wreckage survey with the public docket. That would replace the outline as the test.

Run `node scripts/debris-field.mjs` to repeat the fits. It takes about a minute.
