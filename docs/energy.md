# N722BD · Height and speed during the descent

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=energy&utc=1) · November 1, 2026 · UTC on the [archive time base](time-check.md)

## Finding

During the first 21.05 s after the local geometric high, the increase in three-dimensional ground speed accounted for approximately the full decrease in geometric height when expressed in energy units. The small residual changed sign with the method used to estimate vertical speed. Over the next 27 s, the speed increase accounted for approximately one quarter of the height decrease. The remainder was equivalent to a decrease in specific mechanical energy of 23 kJ/kg.

The initial acceleration occurred while the ground track changed by 0.6°. A large right turn and a substantially greater net energy decrease followed. The changes place constraints on a proposed trajectory. They cannot locate an elevator fracture or distinguish among thrust, drag, wind, control inputs and the effects of damage. A loss of pitch control can precede visible damage. An increase in speed also does not establish a particular engine setting.

## Method

Let $h$ denote geometric height, $\mathbf v_g$ the velocity relative to Earth and $\mathbf w$ the wind vector, all expressed in SI units in a local east, north, up frame. Use $g_0=9.80665\ \mathrm{m\,s^{-2}}$ and neglect changes in gravity over the flight segment. For endpoints $a$ and $b$, define

$$
\Delta H(\mathbf v) = h_b-h_a + \frac{\lVert \mathbf v_b\rVert^2-\lVert \mathbf v_a\rVert^2}{2g_0}.
$$

Multiplying $\Delta H(\mathbf v_g)$ by $g_0$ gives the change in translational kinetic plus gravitational potential energy per unit mass, expressed in J/kg. The constant height datum cancels. The point-mass calculation excludes rotation, deformation and mass exchange. There is no assumed aircraft weight. The horizontal contribution uses velocity magnitude, so a change of direction by itself has no effect.

The ground calculation uses the [open archive](../public/data/a9ab17.json). At each fix with ground speed $S$ and track $\chi$ clockwise from north,

$$
\mathbf v_g(t) =
\left(S\sin\chi,\ S\cos\chi,\
\frac{h(t+T/2)-h(t-T/2)}{T}\right).
$$

Convert knots using $1852/3600$ and feet using $0.3048$. Interpolate height linearly between fixes at the two sample times. The default span $T$ is 5 s. A separate calculation substitutes the archived geometric vertical rates directly at the endpoints until their magnitude reaches the encoding limit. The first saturated geometric rate in the open trace is at 17:49:04.08. A saturated report supplies a bound only.

For the [air-relative comparison](https://n722bd.danroy.uk/#view=analysis&section=energy&energyLeg=1&energyFrame=air&utc=1) use $\mathbf v_a=\mathbf v_g-\mathbf w$. This follows the true-airspeed convention for [energy height described by NASA, p. 6](https://ntrs.nasa.gov/api/citations/19970021742/downloads/19970021742.pdf#page=6). The three components come from the [interpolated HRRR fields](airspeed.md). Changes in wind along the path affect the result. The model cannot resolve the local gust history. Neither speed represents the indicated airspeed in the cockpit.

## Results

Intervals were selected after examining the record. The first starts at 17:48:14.95 and ends at the last selected fix before the pronounced turn. The second ends at the clock time of the [crew's bank report on page 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4). The third ends at the fix closest to 15 s later. The last centered 8 s interval ends before the repeated pressure height and subsequent [change in reporting mode](height-mode.md). These boundaries are comparison points. Changes in the energy curve do not time mechanical events.

The following values use ground-relative velocity and a 5 s span. All terms except the final column are in metres of equivalent height. Rounding is applied after summation.

| UTC | Height | Horizontal speed term | Vertical speed term | Both speed terms | Net | Net (kJ/kg) |
|---|---:|---:|---:|---:|---:|---:|
| 17:48:14.95–17:48:36.00 | −892 | +413 | +525 | +939 | +47 | +0.46 |
| 17:48:36.00–17:49:03.00 | −3,139 | −102 | +889 | +787 | −2,352 | −23.07 |
| 17:49:03.00–17:49:18.10 | −3,170 | −1,394 | +1,875 | +480 | −2,690 | −26.38 |

Omitting vertical velocity would reverse the inferred sign of the kinetic term during both later intervals. In the last interval the horizontal speed decreased while three-dimensional speed increased from 294 to 309 m/s.

### Sensitivity of net energy height, m

| Interval | Ground 3 s | Ground 5 s | Ground 8 s | Ground, reported rates | Air 5 s | Ground 5 s, adjacent fixes |
|---|---:|---:|---:|---:|---:|---:|
| Initial descent | +33 | +47 | +24 | −12 | +81 | −9 to +111 |
| Right turn | −2,531 | −2,352 | −2,252 | −2,414 | −2,147 | −2,487 to −2,324 |
| Steeper descent | −2,748 | −2,690 | −2,722 | Clipped | −2,705 | −2,931 to −2,609 |

For each endpoint, take the original fix, the preceding fix and the following fix. The last column spans all nine combinations per interval. These are deterministic ranges. Adjacent samples, repeated height values and overlapping derivative windows make the estimates dependent. No statistical confidence level is assigned. A common clock displacement relative to the radio record remains possible.

### Comparison using velocity reports alone

Use complete ground speed, track and vertical rate rows from the [Flightradar24 granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv). Add the [matched clock offset](receiver-check.md) of 0.099 s to each message. Linearly interpolate Cartesian velocity components to the boundaries. With $w_i$ the reported signed vertical speed at time $t_i$, replace the entire height difference by

$$
\widehat{\Delta h}=\sum_{i=0}^{n-1} \tfrac12(w_i+w_{i+1})(t_{i+1}-t_i).
$$

| Interval | Complete reports strictly inside | Integrated height, m | Speed term, m | Net, m |
|---|---:|---:|---:|---:|
| Initial descent | 44 | −883 | +925 | +42 |
| Right turn | 54 | −3,129 | +696 | −2,433 |

No height samples enter this check. The CSV field label alone does not verify the vertical rate's sensor source. Separate archives may contain the same transmissions. No extrapolation crosses a clipped rate. Repeating the check for offsets of −0.401, 0, +0.099 and +0.599 s gave +26 to +61 m for the first interval and −2,446 to −2,383 m for the three valid second intervals. The earliest offset left the second endpoint outside the usable series. There was no complete third interval.

## Reproduction

[Browser calculation](../src/energy.js) · [Tests](../tests/energy.test.js) · [Velocity integration](../scripts/energy_check.py) · [Results](../public/data/energy-check.json)

Save the linked CSV as `$LJ_CACHE/lj-gr` using the cache directory described in the [build instructions](../README.md). From the project root run

```sh
python scripts/energy_check.py
node --test tests/energy.test.js
```
