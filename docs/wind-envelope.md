# Timing of left elevator separation under three wind fields

Independent engineering study · N722BD · Greenacres, Florida · December 22, 2026

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=windfit&utc=1) · [Short lift, bank report](https://n722bd.danroy.uk/#view=analysis&section=windfit&windCase=bank&windElapsed=0&utc=1) · [Longer glides, emergency call](https://learjet60.danroy.uk/#view=analysis&section=windfit&windCase=mayday&windLimit=4500&windView=1&utc=1)

## 1. Findings

The release time that best reproduced the recovery locations depended on how long the sections generated lift. **With at most 60 s of lift, the smallest maximum error occurred during the established descent.** For release at the geometric high the largest of six landing errors was 9.20 km. For release at the nominal time of the bank report it was 0.87 km. Neither trial placed both groups within 500 m in all three wind fields.

Allowing sustained lift reduced the corresponding errors to 550 and 523 m. At the nominal time of the emergency call, a further example produced an error of 498 m. An earlier reading of the same recovery map increased that error to 579 m with identical flight paths. The difference between the three best results was small compared with the sensitivity to map registration.

The results support a preference for **physical separation during descent, if sustained lift was limited**. Taken alone, these fits support it with low confidence. The [current ratings](combined-release.md#how-sure-are-we) use every test. A numerical preference among fitted examples cannot date a fracture. The calculations begin when a section moves freely. They do not establish when damage began, whether control effectiveness changed, or whether a load in the descent caused the separation.

## 2. Evidence and assumptions

The [NTSB preliminary report, Figure 4 and pp. 6–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) describes three left elevator fragments at two recovery locations. Group 1 represents the middle section. Group 5 represents both outboard pieces moving together. Each starts at the aircraft position with its ground velocity. No impulse is assigned. A separate [staged separation test](elevator-split.md) allows an assembly to divide later.

The seven times in Table 1 include two [ADS-B fixes](climb.md), the nominal times of four [crew communications](radio.md), and one time selected previously to fit both recovery locations in the [gravity and drag calculation](hypotheses.md). The three sources of timing information differ. The crew reports do not identify a fracture. The later fitted time has an advantage in that the recovery coordinates were used to select it.

Times below use the archive clock in UTC. For the climbing fix, the reported geometric vertical rate of +1,344 ft/min was used to avoid a 12.44 s gap in the track. At the other times we used a centered 5 s geometric height difference. The [9.25 s discrepancy](time-check.md) between the final archive time and the final reported position in the preliminary report is unresolved. The calculation does not apply a constant correction to either time series.

Three atmospheric fields were used.

1. The [hourly NOAA HRRR analyses](fragment-method.md) supply three wind components and air density at the modeled position, height and time.
2. The [radar adjustment](wind-check.md) modifies the horizontal wind using mean differences between nearby radar wind profiles and the model.
3. The [17 UTC forecast](forecast.md) substitutes that cycle's 1 h and 2 h forecasts for the subsequent hourly analyses.

All three fields share data and modeling assumptions. Agreement among them is a sensitivity check. These fields are neither independent observations of the falling fragments nor bounds on the actual wind.

## 3. Calculation

The [turning trajectory equations](turning-glide.md) resolve lift perpendicular to the instantaneous air-relative velocity. The direction can change throughout the fall. The underlying plate coefficients follow [Li et al. (2022), equations 5.1, 5.2, 5.4 and 5.6](https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/centre-of-mass-location-flight-modes-stability-and-dynamic-modelling-of-gliders/D4983A693B836A364D19C95B4D5FFC3B). Their application to a damaged elevator section is an assumption. No stable flight mode has been demonstrated for the actual sections. In particular, a freely rotating section released at high speed may not maintain the prescribed incidence or tilt.

For a given release time, both groups share an initial tumbling interval $\tau$ and a lift tilt $\phi$. Each group $i$ has a mass per unit face area $\sigma_i$, incidence $\alpha_i$ and prescribed duration of lift $T_i$. Tumbling precedes and follows this interval. Flight ends at first contact with the site reference plane. In every atmospheric field $w$ the input vector $\boldsymbol\theta$ is identical.

$$
\boldsymbol\theta=(\tau,\phi,\sigma_1,\alpha_1,T_1,\sigma_5,\alpha_5,T_5).
$$

Let $\mathbf p_{iw}$ be the horizontal contact point and $\mathbf r_i$ the mapped recovery point, both in metres east and north of the main impact site. The residual $d_{iw}$ is the horizontal distance. The comparison minimizes the largest of the six distances.

$$
d_{iw}(\boldsymbol\theta)=\left\|\mathbf p_{iw}(\boldsymbol\theta)-\mathbf r_i\right\|_2,\qquad
J(\boldsymbol\theta)=\max_{i\in\{1,5\},\ w\in\{1,2,3\}}d_{iw}(\boldsymbol\theta).
$$

The reported value is the smallest $J$ found under the specified constraints. This differs from [fitting new properties in each wind field](turning-glide.md). Within an interval of permitted lift each group may select a shorter duration or no lift. The mass and incidence inputs remain fixed across wind fields. The actual time aloft can vary because the contact time changes.

## 4. Results

**Table 1. Largest of six residuals, metres, after fitting a common set of inputs.** Minimum horizontal speed relative to local air during lift was 0.25 m/s. Columns give maximum duration of lift. The final column permits lift until contact. Input times identify calculations, without assigning equivalent precision to the event.

| Reference | UTC | 60 s | 165 s | All durations |
|---|---:|---:|---:|---:|
| Climbing observation | 17:48:00.90 | 12,095 | 6,124 | 652 |
| Geometric high | 17:48:14.95 | 9,203 | 3,269 | 550 |
| Emergency call | 17:48:29 | 6,701 | 911 | 498 |
| Overspeed call | 17:48:39 | 5,242 | 549 | 549 |
| Bank report | 17:49:03 | 871 | 523 | 523 |
| Earlier drag fit | 17:49:09.50 | 1,026 | 766 | 679 |
| Last call | 17:49:22 | 3,169 | 1,489 | 1,355 |

The best 60 s case at the bank report began lifting about 9.6 s after release. The middle section's modeled horizontal airspeed decreased to 0.34 m/s in one wind field. A small wind difference could then have a large effect on the direction of the horizontal velocity and hence on the lift direction. The 500 m comparison distance has no assigned confidence level.

**Table 2. Repeated search requiring at least 10 m/s of horizontal airspeed during lift, metres.** This is an additional sensitivity screen. The flight dynamics do not imply a universal cutoff at this value.

| Reference | 60 s | 165 s | All durations |
|---|---:|---:|---:|
| Climbing observation | 12,095 | 6,124 | 652 |
| Geometric high | 9,203 | 3,269 | 550 |
| Emergency call | 6,701 | 911 | 498 |
| Overspeed call | 5,242 | 549 | 549 |
| Bank report | 977 | 673 | 673 |
| Earlier drag fit | 1,183 | 1,056 | 925 |
| Last call | 3,466 | 1,625 | 1,489 |

The geometric high example in the last column required up to 206 s of lift for the middle section and 246 s for the outboard group. The emergency call example required 163 and 183 s. No source establishes the actual lift duration. The brief-lift preference was consistent under the two speed screens for these seven release times.

### Effect of map registration

The [registration of Figure 4](recovery-map.md) placed the two sites at $(-2604,5538)$ and $(1300,1594)$ m. A fixed-scale reading gave $(-2618.4,5645.8)$ and $(1313.6,1626.7)$ m. The displacements were 108 and 35 m. They quantify a difference between methods, with no assigned distribution of location error.

**Table 3. Same long-duration solutions from Table 1, evaluated without refitting.**

| Release | Aerial registration (m) | Fixed scale (m) |
|---|---:|---:|
| Climbing observation | 652 | 654 |
| Geometric high | 550 | 550 |
| Emergency call | 498 | 579 |
| Overspeed call | 549 | 634 |
| Bank report | 523 | 616 |
| Earlier drag fit | 679 | 679 |
| Last call | 1,355 | 1,449 |

Under the fixed-scale reading, the geometric high example had the smallest maximum miss. The preferred method is aerial registration because the fixed scale accumulates error with distance from the origin. The change in rank illustrates why the recovery map cannot resolve the sequence by itself.

## 5. Search and verification

- **Discrete grid.** The [screening program](../scripts/wind_envelope.py) evaluated delays of 0, 1, 3, 5, 10, 15 and 30 s. It used 49 tilts from −6° to +6° in 0.25° steps, 484 combinations of loading and incidence, lift durations of 5, 15, 30, 60, 90, 120, 165, 240 and 360 s and a duration extending through contact. Another 161 controls tumbled throughout. Each combination of release time, delay and atmospheric field therefore used 237,321 integrations. The aggregate of 34,886,187 includes repeated controls and identical paths where contact preceded a duration limit.
- **Exclusions.** Of these integrations, 6,488,020 produced no admissible endpoint. The checks include nearly vertical air-relative motion during lift, exit from the weather domain, ground contact before the requested glide and failure to land by 19 UTC. A candidate requires valid endpoints in all three fields. An excluded trial does not establish physical impossibility.
- **Integration.** For each delay, tilt, lift duration, speed screen and site, the four leading candidates from the fourth-order Runge–Kutta screen were recomputed with one quarter of the initial step scale. The leading pairs were then integrated with one sixteenth of the initial scale. Distances were ranked by the larger of the two groups' worst errors, with total error and tilt magnitude used for ties.
- **Continuous adjustment.** The [local search](../scripts/continuous_wind.py) used [sequential least squares programming](https://docs.scipy.org/doc/scipy/reference/optimize.minimize-slsqp.html) with the three best grid delays for each release, duration class and speed screen as starting points. The eight parameters could vary continuously. The optimization introduced a scalar upper bound on all six errors. Additional constraints were $0\leq\tau\leq30$ s, $|\phi|\leq6^\circ$, $1\leq\sigma_i\leq32$ kg/m², $0^\circ\leq\alpha_i\leq14^\circ$ and $\sigma_i/C_D\leq300$ kg/m². Feasible candidates were reintegrated at smaller time steps. A valid shorter glide remained available for longer duration limits. The search supplies examples and does not demonstrate a global minimum.
- **Independent numerical check.** The [replay calculation](../scripts/wind_replay.py) integrated 198 distinct selected paths using [SciPy DOP853](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html), with separate evaluation of wind interpolation and forces. The largest endpoint discrepancy with the fitted solutions was 0.00547 m. Both integrations use the same physical assumptions. The replay retains 14,095 of 43,226 samples for transmission. At the original display sample times, interpolation between retained points differs by at most 2 m from the precompression coordinates. Numerical agreement does not quantify the uncertainty of the accident reconstruction.

## 6. Reproduction and files

Prepare the [atmospheric data and forecast](glide-duration.md#data-and-reproduction), the [registered targets](recovery-map.md) and [radar adjustment](wind-check.md). From the repository root, use the project Python environment with `LJ_CACHE` pointing to the prepared input directory.

~~~sh
python3 scripts/wind_replay.py
node --test tests/windEnvelope.test.js
npm run build
node scripts/visual.mjs --wind-fit
node scripts/visual.mjs --webkit --wind-fit
~~~

The [summary](../public/data/wind-envelope.json) contains the parameters and contacts for each selected example. The [search results](../public/data/wind-trials.json) record winning grid pairs, exclusions and local refinements. A cap of 4500 s exceeds the remaining data interval and represents continued lift to first contact. The [path files](../public/data/wind-paths) contain elapsed seconds and east, north and up coordinates in metres relative to the impact site. The archived track, time references, atmospheric fields and recovery markers are inputs to this independent analysis. None of the modeled fragment paths is a measured track.
