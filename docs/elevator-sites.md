# Timing evidence from the two left elevator locations

N722BD · 1 November 2026 · Independent analysis, 27 December 2026 · All times UTC

[Interactive comparison](https://learjet60.danroy.uk/#view=analysis&section=sites&utc=1) · [Protocol](evidence-review.md#3-elevator-recovery-locations) · [Joint calculations](../public/data/elevator-sites.json)

## Finding

**The reported elevator locations favor physical separation of both recovered groups after the initial reduction in lift.** The result persisted when the other six sites were removed, when the two groups had different release times, and when the compass descriptions in the report were substituted for the mapped positions. Of the early-release alternatives, separation of the middle section alone was more consistent with the two locations than separation of the outboard group alone.

Changing the assumed prevalence of sustained glide affected the comparison more than replacing the broad aerodynamic distribution with section estimates. The earlier [eight-site comparison](elevator-order.md#4-was-either-group-already-detached) changed both assumptions together. Its stronger result with section estimates cannot be attributed to mass alone.

The initial reduction in lift is an [inference from motion](lift-history.md). This analysis cannot date a crack, a loss of stiffness, a control restriction or the loss of aerodynamic effectiveness while a section was still attached. It does not identify the load at failure or establish that the descent caused the separation.

## Evidence and method

The [preliminary report, Figure 4, p. 6](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies location 1 as the middle section and location 5 as outboard. Two pieces at location 5 count as **one** recovery observation. The [registered locations](recovery-map.md) are in metres relative to the primary impact point.

| Treatment | Middle, east / north (m) | Outboard, east / north (m) |
|---|---:|---:|
| Figure 4 | −2,604 / 5,538 | 1,300 / 1,594 |
| Outboard at 1.3 statute miles, 022.5° true | −2,604 / 5,538 | 801 / 1,933 |
| Also middle at 3.8 statute miles, 337.5° true | −2,340 / 5,650 | 801 / 1,933 |

The compass descriptions are approximate. Substituting their central bearings moves location 5 by about 604 m. Each calculation retains the original map and site uncertainties. These readings of the same evidence must not be counted as additional observations.

The two release times are independent and uniform over the selected interval before using the recovery information. Integrate the [fall and glide model](combined-release.md) using **only these two locations**. The wind, vertical motion and map displacement are drawn jointly. The broad case uses a common distribution for mass per drag area and permits each piece to have a different value. The alternative uses [section-specific estimates](elevator-mass.md) and equal prior weights for retention and loss of the outboard balance weight. Neither group has a published measured mass in this record.

For a reference time $u$ within $[a,b]$, let $p=(u-a)/(b-a)$. Use subscripts $E$ for released by $u$ and $L$ for released later. The middle group is indexed first. Let $L_{ij}$ denote the mean likelihood within the corresponding region after integration over nuisance parameters. The natural log comparison for **both later** against **at least one earlier** is

$$
K=\\ln\\left(\\frac{(2-p)L_{LL}}{pL_{EE}+(1-p)(L_{EL}+L_{LE})}\\right).
$$

The three competing regions occupy fractions $p^2$, $p(1-p)$ and $(1-p)p$ of the time square. Dividing by their combined area removes an advantage simply from allowing more time. A score of zero indicates equal mean likelihood. Positive values favor both later. No probability of causation is inferred.

## Results

The reference interval was 17:47:40–17:49:32.75. All entries below are $K$, using registered positions and original launch velocities. The percentage pair gives the assumed share of sustained glide for the middle and outboard groups.

| Reference time | Broad, 50% / 50% | Section, 50% / 50% | Broad, 10% / 5% | Section, 10% / 5% |
|---|---:|---:|---:|---:|
| Lift decline, 17:48:12 | 3.64 | 3.73 | 5.04 | 5.28 |
| Local geometric high, 17:48:14.95 | 3.55 | 3.65 | 4.88 | 5.15 |
| Mayday, 17:48:29 | 3.21 | 3.36 | 4.13 | 4.57 |
| Overspeed, 17:48:39 | 3.00 | 3.21 | 3.62 | 4.16 |

At the lift decline, changing only the aerodynamic distribution increased $K$ by 0.09 or 0.24. Changing only the glide shares increased it by 1.41 or 1.55, computed before rounding. For the two original scenarios, the [eight-location values](elevator-order.md#4-was-either-group-already-detached) were 4.27 and 5.61. Omitting six sites weakened the preference for later detachment while preserving its direction.

With the broad distribution and equal glide shares, testing each site **alone** gave a log ratio of 3.30 for middle and 5.30 for outboard at the lift decline. The joint two-site ratio is 3.64 for a different event. Drawing independent drag distributions for the two groups changed the joint ratio to 3.88. With section estimates and reduced glide shares, the corresponding single-site values were 4.57 and 7.22. Changing a shared drag index has no effect when both groups already use section-specific distributions.

### Which early sequence comes closest?

Loss of log mean likelihood relative to both groups separating later, broad distribution, equal glide shares. A smaller value indicates a closer fit. Each column uses the mean in its own time region. The last column is the reference.

| Reference | Both early | Middle only early | Outboard only early | Both later |
|---|---:|---:|---:|---:|
| Lift decline | 7.96 | 2.85 | 5.23 | 0 |
| Geometric high | 7.75 | 2.75 | 5.11 | 0 |
| Mayday | 6.82 | 2.29 | 4.62 | 0 |
| Overspeed | 6.21 | 1.97 | 4.37 | 0 |

### How far does the result extend?

Use the same four [time limits and two horizontal launch-velocity treatments](elevator-order.md#launch-velocity-check) at each location choice. Across the two fixed glide mixtures and two aerodynamic distributions, the 0.56 s velocity adjustment changed $K$ by less than 0.004. The table gives minima over the tested cases.

| Glide assumptions | Lift decline | Geometric high | Mayday | Overspeed |
|---|---:|---:|---:|---:|
| The two fixed mixtures above | 2.97 | 2.91 | 2.68 | 2.52 |
| Different joint mix allowed in each timing region | 1.96 | 1.91 | 1.74 | 1.67 |

For the second row, compute all four motion combinations (both fall, only outboard glides, only middle glides, both glide) in each time region. Any weighted mean lies between the minimum and maximum. Use the smallest available value for $L_{LL}$ and the largest for each competing region. Direct enumeration of all $4^4=256$ choices verified the bound. This allows arbitrary correlation of the two glide classifications and a different mix in each region. It keeps the distributions **within** each region fixed. A new flight mode, site-dependent detection, a particular long glide or [staged breakup](elevator-split.md) could change the result. The bound is conditional on the simulation library.

### Numerical checks

Each combination used four independently scrambled Sobol sequences of 1,024 common wind and map draws. Average the likelihoods before taking logarithms. For the two fixed glide mixtures, the largest difference between replicates in $K$ was 0.030 across all the stated time bounds, velocity treatments, locations, events and section distributions. This measures numerical repeatability for the shared draws. It excludes uncertainty in the trajectory library, the aeroelastic response and the model assumptions.

The [two-site integration](../scripts/elevator_sites.py) verifies the two contributions against the corresponding terms of the eight-site model at fixed draws. It also checks the area correction on a flat likelihood surface and a fully enumerated artificial example. The mass calculation now constructs the same 200,000 geometries in batches of 4,096 to limit memory. The published mass summary was reproduced. The [dashboard tests](../tests/elevator-sites.test.js) recompute the event weights and all extreme assignments separately.

### Reproduction

Prepare both libraries as in [the original calculation](elevator-order.md#6-reproduction). Set `LJ_CACHE` to their parent. From the repository root run

```sh
mkdir -p .cache/site-results
for loc in figure outboard both
do
  for timing in baseline adjusted
  do
    python3 scripts/elevator_sites.py --location "$loc" --"$timing" --out ".cache/site-results/sites-$loc-$timing.json"
  done
done
python3 scripts/elevator_summary.py .cache/site-results
node --test tests/elevator-sites.test.js
```

The [summary script](../scripts/elevator_summary.py) retains the replicates, the two single-site comparisons and the four integrated mode combinations for each event. Within each time window and event all 16 likelihood terms are divided by the same positive constant. It cancels in the displayed ratios. The dashboard mixes these values before computing $K$.
