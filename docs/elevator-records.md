# Left elevator separation and pitch control

**Independent review of service records** · N722BD · Greenacres, Florida · December 22, 2026

## Finding

The available records do not establish when the left elevator first sustained damage or when the crew's ability to control pitch changed. The [trajectory comparison](hypotheses.md#2-evaluation-of-elevator-separation) favors detachment during the descent under the baseline drag assumptions. That calculation begins when a fragment starts moving freely. **Earlier damage, restricted motion or a change in trim could precede detachment.** There is no direct evidence of any of those conditions on this flight in the records reviewed here.

## Evidence specific to N722BD

The [NTSB preliminary report, pp. 6–7 and Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) identifies three pieces at two sites. The middle section was recovered about 3.8 statute miles north-northwest of the impact point. Two outboard pieces were recovered together about 1.3 statute miles north-northeast. Their proximity does not establish whether they separated together or divided later.

The report gives no fracture sequence, hinge examination results, individual masses or distribution of the [balance weights](control-surfaces.md) among the pieces. It does not establish how much of the remaining elevator system could move. The airplane had no installed flight data recorder. The NTSB reported damage to the cockpit voice recorder circuitry and was evaluating whether recordings could be recovered. The [investigation remains open](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx).

The [FAA registry](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD) identifies serial 271. A [separate search by serial and registration](additional-records.md#which-older-records-match-the-aircraft) found two service reports apparently describing the same engine inspection in 2012. Neither described an elevator defect. These public reports do not provide the complete maintenance history.

## Control system and evidence needed

The [Learjet 60 training manual, Chapter 15, pp. 15-2 through 15-4 and 15-9 through 15-11](https://pdfcoffee.com/lj-60-pilot-training-manual-vol-2-pdf-free.html) describes a mechanical connection from the control columns to the elevators. The autopilot pitch servo can also move the elevators. Pitch trim changes the position of the horizontal stabilizer through a separate actuator. A [maintenance status report for another Learjet 60, serial 300, pp. 102–103 and 116](https://img1.wsimg.com/blobby/go/ba109db8-c2f4-4458-9db0-ed70b18fc08a/downloads/Status%20Report%20N357WP.pdf?ver=1657891369048#page=102) lists left and right bellcranks, upper push-pull tubes, hinge bolts and elevator assemblies. Separate part listings do not demonstrate independent operation following damage. On the similar Learjet 55, each elevator has [its own upper rod, joined at a yoke in the fin](https://ntrs.nasa.gov/api/citations/19840007536/downloads/19840007536.pdf#page=17). Our [tail damage page](tail-damage.md#could-a-broken-linkage-free-the-elevators) works through what one break there would do. The Learjet 60 manual also lists a spring in this linkage that improves pitch stability. This report cannot verify the configuration or inspection status of serial 271.

| Question | Evidence that could help resolve it | Limitation |
|---|---|---|
| Did damage develop before the descent? | Fracture surfaces, mating edges, hinge condition, repair and balance records | Evidence of an older crack alone would not date a loss of control. |
| Was pitch control impaired before detachment? | Examination of the elevator linkages, up/down spring, pitch servo and stabilizer actuator, correlated with any recoverable flight crew statements or alerts | A recovered actuator position may have changed during impact. A change in pitch alone cannot identify a particular component. |
| Did an elevator section depart during the descent? | Timed images showing the surface or a departing piece, fragment masses, retained weights and measured fracture outlines | A modeled landing near a recovery site is a fit to that site. It provides no independent timestamp. |

The training manual describes an audible indication for continuous stabilizer trim movement lasting more than about one second with flaps up. A verified indication on a usable, synchronized cockpit recording could help time trim activity. Brief inputs may produce no such indication. The indication alone would not identify a malfunction, elevator position or separation. The [available radio excerpts](radio.md) are a different recording.

## Reports concerning other airplanes

Two reports illustrate the distinction between stabilizer trim and the autopilot pitch servo. Neither reported elevator separation. Each entry below describes a separate airplane and the submitter's account.

| Date and registration | FAA report and serial field | Reported observations |
|---|---|---|
| December 25, 2025 · N975LV | [G41A2025122800836](https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2025.csv) · 60127 | Primary and secondary stabilizer trim operated intermittently and subsequently became unavailable. The crew diverted and landed safely. The filing left the cause unresolved. |
| January 23, 2026 · N420KV | [2026FA0000063](https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2026.csv) · 60197 | During climb, the crew reported unstable pitch and control column oscillation that ceased on autopilot disengagement. The airplane landed safely. Maintenance personnel replaced the pitch servo and reported satisfactory checks. |

A separate [July 7, 2026 filing, 2026F00142](https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2026.csv), concerns N461MC, serial field 60284. It describes weather encounters, multiple avionics indications including a Mach trim light, and water found in the nose avionics bay after landing. The filing does not establish a causal connection between those observations. None of these three reports establishes the autopilot mode, trim state or condition of the controls aboard N722BD.

## Search method and limitations

We screened the [FAA annual Service Difficulty Report files](https://www.faa.gov/av-info/download_SDR) for 1993 through the available portion of 2026. The [search output](../public/data/elevator-records.json) includes counts, annual source identifiers and metadata for the two pitch control examples.

| Selection | Rows |
|---|---:|
| Nonempty data rows across 34 CSV files | 1,784,478 |
| Make `LEAR` and model `60LEAR` after removing punctuation and spaces and converting to uppercase | 794 |
| System code beginning with 22, 27 or 55 | 42 |
| Additional rows selected by text or part number | 63 |
| Total candidates reviewed | 105 |

The [FAA code definitions](https://sdrs.faa.gov/documents/JASC_Code.pdf#page=25) distinguish the elevator control system, stabilizer control system and [elevator structure and fittings](https://sdrs.faa.gov/documents/JASC_Code.pdf#page=50). None of the selected model rows carried codes 2730, 2731, 5520–5524 or 5552. Some references to elevator cables appeared under other systems. For example, [95ZZZX1747](https://external.apic4e.faa.gov/sdrs/retrieve/SDR-1995.csv) reported contact with a fuel line under code 2820.

The [script](../scripts/elevator_records.py) also searches eight fields for terms relating to control surfaces, motion, separation and fittings, including three comparison part numbers. The broad matches include unrelated events such as tire tread separation. We identified no report describing an in-flight elevator separation among the 105 candidates. The search can miss other model codes, incomplete entries, spelling variants, events outside these records and unreported defects. Rows can describe the same event. The dataset supplies no exposure denominator such as fleet flight hours. **No failure rate or likelihood of a cause on N722BD can be inferred from these counts.**

## Reproduction

Run from the repository root. The first command uses Python and curl to read the FAA files in memory, one year at a time, transferring about 1 GB in total. Alternatively, supply a directory containing `SDR-1993.csv` through `SDR-2026.csv`.

```sh
python3 scripts/elevator_records.py --download
python3 scripts/elevator_records.py --directory /path/to/annual-files
```

Both commands compare the result with the published search. Add `--inspect` to review the matched narratives locally. The script computes a SHA-256 digest of each model row with its file year, then hashes the concatenated sorted binary digests. The comparison detects revisions to the model rows even when counts remain unchanged. FAA files can change. Review any differences before using `--write` to replace the output.
