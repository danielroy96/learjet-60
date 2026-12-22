import {clock,fmt,events} from './data.js'
import {$,$$,icon,link} from './ui.js'

const method='https://github.com/danielroy96/learjet-60/blob/main/docs/turbulence-guidance.md'
export const calls=[
 ['ice','Ice reported'],['turbulence','Turbulence'],['excursions','Excursions'],['climb','Climb request'],['crest','High point']
]
const radarNames=[['KAMX','Miami'],['KMLB','Melbourne']]
const sign=n=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n))
const velocity=n=>n==null?'—':(n<0?'−':n>0?'+':'')+fmt(Math.abs(n),1)
const offset=dt=>fmt(Math.abs(dt))+' s '+(dt<0?'before':'after')

export function guidanceSample(id,file){
 const index=file.events.findIndex(e=>e.id===id)
 const event=file.events[index]
 const rays=radarNames.flatMap(([k,name])=>event.radar[k].map(r=>({...r,name,radar:k})))
 const closest=rays.reduce((a,b)=>Math.abs(a.dtSeconds)<Math.abs(b.dtSeconds)?a:b)
 const valid=rays.filter(r=>r.velocityMs!=null&&r.widthMs!=null)
 const runs=file.runs.map(run=>({...run,entry:run.events[index]}))
 const floor=runs.every(r=>r.entry.nearest.tkeJkg.every(n=>n===r.floorJkg))
 return {event,rays,closest,valid,runs,floor}
}

export function guidanceCard(){
 return `<details id="guidance-test">
  <summary>Could the radar or models detect a gust?</summary>
  <p>The crew reported moderate turbulence twice. In both places, two NOAA models stored the lowest available turbulence energy in the nearest grid column. A local encounter can go unresolved. Compare the times and heights each instrument covered.</p>
  <div class="optical-shortcuts" role="group" aria-label="Compare crew reports with weather observations">
   ${calls.map(([id,title])=>`<button data-guidance="${id}">${title}</button>`).join('')}
  </div>
  <div id="guidance-now" aria-live="polite"></div>
  <div class="guidance-grid">
   <section>
    <h3>When did radar sample that position?</h3>
    <div id="guidance-radar"></div>
    <p class="fine">Radial velocity measures motion along the beam. Positive means away from the radar. Spectrum width measures how widely those velocities vary inside one sample. Shear, turbulence and measurement quality all affect it. Neither gives vertical gust speed.</p>
    <p class="fine">A hollow marker indicates range folding. The radar could not determine the range of those Doppler returns. Each bar profile samples spectrum width over 2 km along a beam. The white outline marks the closest gate. Gaps indicate unavailable data.</p>
   </section>
   <section>
    <h3>What could the models resolve?</h3>
    <div id="guidance-grid"></div>
    <p class="fine">The table counts grid columns where either level around the jet’s pressure altitude exceeded the lowest code for turbulent kinetic energy (TKE). The first two columns give the model start and valid times. These hourly fields can miss brief changes between them.</p>
    <p class="fine">TKE measures the energy of modelled fluctuations. It cannot give an aircraft load or a direct reading of eddy dissipation rate. Both models start near 0.00005 J/kg. HRRR stores steps of 0.25 J/kg and RAP 0.125 J/kg. Their grid spacing is about 3 and 13 km respectively.</p>
    <p class="fine">* The two RAP fields valid at 18 UTC from the 17 UTC forecast and 18 UTC initial run have identical values across the four levels sampled. Model time gives no assurance that the crew had a forecast.</p>
   </section>
  </div>
  <p class="fine">Calls use NTSB times. The actual encounter could have been earlier or elsewhere. The US icing products end at 30,000 ft. We could not recover the operational aviation turbulence grids for that hour.</p>
  <div class="nearby-sources">
   ${link(method,'Weather sources and checks')} ${link('./data/turbulence-guidance.json','Radar and model samples')}
   <button class="text-link" data-study="nearby">Compare aircraft reports ${icon('ArrowRight',14)}</button>
   <button class="text-link" data-study="radar">Check beam heights ${icon('ArrowRight',14)}</button>
  </div>
 </details>`
}

function radarLine(event){
 return `<div class="gust-axis"><span>−5 min</span><b>Flight time</b><span>+5 min</span></div>
 ${radarNames.map(([code,name])=>`<div class="gust-row">
  <span>${name}</span><div>${event.radar[code].map(r=>`<i class="${r.widthStatus}" title="${name} · ${offset(r.dtSeconds)}" style="left:${50+r.dtSeconds/6}%"></i>`).join('')}</div>
 </div>`).join('')}`
}
function radarDetail(r,utc){
 const folded=r.widthStatus==='folded'
 const {widthTransectMs:values}=r
 const profile=values.some(v=>v!=null)?`<div class="gust-gates" role="img" aria-label="Spectrum width in metres per second, near to far. ${values.map(v=>v==null?'unavailable':v).join(', ')}">
  ${values.map((v,i)=>`<div title="${sign((i-4)*250)} m · ${v==null?'Unavailable':fmt(v,1)+' m/s'}" class="${i===4?'centre':''}"><i style="height:${v==null?0:v*5}px"></i><span>${v==null?'–':fmt(v,1)}</span></div>`).join('')}
 </div>`:''
 return `<div class="gust-ray"><div><b>${r.name} · ${offset(r.dtSeconds)}</b><time>${clock(r.rayUtc,utc,true)}</time></div>
  <div>${folded?'Range folded':'Radial '+velocity(r.velocityMs)+' m/s · Width '+fmt(r.widthMs,1)+' m/s'}</div>
  ${profile}
  <small>Beam ${fmt(r.lowFt)}–${fmt(r.highFt)} ft MSL${r.angularOffsetDeg>.475?' · Outside half-power radius':''}</small>
 </div>`
}
const levelCount=a=>`<td class="${a.aboveFloor?'elevated':''}">${a.aboveFloor} / ${a.count}</td>`
function modelRows(runs,utc){
 const headings=['Run','Valid','15 km','30 km']
 return `<table class="gust-table">
  <caption>Columns above lowest energy code</caption>
  <thead><tr>${headings.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead>
  ${['HRRR','RAP'].map(model=>`<tbody><tr><th colspan="4" scope="rowgroup">${model} · ${utc?'UTC':'EST'}</th></tr>${runs.filter(r=>r.model===model).map(r=>`
    <tr><th scope="row">${link(r.indexUrl,clock(r.cycleUtc,utc).slice(0,5))}</th>
    <td>${clock(r.validUtc,utc).slice(0,5)}${r.sameFieldsAs?'*':''}</td>
    ${levelCount(r.entry.near15)}${levelCount(r.entry.near30)}
    </tr>`).join('')}</tbody>`).join('')}
 </table>`
}
export function bindGuidance(s,d){
 const file=d['turbulence-guidance'],u=s.utc,zone=u?'UTC':'EST'
 const buttons=$$('[data-guidance]')
 function draw(){
  const {event,rays,closest,runs,floor}=guidanceSample(s.guidance,file)
  const [,,title,description]=events.find(([t])=>t===event.t)
  for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.guidance===event.id)
  $('#guidance-now').innerHTML=`<div class="peer-summary"><b>${clock(event.t,u,true)} ${zone} · ${title}</b>
    <span>${fmt(event.pressureFt)} ft pressure · ≈${fmt(event.mslFt)} ft MSL</span>
    <button class="text-link" data-mosaic-jump="${event.t}">Open Weather ${icon('ArrowRight',14)}</button></div>
   <p>${description} ${event.id==='crest'?'The closest Miami sample was 74 s later. The two beams span about 6,800 ft each. Neither sampled the start of the descent at that moment.':'The nearest ray in time came from '+closest.name+' '+offset(closest.dtSeconds)+'.'}</p>`
  $('#guidance-radar').innerHTML=radarLine(event)+rays.map(r=>radarDetail(r,u)).join('')
  $('#guidance-grid').innerHTML=`<p class="gust-reading">${floor?'The nearest column was at the lowest stored energy in all eight fields.':'At least one nearby level exceeded the lowest code.'} ${event.id==='crest'?'This held across all 81 HRRR and 4 RAP columns within 15 km.':''}</p>`+modelRows(runs,u)
 }
 for(const b of buttons)b.onclick=()=>{s.guidance=b.dataset.guidance;draw()}
 draw()
}
