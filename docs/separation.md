# Where the illustrated surfaces leave the jet

Select **Slow motion** on timeline markers 1, 2, 5 or 7. [Open group 1 at 20 ms](https://learjet60.danroy.uk/#view=aircraft&cut=1&ms=20) or [compare both elevator groups releasing together](https://learjet60.danroy.uk/#view=aircraft&run=latePair&cut=5&ms=100). The clock runs from 40 ms before release to 100 ms afterwards at 0.01× speed. The buttons step by 5 ms. Use the slider for 1 ms steps. **Timeline** returns to the same choice of model and the same estimated release instant.

The [NTSB preliminary report](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) identifies recovered material. [Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) places the groups on a map. The material available for this reconstruction gives no timed close-up, tear outline, mass, attitude, spin or separation impulse.

| Group | Illustration | Distance from the reference after 0.1 s in the base example |
|---|---|---|
| 1 | Left elevator mid-section | 13.40 m |
| 5 | Left elevator outboard section, with two recovered pieces shown together | 0.44 m |
| 2 | Right delta fin skin, with the upper face chosen for illustration | 20.28 m |
| 7 | Lower skin on the right delta fin | 18.22 m |

Groups 3, 4, 6 and 8 remain on the timeline. Their side or mounting point is uncertain. Earlier losses stay absent in the close-up and components assigned the same release time move together from zero. Models specific to the elevator pair leave the fin groups on their base paths.

## What the numbers mean

An example illustrates the sensitivity. In the [late paired release](https://learjet60.danroy.uk/#view=aircraft&run=latePair&cut=1&ms=100), after 100 ms group 1 has moved about 13.8 m relative to the reference and group 5 about 0.43 m. They start at the same time with the same estimated velocity. The very different fitted drag parameters explain much of the difference. The outboard parameter in the base example reaches the upper bound of the search. In the [early paired release](https://learjet60.danroy.uk/#view=aircraft&run=earlyPair&cut=1&ms=100) both move about 0.15 m. The decimal places let readers check the calculation. The recovered pieces could have behaved very differently.

The distance is measured from a translating reference point. Its velocity is the interpolated ground speed and track with a vertical component from the centred five-second geometric height change. For local time `τ ≥ 0`, subtract the straight-line trajectory of this reference from the calculated piece position in east, north and up coordinates.

`Δr(τ) = r_piece(t₀ + τ) − r_jet(t₀) − v_jet(t₀) τ`

The display reads the length of this vector. Until zero, the selected mesh stays in place. The [camera](../src/cutScene.js) transforms the vector into aircraft coordinates using a fixed [release attitude](orientation.md), then adds it to the illustrated part’s mounting position. Airframe and part share a scale. The camera can back away to keep both in view. The centre scale bar changes accordingly. A browser without WebGL plots the same distance against time.

The [flight-to-ground solver](fragment-method.md) starts each path at the aircraft reference with no kick. The illustrated mounting offset is only for rendering. The [drag equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/) gives an acceleration magnitude of `ρ |v − wind|² / (2 β)` for `β = mass / (drag coefficient × reference area)`. The selected weather field, wind offset, lift and drag conditions are carried through. The [change in effective area](changing-drag.md) occurs after this short interval. A delayed glide also starts later. The immediate glide case includes lift from zero.

The aircraft’s sub-second acceleration and rotation, the wake, bending and collisions are unresolved. A panel can overlap another surface in the illustration. With the highlight enabled, a fine amber outline traces the obscured edges through the airframe. Spin is schematic. The display cannot determine whether a component was already damaged, how it failed or whether it struck another part. Compare the [wider timing study](hypotheses.md) before drawing conclusions from an individual animation.

## Reproduce and verify

After preparing the [weather inputs and ground trajectories](../README.md), run `python scripts/separation.py` from the repository root, then `node --test tests/separation.test.js`. The [generator](../scripts/separation.py) calls the dashboard’s own scenario selector, reruns the first 100 ms with the same numerical model and records the relative vector at 5 ms intervals. The browser interpolates linearly between samples. In [separation.json](../public/data/separation.json), `runs[scenario][group]` indexes `relativeMm`. Each entry is an array of signed millimetre triples, east, north, up.

We checked 45 scenarios across four groups, or 180 combinations and 3,780 sample times. After adding the reference motion back, each position component agrees within 51 mm with the ground model stored to 0.1 m. Halving the integration step scale from 0.16 to 0.08 changed the largest vector by less than 0.019 mm over this interval. These checks test numerical consistency. They cannot measure real-world accuracy. The [geometry tests](../tests/separation.test.js) also check the attachment point, scale, simultaneous releases and rewinding.
