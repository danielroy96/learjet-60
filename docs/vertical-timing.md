# Vertical rate source and timing during the descent

N722BD · November 1, 2026 · Reviewed December 26, 2026 · All times UTC

## Findings

**The matched granular reports agree with the geometric channel. They do not establish a constant vertical timing correction.** Of 125 Flightradar24 rates in the comparison period, 93 could be paired uniquely by time with a RealTraffic geometric rate. Every pair agreed to the reported precision. The other 32 remain unclassified. At the onset of the descent, applying the [horizontal timing correction](velocity-timing.md) to the vertical reports increased the typical discrepancy between integrated rate and change in reported height.

The [review protocol](research-review.md) separated the field comparison from the timing check. Several networks can receive the same transmission. Agreement helps identify the data being read. It cannot validate a sensor or date a structural failure.

## Rate source

The [granular CSV](https://www.flightradar24.com/blog/wp-content/uploads/2026/11/Flightradar24_N722BD_Granular_Data.csv) contains a vertical rate without a source label. The [archive format](https://github.com/wiedehopf/readsb/blob/dev/README-json.md#trace-jsons) distinguishes barometric and geometric fields and flags substitution. The [FAA guidance, §§3.9.1–3.9.3](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_20-165B.pdf#page=38) describes blended rates and the coding of the source bit. A barometric label can include more than pressure data alone.

**First comparison.** Select archive rows within 1 s, 1 kt and 0.1° of a granular velocity, after the 0.098696 s clock alignment. Require a unique counterpart in both directions. The choice did not use the rate. None of the 68 rows from 17:48:13.34 through 17:49:03 had a vertical substitution flag. Of 41 unique pairs, 32 archive rows had different rates in the two channels. All 32 matched the geometric value. In the other nine both channels agreed. Narrowing the tolerances to 0.55 kt and 0.06° retained 23 pairs. Sixteen agreed only with geometric, five with both and two with neither. Removing candidate matches can produce a unique but incorrect pairing.

The primary rule yielded no unique pair for the 17 rows through 17:48:33. Many adjacent messages in this interval have similar speeds and tracks. This limitation prompted a comparison using a separate report that retained individual message times.

**Second comparison.** The [public RealTraffic chart](https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033) separates two rate series. All matched geometric values were in DF17 messages. The matched barometric values were in DF18 messages, which can include rebroadcasts. See the [decoder descriptions](https://www.flyrealtraffic.com/analysis/glossary.php) and [earlier check on the altitude fields](height-mode.md).

First match positions in both records to within 2 m and 1 s, requiring one candidate on both sides. There were 98 pairs from 17:48:00 through 17:49:03 on the granular clock. The median RealTraffic time minus the granular time was +0.142004 s (5th and 95th percentiles +0.064288 and +0.214689 s). The digits identify the calculated alignment. They do not establish the accuracy of either clock.

Apply that offset to the individual granular reports. Pair rates by time alone within 0.20 s, again requiring uniqueness on both sides. The interval membership below uses the established granular-to-archive position alignment throughout. A report could match both series.

| Interval on archive clock | Granular rates | Geometric, equal / paired | No unique geometric match | Barometric, equal / paired |
| --- | ---: | ---: | ---: | ---: |
| 17:48:10–17:48:33 | 47 | 38 / 38 | 9 | 10 / 19 |
| 17:48:00.90–17:48:33 | 64 | 54 / 54 | 10 | 12 / 23 |
| 17:48:36–17:49:03 | 54 | 35 / 35 | 19 | 13 / 16 |
| 17:48:00.90–17:49:03 | 125 | 93 / 93 | 32 | 27 / 42 |

The rows overlap. Repeating the full comparison with a 0.10 s limit gave 92 equal geometric pairs out of 92. With no clock alignment and a 0.20 s limit, 85 of 85 agreed. Selection by rate value would have been circular. No unmatched value was filled from another source.

## Displacement check

For two vertical positions $h_i,h_j$ at times $t_i,t_j$, calculate

$$
e_{ij}(\delta)=\int_{t_i+\delta}^{t_j+\delta} w(t)\,dt-(h_j-h_i).
$$

Here $w$ is the signed reported rate in m/s after conversion from ft/min. Positive $\delta$ assigns a velocity to an earlier instant. The integral uses linear interpolation between the actual reports, with no extrapolation. A second calculation using explicit trapezoids at five offsets agreed within $10^{-8}$ m. Saturated or near-saturated rates with magnitude at least 32,500 ft/min were excluded across the entire search range. This also removed the immediate vicinity of the [encoding limit](height-mode.md).

For each eligible starting sample use the endpoint nearest 2, 3 or 5 s later within the same block. Select $\delta$ minimizing the median absolute error in 0.01 s steps from −1 to +1 s in the turn from 17:48:36 through 17:49:03. Apply it without alteration from 17:48:13.34 through 17:48:33. The last two columns compare the adjusted rate with the same heights as the unadjusted rate. The horizontal offsets were 0.56 s for the archive and 0.21 s for the granular reports.

| Rate and reference height | Span (s) | Turn / early spans | Best turn offset (s) | Early error at zero (m) | Early error with turn offset (m) | Early error with horizontal offset (m) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Geometric, geometric | 2 | 43 / 15 | +0.50 | 2.86 | 3.58 | 4.50 |
| Geometric, geometric | 3 | 41 / 14 | −0.07 | 3.58 | 3.68 | 4.61 |
| Geometric, geometric | 5 | 37 / 13 | +0.46 | 5.03 | 3.89 | 4.88 |
| Granular, geometric | 2 | 43 / 15 | +0.11 | 3.80 | 3.58 | 4.38 |
| Granular, geometric | 3 | 41 / 14 | −0.34 | 3.11 | 4.71 | 4.35 |
| Granular, geometric | 5 | 37 / 13 | +0.12 | 3.97 | 2.86 | 4.64 |
| Barometric, pressure | 3 | 41 / 14 | −0.19 | 11.02 | 11.78 | 15.42 |

For the granular three-second spans, the fitted offset reduced the median error from 10.27 to 7.79 m in the turn but increased it in the earlier interval. Excluding velocity gaps over 3 s removed one early archive window and changed the unadjusted archive error from 3.58 to 4.08 m. It did not change the granular result. The full results also compare the granular rates with pressure altitude.

The apparent optimum changed sign with the averaging interval. Report ages, height quantization, pressure corrections and filtering can all affect closure. A 25 ft height increment represents 7.62 m. Errors of a few metres between overlapping spans do not resolve a subsecond vertical delay. The sensitivity runs retain both timing choices. No aircraft timestamp, ATC call or receiver clock has been shifted in the replay.

## Reproduction

Use the inputs described in [velocity timing](velocity-timing.md) and a local Chrome installation. The second script reads the published chart in a signed-out session, checks the existing height comparisons and retains aggregate counts. The full granular file and third-party message rows are not redistributed.

~~~sh
python scripts/vertical_timing.py
node scripts/rate_sources.mjs --check
node --test tests/vertical-timing.test.js
~~~

[Displacement code](../scripts/vertical_timing.py) · [Error profiles](../public/data/vertical-timing.json) · [Message comparison](../scripts/rate_sources.mjs) · [Pair counts](../public/data/rate-sources.json)
