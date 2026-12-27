# N722BD public evidence review

**27 December 2026** · Greenacres, Florida · ERA27MA026 · All flight times UTC on 1 November 2026

[Dashboard](https://learjet60.danroy.uk/#view=analysis) · [Previous calculations and priorities](research-review.md) · [NTSB investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) · [Public docket](https://web.ntsb.gov/Docket/?NTSBNumber=ERA27MA026)

## Investigation record

No new NTSB finding was located on 27 December. The case page was last marked as updated on 16 December. The [current report for case 204095](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/204095/pdf) was still the eight-page [preliminary report](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf). The agency's docket page explicitly stated that the docket had not been released. The earlier dashboard entry describing a failed page request has been superseded.

The report places the final position at 17:49:42 (p. 4), describes the recovery locations of the three pieces of left elevator (p. 6) and records the removal of the flight data recorder and damage to the cockpit voice recorder (p. 7). The condition of the voice recorder was described at the time of publication. No public result of the recovery attempt or finding on the origin of a fracture was located. The preliminary report does not determine probable cause.

The comparison used the text returned by the latest-report link and the saved 26 December copy. The direct command-line request for a new PDF returned HTTP 403. The published report was readable through the web viewer. Removing repeated page labels, repairing line-end hyphens and standardizing the reading order of one table label left 1,669 whitespace-separated terms in each. Their complete sequences matched. This comparison cannot detect a change confined to the images.

Run `python3 scripts/check_report.py filename.pdf` with Poppler installed, or pass the UTF-8 extraction to the same script. The [comparison procedure](../scripts/check_report.py) checks the case number, all eight page labels and the normalized text against the 26 December reference. A mismatch calls for review of the documents.

## 1. Surveillance and clock evidence

No flight-specific FAA target report with time of applicability was located. The FAA describes a [review process for historical surveillance data](https://www.faa.gov/about/office_org/headquarters_offices/ato/service_units/systemops/sec/ndrb/faqs). Its [public performance report](https://adsbperformance.faa.gov/PAPRRequest.aspx) serves equipment validation. The [public airport display](airport-replay.md) and weather radar products do not supply the original FAA target reports.

The [9.25 s difference](last-position-time.md) remains open. The most useful comparison would pair the final position and preceding messages by coordinates, height and source. It would retain the time of measurement, reception and any subsequent track update separately. A controller display or a report generation time alone cannot establish when the underlying position was measured.

### Receiver study protocol

The earlier [altitude review](height-mode.md) identified DF17 geometric rates and DF18 barometric rates in the signed-out RealTraffic chart. The [vertical rate study](vertical-timing.md) compared those channels by time with another network. Before examining the positions by message format, specify three checks.

1. For each format count positions, pressure heights, height differences, directly transmitted geometric heights and rates in the public chart, over the chart and during the final descent. Determine whether the second format supplies its own usable horizontal track. Do not assume that a DF18 message originated from radar.
2. Examine the 12.44 s gap between the 17:48:00.90 and 17:48:13.34 archive positions. Estimate receiver alignment from positions **outside** the gap. For any usable positions inside it compare the published interpolation with one constrained by observed end velocities. Check the same methods on other intervals with similar duration. Report disagreement even if no change to replay is warranted.
3. Check the end of individual fields and any apparent repeated positions near the pressure-altitude plateau. Keep inferred and measured heights separate. A 9 s delay common to all receivers cannot be assessed using their relative offsets alone.

## Next evidence checks

The [research plan](research-review.md#remaining-evidence-priorities) also prioritizes the recorder and control system, evidence on the shape and loading of the recovered sections, Learjet-specific stability and control authority, and the relationship between the camera views and the ground mark. Independent calculations will be distinguished from agency findings.
