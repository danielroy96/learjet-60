import {clock,fmt,FREEZE,END} from './data.js'
import {casesFor} from './drift.js'
import {$,icon,link} from './ui.js'

const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/height-mode.md'
const glossary='https://www.flyrealtraffic.com/analysis/glossary.php'
const milliseconds=(t,utc)=>new Date(Math.round(t*1000)-(utc?0:18000000)).toISOString().slice(11,23)
const x=t=>47+(t-FREEZE)/(END-FREEZE)*473
const y=ft=>15+163*(1-ft/10000)
const at=(entries,t)=>entries.find(v=>v.archive===t)
export function lateReports(d){
 const h=d['height-mode']
 return d.rows.filter(p=>p.t>=FREEZE&&p.t<=END).map(p=>{
  const direct=at(h.direct,p.t),pressure=at(h.pressure.matches,p.t)
  const rt=direct||pressure
  return {p,fr:at(h.fr24,p.t),rt,kind:direct?'GNSS':pressure?'Pressure':null,
   ft:direct?p.geo+direct.heightDeltaFt:pressure?h.pressure.ft:null}
 })
}
export function nearestLate(rows,t){
 return rows.reduce((best,r,i)=>Math.abs(r.p.t-t)<Math.abs(rows[best].p.t-t)?i:best,0)
}

function heightPlot(rows){
 const points=rows.map(({p})=>x(p.t)+','+y(p.geo)).join(' ')
 const observed=rows.filter(v=>v.rt)
 const held=observed.findLast(v=>v.kind==='Pressure')
 const h=y(held.ft)
 return `<svg viewBox="0 0 540 208" role="img" aria-label="Geometric height falls as the archive pressure altitude repeats. Four pressure reports give way to five direct geometric heights.">
  ${[0,2500,5000,7500,10000].map(z=>`<path d="M47 ${y(z)}H520" stroke="#2c4051" stroke-dasharray="3 4"/><text x="39" y="${y(z)+4}" text-anchor="end">${z?z/1000+'k':'0'}</text>`).join('')}
  ${[64164,64166,64168,64170,64172].map(t=>`<text x="${x(t)}" y="198" text-anchor="middle">49:${t-64140}</text>`).join('')}
  <path d="M47 ${h}H${x(held.p.t)}" fill="none" stroke="#ba91f0" stroke-width="2"/>
  <path d="M${x(held.p.t)} ${h}H520" stroke="#ba91f0" stroke-width="2" stroke-dasharray="5 4"/>
  <polyline points="${points}" stroke="#ffb657" stroke-width="2.5" fill="none"/>
  ${rows.map(({p})=>`<circle cx="${x(p.t)}" cy="${y(p.geo)}" r="2.8" fill="#ffb657"/>`).join('')}
  ${observed.map(({kind,p,ft})=>kind==='GNSS'?
   `<circle cx="${x(p.t)}" cy="${y(ft)}" r="5.4" fill="#0c242c" stroke="#68e2e2" stroke-width="2.7"/>`:
   `<rect x="${x(p.t)-4}" y="${y(ft)-4}" width="8" height="8" fill="#cba3ff" stroke="#171828"/>`).join('')}
  <g id="height-cursor"><path d="M0 6V179" stroke="white" stroke-width="1.2"/><circle r="3.4" fill="white"/></g>
 </svg>`
}

export function heightMessages(s,d){
 const h=d['height-mode'],rows=lateReports(d)
 const zone=s.utc?'UTC':'EST'
 const g=d['receiver-gap'],df18=g.df18??g.messages.counts[18].late
 const times=h.fields.firstLimit
 const t=n=>milliseconds(n,s.utc)
 const stamp=n=>clock(n,s.utc,true)
 const first=rows.find(a=>a.kind==='GNSS'),last=rows.findLast(a=>a.kind==='GNSS')
 const loss=h.descent.lossFt,elapsed=h.descent.report.elapsed
 return `<details class="timing-test" id="height-messages">
  <summary>Why did the altitude stick at 8,750 ft?</summary>
  <p>Four RealTraffic position messages repeated the same pressure altitude. The next five carried GNSS height directly. At matching positions the replay shows exactly the same five heights, falling from <b>${fmt(first.ft)} to ${fmt(last.ft)} ft</b>. The aircraft continued to descend.</p>
  <div class="hm-grid">
   <div>
    <div class="hm-title">Height · ft <span>Replay clock · ${s.utc?'17':'12'}h ${zone}</span></div>
    <div id="hm-chart">${heightPlot(rows)}</div>
    <div class="hm-key"><span>Geometric</span><span>Pressure</span><span>Direct GNSS match</span></div>
    <label class="slider">Aircraft report <output id="hm-current"></output>
     <span data-control="hm-index"></span></label>
    <div class="hm-direct">${rows.filter(a=>a.kind==='GNSS').map(a=>`<button data-direct-fix="${a.p.t}" title="Select the direct height at ${stamp(a.p.t)} ${zone}">${fmt(a.ft)}<span> ft</span></button>`).join('')}</div>
    <p class="fine">Drag to a fix or select one of the five heights. Purple squares match pressure messages. The dashed line is the 8,750 ft value that the replay archive retained. All matches use the aircraft’s position and the archive time on the chart.</p>
   </div>
   <div id="hm-read" aria-live="polite"></div>
  </div>
  <div id="hm-releases"></div>
  <p>RealTraffic’s five direct heights fell ${fmt(loss)} ft in ${elapsed} s, about <b>${fmt(Math.round(loss/elapsed*.6)*100)} ft/min</b> on its clock. The same drop took ${h.descent.archive.elapsed.toFixed(2)} s on the replay clock. The receivers may share broadcasts. Their agreement does not validate the aircraft’s navigation accuracy or establish when a piece detached.</p>
  <h3>Why three altitude displays differ</h3>
  <p>The last height derived from pressure altitude and a transmitted offset was 8,750 − 925 = <b>7,825 ft</b>. RealTraffic’s KMZ descriptions keep that value. The viewer reports subsequent direct heights in a separate field. Flightradar24’s granular file leaves altitude blank on its last 14 position rows.</p>
  <p>All five direct reports have a navigation integrity category of zero, so the position has no assured containment radius. A change in the ADS-B message format can produce this code even if the GPS solution has changed little. The decoded data support a change of format. We could not verify the precise type code or why valid pressure altitude may have become unavailable to the transmitter.</p>
  <details class="hm-rates">
   <summary>Which vertical rate reached the reporting limit first?</summary>
   <p>The upper code covers magnitudes above 32,608 ft/min. Many decoders display 32,640. The times below are the first occurrences of −32,640 ft/min on each original clock. Repeated readings cannot tell us how much faster the jet was descending.</p>
   ${[['Flightradar24 · granular',times.fr24],['RealTraffic · geometric',times.report],['adsb.lol · geometric',times.archiveGeometric],['adsb.lol · barometric',times.archiveBaro]].map(([name,time])=>
     `<div class="hm-rate"><span>${name}</span><time>${t(time)} ${zone}</time></div>`).join('')}
   <p class="fine">RealTraffic’s last ${h.fields.geometricRate.atLimit} geometric rate messages show this value. Differences in reception and message type prevent these timestamps being used as an exact crossing time.</p>
  </details>
  <p>From ${t(64080)} ${zone}, RealTraffic recorded ${df18.messages} messages in downlink format 18. They included ${df18.pressureRate.n} barometric rates through ${t(df18.pressureRate.end)} and no coordinates. This format supplies no additional position track for the final descent. ${link('./data/receiver-gap.json','Counts by message format')}</p>
  <p class="fine">RealTraffic’s ${fmt(h.fields.messages)} per-message records and ${h.fields.aggregates} merged snapshots have no populated roll, indicated speed, true airspeed, Mach or selected altitude fields. The data do not establish instrument indications or crew actions.</p>
  <p class="fine">${link(h.report,'Public analysis')} · ${link(glossary,'Field descriptions')} · ${link(docs,'Matching method and limitations')} · ${link('./data/height-mode.json','Comparison data')}</p>
 </details>`
}
export function bindHeightMessages(s,d,ui){
 const rows=lateReports(d),el=$('#height-messages')
 const slider=ui.range('hm-index','Late ADS-B height report',{min:0,max:rows.length-1,value:nearestLate(rows,s.heightFix)})
 const plot=$('#hm-chart svg'),cursor=$('#height-cursor')
 const zone=s.utc?'UTC':'EST'
 function read(i){
  const {p,rt,fr,kind,ft}=rows[i]
  s.heightFix=p.t
  slider.value=i
  cursor.setAttribute('transform','translate('+x(p.t)+' 0)')
  cursor.querySelector('circle').setAttribute('cy',y(p.geo))
  const stamp=clock(p.t,s.utc,true)+' '+zone
  $('#hm-current').textContent=stamp
  slider.setAttribute('aria-valuetext',stamp+' · '+fmt(p.geo)+' ft geometric')
  for(const b of el.querySelectorAll('[data-direct-fix]'))b.setAttribute('aria-pressed',+b.dataset.directFix===p.t)
  const receiver=(name,t,value)=>`<div><span>${name}</span><time>${t?milliseconds(t,s.utc):'—'}</time><b>${value}</b></div>`
  const nic=rt?'RealTraffic NIC '+rt.nic+' · ':''
  $('#hm-read').innerHTML=`<div class="hm-stats">
   <p>Same position · ${zone}</p>
   ${receiver('adsb.lol',p.t,fmt(p.geo)+' ft geometric')}
   ${receiver('RealTraffic',rt?.t,rt?fmt(ft)+' ft · '+kind:'No matched position')}
   ${receiver('Flightradar24',fr?.t,fr?(fr.held?'8,750 ft pressure':'Altitude blank'):'No matched position')}
   <p class="fine">${nic}Replay NIC ${p.nic} from ${clock(p.qualityTime,s.utc,true)}. The replay keeps the latest extended record. Times use each receiver’s own clock.</p>
   <button class="text-link" data-seek="${p.t}">Replay this fix ${icon('ArrowRight',14)}</button>
  </div>`
 }
 function jump(e){
  const box=plot.getBoundingClientRect()
  const at=FREEZE+((e.clientX-box.left)/box.width*540-47)/473*(END-FREEZE)
  read(nearestLate(rows,at))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);jump(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))jump(e)}
 plot.onpointerup=()=>slider.dispatchEvent(new Event('change',{bubbles:true}))
 slider.oninput=()=>read(+slider.value)
 for(const b of el.querySelectorAll('[data-direct-fix]'))b.onclick=()=>read(nearestLate(rows,+b.dataset.directFix))
 const [start,stop]=[d['height-mode'].direct[0].archive,d['height-mode'].direct.at(-1).archive]
 function links(){
  if(!el.open)return
  const releases=casesFor(s,d).filter(a=>a.release>=start&&a.release<=stop).sort((a,b)=>a.release-b.release||a.id-b.id)
  $('#hm-releases').innerHTML=releases.length?`<b>Model releases during the five matches</b>${releases.map(a=>`<button data-air-replay="${a.id}">Group ${a.id} · ${clock(a.release,s.utc,true)} ${icon('ArrowUpRight',12)}</button>`).join('')}<button class="text-link" data-study="exposure" data-release-air="${releases[0].id}">Compare speeds ${icon('ArrowRight',13)}</button>`:''
 }
 read(nearestLate(rows,s.heightFix))
 el.ontoggle=links
 links()
}
