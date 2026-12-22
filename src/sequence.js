import {clock,fmt,END,NIC,FREEZE} from './data.js'
import {positionAt,liftPhase} from './drift.js'
import {loadStart,loadEnd} from './operating.js'
import {performanceAt} from './performance.js'
import {$,$$,icon} from './ui.js'

// All three comparisons use the same recorded path and two recovery groups.
// The other six groups retain the independent fits in the hourly analysis.
export const alternatives=[
 ['latePair','Later','During the dive','Gravity and drag alone bring both groups close. The time was chosen using the mapped sites.'],
 ['earlyPair','Early','At the high point','Under the same drag model, both pieces land kilometres short of their markers.'],
 ['glide165','Early glide','At the high point with lift','Fitted glides bring both groups closer. This assumes directed lift after 15 s, with unknown real stability.']
]
export const validAlternative=run=>alternatives.some(([id])=>id===run)
export const later=64149.5
export const chapters=[
 [loadStart,'High','ADS-B','The climb reaches 37,325 ft GNSS. Pressure altitude remains below FL370. Neither height channel measures elevator position.'],
 [64109,'Mayday','ATC','The crew report 8,000 then 10,000 ft/min down. A radio call may follow the event it describes.'],
 [64116,'Height loss','ADS-B','The jet has lost 2,925 ft in 21.05 s. Its ground track has changed by just 0.6° since the high. The sharp right turn develops later.'],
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
export function orderSwitcher(s){
 return `<div class="order-switch" role="group" aria-label="Modelled release of elevator groups 1 and 5">
  ${alternatives.map(([id,short,full])=>`<button data-alternative="${id}" aria-pressed="${id===s.run}" title="${full}">${short}</button>`).join('')}
  </div>`
}
export function orderPanel(s,data){
 const pair=data.elevator.pair[s.run]
 const [, ,title,desc]=alternatives.find(([id])=>s.run===id)
 const time=pair[0].release,zone=s.utc?'UTC':'EST'
 const q=performanceAt(data,time).q
 return `<section id="order-panel">
   <div class="section-title">${icon('ArrowUpDown',16)}<h2>Elevator timing</h2>
   <span>Model · 1 &amp; 5</span></div>
   ${orderSwitcher(s)}
   <div class="order-summary">
    <b>${title}</b>
    <button class="order-release" data-moment="${time}" title="Jump to the selected model release">
     <span>${clock(time,s.utc,true)} ${zone}</span><span>${fmt(q,1)} kPa</span>${icon('LocateFixed',14)}
    </button>
    <div id="order-state"></div>
    <div class="order-table">
     <span>Group</span><span>Above site</span><span>Miss</span>
     ${pair.map(a=>`<button data-release-pair="${a.id}" aria-label="Select model release of group ${a.id}">${a.id} · ${a.id===1?'Middle':'Outer'}</button><span id="order-height-${a.id}"></span><span>${fmt(a.miss)} m</span>`).join('')}
    </div>
    <p>${desc}</p>
   </div>
   <div class="order-head"><b id="order-now"></b><span id="order-load"></span></div>
   <div class="order-steps">
    ${chapters.map(([time,label],i)=>`<button data-moment="${time}" data-chapter="${i}" title="${clock(time,s.utc,true)} ${zone}">${label}</button>`).join('')}
   </div>
   <p id="order-note"></p>
   <div class="order-actions">
    <button class="text-link" data-action="sequencePlay">${icon('Play',13)}Play from climb</button>
    <button class="text-link" data-watch-jet="1">${icon('Focus',13)}Watch tail</button>
   </div>
   <p class="order-conclusion"><b>Working view · low confidence</b>We lean toward descent first. A prior control fault or damage while attached remains possible. Each replay keeps the recorded jet path fixed.</p>
   <p class="fine">Modelled dynamic pressure uses the 5 s GNSS slope and local winds. A landing miss is the horizontal distance from a mapped marker. Radio and track clocks may differ.</p>
   <div class="order-actions">
    <button class="text-link" data-study="elevator">Evidence ${icon('ArrowRight',13)}</button>
    <button class="text-link" data-study="duration">Glide test ${icon('ArrowRight',13)}</button>
    <button class="text-link" data-study="loads">Air loads ${icon('ArrowRight',13)}</button>
   </div>
   <button class="text-link order-return" data-study="motion">Check motion at release ${icon('ArrowRight',13)}</button>
   <button class="text-link order-return" data-action="baseLog">${icon('RotateCcw',13)}Return to separate fits for all eight</button>
  </section>`
}
export function orderTelemetry(s,d){
 const t=s.t,pair=d.elevator.pair[s.run]
 const {dt,index,separated,parts}=timingState(t,pair)
 const heading=dt===0?'Both groups released now':separated?'Released '+fmt(dt,1)+' s ago':'Attached · '+fmt(-dt,1)+' s to release'
 const phase=parts[1].phase
 $('#order-state').textContent=heading+(phase?' · '+phase:'')
 for(const p of parts)$('#order-height-'+p.id).textContent=p.position?fmt(p.position[3])+' m':'On tail'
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
