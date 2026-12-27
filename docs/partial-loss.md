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

## Reproduction

Use the [existing Python and native solver environment](tail-load.md). At the repository root, run `python3 scripts/partial_loss.py --plan --check` and `python3 scripts/cut_reference.py --check`. The calculations check the independent area integral, mirror symmetry, loading groups, first moments, parallel-axis identity and both original cut configurations.

[Panel results](../public/data/partial-plan.json) · [Section mass properties](../public/data/cut-reference.json) · [Initial ground track](rolling-moment.md)
