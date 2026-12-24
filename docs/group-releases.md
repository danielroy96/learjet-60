# Which fragments could have separated together?

[Compare all eight groups](https://learjet60.danroy.uk/#view=analysis&section=groups) · [Open the three-time example](https://n722bd.danroy.uk/#view=flight&shedding=1&run=baseGroup3&release=1) · [Compare the alternate weather](https://learjet60.danroy.uk/#view=analysis&section=groups&groupWeather=forecast)

**The base model can put all eight groups within 500 m of their recovery markers using three release times.** Two times leave at least one landing about a kilometre from its marker. This is a conditional result for a grid of possible trajectories. The [NTSB preliminary report, Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=7) gives approximate recovery positions. No times of detachment have been established. A [later estimate](shared-release.md) fits all eight locations together with a shared wind error. The number of locations is distinct from both the number of pieces and the number of structural failures.

## One example

Using 500 m as an illustrative comparison distance, only one of 966 ways to divide the sites into three sets works in the base case. Several release times work for each set. The middle column is one fitted example on the archive clock. It minimises the largest horizontal landing miss in each set. The third column shows all qualifying times in that set on the quarter-second grid. The clock is EST on 1 November, five hours behind UTC.

| Recovery groups | Model time | Range within 500 m | Largest miss |
| --- | --- | --- | ---: |
| 1 and 5 · left elevator | 12:49:09.50 | 12:49:07.75–11.25 | 142 m |
| 2, 3 and 4 · delta fin and aileron skin | 12:49:17.50 | 12:49:16.25–18.50 | 258 m |
| 6, 7 and 8 · skin and unidentified material | 12:49:26.25 | 12:49:25.00–28.25 | 62 m |

The first time in this example is 54.55 seconds after the highest geometric fix. The elevator time agrees with the [separate two-group calculation](hypotheses.md) because both use the same minimisation and data. That agreement adds no independent evidence. The drag parameter for the outboard pieces reaches its upper bound of 300 kg/m². The third time is after the archive's drop in navigation integrity. Confidence in the aircraft's position is particularly limited there.

The [17 UTC forecast](forecast.md) gives a different result. Group 1 leaves alone at 12:49:05.25. Group 5 leaves with groups 2, 3 and 4 at 12:49:13.00. Groups 6, 7 and 8 leave at 12:49:26.25. Thus the data are compatible with both elevator groups leaving together or at different times depending on the assumed winds. The calculations cannot identify the first damage.

## How much does the time constraint cost?

We minimise the largest horizontal miss in metres. The two main columns use the grid used in the replay. The finer columns include additional values of time and drag. The calculations do not penalise extra adjustable parameters. Smaller errors with more freedom are expected.

| Allowed times | Base winds | Finer base grid | Forecast | Finer forecast grid |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 1,852 | 1,835 | 2,055 | 2,039 |
| 2 | 957 | 940 | 1,032 | 1,026 |
| 3 | 258 | 240 | 463 | 463 |
| 4 | 142 | 142 | 205 | 194 |
| 5 | 100 | 73 | 171 | 171 |
| 6 | 62 | 61 | 171 | 171 |
| 7 | 57 | 29 | 171 | 171 |
| 8 | 57 | 20 | 171 | 171 |

At 250 m the base case requires four times on the original grid and three on the finer grid. At 500 m, both grids and both primary weather models allow three times. At 1,000 m the base case allows two and the alternate forecast requires three. The [17 standard weather and force cases](fragment-method.md) include 13 that can fit with three times at 500 m. The other four miss at least one marker by more than 500 m even with eight independent times. Counts are sensitive to the selected cases, threshold and numerical spacing. They carry no probabilistic meaning.

## Method and checks

1. Use the [existing trajectories](fragment-method.md) and the [registered recovery dots](recovery-map.md). Each candidate fragment inherits the jet's local velocity and falls independently. Every piece in a given run sees the same weather field. Choices of drag parameter can differ between pieces.
2. At each of 700 possible times and for each target, find the smallest miss across the 77 tested drag parameters. For every nonempty subset of the eight targets, take the largest of these individual misses at each time. Choose the time with the smallest such value. This requires 255 subset searches for each run.
3. Generate all 4,140 partitions of the eight targets into nonempty sets, counting each grouping once irrespective of ordering. Score each partition by the largest of its set scores. For each number of sets, minimise that score. Break ties by comparing the remaining set scores in descending order. This is an upper limit on the number of release times because two sets could choose the same time. The selected base and forecast schedules each use distinct times for the different sets.
4. For the two primary weather cases, recompute each chosen trajectory with a smaller integration step. Its miss must be within one metre of the search result. The replay uses these paths with no endpoint adjustment. The comparison table and cutoffs use the original grid scores. A marker can be outside its individual range in a forced grouping.
5. In a separate check use 305 drag parameters and 0.05 s spacing for the last 45 seconds. Keep the earlier grid unchanged. All original candidate times and drag values are included. This tests numerical resolution only. It does not increase the precision of the aircraft track, weather observations or wreckage locations.
6. Independently compute the minimum number of times by covering the eight targets with the sets reachable at each time. Separately, the browser data tests enumerate partitions again using only the overlapping windows at 250, 500 and 1,000 m. They compare counts against the optimisation for all 18 cases.

The comparison treats each site as a separate object from the aircraft. A parent piece breaking apart later, gliding, rotation, changing drag or movement after landing could give different timing. The results cannot rule out simultaneous failure, an earlier loss of control authority, or an earlier common structural event. See the [changing drag study](changing-drag.md) and [early glide counterexample](glide.md).

## Reproduction

After the [weather and trajectory preparation](../README.md), run `python scripts/group_releases.py` from the repository root, then `node --test tests/grouping.test.js`. The [solver](../scripts/group_releases.py) writes [scores, assignments, fitted times and paths](../public/data/group-releases.json). Times in the file are seconds after midnight UTC. The map download preserves the matching group numbers, shared time count and weather choice for each grouped scenario.
