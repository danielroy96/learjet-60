# Could one left elevator section have separated before the descent?

N722BD · 26 December 2026 · Independent engineering study · Times in UTC on 1 November 2026

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=separate&utc=1) · [Original protocol and follow-up questions](research-review.md) · [NTSB preliminary report, pp. 4–6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4)

## Findings

**The two locations favor separation during the descent. The evidence against one early section is weaker than the original paired comparison suggested.** The difference is greatest for the middle section. An earlier reduction in elevator effectiveness could have occurred while material remained attached. The time of the first fracture, the load at failure and the initiating event remain undetermined.

The middle and outboard groups were allowed to separate independently. The median time for the earlier of the two was about **17:49:03** under broad assumptions and **17:49:09** with estimated masses and less gliding. The respective central 90% intervals were approximately 47 s and 35 s wide. The seconds reported here identify numerical results. The evidence does not locate separation to a particular second.

## 1. Observations and model structure

Investigators recovered three pieces of the left elevator at two locations. Group 1 represents the middle section. Group 5 represents two outboard pieces at one location. The analysis uses the [positions read from Figure 4](recovery-map.md). It cannot distinguish two independent outboard fractures, a later split or motion while attached to a larger assembly.

Two time references describe the onset. The [inferred reduction in lift coefficient](lift-history.md) began near 17:48:12. The maximum local geometric height in the [open trace](../public/data/a9ab17.json) occurred at 17:48:14.95. The first is model dependent. The second is a recorded sample with finite time and height resolution. The emergency transmissions at 17:48:29 and 17:48:39 use NTSB times. Their comparison with the archive assumes the reported clocks without shifting either one. The [9.25 s discrepancy at the end](velocity-timing.md) remains unresolved.

The [original eight-location calculation](combined-release.md) allowed one interval for the two elevator groups and a separate interval for the six other groups. Its fixed-time test required the entire elevator interval to lie within six seconds. The individual times could differ within that interval.

The new test retains the six other groups, common wind error, shared map displacement, position uncertainty, side force, ballistic coefficients and glide libraries. It assigns independent uniform times between 17:47:40 and 17:49:32.75 to the two elevator groups before fitting the eight locations. The times may become dependent after fitting. Two assumptions were tested.

- **Broad.** Both groups use the original broad distribution of mass per drag area. Half of the model weight is assigned to sustained glide.
- **Estimated masses.** The [mass estimates](elevator-mass.md) and [simulated falls](section-fall.md) constrain the sections. For the outboard group, retention and loss of the lead weight receive equal weight. The assigned glide fractions are 10% for the middle and 5% for the outboard group. These are assumed mixtures. Component masses and glide behavior were not measured on N722BD.

## 2. A separate six-second interval for each group

For each trial center $c$, restrict one group to $[c-3,c+3]$ s and leave the other free. At fixed shared parameters $z$, write $f_i(t\mid z)$ for the position likelihood of group $i$ at time $t$, integrated over its fall properties. Write $R(z)$ for the likelihood of the other six locations, $I$ for the full interval and $J_c$ for the restricted interval. For a trial of group 1,

$$
L_1(c)=\int R(z)
  \left[\frac{1}{|J_c|}\int_{J_c}f_1(t\mid z)\,dt\right]
  \left[\frac{1}{|I|}\int_I f_5(t\mid z)\,dt\right]
  p(z)\,dz .
$$

Interchange the two intervals for group 5. The reported difference is $\Delta\ell_i(c)=\ln L_i(c)-\max_u\ln L_i(u)$. Zero denotes the best tested time **within the same column**. A larger negative value indicates a poorer fit. Differences across columns measure changes in the time penalty. They are not odds between failure mechanisms.

**Table 1. Selected centers from the 13 specified in advance.** The first column of each set uses the earlier paired fit. The high-point center is 0.05 s after the geometric maximum.

| Center | Both, broad | Middle, broad | Outboard, broad | Both, masses | Middle, masses | Outboard, masses |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 17:48:15 | −8.25 | −3.49 | −5.21 | −12.44 | −4.79 | −7.85 |
| 17:48:29 | −6.68 | −2.75 | −4.34 | −10.14 | −3.69 | −6.70 |
| 17:48:39 | −5.46 | −2.15 | −3.77 | −8.31 | −2.86 | −5.78 |
| 17:49:03 | −0.66 | −0.11 | −0.89 | −2.49 | −0.55 | −2.19 |
| Best center | 17:49:12 | 17:49:08 | 17:49:16 | 17:49:16 | 17:49:12 | 17:49:16 |

The original descriptive breaks at 3 and 5 log units have no calibrated significance. Under that convention the high-point comparison for the middle section is between 3 and 5 in both sets. The paired fit alone overstated the evidence against one early section. The fully independent model had a log integrated likelihood 0.74 below the original paired model under broad assumptions and 0.95 below it with estimated masses. The data offer little basis to select one time structure exclusively.

**Table 2. Unrestricted fits.** Values are the 5th percentile, median and 95th percentile of each model distribution on the archive grid. They are conditional on the choices in section 1.

| Quantity | Broad | Estimated masses |
| --- | --- | --- |
| Middle | 17:48:33.5 / 17:49:04.5 / 17:49:19.5 | 17:48:45 / 17:49:10 / 17:49:21 |
| Outboard | 17:48:53 / 17:49:14.5 / 17:49:28 | 17:49:03.5 / 17:49:16 / 17:49:25 |
| Earlier of the two | 17:48:30.5 / 17:49:02.5 / 17:49:17 | 17:48:44 / 17:49:08.5 / 17:49:18.5 |

The earlier time is the minimum within each joint estimate. Taking the smaller of two marginal medians gives a different quantity.

## 3. Check on the last trial and the numerical method

The best outboard fit was at the last specified center in both sets. A follow-up used **107 overlapping windows**, centered every second from 17:47:43 through 17:49:29. Each six-second window has prior mass $6/112.75$. With $D$ denoting the recovery locations, the restricted-to-free likelihood ratio can also be calculated from the unrestricted fit,

$$
\frac{L_i(c)}{L_\mathrm{free}}
 = \frac{P(t_i\in J_c\mid D)}{6/112.75}.
$$

**Table 3. Extended search, using new runs of the unrestricted model.** The last two columns use a fresh maximum for each row.

| Assumptions | Group | Best center | Δℓ at 17:48:12 | Δℓ at 17:48:15 |
| --- | --- | --- | ---: | ---: |
| Broad | Middle | 17:49:07 | −3.72 | −3.53 |
| Broad | Outboard | 17:49:18 | −5.47 | −5.25 |
| Estimated masses | Middle | 17:49:12 | −5.04 | −4.79 |
| Estimated masses | Outboard | 17:49:17 | −8.08 | −7.87 |

The outboard maximum moved by 1–2 s. The broad middle-section fit changed by less than 0.5 log unit over centers from 17:48:58 through 17:49:17. Adjacent windows share most of their data. The shape of the curve matters more than the maximizing second.

The original fits used two sets of chains with 300 steps per restricted model and 600 for the unrestricted model. The first fifth was discarded and every second remaining step retained. The maximum difference between the two sets of relative scores was 0.042. The follow-up used two new chains of 1,200 steps each, retaining 480 per chain. At the original centers, the log ratios against the unrestricted fit agreed within 0.029 between the two integration methods. Both calculations use the same recovery information.

## 4. Was either group already detached?

For an event at time $u$, define $B_u$ as both releases occurring later than $u$. Its complement means that at least one group had already separated. The first test compares particular six-second intervals. This test averages over **all** permitted times on each side of the event.

For two independent uniform times on $[a,b]$, the prior mass of $B_u$ is $p_u=((b-u)/(b-a))^2$. Let $q_u$ be the fitted mass of the same region. The comparison of mean likelihoods, accounting for unequal prior area, is

$$
K_u=\ln\frac{q_u}{1-q_u}-\ln\frac{p_u}{1-p_u}.
$$

Positive $K_u$ favors both groups separating later. The model integrates over both release times at the same wind, map and drag parameters. The model counts a partial grid cell in proportion to the time it covers. For example, with broad assumptions and the original limits, $p_u=0.47613$ and $q_u=0.98326$ at the geometric high. The resulting $K_u$ is approximately 4.17. The fitted mass depends on the assumed distributions and the form of the likelihood. It cannot be interpreted as a probability that the descent caused the separation.

**Table 4. Natural log ratio of mean likelihoods.** The first two values in each set use the full time interval. The ranges include four choices of time limits for both velocity treatments.

| Reference | Broad | Shifted | Range | Estimated masses | Shifted | Range |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Lift decline, 17:48:12 | 4.27 | 4.23 | 3.54–4.34 | 5.61 | 5.60 | 4.90–5.73 |
| Geometric high, 17:48:14.95 | 4.17 | 4.14 | 3.47–4.25 | 5.49 | 5.48 | 4.80–5.62 |
| Mayday, 17:48:29 | 3.80 | 3.77 | 3.23–3.95 | 4.95 | 4.94 | 4.37–5.14 |
| Overspeed, 17:48:39 | 3.63 | 3.59 | 3.10–3.83 | 4.59 | 4.57 | 4.07–4.84 |

The four choices combined starts at 17:47:40 or 17:48:00 with ends at 17:49:22 or 17:49:32.75. The earlier end is a sensitivity test using the reported last call. Radio contact gives no physical reason to exclude a later release. The largest change in $K_u$ from shifting the velocity was 0.039 or less. The two runs for each condition differed by at most 0.048. The choice of bounds and of mass and glide assumptions mattered more.

All 16 combinations favored both groups separating after the estimated lift decline. These are correlated sensitivity calculations on the same data. The natural log comparison for **which group left first** was only 0.89–1.12 in favor of the middle section, allowing for rounding. The order within the elevator is poorly resolved.

### Launch velocity check

The velocity check used the [effective 0.56 s offset](velocity-timing.md) inferred independently in a later turn segment. At time $t$ the alternative launch uses the horizontal velocity at $t+0.56$ s in the archive, holding the last report beyond the end. Position, altitude and vertical speed are unchanged. The realistic size and duration of any offset during the climb are uncertain.

Rebuilding the original library reproduced all reference landing positions. The median change in launch velocity across the 187 response times was 3.05 m/s. The table summarizes horizontal distances between corresponding simulated landings with and without the adjustment, before fitting the observations. These diagnostics describe the library's sample distribution. The fit uses a weighted subset.

| Fall library | Paired landing points | Median difference (m) | 95th percentile (m) |
| --- | ---: | ---: | ---: |
| Gravity and drag | 13,651 | 2.7 | 54.7 |
| Straight glide | 802,816 | 3.9 | 125.6 |
| Variable lift and direction | 802,767 | 3.4 | 86.9 |
| Variable drag | 802,816 | 5.0 | 131.4 |

The same 49 variable-lift trajectories had no usable landing in either library. Separate runs with identical random seeds in each velocity treatment returned median first times of 17:49:03 and 17:49:02.5 under broad assumptions, and 17:49:08.5 in both treatments with estimated masses. Rounding, changes of seed and the release-time grid can account for differences of this size.

## 5. Interpretation and limits

The [27 December follow-up](elevator-sites.md) omitted all six other recovery sites and changed the glide weights and section estimates separately. The result still favored later separation. Changing the glide weights had the larger effect.

- The location comparison and the [pitch calculation](slow-change.md) address different questions. First detachment of recovered material need not coincide with the first loss of stiffness, a control restriction or a change in aerodynamic force.
- The broad test allows sustained lift. Earlier release remains possible with particular [long-glide trajectories](glide-duration.md), [staged fragmentation](elevator-split.md) or assumptions outside the model. Independent release times do not represent a connected assembly that split later.
- A positive likelihood comparison for later separation does not identify overload. Hinge failure, flutter, prior damage and the effect of speed on recovery require other evidence.
- Measured masses and centers of mass, surveyed positions, fracture surfaces, actuator findings and a time reference for recorded cockpit events could discriminate among these sequences. The [airport radar search](debris-radar.md) had low sensitivity to small individual pieces.

## 6. Reproduction

Prepare the [joint fit libraries](combined-release.md#method) and the [velocity timing input](velocity-timing.md). Keep the same environment variable for all commands. The sensitivity script creates two separate subdirectories beneath the prepared cache. The first two studies use different draws and integration methods. The last uses a new pair of seeds, 4019 and 9637, and 480 retained draws per seed.

~~~sh
python scripts/elevator_order.py --check
python scripts/elevator_order.py --case broad
python scripts/elevator_order.py --case weighted
python scripts/elevator_validation.py
python scripts/release_velocity.py --baseline
python scripts/release_velocity.py --adjusted
python scripts/first_elevator.py --check
python scripts/first_elevator.py --baseline
python scripts/first_elevator.py --adjusted
node --test tests/elevator-timing.test.js
~~~

[Trial code](../scripts/elevator_order.py) · [Original results](../public/data/elevator-order.json) · [Second integration](../scripts/elevator_validation.py) · [Dense results](../public/data/elevator-validation.json) · [Velocity libraries](../scripts/release_velocity.py) · [First release](../scripts/first_elevator.py) · [Joint results](../public/data/first-elevator.json)
