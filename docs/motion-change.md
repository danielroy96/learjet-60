# Does the flight path reveal an elevator separation?

**No consistent change singles out any of the three proposed times.** The descent grew steeper and the jet continued turning right. A bend in a fitted curve can improve the match to some observations, but the result depends on the interval, the measured quantity and the curve used. A brief change could escape this test.

The [NTSB preliminary account](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) identifies recovered components and reports that the aircraft had no installed flight data recorder. The times below come from an [illustrative model of the fragments’ flight](fragment-method.md). We chose them from the landing errors before comparing local motion. Both calculations use the same aircraft trajectory, so the comparison cannot independently confirm a detachment.

All times are UTC on 1 November 2026, using the [archive clock](time-check.md).

| Trial from the recovery model | Trial time | Neighbouring open fixes |
|---|---|---|
| Middle section, group 1 | 17:49:08.50 | 08.45 and 08.94 |
| Both groups together | 17:49:09.50 | 09.40 and 09.94 |
| Outboard pieces, group 5 | 17:49:10.25 | 09.94 and 10.39 |

## What changed either side of 17:49:09.50?

The [open trace](../public/data/a9ab17.json) contains 12 fixes in the preceding six seconds and 11 in the following six. Fitting a straight line separately on each side gives these average trends.

| Quantity | Before | After |
|---|---:|---:|
| Change in horizontal groundspeed | −7.11 kt/s | −8.58 kt/s |
| Rightward change in true ground track | 2.45°/s | 2.29°/s |
| Downward speed from geometric height | 189 m/s | 217 m/s |

A falling horizontal speed can accompany an increasingly steep dive even at constant three-dimensional speed. Track is the direction of motion over the ground. These trends cannot establish bank angle or elevator position. See the [airspeed](airspeed.md) and [broader motion](load-check.md) studies.

Both stored vertical rates repeat −32,640 ft/min from 17:49:05.39. This is the largest downward magnitude from the [nine-bit ADS-B velocity field](https://mode-s.org/1090mhz/content/ads-b/5-airborne-velocity.html), 64 × (511 − 1). We excluded both rate fields. The calculation uses the original timestamps, coordinates, geometric heights, speeds and tracks defined by [readsb](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons). Some speed and track pairs repeat, including four consecutive-pair matches in the 12-second example. [Transmission delays](https://www.faa.gov/documentlibrary/media/advisory_circular/ac_20-165b.pdf#page=95) can differ by field.

## Does an abrupt change better explain the motion?

At each trial time, compare a smooth curve with two sections joined at that instant. Leave one fix out, fit the remaining points on both sides, and estimate the missing value. Repeat for every fix, including the endpoints. The error is the square root of the [mean squared omitted-point error](https://online.stat.psu.edu/stat501/Lesson10). For horizontal position use the distance between the estimated and observed coordinates.

Each entry below is **joined error divided by smooth error** for six seconds on either side. Below 1 favours the joined curve. Above 1 favours the smooth curve. Extra times show how the same comparison behaves elsewhere in the turn. They carry no assumption about the aircraft’s condition.

| UTC | Speed | Track | Geometric height | Horizontal position |
|---|---:|---:|---:|---:|
| 17:48:48 | 1.16 | 1.14 | 0.99 | 1.01 |
| 17:49:06 | 0.94 | 0.89 | 0.99 | 0.98 |
| 17:49:08.50 · middle | 1.00 | 1.13 | 0.99 | 1.02 |
| 17:49:09.50 · together | 1.04 | 1.04 | 1.01 | 0.98 |
| 17:49:10.25 · outboard | 1.11 | 1.00 | 1.08 | 0.95 |
| 17:49:14 | 0.93 | 0.98 | 0.99 | 0.99 |

For example, the smooth and joined curves miss geometric heights at 09.50 by 15.17 and 15.38 m RMS. The open heights come in 25 ft steps, about 7.62 m. At 10.25 the joined fit improves all four errors by about 3–5% using four seconds per side, but makes the speed error **43% larger** using eight. At 09.50 the four-second speed errors are 1.48 and 1.46 kt. Across eight seconds per side they are 1.90 and 2.44 kt.

The intervals overlap. [Nearby observations can be correlated](https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-of-time-series-data). This tests local curve shape using past and future data. It gives no probability, timing precision or forecast skill. In a further check we removed each point’s immediate neighbours too. At 09.50 with six seconds per side, the four ratios became 1.12, 1.07, 1.00 and 0.93.

The latest comparison windows extend into a [brief reduction in the reported position accuracy category](receiver-check.md) beginning at 17:49:19.77. All three proposed separation times have their full eight seconds on each side before that change.

### What if a sudden change occurs on top of a gradual one?

Giving the smooth curve an extra coefficient for an abrupt change produces some stronger local matches. For track at 08.50, the error ratio is 0.71 with six seconds per side, compared with 0.89 and 0.92 at four and eight. The corresponding six-second [Flightradar24](https://www.flightradar24.com/blog/flight-tracking-news/major-incident/learjet-60-crashes-near-west-palm-beach-florida/) ratio is 0.73. At 10.25 the geometric and horizontal position ratios are 0.68 and 0.70 over four seconds per side, then 1.03 and 1.02 over eight. A manoeuvre, changing airflow, measurement timing or damage could each affect the curves. We cannot assign these differences to specific parts.

### Could we test the early release the same way?

At the 17:48:14.95 geometric high all three windows contain only **two earlier open fixes**, at 13.34 and 14.37. A 12.44 s gap precedes them. This provides too little coverage to compare the earlier shape with the later side on the same terms. We require five or more observations on each side across the plotted interval.

The [Flightradar24 granular file](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) does cover that gap. With its [clock adjustment](receiver-check.md) of +0.099 s the joined-to-smooth speed and track ratios are 0.96 and 0.95 over four seconds per side, 1.00 and 1.04 over six, and 1.15 and 0.99 over eight. The file lacks a comparable geometric height column. Both networks can receive the same broadcasts. [The slowing climb](climb.md) helps locate the crest but cannot identify its cause.

## Calculation and validation

Let t be seconds from the selected time and u = max(t, 0). Fit by ordinary least squares at the actual sample times, with equal weight per row. Both models keep the quantity continuous. For position they also keep velocity continuous.

| Input | Terms in both models | Smooth adds | Joined adds |
|---|---|---|---|
| Speed or track | 1, t | t²/2 | u |
| Geometric height, east or north | 1, t, t²/2 | t³/6 | u²/2 |

The joined term permits a change in speed slope, turn rate or acceleration at the split. The extra-coefficient check adds both columns at once. The different channels are fitted separately. The fits need not describe one physically consistent aircraft state. The position calculation uses the same local scale as the [motion study](load-check.md), 99,584 m per degree east and 110,798 m per degree north. No replay interpolation, pressure altitude, inferred airspeed or assumed wind enters the fits.

**Known examples on the actual timestamps** test what this method can distinguish. Start with 425 − 8t kt and 6,000 − 200t − 2.5t² m. For each quantity, separately add the smooth term or the joined term above with unit coefficient in the corresponding units. Each model recovers its own noiseless input to numerical precision at all three late trial times and all three widths.

For a 1 kt/s change in speed slope at 09.50 and six seconds on each side, the smooth fit still misses the noiseless joined curve by only **0.24 kt** RMS. For a 1 m/s² change in vertical acceleration the corresponding miss is just **0.19 m**. Both are small beside the observed smooth-fit errors of 1.80 kt and 15.17 m. These examples show how closely a smooth curve can resemble a real change. They give no detection threshold or estimate of what a separating elevator would do.

## Reproduce the comparison

Use Python with NumPy. Save the granular CSV as `.cache/lj-gr` or set `LJ_CACHE` to the directory containing `lj-gr`. Run `python scripts/motion_change.py` and `node --test tests/motionChange.test.js` from the repository root. The [script](../scripts/motion_change.py) reads [separate](../public/data/drift.json) and [shared](../public/data/elevator.json) trial times. The [tests](../tests/motionChange.test.js) independently reproduce every open-data slope and error using orthogonal projection and the [deleted-residual identity](https://www2.stat.duke.edu/~pdh10/Teaching/423/Notes/notes_press.pdf).

The [output](../public/data/motion-change.json) covers 17:48:46–17:49:14 UTC at quarter-second spacing. Each width is seconds **per side**. Both outer boundaries are included and a fix exactly at the split belongs to the second side for the descriptive slopes. The `checks` entries contain neighbouring-fix omissions, combined fits, synthetic errors and aggregate Flightradar24 ratios at four clock offsets. The [adsb.lol archive](https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0) and derived open data are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
