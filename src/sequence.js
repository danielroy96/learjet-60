import {clock,fmt,END,NIC,FREEZE} from './data.js'
import {positionAt,liftPhase} from './drift.js'
import {loadStart,loadEnd} from './operating.js'
import {performanceAt} from './performance.js'
import {$,$$} from './ui.js'

// All four comparisons use the same recorded path and two recovery groups.
// The other six groups retain the independent fits in the hourly analysis.
export const alternatives=[
 ['latePair','Later','During the dive','The release time minimises the larger residual for the two groups under gravity and drag.'],
 ['earlyPair','Early','At the high point','With the same drag model, the two horizontal residuals exceed 5 and 10 km, respectively.'],
 ['glide165','Early glide','At the high point with lift','The model assumes directed lift after 15 s. Fragment stability could not be established.'],
 ['turnGlide','Turning','At the high point with turning glides','The model gives both groups a 1.75° lift tilt from 15 s after release to ground contact. Their directions follow the airflow.']
]
export const validAlternative=run=>alternatives.some(([id])=>id===run)
export const later=64149.5
export const chapters=[
 [loadStart,'High','ADS-B','The climb reaches 37,325 ft GNSS. Pressure altitude remains below FL370. Neither height channel measures elevator position.'],
 [64109,'Mayday','ATC','The crew report 8,000 then 10,000 ft/min down. A radio call may follow the event it describes.'],
 [64116,'Height loss','ADS-B','The aircraft descended 2,925 ft in 21.05 s with a net track change of 0.6°. The pronounced right turn developed later.'],
 [64119,'Overspeed','ATC','The crew report overspeed and a 20,000 ft/min descent. Overspeed alone cannot establish structural failure.'],
 [64143,'Bank','ATC','The crew report 60° of bank. The archive measures the turn but has no recorded bank angle.'],
 [later,'Later fit','Model','At this selected time, modelled dynamic pressure is about 3.2 times the value at the high. Surface force also depends on airflow and deflection.'],
 [FREEZE,'Baro hold','ADS-B','Pressure altitude stops changing at 8,750 ft. GNSS height continues to fall. The pressure comparison stops before this point.'],
 [END,'Last fix','ADS-B','GNSS height reaches 325 ft with reduced position integrity. The NTSB places that height 9.25 s later. Neither time fixes impact.']
]
export function timingState(t,pair){
 const dt=t-pair[0].release
 const index=chapters.findLastIndex(([time])=>time<=t)
 return {dt,index,separated:dt>=0,parts:pair.map(p=>({
   id:p.id,position:positionAt(p,t),phase:liftPhase(p,t)
 }))}
}
// The averaging windows are open on the left and closed on the right.
export function activeInterval(profile,t){
 return profile.centers.findIndex(c=>t>c-2&&t<=c+2)
}
export function orderTelemetry(s,d){
 const t=s.t,pair=d.elevator.pair[s.run]
 const {dt,index,separated,parts}=timingState(t,pair)
 const heading=dt===0?'Both groups released now':separated?'Released '+fmt(dt,1)+' s ago':'Attached · '+fmt(-dt,1)+' s to release'
 const phase=parts[1].phase
 $('#order-state').textContent=heading+(phase?' · '+phase:'')
 for(const p of parts)$('#order-height-'+p.id).textContent=p.position?fmt(p.position[3])+' m':'On tail'
 const intervals=$('.order-angles')
 const active=activeInterval(d['descent-profile'],t)
 if(intervals.dataset.active!==String(active)){
  intervals.dataset.active=active
  for(const b of intervals.querySelectorAll('[data-interval]')){
   if(+b.dataset.interval===active)b.setAttribute('aria-current','time')
   else b.removeAttribute('aria-current')
  }
 }
 const node=$('#order-note')
 if(node.dataset.chapter!==String(index)){
  node.dataset.chapter=index
  const chapter=chapters[index]
  $('#order-now').textContent=chapter?chapter[2]+' · '+clock(chapter[0],s.utc,true):'Before high point'
  node.textContent=chapter?chapter[3]:'The crew had reported ice and moderate turbulence. No recovered piece has a recorded separation time.'
  $$('[data-chapter]').forEach((b,i)=>{
   if(i===index)b.setAttribute('aria-current','step')
   else b.removeAttribute('aria-current')
  })
 }
 $('#order-load').textContent=t>=loadStart&&t<=loadEnd?'Now ≈ '+fmt(performanceAt(d,t).q,1)+' kPa':t>=NIC?'NIC 0':''
}
