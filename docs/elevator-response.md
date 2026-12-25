# Pitch response and the sequence of elevator damage

**Independent technical review** · Learjet 60 N722BD · December 23, 2026

## Assessment

**The initial descent and the subsequent inability to recover may have had different causes.** The [NTSB preliminary report, pp. 4–7 and Figure 4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=4) documents the overspeed report and the recovery of three left elevator pieces. It does not establish whether elevator effectiveness changed before the descent. The [baseline fragment calculation](hypotheses.md#2-evaluation-of-elevator-separation) favors detachment during the descent. Earlier impairment remains possible, as does [earlier detachment with sustained lift](glide.md).

### Recovery and control effectiveness

In the [NTSB briefing of November 3, 04:25–05:00](https://www.youtube.com/watch?v=_7aLwIMptyc&t=265s), Member Thomas Chapman confirmed that parts separated before impact and left the causal sequence open. At [08:51–09:39](https://www.youtube.com/watch?v=_7aLwIMptyc&t=531s), he questioned how effective the elevator would have been at the speed involved even had it remained attached. When asked about speed-related breakup at [10:21–10:36](https://www.youtube.com/watch?v=_7aLwIMptyc&t=621s), he described it as one possibility. These times are elapsed briefing times.

[Air Data News](https://www.airdatanews.com/learjet-60-lost-elevator-before-florida-crash-ntsb-confirms/) and [GlobalAir](https://www.globalair.com/articles/ntsb-finds-learjet-60s-missing-elevator-miles-from-greenacres-crash/12827) attributed a stronger statement about inability to recover without an intact elevator to Chapman. We could verify the qualification about effectiveness in the briefing. The recorded answers and the [December 16 preliminary information](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) do not establish that recovery was impossible. The amount of elevator remaining at any given time, control continuity, loads, trim state and time available for recovery remain undetermined.

## Expected pitch response

For a fixed moment arm and unchanged forces elsewhere, the [tail contribution to pitching moment](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/trimmed-aircraft/) changes approximately as

$$
\Delta M_{\mathrm{pitch}} \simeq -\ell_t \,\Delta F_t .
$$

Here $\ell_t$ is the distance aft of the center of gravity (m), $F_t$ is the upward component of tail force in aircraft axes (N), and positive moment is nose up (N·m). A reduction in downforce gives a nose-down increment. A reduction in upward force gives the opposite increment. The change in load on the entire tail depends on trim, flow over the remaining surfaces and how much control travel remains. The missing area alone cannot establish its sign.

In [NASA Langley wind-tunnel tests, Shah (2008), §II, Table 2 and §III.A, Figure 4](https://ntrs.nasa.gov/api/citations/20080034656/downloads/20080034656.pdf#page=4), removing the left elevator reduced static longitudinal stability less than expected from area loss. The researchers tested removal of the left stabilizer separately. The stability measure was the slope of pitching moment coefficient against lift coefficient. We later [read the size from its Figure 4](tail-damage.md), about 5% of the whole tail's effect. It cannot specify the immediate pitch change or remaining control authority on a Learjet 60. The test used a 5.5% scale conventional transport model.

## Model 60 limitations

[FAA type certificate A10CE, revision 69, pp. 25 and 29](https://openairdocs.org/files/sha256/87/08/8708c9528b545749c9f7ca7d05c3c0d490bfb7f1a01e8d69e81e39e7575a8d2d#page=25) lists elevator travel of 15° up and 16.5° down, each ±0.5°. It gives no damaged-surface response. The Model 60 certification basis generally extends through amendment 25-73, with §25.571 at amendment 25-23. [FAA AC 25.629-1C, §§5.5–6](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_25.629-1C.pdf#page=4) describes changes to flutter margins at amendment 25-77. Applying a generic margin to an operating limit would not establish a failure speed.

[Learjet FM-123, Change 37, pp. 1-9.1 and 3-25–27](https://archive.org/details/afm_20241222/page/n371/mode/1up) describes high recovery forces with nose-down overspeed, pitch malfunction or trim runaway. It gives a lower Mach limit when Mach trim is inoperative **and** the autopilot is disengaged. The applicable mode and cockpit indications are unknown.

The table gives the first modeled sample at or above each limit, starting at 17:48:14.95 UTC. It uses the [airspeed calculation](airspeed.md) with a 5 s velocity window. For each wind adjustment, the [loadProfile function](../src/operating.js) evaluates the geometric high and then every quarter second from 17:48:15 UTC. Positive wind adjustment acts along the direction of flight.

| Wind adjustment | Conditional Mach 0.77 | Nominal Mach 0.81 |
|---|---|---|
| −10 m/s | Already above at first sample (0.773) | 17:48:25.50 |
| 0 m/s | 17:48:24.00 | 17:48:31.00 |
| +10 m/s | 17:48:30.00 | 17:48:34.50 |

Both base estimates follow the geometric high. The sensitivity to wind precludes dating a warning or identifying the trim mode from the overspeed call.

## Evidence from other Learjets

- **Learjet 36, N26FN.** The [NTSB findings in LAX07TA051, pp. 1–4](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=2) place loss of control first and right elevator separation during the uncontrolled descent second. Design stress limits were exceeded. An [equipment operator seated near mid-cabin](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=4) described increasing noise and vibration followed by a loud bang and severe shudder partway through recovery. The vibration subsided almost immediately. The pilots recalled shuddering and wind noise without a distinct bang. A subsequent handling check disclosed no unusual response. The crew identified the missing elevator after landing. The report does not assign the bang as the instant of fracture.
- **Learjet 25D, N333CG.** In [CHI01MA163, pp. 1 and 16–18](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/52525/pdf#page=16), the cockpit voice recorder captured a 17 s oscillation during a high-speed test dive. The NTSB attributed failure of an elevator linkage fitting to vibration-induced reverse-bending fatigue. The fracture exhibited both fatigue and final overstress. Fatigue evidence alone cannot date a loss of function relative to descent onset.

Neither accident establishes the loads or handling of N722BD. If cockpit voice recorder data are recovered, the onset and cessation of sustained noise, impulsive sounds and crew observations could be compared with the independently timed flight data and fracture evidence. The available air traffic control audio contains transmitted communications. It provides no continuous record of cockpit sound. Absence of an audible transient on that channel cannot exclude a failure. The strongest evidence would be a synchronized record of the first control difficulty or vibration, evaluated alongside the [condition of the hinges, linkages and matching fracture surfaces](elevator-records.md#control-system-and-evidence-needed).
