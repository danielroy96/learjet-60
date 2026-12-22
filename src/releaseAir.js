import {clock,fmt,parts,sample,FREEZE} from './data.js'
import {shortNames,options,casesFor} from './drift.js'
import {loadStart} from './operating.js'
import {performanceAt} from './performance.js'
import {$,icon,group,link} from './ui.js'

// Keep one reference weather field for the aircraft. Changing a fall model
// can move the releases on this curve but cannot revise the aircraft record.
export const slopeDurations=[3,5,8,10,15]
export function estimateAir(d,t,seconds=5){
 const start=sample(d.rows,t-seconds/2),end=sample(d.rows,t+seconds/2)
 const latest=d.rows[end.i+Number(!end.exact)]
 const reportedUnknown=d['height-mode']?.direct.some(x=>x.archive===latest.t&&x.nic===0)
 const p=sample(d.rows,t),a=performanceAt(d,t,seconds)
 if(!a||start.geo==null||end.geo==null||p.gs==null||p.track==null)return null
 return {...a,t,seconds,span:end.t-start.t,shortened:end.t-start.t<seconds-1e-6,
  pressureHeld:t>=FREEZE,unknown:p.nic===0,usesUnknown:latest.nic===0||!!reportedUnknown,finalReport:latest.t}
}
// This comparison is limited to the interval spanned by five matched
// direct geometric heights. Apply the fitted trend on the report clock,
// retaining the baseline time, horizontal velocity and atmospheric model.
export function directTrend(d,t){
 const h=d['height-mode']
 if(!h||t<h.direct[0].t||t>h.direct.at(-1).t)return null
 const base=performanceAt(d,t)
 const downward=h.descent.report.fitMps
 const tas=Math.hypot(base.horizontal,-downward-base.up)
 return {tas,q:.5*base.density*tas**2/1000,mach:tas/Math.sqrt(1.4*287.05*base.temp),downward}
}
export function releaseAir(s,d){
 const reference=estimateAir(d,loadStart)
 return casesFor(s,d).map(a=>{
  const base=estimateAir(d,a.release)
  const values=[]
  if(s.airRange==='timing'){
   for(const [lo,hi] of a.windows){
    for(let t=lo;t<=hi;t+=.25)values.push(estimateAir(d,t))
   }
  }else{
   for(const seconds of slopeDurations)values.push(estimateAir(d,a.release,seconds))
  }
  const valid=values.filter(Boolean)
  const span=k=>valid.length?[Math.min(...valid.map(p=>p[k])),Math.max(...valid.map(p=>p[k]))]:null
  const limited=valid.some(p=>p.usesUnknown)
  const shortened=valid.some(p=>p.shortened)
  return {id:a.id,t:a.release,windows:a.windows,miss:a.miss,base,reference,n:valid.length,
   alternative:directTrend(d,a.release),limited,shortened,ratio:base&&reference?base.q/reference.q:null,q:span('q'),mach:span('mach')}
 }).sort((a,b)=>a.t-b.t||a.id-b.id)
}

const note='https://github.com/danielroy96/learjet-60/blob/main/docs/airspeed.md#what-was-the-dynamic-pressure-at-the-modelled-separations'
const display=(q,d=1)=>q==null?'—':fmt(q,d)
const range=(arr,d=1)=>arr?arr.map(n=>fmt(n,d)).join('–'):'—'
export function releaseAirStudy(s){
 return `<details id="release-air">
  <summary>How did dynamic pressure change between releases?</summary>
  <p>Dynamic pressure depends on air density and speed through the air. The jet descended into denser air as it accelerated. For the two elevator groups, compare an early release at the high point with one later in the dive.</p>
  <div class="ra-controls">
   <label>Replay model<select id="ra-model">${options.map(([key,label])=>`<option value="${key}" ${key===s.run?'selected':''}>${label}</option>`).join('')}</select></label>
   <div class="ra-mode"><span>Vary</span>${group([['timing','Release time'],['slope','Speed estimate']],'air-range',s.airRange)}</div>
  </div>
  <div class="ra-shortcuts">
   <button data-air-case="main">Base model</button>
   <button data-air-case="earlyPair">Elevator early</button>
   <button data-air-case="latePair">Elevator later</button>
  </div>
  <div class="ra-grid">
   <div>
    <div id="ra-head" class="ra-row"></div>
    <div id="ra-rows"></div>
    <p class="fine" id="ra-caption"></p>
   </div>
   <div id="ra-detail" aria-live="polite"></div>
  </div>
  <p class="fine" id="ra-limits"></p>
  <p>The calculation uses the aircraft’s motion and the same hourly HRRR analysis for every scenario, even when the fall model changes the winds. It uses geometric height and does not depend on the repeated pressure altitude. Samples are unevenly spaced. Short gusts, timing errors and sensor filtering can change the estimates.</p>
  <p>For a fixed area and aerodynamic coefficient, force scales with dynamic pressure. The estimates cannot establish the airflow over the tail, the forces at the hinges or the instant of failure. The landing fits cannot date earlier damage while a piece was still attached.</p>
  <div class="ra-links">
   <button class="text-link" data-study="loads">Operating limits ${icon('ArrowRight',14)}</button>
   <button class="text-link" data-study="quality">Check the receiver fields ${icon('ArrowRight',14)}</button>
   ${link(note,'Method and values')}
  </div>
 </details>`
}
export function bindReleaseAir(s,d){
 const root=$('#release-air'),zone=s.utc?'UTC':'EST'
 const choice=$('#ra-model'),list=$('#ra-rows'),info=$('#ra-detail')
 let rows=[]
 const stamp=t=>clock(t,s.utc,true)
 const timeRange=a=>a.windows.map(([lo,hi])=>lo===hi?stamp(lo):stamp(lo)+'–'+stamp(hi)).join(' or ')
 function select(id){
  s.piece=id
  const a=rows.find(w=>w.id===id),v=a.base
  for(const b of list.children)b.setAttribute('aria-pressed',+b.dataset.airGroup===id)
  const timing=s.airRange==='timing'
  const fit=timing?(a.n?`${a.n} tested time${a.n===1?'':'s'} within 500 m · ${timeRange(a)} ${zone}`:'No qualifying interval is published for this group and model.'): 'Height change over 3, 5, 8, 10 and 15 seconds, at a fixed release time.'
  const desc=v?.unknown?'Position integrity was unknown at the release time.':v?.usesUnknown?'The height estimate uses a later fix with unknown position integrity.':a.limited?'Some alternatives use a fix with unknown position integrity.':''
  const warning=[desc,v?.pressureHeld?'Pressure altitude was repeating at 8,750 ft.':'',v?.shortened?`The 5 s calculation ends at the last fix and spans only ${fmt(v.span,2)} s.`:a.shortened?'Some time windows end early at the last fix.':''].filter(Boolean).join(' ')
  const value=(name,val)=>`<span>${name}<b>${val}</b></span>`
  info.innerHTML=`<div class="ra-selected">
   <b>${a.id} · ${parts[a.id-1].name}</b>
   <time>${stamp(a.t)} ${zone} · model</time>
   <strong>${display(v?.q)} kPa</strong>
   <span>${display(a.ratio)} × the estimate at the high point</span>
   ${value('Mach',display(v?.mach,3))}
   ${value('True airspeed',v?fmt(v.tas*3600/1852)+' kt':'—')}
   ${value('Air density',v?fmt(v.density,3)+' kg/m³':'—')}
   ${a.n?value('Pressure range',range(a.q)+' kPa')+value('Mach range',range(a.mach,3)):''}
   <p class="fine">${fit}</p>
   ${warning?`<p class="ra-warning">${warning}</p>`:''}
   ${a.alternative?`<p class="fine">Using a single descent speed fitted to the five direct heights instead gives <b>${display(a.alternative.q)} kPa</b> at Mach ${display(a.alternative.mach,3)}. This is an average across 3.832 s.</p><button class="text-link" data-study="heights">Compare the five heights ${icon('ArrowRight',13)}</button>`:''}
   <button class="text-link" data-air-replay="${id}">${icon('Plane',14)} Replay 4 s around group ${id} ${icon('ArrowRight',13)}</button>
  </div>`
 }
 function draw(){
  if(!root.open)return
  rows=releaseAir(s,d)
  const ref=rows[0].reference
  const max=Math.max(60,Math.ceil(Math.max(...rows.map(a=>Math.max(a.base?.q??0,a.q?.[1]??0)))/10)*10)
  const x=q=>100*q/max+'%'
  const isTiming=s.airRange==='timing'
  choice.value=s.run
  for(const b of root.querySelectorAll('[data-air-case]'))b.setAttribute('aria-pressed',b.dataset.airCase===s.run)
  for(const b of root.querySelectorAll('[data-air-range]')){
   const on=b.dataset.airRange===s.airRange
   b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
  }
  $('#ra-head').innerHTML=`<span>Group</span><span>${zone}</span><span class="ra-axis"><span>0</span><span>${max/2}</span><span>${max} kPa</span></span><span>kPa</span>`
  list.innerHTML=rows.map(a=>{
   const label=parts[a.id-1].name+' · '+stamp(a.t)+' '+zone+' · '+display(a.base?.q)+' kPa'+(a.q?' · range '+range(a.q)+' kPa':'')
   const caution=a.base?.usesUnknown||a.limited
   return `<button data-air-group="${a.id}" class="ra-row" title="${label}" aria-label="${label}${caution?' · check position integrity':''}">
    <span>${a.id} · ${a.id===2?'Right fin skin':a.id===7?'Lower right fin':shortNames[a.id-1]}</span>
    <time>${stamp(a.t)}</time>
    <span class="ra-scale">
     <em style="left:${x(ref.q)}"></em>
     ${a.q?`<i style="left:${x(a.q[0])};width:${x(a.q[1]-a.q[0])}"></i>`:''}
     ${a.base?`<b style="left:${x(a.base.q)}"></b>`:''}
    </span>
    <span>${display(a.base?.q)}${caution?'<sup>†</sup>':''}</span>
   </button>`
  }).join('')
  $('#ra-caption').innerHTML=`Select a group. Diamonds use a 5 s height change at each model time. The vertical orange line marks the high point, ${display(ref.q)} kPa. ${isTiming?'Cyan bars span the estimates at all tested release times that put the landing within 500 m of the mapped dot. Some models have no interval.':'Cyan bars span estimates from five different time windows for vertical speed. Release times stay fixed.'} These ranges do not give probabilities.`
  $('#ra-limits').innerHTML=`<b>† Check the height data.</b> A height calculation for this row uses a report with unknown position integrity in one or both archives. Pressure altitude started repeating at ${stamp(FREEZE)} ${zone}. The operating limit comparison stops there. Closely spaced estimates often overlap, so their order provides little evidence for the order of break-up.`
  select(s.piece)
 }
 list.onclick=e=>{
  const b=e.target.closest('[data-air-group]')
  if(b)select(+b.dataset.airGroup)
 }
 choice.onchange=()=>{s.run=choice.value;draw()}
 for(const b of root.querySelectorAll('[data-air-range]'))b.onclick=()=>{s.airRange=b.dataset.airRange;draw()}
 for(const b of root.querySelectorAll('[data-air-case]'))b.onclick=()=>{
  s.run=b.dataset.airCase
  if(![1,5].includes(s.piece)&&s.run!=='main')s.piece=1
  draw()
 }
 root.ontoggle=draw
 draw()
}
