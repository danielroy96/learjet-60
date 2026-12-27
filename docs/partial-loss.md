# Partial separation of the left elevator

**Independent analysis · N722BD · December 27, 2026**

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=partial&utc=1) · [Review protocol](evidence-review.md#extent-of-the-initial-separation) · [Previous whole-elevator model](tail-load.md) · [Recovered groups](assembly.md)

## Scope

The [NTSB preliminary report, p. 6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) describes a middle section and two outboard pieces of the left elevator. Those descriptions provide no measured separation boundary. In particular, they do not establish that the entire elevator ceased to be effective when the recovered portions separated. The calculation below retains an effective, fixed inboard remnant. A damaged hinge, loss of continuity or a jam could give a different result.

The [aircraft response estimate](tail-load.md) represented loss of the aerodynamic contribution of a complete left elevator. The [staged breakup estimate](assembly.md) included only the masses assigned to the recovered groups. These models represented different losses. The present comparison measures the difference and estimates how actual departure of that mass would change the reference point for the aircraft moments.

## 1. Relating the two outlines

The [construction estimate](elevator-mass.md) used a photograph of a replacement part. The [aircraft model](tail-plan.md) used a scaled three-view and a distinct estimate of the hinge line. Two mappings test the consequence of that difference. The construction examples were selected from a common set of 200,000 draws before the trajectory comparisons. They span a range of **mass per area**. A high-loading example need not have the largest total mass.

1. **By span.** Let $a$ be the fraction of elevator span inboard of the assumed failure. The moving surface starts at 5% of tail semispan in the aircraft model. Set the cut at $s=0.05+0.95a$ of tail semispan, measured from the centerline.
2. **By area.** Solve for the station $s$ that removes the combined face area $S_1+S_5$ of the middle and outboard sections. For these stations the chord behind the seam, including an approximation to the tip extension, gives

$$
S_{\rm cut}(s) = (2.24\,\mathrm m)\frac{17.9\,\mathrm m}{2316}
\left[\int_s^{0.9}(65-39u)\,du + \int_{0.9}^1(71-11u)\,du\right].
$$

The two maps preserve different quantities. They do not define a confidence interval. Panel edges were moved symmetrically to sample each cut directly. The intact and cut surfaces used identical spanwise stations. The 5% root and 90% tip boundaries were preserved.

**Table 1. Calculated loss of restoring slope at fixed mass and reference point.** Mach 0.74, tail 3.1 m above the wing, center of gravity at 15% mean aerodynamic chord. Positive increments in $C_{m_\alpha}$ reduce static longitudinal stability.

| Construction | Mapping | Cut, % semispan | Area, m² | $\Delta C_{m_\alpha}$, rad⁻¹ | Share of whole elevator effect |
| --- | --- | ---: | ---: | ---: | ---: |
| Lower loading | Span | 18.48 | 0.648 | 0.185 | 76.8% |
| Lower loading | Area | 12.45 | 0.709 | 0.209 | 86.7% |
| Central | Span | 27.48 | 0.560 | 0.152 | 63.3% |
| Central | Area | 20.98 | 0.623 | 0.176 | 73.0% |
| Higher loading | Span | 38.91 | 0.457 | 0.115 | 47.8% |
| Higher loading | Area | 47.60 | 0.385 | 0.090 | 37.3% |
| Previous partial control | 30% | 30.00 | 0.537 | 0.144 | 59.7% |
| Complete left elevator | Full | 5.00 | 0.789 | 0.241 | 100% |

The nominal 60 by 6 lattice on each half of each surface was compared with 40 by 4 and 80 by 8. The central span case varied from 0.146 to 0.152 rad⁻¹. The area case varied from 0.169 to 0.176 rad⁻¹. These variations describe the numerical discretization only. The larger aerodynamic uncertainties include wind-tunnel scaling, compressibility, the actual flow near the tail, the shape of the fractured edge and any deflection of the remnant. Both control cases reproduced the previous values. A mirrored cut gave the same longitudinal coefficients.

## 2. Mass and balance

Let $M$ denote initial aircraft mass, $m$ the departing mass and $(l,y,h)$ its distances aft, left and above the initial center of gravity. In forward, right and down axes, the departing section is at $(-l,-y,-h)$. From the first moment of mass about the old center, the remaining aircraft's reference point shifts by

$$
\Delta\mathbf r_{\mathrm{CG}}=\frac{m}{M-m}(l,y,h).
$$

For the span mapping, the outboard coordinate of the balance point uses the same fractional position on the elevator as in the construction. For the area mapping it preserves the fractional position between the new cut and the tip. For the fore-aft position we use the straight hinge line at that station and the construction's mass offset from the hinge. The weight in the forward tip extension can place the combined center of mass ahead of the hinge. The height of the tail above the wing is used as its height above the aircraft center of gravity, a simplifying assumption.

**Table 2. Central construction, illustrative aircraft mass of 8,750 kg.** The weight treatment applies before any division. With a missing weight the departing mass excludes it.

| Mapping | Balance weight | Departing mass, kg | Aft, m | Left, m | Forward shift, mm | Right shift, mm | Down shift, mm |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Span | Retained | 8.142 | 8.198 | 1.715 | 7.64 | 1.60 | 2.89 |
| Area | Retained | 8.142 | 8.182 | 1.667 | 7.62 | 1.55 | 2.89 |
| Span | Absent | 4.912 | 8.241 | 1.441 | 4.63 | 0.81 | 1.74 |
| Area | Absent | 4.912 | 8.216 | 1.369 | 4.61 | 0.77 | 1.74 |

For a net upward normal force $N$ and forward force $X$ excluding gravity, the moment about the new reference point changes by

$$
\Delta M_y=-\Delta x_{\rm CG}\,N-\Delta z_{\rm CG}\,X.
$$

With negligible lateral force, $\Delta M_x=\Delta y_{\rm CG}\,N$. The effect of a small shift depends on the force and the other moments present. Moving the center forward tends to increase the nose-down moment for positive normal force. The shift alone does not determine the motion.

In the point-mass approximation the retained pitch inertia is

$$
I_{y,1}=I_{y,0}-\frac{Mm}{M-m}(l^2+h^2).
$$

The small section's inertia about its own centroid was neglected here. Its own rotation is included in the separate [flight after separation](assembly.md). A shift in the center of gravity has no counterpart in a case where an attached surface becomes aerodynamically ineffective with all mass still aboard.

## 3. Response to an early change

[Compare the pitch fits](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=motion&utc=1) · [Check the rolling moment](https://learjet60.danroy.uk/#view=analysis&section=partial&cutPage=roll&utc=1)

### Calculation

Use the [initial state and observation times](onset-timing.md) and the [previous transformation of the wing and tail loads](tail-load.md#reference-loads). The calculated changes in lift, pitching moment, their slopes with respect to incidence and the pitch-rate derivative were applied over 0.5 s. For each change, the free parameter was the initial lift coefficient of the tail. Assigning the moment and change in stability independently would permit a wider range of responses.

Mass remained constant for an aerodynamic loss of effectiveness. For physical separation, the mass remaining in the translational equations was $M-m(t)$, with departing mass increasing from zero to the central estimate over the same 0.5 s. The reference shift and pitch inertia were recalculated at each step. The aerodynamic moments were translated to the new center. Gravity acts at that center and contributes no moment. There was no assumed impulse, change in angular velocity at release, or additional motion from a moving reference point. The gradual change is a sensitivity calculation. The actual duration, recoil and structural response are unknown.

For the reference condition let $C_N$ and $C_X$ be the nongravitational forces described above, each divided by $q_\infty S$. Here $q_\infty$ is dynamic pressure. For the final reference correction,

$$
C_{m_\alpha,1} =
C_{m_\alpha,0} + \Delta C_{m_\alpha,\mathrm{aero}}
-\frac{\Delta x_{\rm CG}\,C_{N_\alpha}+\Delta z_{\rm CG}\,C_{X_\alpha}}{\bar c}.
$$

Both force derivatives were evaluated at the initial reference speed and zero perturbation incidence, after the aerodynamic change. The analytic result was checked by differencing the translated moments at ±0.00001 rad. A local static derivative does not characterize stability throughout the dive.

Two comparable initial slopes were −0.40 and −0.22 rad⁻¹. Additional cases set the initial value so that $C_{m_\alpha,0}+\Delta C_{m_\alpha,\mathrm{aero}}$ was zero or +0.02 rad⁻¹. For cases varying the initial slope by mass, the initial value was increased by an approximation to the magnitude of the center-of-gravity correction using 8,750 kg and a reference lift slope of 5.75 rad⁻¹ before the cut. It was then held fixed while the airplane mass and force parameters varied. Thus the fitted derivative after mass departure was not constrained to +0.02 rad⁻¹.

The upper limit on the initial tail lift coefficient was −0.02 in the reference calculation and zero for the lighter-load test. The lower limit was −0.10. Both wind components could change by up to 5 m/s each. The timing of each change in wind or thrust was limited to the observation interval or later and allowed to precede the modeled separation. The [reference comparison](tail-load.md#wind-and-thrust-limits) describes the other bounds. No evidence established these wind disturbances or the thrust history.

### Interpretation of the scores

The [initial discrepancy measure](onset-timing.md#method) $J$ uses geometric height, groundspeed and geometric vertical rate, from 17:48:00.90 through 17:48:33. The 17 heights were common to both schedules. The velocity data comprised 75 speeds and 64 rates in the aligned comparison and 76 speeds and 65 rates when advanced by 0.21 s. The velocity channels in the shorter position gap were retained unless explicitly withheld. Lower scores indicate closer fit within a schedule. The difference in score is neither a likelihood ratio nor a confidence interval.

## 4. Effect of the assumed loss

**Table 3. Initial fit for the central construction.** The tail lift coefficient was constrained to −0.10 through −0.02. The mass, resulting slope and modeled onset are from the aligned case. Slopes are per radian. The printed times identify examples and do not resolve the onset of any actual damage. In the whole-effect case, the inboard portion stays on the airplane but carries no aerodynamic load.

| Lost effect | Departing mass, kg | Initial slope | Resulting slope | Onset, UTC | $J$, aligned | $J$, advanced |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Span | 8.142 | −0.400 | −0.274 | 17:48:13.53 | 118.02 | 143.11 |
| Span | 0 | −0.220 | −0.068 | 17:48:13.12 | 16.16 | 20.91 |
| Span | 4.912 | −0.220 | −0.084 | 17:48:13.41 | 18.78 | 23.90 |
| Span | 8.142 | −0.220 | −0.094 | 17:48:13.57 | 20.41 | 25.62 |
| Area | 8.142 | −0.220 | −0.071 | 17:48:13.23 | 17.24 | 22.16 |
| Whole | 0 | −0.220 | +0.021 | 17:48:09.69 | 5.21 | 7.18 |
| Whole | 8.142 | −0.220 | −0.001 | 17:48:13.62 | 13.61 | 15.29 |
| Span | 8.142 | −0.132 | +0.003 | 17:48:10.51 | 6.41 | 8.98 |
| Area | 8.142 | −0.156 | −0.001 | 17:48:11.20 | 7.05 | 9.44 |

The previous whole-elevator calculation with fixed mass gave a close fit at −0.22 rad⁻¹. The partial loss left a larger restoring moment at the same initial slope. Moving the center of gravity forward increased this difference. The smaller sections could still produce a closer fit by reducing the assumed initial restoring moment further. The two last cases correspond to approximate initial static margins of 2.0–3.1% of the mean aerodynamic chord over the assumed lift slopes. No aircraft-specific evidence was found that N722BD had these characteristics.

For the span case at −0.13247 rad⁻¹, the model selected 9,500 kg, a 7.03 mm forward shift and reductions of 0.64% in pitch inertia and 0.01743 rad⁻¹ in the post-change pitching moment slope relative to the aerodynamic calculation. The reference correction to the zero-incidence moment coefficient was −0.00156, compared with −0.00096 from the cut alone. The vertical and along-track wind changes both reached the +5 m/s limits. Increasing or decreasing the assumed aft and vertical arms together by 0.5 m, keeping all other fitted parameters unchanged, gave $J=22.90$ and 26.16. These last values measure local sensitivity. Reoptimization can compensate for much of a change.

### Assumed loads and missing observations

Allowing the initial tail load to approach zero was material to some physical-separation fits. For example, at −0.22 rad⁻¹ and loss of the entire left elevator's effect with the balance weight departing, the aligned score decreased from 13.61 to 5.92. This does not establish the load, which was free to trade against the initial pitch response and mass distribution.

In the broader fixed-mass sensitivity set, the aligned span case at −0.22 rad⁻¹ scored 16.16 with all reports. Withholding velocities before 17:48:13.34 gave 14.78 **on the remaining reports** and 59.28 when evaluated on all reports. The corresponding whole-effect calculation gave 5.21, 4.58 and 40.65. Restricting wind and thrust changes to start at or after the cut gave 19.55 and 6.06 respectively. For the whole-effect case at this slope, forcing an initial tail lift coefficient at or below −0.05 gave 275.39. Multiple changes can offset one another. A close score alone cannot identify the cause.

## 5. Motion following the fit

**Every one of the 96 selected continuations predicted too high a descent rate at 17:48:42.96.** The 12 reports after 17:48:33 were omitted from the optimization. The motion had already been examined in earlier work. This was a check on extrapolation, without a new input or further damage. The first calculation used a vertical projection of the lift from the subsequent [inferred force tilt](tail-load.md#3-continuation-to-174843). A second used no bank. The radio clock and unresolved final time difference were not used to alter the comparison.

**Table 4. Errors in selected aligned continuations with inferred force tilt.** The sign is prediction minus observation. At the final comparison the geometric height was 9,753.6 m and the reported geometric rate was −104.36 m/s. RMS refers to the 12-report root mean square error.

| Loss and initial slope | Height at end, m | Rate at end, m/s | RMS height, m | RMS rate, m/s |
| --- | ---: | ---: | ---: | ---: |
| Span, fixed mass, −0.220 | +9.6 | −21.5 | 55.7 | 10.3 |
| Span, 8.142 kg, −0.220 | +36.2 | −16.9 | 68.1 | 8.7 |
| Area, 8.142 kg, −0.220 | +17.3 | −20.0 | 59.1 | 9.7 |
| Whole, 8.142 kg, −0.220 | −221.4 | −62.8 | 96.0 | 34.8 |
| Span, 8.142 kg, −0.132 | −126.1 | −45.4 | 50.5 | 23.9 |
| Area, 8.142 kg, −0.156 | −122.7 | −44.0 | 49.1 | 23.2 |

With inferred force tilt, the final rate errors ranged from −102.9 to −16.9 m/s. With the alternate wings-level projection, the range was −103.2 to −15.1 m/s. The [previous gradual-trim example](tail-load.md) also predicted too high a descent rate. The later change in motion cannot be explained by simply continuing either selected early change in these models. These calculations do not establish whether a change of control input, wind, aerodynamics or damage was responsible.

A smaller final rate error can occur together with a less accurate fit in the earlier interval. The first row in Table 4 passed within 10 m of the last height but had a 56 m RMS height error. This is why neither height nor rate at one point is sufficient to assess the motion.

A [subsequent speed check](speed-check.md) retained the same state and imposed the increase in groundspeed measured after the fit. Applying the added force along the air path increased both the final and the RMS vertical-rate discrepancies in all 96 settings with both force projections. Altering the net forward force in this way was insufficient to account for the easing of the descent.

## 6. Checks on numerical results

The fixed-mass study used 136 combinations and the departing-mass study used 96. The initial searches used three scrambled Sobol sequences with 4,096 trial points each, local refinement of the best 24 per sequence and additional starts from earlier estimates. A second search used neighbors. A third search for the 132 central comparisons in the dashboard used 12 to 16 starting points taken from both clocks, weights, load limits and similar final slopes. The larger load interval also included the optimum found in the smaller one. Fourteen comparisons used that narrower solution, with an improvement of at most 0.20. That difference and variation among starts preclude claims of global optimality.

The published score uses an independent adaptive DOP853 calculation. The 12.5 ms fixed-step solution differed by at most 0.312 in the 132 central comparisons and by at most 0.090 for scores below 10. Halving the maximum step of the adaptive continuation changed all heights by less than 0.00015 m. A separate 3.125 ms fixed-step propagation differed by at most 1.00 m in height, 0.031 m/s in groundspeed and 0.063 m/s in vertical rate. These differences measure numerical agreement, excluding uncertainty in loads, controls, stability and wind.

## Reproduction

Use the [existing Python and native solver environment](tail-load.md). At the repository root, run `python3 scripts/partial_loss.py --plan --check` and `python3 scripts/cut_reference.py --check`. The calculations check the independent area integral, mirror symmetry, loading groups, first moments, parallel-axis identity and both original cut configurations.

The following commands rebuild the motion studies. Add the `--check` option to each to verify the saved fits, predicted reports and transfer coefficients without repeating the optimization. When verifying, the last calculation still requires the motion inputs.

~~~sh
python3 scripts/partial_loss.py
python3 scripts/retained_mass.py
python3 scripts/section_response.py
python3 scripts/roll_response.py
node --test tests/partialLoss.test.js tests/section-response.test.js
~~~

[Fixed mass](../public/data/partial-loss.json) · [Physical departure](../public/data/retained-mass.json) · [Central cases and continuations](../public/data/section-response.json)

[Panel results](../public/data/partial-plan.json) · [Section mass properties](../public/data/cut-reference.json) · [Initial ground track](rolling-moment.md)
