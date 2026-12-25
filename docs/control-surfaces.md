# N722BD · Elevator construction, debris drag and speed limits

Reviewed 23 December 2026. The [NTSB preliminary report, Figure 4 and pp. 6–7](https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf#page=6) places the left elevator’s middle section at site 1 and two outboard pieces together at site 5. **The two groups may have behaved very differently in the air.** The report gives no fragment masses, fracture outlines, retained fittings or separation times.

## What could have been in each piece?

A [historical copy of the Learjet 60 Structural Repair Manual](https://www.scribd.com/document/1035924347/LEAR-60-SRM) describes the basic airframe. The parts tables below cover serial 60-003 onward. The [FAA lists N722BD as serial 271](https://registry.faa.gov/aircraftinquiry/Search/NNumberResult?nNumberTxt=N722BD). The scan cannot establish this jet’s actual configuration or maintenance history.

- **Elevator, ATA 55-20-00, Figure 1, sheets 1–2.** Each elevator attaches at three hinges. The structure includes aluminium ribs, spar and skins, steel hinge fittings and lead-alloy counterweights at the forward edge of the tip cover. An outboard piece retaining a weight could be much denser per unit area than plain skin. We do not know whether either recovered piece contained one.
- **Balance, ATA 55-20-00, p. 201.** The manual calls for a balance check after elevator repair and refers to maintenance manual chapter 27. We could not verify a numerical balance tolerance or a measured mass for any N722BD fragment. Later we [estimated the assembly, the lead and each section](elevator-mass.md) from photographs of other Learjet 60 elevators.
- **Delta fins, ATA 53-34-10.** The manual describes a bonded honeycomb assembly. Recovering skin alone cannot establish that an entire fin separated.

The [1995 Learjet 60 plan view, p. 5](https://d16bsf97ryvc45.cloudfront.net/Media/2013/01/learjet_60.pdf#page=5) labels the horizontal tail span as 4.48 m. Scaling the visible outline aft of the hinge line, including the tip extension, suggests **about 2.1 m span and 0.8 m² exposed area per complete elevator**. At a page height of 6,400 pixels the tail spans about 552 pixels and one panel covers about 12,800 square pixels. The drawing is schematic. There is no basis for dividing that area between the recovered pieces.

## An independent check on drag

Site 3 offers a useful test because the NTSB identifies aileron skin. The [repair manual, ATA 57-60-00, Aileron Structure Repair Index](https://www.scribd.com/document/1035924347/LEAR-60-SRM) lists several skin gauges. For an idealised flat, bare, single sheet, use [alloy 2024 density of about 2,780 kg/m³, NASA Table 29](https://www.nasa.gov/wp-content/uploads/2017/03/small_spacecraft_technology_state_of_the_art_2014.pdf#page=80) times thickness to estimate mass per face area. This neglects cladding differences, curvature, paint and attachments.

| Possible aileron skin | Mass per face area | β broadside | β tumbling, width/length > 0.2 | β tumbling, width/length 0.05 |
|---|---:|---:|---:|---:|
| Upper or lower, 0.025 in | 1.77 | 1.38 | 5.81 | 4.58 |
| Leading edge, 0.040 in, flattened | 2.82 | 2.21 | 9.29 | 7.34 |

All entries are in kg/m². The [simulation](fragment-method.md) uses β = mass / (drag coefficient × reference area). The broadside comparison uses [NASA’s flat plate coefficient of 1.28](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/shape-effects-on-drag/) on full face area. The tumbling comparisons use the [FAA Flight Safety Analysis Handbook, §§6.4.3–4, tables 6-3 and 6-4](https://www.faa.gov/about/office_org/headquarters_offices/ast/media/Flight_Safety_Analysis_Handbook_final_9_2011v1.pdf#page=104). Its thin-plate approximation uses 4/π² times face area and coefficients of 0.75 and 0.95 respectively at Mach 0.3. At Mach 1 these rise to 0.92 and 1.17. The tumbling columns assume random attitudes. [Published drop tests](tumbling.md), added later, show that a plate spinning steadily has several times more drag.

These examples give a scale for testing simple sheets. The [base fit](../public/data/drift.json) for site 3 gives β ≈ 4.16. In the shared-time calculation, the outboard group at site 5 reaches the search ceiling of 300 kg/m². For the illustrative case of a thin, randomly tumbling plate with width/length greater than 0.2, write $S$ for its face area and $A$ for its mean projected area. Using the FAA approximation for negligible thickness, $A/S\approx4/\pi^2$. At Mach 0.3 the corresponding mass per unit face area is

$$
\frac{m}{S}=\beta C_D\frac{A}{S}
\approx (300\ \mathrm{kg\,m^{-2}})(0.75)\frac{4}{\pi^2}
\approx 91.2\ \mathrm{kg\,m^{-2}}.
$$

At Mach 1, the tabulated coefficient of 0.92 would give approximately 111.9 kg/m² for the same hypothetical β. These are separate illustrations of the effect of drag coefficient. A given piece has fixed mass per face area and may have a variable β. Retention of a balance weight or a smaller effective drag area could raise β. The condition and geometry of the recovered pieces do not permit a probability estimate for β = 300 kg/m². The [sensitivity tests](fragment-method.md#how-much-does-elevator-construction-matter) show that the best shared time and miss distances depend on this limit.

## Which speed limit applies?

The [EASA Model 60 type certificate, p. 10](https://www.easa.europa.eu/en/downloads/7238/en#page=10) plots maximum operating speed against pressure altitude. This summary uses the [Learjet 60 limitations table](https://tomgorski.com/asr/LR-60/LR60_Limit_A_Z.pdf#page=2) for numerical breakpoints.

| Pressure altitude | Nominal maximum operating speed |
|---|---|
| Through 8,000 ft | 300 knots indicated |
| Above 8,000 to 20,000 ft | 340 knots indicated |
| 20,000 to 23,000 ft | Decreases from 340 to 330 knots indicated |
| 23,000 to about 26,750 ft | 330 knots indicated |
| About 26,750 to 37,000 ft | Mach 0.81 |
| 37,000 to 43,000 ft | Decreases from Mach 0.81 to 0.78 |
| 43,000 to 51,000 ft | Mach 0.78 |

[FlightSafety, pp. 15-12 and 15-24](https://www.scribd.com/document/416080191/Pilot-Training-Manual-FlightSafety-pdf) gives 26,700 ft in its warning summary. That difference leaves the Mach 0.81 comparison near FL350 unchanged. With Mach trim inoperative **and** the autopilot disengaged, the certificate shows a lower Mach limit of 0.77. The system state is unknown. ADS-B groundspeed cannot be compared directly with either limit. The [operating limit](https://www.law.cornell.edu/cfr/text/14/25.1505) does not specify a structural failure speed.

## What could come first?

[FlightSafety, chapter 15](https://www.scribd.com/document/416080191/Pilot-Training-Manual-FlightSafety-pdf) distinguishes elevator motion through cables or the autopilot pitch servo from stabiliser trim. With the autopilot off, normal Mach trim above about Mach 0.70 counters the tendency to pitch down as Mach increases. A reduction in [tail downforce](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/trimmed-aircraft/) could pitch the nose down. Actual tail loading and control positions are unknown.

The [trajectory comparison](hypotheses.md) favours separation during the dive for tumbling fragments. [Sustained gliding](glide.md) can also fit an early release. It cannot date an earlier jam, crack or loss of stiffness. Rising dynamic pressure could increase aerodynamic loads. [FAA flutter guidance, §§6.3.4–5 and 7.1.4](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_25.629-1C.pdf#page=16) treats free play, stiffness and mass balance as interacting variables. Distinguishing overload from flutter or prior damage would require fracture evidence, hinge condition, retained weights and records of the flight controls. The [open investigation](https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx) has yet to establish the initiating event.
