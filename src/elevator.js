import {shallowReactive} from 'vue'
import {renderControls,clearControls} from './controls/render.js'
import EnergyStudy from './controls/analysis/EnergyStudy.vue'
import LiftStudy from './controls/analysis/LiftStudy.vue'
import PitchStudy from './controls/analysis/PitchStudy.vue'
import WindFit from './controls/analysis/WindFit.vue'
import TurningStudy from './controls/analysis/TurningStudy.vue'
import SplitStudy from './controls/analysis/SplitStudy.vue'
import {plateCard,bindPlate} from './plateGlide.js'
import {bindMotionChange,motionStudy} from './motionChange.js'
import {groupStudy} from './groupStudy.js'
import {dragStudy,bindDrag} from './changingDrag.js'
import {impulseStudy,bindImpulse} from './impulse.js'
import {comparisonCard,bindComparison} from './comparePaths.js'
import {forceStudy,bindForceStudy} from './forces.js'
import {loadCard,bindLoadCard} from './airloads.js'
import {fmt,clock} from './data.js'
import {kv,icon,link,$,$$,sourceLink} from './ui.js'
import {durationCard,bindDuration} from './glideDuration.js'
import {glideCard,bindGlide} from './glide.js'
import {limitsCard,bindLimits} from './elevatorLimits.js'
import {performanceAt} from './performance.js'
const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
export function hypothesis(s,d){
 const zone=s.utc?'UTC':'EST',test=d.elevator
 const start=performanceAt(d,64097),fast=performanceAt(d,64119),late=performanceAt(d,64162)
 const point=(t,title,txt,view='flight')=>`<button data-seek="${t}" data-to="${view}"><time>${clock(t,s.utc,true)} ${zone}</time><b>${title}</b><span>${txt}</span></button>`
 const wind=test.wide[0],glide=test.pair.glide15
 const {excursions,pressure}=d.comparison
 const lower=d['elevator-limits'].caps.find(c=>c.maxBeta===100).shared
 const fixedRows=['Highest GNSS fix','End of pressure peak','Early descent','Speed rising','Turn steepening','Later in the turn','Rapid descent']
 return `<article class="sequence">
 <div class="eyebrow">Sequence assessment · Low confidence</div>
 <h2>Timing of the descent and left elevator separation</h2>
 <p>The aircraft departed the intended flight path during an attempted climb in convective weather. The descent rate increased before the pronounced right turn. The baseline trajectory analysis favours subsequent separation of the recovered elevator sections. The evidence does not establish the onset of damage, the extent of any reduction in pitch control, or the initiating event.</p>
 <div class="sequence-steps">
 ${point(63969,'Turbulence reported','The crew reported ice and altitude deviations.','weather')}
 ${point(64094.95,'Local geometric maximum','37,325 ft GNSS. Ground track 99.3°.')}
 ${point(64116,'Descent accelerates','2,925 ft lost in 21.05 s with 0.6° net track change.')}
 ${point(64162,'Dynamic pressure','Estimated value of '+fmt(late.q)+' kPa.')}
 </div>
 <p class="fine">Radio markers use preliminary report times. Their offset from the archive is unknown. Tracking data did not provide pitch, bank, control inputs, or autopilot status. <button class="text-link" data-study="crest">Examine the end of the climb ${icon('ArrowRight',14)}</button></p>
 <button class="text-link" data-action="sequence">${icon('ArrowUpDown',15)} Compare early and later separation in Flight replay ${icon('ArrowRight',14)}</button>
 <p>A loss of control effectiveness and a physical separation need not occur at the same time. Damage to a hinge or linkage could impair control before part of the surface left the aircraft. Even if both sections detached during the descent, their loss could have affected the subsequent recovery.</p>
 <button class="text-link" data-study="turning">Compare 29 possible release times ${icon('ArrowRight',14)}</button>
 <button class="text-link" data-study="windfit">Compare one pair in three wind fields ${icon('ArrowRight',14)}</button>
 <button class="text-link" data-study="split">Test an early release followed by a later fracture ${icon('ArrowRight',14)}</button>
 ${groupStudy(s)}
 </article>
 <article id="elevator-study" class="elevator-study">
 <div class="eyebrow">Left elevator · Figure 4 · Groups 1 and 5</div>
 <h2>Assessment of separation before the descent</h2>
 <p>At the local geometric maximum, the aircraft was about 11.4 km above the site reference. The horizontal distances to the two mapped elevator recovery locations were 7.3 and 12.6 km. The baseline model assigned each fragment the aircraft’s initial velocity and integrated its trajectory under gravity and aerodynamic drag in the modelled wind field.</p>
 <button class="text-link" data-action="sequence">Switch the release time during Flight replay ${icon('ArrowRight',14)}</button>
 ${comparisonCard()}
 <p>With gravity and drag alone, separation during the descent yielded smaller horizontal residuals at both recovery locations. With sustained directional lift, separation at the geometric maximum also produced small residuals. The calculations used the same atmospheric analysis and allowed the drag parameter to vary between groups.</p>
 <p class="fine">The later time was selected to minimise the larger residual. The outboard fit reached the limit of 300 kg/m². Reducing that limit to 100 kg/m² moved the best shared release ${fmt(lower[0].t-test.pair.latePair[0].release,2)} s later and increased the misses to ${fmt(lower[0].miss)} and ${fmt(lower[1].miss)} m. The glide model added fitted variables for direction and lift-to-drag ratio. The separation time remains undetermined.</p>
 <button class="text-link" data-study="weights">Vary the drag limit and search resolution ${icon('ArrowRight',14)}</button>
 <p>During the right turn the descent briefly became less steep. The aircraft continued to lose altitude. This change preceded the fitted later separation time. The flight path alone cannot establish control effectiveness.</p>
 <button class="text-link" data-study="profile">Compare the rate and height records ${icon('ArrowRight',14)}</button>
 <p>In a separate model with no prescribed compass heading, both groups could reach their recovery areas from the high point if they glided for several minutes. With lift limited to 60 s, only three of 29 tested release times qualified in the hourly analysis, all during the descent. The result changed with wind and the minimum horizontal airspeed allowed during a glide.</p>
 <p>In a separate test, each group kept the same properties across three wind fields. With lift limited to 60 s, the largest miss decreased from 9.20 km at the geometric high to 0.87 km at the nominal time of the bank report. Sustained lift substantially reduced the difference. The preferred time depended on assumptions about fragment motion and the position of the recovery markers.</p>
 <details class="limits-check" id="turning-test">
  <summary>Could the two pieces turn in flight without a preset heading?</summary>
  <div id="turning-model"></div>
 </details>
 <details class="limits-check" id="wind-fit">
  <summary>Could the same two elevator groups reach both sites in three wind fields?</summary>
  <div id="wind-fit-model"></div>
 </details>
 <details class="limits-check" id="split-test">
  <summary>Could one section have detached early and split later?</summary>
  <div id="split-model"></div>
 </details>
 ${motionStudy()}
 <div class="section-title"><h3>Minimum horizontal residual by release time</h3><div data-control="miss"></div></div>
 <div id="release-scan">
 ${test.fixed.map((p,i)=>`<div class="miss-row"><button data-seek="${p.t}" title="Replay ${fixedRows[i]}"><time>${clock(p.t,s.utc,true)}</time><span>${fixedRows[i]}</span></button>
 <div>${p.base.map((n,j)=>'<div class="miss-bar"><i></i><span></span></div>').join('')}</div></div>`).join('')}
 </div>
 <div class="graph-legend"><span class="swatch path">Mid-section</span><span class="swatch speed">Outboard</span><span>Horizontal residual · m</span></div>
 <p class="fine" id="miss-caption"></p>
 ${limitsCard(d)}
 ${impulseStudy(d['separation-speed'])}
 ${dragStudy(s,d)}
 <h3>Sensitivity to directional lift</h3>
 <p>With separation at the geometric maximum, a southeast glide beginning 15 s after release reduced the horizontal residuals to ${fmt(glide[0].miss)} and ${fmt(glide[1].miss)} m. This case required approximately ${fmt((glide[0].touch-glide[0].release-15)/60)} and ${fmt((glide[1].touch-glide[1].release-15)/60)} minutes of directed lift, respectively. The available evidence does not establish whether either fragment could have maintained this motion.</p>
 ${glideCard()}
 <p>Allowing different glide directions and a return to tumbling changes the comparison. At the high point, one fit puts both groups within 500 m with up to 165 s of directed lift. A later release fits in the same winds with gravity and drag alone.</p>
 ${durationCard()}
 ${plateCard()}
 <p>A separate sensitivity study applied a constant wind bias throughout the fall. At the geometric maximum, the lowest tested offsets to bring each group within 500 m were ${wind.targets[0].first.speed} and ${wind.targets[1].first.speed} m/s toward 130° true. They lasted for about ${fmt(wind.targets[0].first.duration/60)} and ${fmt(wind.targets[1].first.duration/60)} minutes. The best common bias yielded residuals of ${wind.joint.miss[0]} and ${wind.joint.miss[1]} m. The offsets were hypothetical.</p>
 <button class="text-link" data-study="wind">Check the wind against Palm Beach radar ${icon('ArrowRight',14)}</button>
 <p>Local storm motion or a different breakup sequence could change these distances. An early hinge failure, crack, control jam or trim problem could affect pitch before any fragment fell free. The wreckage locations cannot date the first damage.</p>
 <details><summary>Test limits and reproducibility</summary><p>The baseline varies β = mass / (drag coefficient × area) over 77 values from 1 to 300 kg/m². The 17 cases also change the wind field or add a small perpendicular force. The wider check tests 39 values of β, 36 directions and 25 magnitudes, from 1 to 25 m/s or 0.05 to 1.25 times drag before projection. Each test changes one assumption. Trajectories leaving the weather domain are excluded. The 500 m criterion is an illustrative tolerance. It provides no statistical probability for either sequence.</p>
 <p>${link(repo+'fragment-method.md','Simulation method')} · ${link('./data/elevator.json','Numerical results')} · ${link(repo+'hypotheses.md','Evidence review')}</p></details>
 <button class="text-link" data-sim="1">Explore all eight recovery groups ${icon('ArrowRight',14)}</button>
 </article>
 ${forceStudy(s,d)}
 <div class="study equal" id="loads">
 ${loadCard(s,d)}
 <article>
 <h2>Potential initiating factors</h2>
 <p><b>Meteorological conditions.</b> The crew reported ice, moderate turbulence, and precipitation. The range of recorded vertical rates increased. A gust or reduction in aerodynamic margin could have contributed to the upset. The aircraft’s angle of attack, weight, and margin above stall were unknown.</p>
 <button class="text-link" data-study="guidance">Compare crew calls with radar timing and modelled turbulence ${icon('ArrowRight',14)}</button>
 <div class="rate-table">${excursions.map(({start,end,rate})=>kv(clock(start,true)+'–'+clock(end,true),'−'+fmt(-rate.lo)+' to +'+fmt(rate.hi)+' ft/min')).join('')}</div>
 <p class="fine">Flightradar24 granular rate fields · UTC. The corresponding ${pressure.n} pressure-altitude entries span only ${fmt(pressure.hi-pressure.lo)} ft. The recorded heights do not reproduce the crew’s reported 600–700 ft excursions.</p>
 <p><b>Reported icing.</b> If the reported temperatures of −47 to −46 °C represented the ambient air, conventional supercooled liquid-droplet icing would be unlikely. Ice crystals may affect heated probes. The available data did not establish a probe malfunction. <button class="text-link" data-study="clouds">See cloud evidence</button></p>
 <p>The historical Learjet 60 flight manual describes changes in trim and elevator forces with stabilizer ice. Pitch control could change while the elevator was still attached. The evidence did not establish ice accumulation on the horizontal stabilizer.</p>
 <button data-study="capability" class="text-link">Compare the two climbs and the flight manual ${icon('ArrowRight',14)}</button>
 <p><b>Pitch control.</b> The elevators and trimmable stabilizer have different roles. Losing part of one elevator can change pitch authority. Its effect depends on tail load, trim and the remaining linkage. A steepening path alone cannot distinguish a gust, stall, control input or mechanical fault.</p>
 <p>In the ${link('https://www.youtube.com/watch?v=_7aLwIMptyc&t=531s','November 3 briefing, 08:51')}, NTSB Member Thomas Chapman questioned whether an attached elevator would have been effective at the speed involved. He left open whether the separation contributed to loss of control or resulted from the forces on the aircraft. The available evidence does not establish whether recovery was possible.</p>
 <p>In a Learjet 36 accident, loss of control preceded right elevator separation. During recovery, an equipment operator in the cabin heard a loud bang and felt a pronounced shudder. The vibration then subsided. The pilots recalled wind noise and shuddering but no distinct bang. The missing elevator was identified after landing.</p>
 <p>That account does not date the fracture. Any recovered cockpit audio from N722BD would require comparison with the flight path and physical evidence. The public ATC recording is a separate source.</p>
 <p class="fine">${link('https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=2','NTSB findings, LAX07TA051')} · ${link('https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/64960/pdf#page=4','Cabin account, pp. 3–4')} · ${link(repo+'elevator-response.md','Pitch response and limits of the comparison')}</p>
 <p>An independent review of the FAA service records identified 794 Learjet 60 entries. Of 105 reports selected for review, none documented in-flight elevator separation. Separate reports described pitch servo and stabilizer trim problems on other aircraft. Reporting coverage and fleet exposure are unknown. These counts cannot establish a failure rate or identify a fault on N722BD.</p>
 <p class="fine">${link(repo+'elevator-records.md','Control system, FAA records and evidence needed')} · ${link('./data/elevator-records.json','Search results')}</p>
 <p><b>Aerodynamic loading.</b> In the baseline model, dynamic pressure increased from ${fmt(start.q,1)} to ${fmt(late.q,1)} kPa between 17:48:17 and 17:49:22 UTC. At a constant aerodynamic coefficient, this would produce ${fmt(late.q/start.q,1)} times the force on a surface of fixed area. Its true deflection and local airflow are unknown.</p>
 <p>The estimated Mach number of ${fmt(fast.mach,2)} near the reported overspeed supports the crew’s account. Local winds and the unresolved clock discrepancy limit the comparison. An overspeed would not by itself prove overstress.</p>
 <p>${link(repo+'hypotheses.md','Detailed evidence and alternatives')} · ${sourceLink('physics','Physics sources')}</p>
 </article>
 </div>`
}

export function clearElevator(){
 clearControls($('#lift-model'))
 clearControls($('#pitch-model'))
 clearControls($('#energy-model'))
 clearControls($('#wind-fit-model'))
 clearControls($('#split-model'))
 clearControls($('#turning-model'))
}

export function activateStudy(s,d,ui){
 // Only the scalar settings are reactive. The read-only trajectories stay outside Vue.
 const settings=shallowReactive(s)
 renderControls($('#lift-model'),LiftStudy,{data:d,utc:s.utc,settings})
 renderControls($('#pitch-model'),PitchStudy,{data:d,utc:s.utc,settings})
 renderControls($('#energy-model'),EnergyStudy,{data:d,utc:s.utc,settings})
 renderControls($('#turning-model'),TurningStudy,{file:d['turning-glide'],bounds:d.bounds.area,utc:s.utc,settings})
 renderControls($('#wind-fit-model'),WindFit,{file:d['wind-envelope'],markers:d['recovery-check'].groups,bounds:d.bounds.area,utc:s.utc,settings})
 renderControls($('#split-model'),SplitStudy,{file:d['elevator-split'],bounds:d.bounds.area,utc:s.utc,settings})
 bindImpulse(s,d,ui)
 bindDrag(s,d,ui)
 bindComparison(s,d,ui)
 bindMotionChange(s,d,ui)
 bindLimits(s,d,ui)
 bindGlide(s,d,ui)
 bindDuration(s,d,ui)
 bindPlate(s,d,ui)
 function misses(key){
  $$('.miss-row').forEach((row,i)=>{
   const vals=d.elevator.fixed[i][key]
   row.querySelectorAll('.miss-bar').forEach((bar,j)=>{
    bar.querySelector('i').style.width=Math.max(.4,100*vals[j]/11000)+'%'
    bar.querySelector('span').textContent=fmt(vals[j])+' m'
   })
  })
  $('#miss-caption').textContent=(key==='base'?'Base winds use hourly NOAA analyses.':'Each number is the lowest miss across 17 cases. The two sites can select different weather or side forces.')+' Times in '+(s.utc?'UTC':'EST')+'. Shorter bars indicate closer landings.'
 }
 ui.choice('miss','Wind cases for minimum residuals',[['base','Base winds'],['suite','17 cases']],'base',misses)
 misses('base')
 bindLoadCard(s,d,ui)
 bindForceStudy(s,d,ui)
}
