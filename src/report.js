import {END,PEAK,FREEZE,clock,fmt,sample} from './data.js'
import {highPoint,earlyEnd,studyMetrics,calculationSpans} from './studyMetrics.js'
import {calculationRecord,workedValues} from './equations.js'
import {$,$$,icon,link,row} from './ui.js'

const caseUrl='https://www.ntsb.gov/investigations/Pages/ERA27MA026.aspx'
const preliminary='https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GeneratePreliminaryReport/204095/pdf'
const repo='https://github.com/danielroy96/learjet-60/blob/main/'
const method=(key,label)=>link(repo+'docs/'+key+'.md',label)
const study=(key,label)=>`<button class="text-link" data-study="${key}">${label}${icon('ArrowRight',14)}</button>`
const heading=(num,title)=>`<h2><span>${num}</span>${title}</h2>`
const tabulate=(caption,titles,rows)=>`<div class="paper-table" role="region" aria-label="${caption}" tabindex="0"><table>
 <caption>${caption}</caption><thead><tr>${titles.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead>
 <tbody>${rows.map(r=>`<tr>${r.map((v,i)=>i?`<td>${v}</td>`:`<th scope="row">${v}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`

export function reportOverview(s,d){
 const {full}=studyMetrics(d),zone=s.utc?'UTC':'EST'
 return `<div class="eyebrow">Independent study &nbsp; / &nbsp; N722BD &nbsp; / &nbsp; November 1, 2026</div>
 <h1>Flight path and in-flight separation</h1>
 <p class="lead">The airplane descended 2,925 ft before its ground track changed appreciably. The baseline model favors separation of the recovered left elevator sections during the descent. Confidence in this sequence is low. The initiating event could not be determined.</p>
 <div class="statrow">${row('Geometric height loss',fmt(-full.dh)+' <small>ft</small>')+row('Elapsed time',fmt(full.dt,2)+' <small>s</small>')+row('Net track change','+'+fmt(full.change,1)+'<small>°</small>')+row('Mean descent rate',fmt(-full.rate)+' <small>ft/min</small>')}</div>
 <p class="fine">Interval from the last local pressure maximum at ${clock(PEAK,s.utc,true)} to the last position at ${clock(END,s.utc,true)} ${zone}. Rates use geometric height. Positive track change indicates a right turn.</p>`
}

// Two plots with a common time base avoid any implied conversion between
// height and ground track. Only archived samples are plotted.
function figure(rows,s){
 const fixes=rows.filter(r=>r.t>=highPoint&&r.t<=END)
 const x=t=>66+(t-highPoint)/(END-highPoint)*642
 const axes=[
  ['Geometric height (ft)',39,[40000,20000,0],p=>p.geo,'height'],
  ['Ground track (° true)',179,[300,200,100],p=>p.track,'track']
 ]
 return `<figure class="study-plot"><svg viewBox="0 0 742 321" role="img" aria-label="Geometric height decreased while the ground track remained near 100 degrees for the initial 21 seconds. The airplane subsequently turned right.">
 <rect x="66" y="26" width="${x(earlyEnd)-66}" height="263" fill="currentColor" opacity=".055"/>
 ${axes.map(([label,y,values,get,cls])=>{
  const scale=v=>y+100*(values[0]-v)/(values[0]-values.at(-1))
  return `<text x="66" y="${y-18}" class="plot-title">${label}</text>
  ${values.map(v=>`<text x="56" y="${scale(v)+4}" text-anchor="end">${fmt(v)}</text><path d="M66 ${scale(v)}H708" stroke="currentColor" opacity=".25"/>`).join('')}
  <polyline class="plot-${cls}" stroke-width="2.1" fill="none" points="${fixes.map(p=>x(p.t).toFixed(1)+','+scale(get(p)).toFixed(1)).join(' ')}"/>
  ${fixes.filter(p=>[highPoint,earlyEnd,END].includes(p.t)).map(p=>`<circle class="plot-${cls}" cx="${x(p.t)}" cy="${scale(get(p))}" r="3.4"/>`).join('')}`
 }).join('')}
 ${[highPoint,earlyEnd,highPoint+40,highPoint+60,END].map(t=>`<path d="M${x(t)} 26V290" stroke="currentColor" opacity=".35" stroke-dasharray="4 4"/><text x="${x(t)}" y="308" text-anchor="middle">${fmt(t-highPoint,t===highPoint||t-highPoint===40||t-highPoint===60?0:2)} s</text>`).join('')}
 </svg><figcaption><b>Figure 1.</b> Elapsed time from the local geometric maximum at ${clock(highPoint,s.utc,true)} ${s.utc?'UTC':'EST'}. Shading identifies the first 21.05 s. Lines connect archived samples. Track is the direction of horizontal motion.</figcaption></figure>`
}

function factual(s,d,m){
 const zone=s.utc?'UTC':'EST',time=(t,precise=false)=>clock(t,s.utc,precise)
 const fixes=[highPoint,PEAK,64105.85,earlyEnd,64128.85,FREEZE,END].map(t=>sample(d.rows,t))
 return `<section class="paper-sheet">
  ${heading('1','Factual information')}
  <h3>1.1 History of flight</h3>
  <p>On November 1, 2026, about 1250 eastern standard time (EST), a Learjet 60, N722BD, was destroyed in an accident near Greenacres, Florida. Both pilots and seven passengers were fatally injured. Two persons on the ground sustained minor injuries. Aurora Aviation, Inc., doing business as Upper Jets, operated the on-demand flight under 14 CFR Part 135 from Austin, Texas, to North Eleuthera, Bahamas. [1]</p>
  <p>After descending from flight level (FL) 410 to FL350, the crew reported moderate turbulence, light clear ice, and altitude excursions. At ${time(64080)} ${zone}, the crew reported precipitation and requested FL370. Air traffic control (ATC) approved the climb. At ${time(64109)}, the first officer declared an emergency and reported a rapid descent. The first officer reported an overspeed 10 s later and a 60° bank at ${time(64143)}. The last transmission occurred at ${time(64162)}. These times are from the preliminary report. [1]</p>
  <h3>1.2 Surveillance data</h3>
  <p>The automatic dependent surveillance–broadcast (ADS-B) archive contained ${fmt(d.rows.length)} records in the replay interval. Table 1 lists selected observations. Geometric height is referenced to the WGS 84 ellipsoid. Flight levels use pressure altitude. [2]</p>
  ${tabulate('Table 1. Selected ADS-B records, November 1, 2026.',['Time ('+zone+')','Geometric (ft)','Pressure (ft)','Track (° true)','Groundspeed (kt)'],fixes.map(p=>[time(p.t,true),fmt(p.geo),fmt(p.baro)+(p.t>=FREEZE?'¹':''),fmt(p.track,1),fmt(p.gs,1)]))}
  <p class="paper-note">¹ The archive retained 8,750 ft for the final ${fmt(m.final.dt,2)} s. The geometric field continued to change. The final navigation integrity category was 0. An assured horizontal containment radius was unavailable.</p>
  <h3>1.3 Wreckage and recorders</h3>
  <p>The primary impact area included the sidewalk and westernmost traffic lane. Investigators identified a wing impression consistent with a magnetic heading of 011°. Three left elevator fragments were recovered at two locations, about 3.8 statute miles north-northwest and 1.3 statute miles north-northeast of the impact point. Other recovered material included delta fin and aileron skin. [1]</p>
  <p>The flight data recorder had been removed. The damaged cockpit voice recorder was under evaluation when the preliminary report was issued. The public record reviewed for this study contained no recorded control positions. [1]</p>
  <div class="paper-actions">${study('heights','Inspect height messages')}${study('clock','Compare time sources')}<button class="text-link" data-page="site">Wreckage map${icon('ArrowRight',14)}</button></div>
 </section>`
}

function analysisSheet(s,d,m){
 const {early,q1,q2,later,ratio,pair}=m
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const cases=[['Gravity and drag','earlyPair'],['Gravity and drag','latePair'],['Directed lift, up to 165 s','glide165'],['Sustained glide after 15 s','glide15']]
 return `<section class="paper-sheet">
  ${heading('2','Analysis')}
  <h3>2.1 Development of the descent</h3>
  <p>The highest local pressure altitude was 1,550 ft below FL370. The local geometric maximum preceded the last observation at that pressure altitude by ${fmt(PEAK-highPoint,2)} s. During the ${fmt(early.dt,2)} s following the geometric maximum, the airplane lost ${fmt(-early.dh)} ft. The ${early.samples} reported ground tracks ranged from ${fmt(early.low,1)}° to ${fmt(early.high,1)}°. The small track change indicates that the rapid descent preceded the pronounced right turn. A change in roll could have preceded a measurable change in track. [2]</p>
  ${figure(d.rows,s)}
  <h3>2.2 Estimated air loads and fragment motion</h3>
  <p>Estimated dynamic pressure increased from ${fmt(q1,1)} kPa at ${time(highPoint)} to ${fmt(q2,1)} kPa at ${time(later)} ${zone}, a factor of ${fmt(ratio,1)}. At fixed area and aerodynamic coefficient, force varies in the same proportion. Local airflow, surface deflection, hinge loads, and residual strength were unknown. The increase does not establish structural overload. [3]</p>
  ${tabulate('Table 2. Horizontal distance from the modeled landing to each mapped recovery location.',['Force model','Release ('+zone+')','Middle (m)','Outboard (m)'],cases.map(([label,k])=>[label,time(pair[k][0].release),...pair[k].map(v=>fmt(v.miss))]))}
  <p class="paper-note">Group 1 represents the middle section. Group 5 represents the two outboard pieces at one location. Each calculation begins with the airplane velocity. All cases use the same atmospheric analysis. Distances reflect the refined integration. [4]</p>
  <p>The geometric maximum supplied an independent early release time. The later time was selected to minimize the larger of the two distances, with a separate drag parameter for each group. The outboard solution reached the upper search limit of 300 kg/m². Fitting the time favors the later case. Allowing directed lift also produced small distances for early separation. No observation established the fragments’ orientation or lift history.</p>
  <div class="paper-actions">${study('elevator','Examine trajectories')}${study('duration','Test glide duration')}${study('loads','Examine dynamic pressure')}</div>
 </section>`
}

function conclusions(s,m){
 const time=t=>clock(t,s.utc,true),zone=s.utc?'UTC':'EST'
 return `<section class="paper-sheet">
  <h3>2.3 Assessment of the initiating event</h3>
  <p>The crew’s reports and nearby radar returns placed the climb attempt in an area of convective weather. Reflectivity at 11 km above mean sea level in the nearest mosaic column increased from 16.5 to 27 dBZ between 17:46:37 and 17:48:37 UTC. The observation times of the contributing scans differed. These data cannot quantify turbulence at the airplane or establish ice accumulation on a control surface. [1, 5]</p>
  <p>An atmospheric disturbance, a reduction in aerodynamic margin, or a pitch control malfunction could have contributed to the initial departure from the intended flight path. The available information did not establish angle of attack, trim, airframe icing, pilot inputs, or autopilot status. A reduction in elevator effectiveness could have preceded physical separation or subsequently affected recovery. Neither sequence could be verified.</p>
  <h3>2.4 Limits of the final position</h3>
  <p>The preliminary report placed the 325 ft observation at ${clock(64182,s.utc)} ${zone}. The archive placed it at ${time(END)}, 9.25 s earlier. The cause of the difference was unresolved. The modeled position was approximately ${fmt(m.height)} m above the site reference and ${fmt(Math.hypot(m.north.x,m.north.z)*1000)} m southeast of the primary impact point. The final ground track and the magnetic heading inferred from the ground impression refer to different quantities and times. The replay terminates at the archive endpoint. [1, 2, 6]</p>
  ${heading('3','Conclusions')}
  <h3>3.1 Findings of this study</h3>
  <ol class="paper-findings">
   <li>The airplane did not attain the cleared flight level during the attempted climb over Florida.</li>
   <li>The increase in descent rate preceded the substantial rightward change in ground track. The available surveillance data did not establish the onset of bank.</li>
   <li>The continued reduction in geometric height was inconsistent with level flight at 8,750 ft.</li>
   <li>In the gravity-and-drag model, a release during the descent reproduced the two elevator recovery locations more closely than release at the geometric maximum. The result was sensitive to assumptions about lift.</li>
  </ol>
  <h3>3.2 Sequence assessment</h3>
  <p class="paper-conclusion"><b>Low confidence.</b> The more likely sequence under the baseline assumptions was loss of control during the attempted climb, followed by separation of the recovered elevator sections during the descent. The evidence was insufficient to determine whether aerodynamic loading caused separation or whether earlier damage contributed to the loss of control. This independent study makes no determination of probable cause.</p>
  <h3>References</h3>
  <ol class="paper-references">
   <li>${link(preliminary,'NTSB, Aviation Investigation Preliminary Report, ERA27MA026, pp. 1–7')} · ${link(caseUrl,'Investigation status')}</li>
   <li>${link('https://github.com/adsblol/globe_history_2026/releases/tag/v2026.11.01-planes-readsb-prod-0','adsb.lol, November 1, 2026')} · ${link(repo+'public/data/a9ab17.json','Trace A9AB17')} · ${method('time-check','Time comparison')}</li>
   <li>${link('https://rapidrefresh.noaa.gov/hrrr/','NOAA, High-Resolution Rapid Refresh')} · ${link(repo+'public/data/air.json','Atmospheric samples')} · ${method('load-check','Motion sensitivity')}</li>
   <li>${method('fragment-method','Fragment trajectory calculations')} · ${method('recovery-map','Figure 4 registration')} · ${method('glide','Directed lift tests')}</li>
   <li>${method('radar-times','NOAA radar volumes and Multi-Radar Multi-Sensor reflectivity times')}</li>
   <li>${method('observer','South Military Trail observer geometry and elevation references')}</li>
  </ol>
  <div class="paper-actions">${study('methods','Calculation record')}${study('rays','Radar sampling times')}${study('motion','Timing of possible damage')}</div>
 </section>`
}

function paper(id,label,subtitle,body,alternate,s){
 const isStudy=id==='independent-report'
 return `<details class="paper" id="${id}">
  <summary><span class="paper-symbol">${icon(isStudy?'FileText':'ChartNoAxesCombined',20)}</span>
   <span><b>${label}</b><small>${subtitle}</small></span>${icon('ChevronDown',18)}
  </summary>
  <div class="paper-inner">
   <div class="paper-actions paper-tools"><a href="./N722BD-study.pdf" download="N722BD-study.pdf" title="Complete study and default calculations, EST">${icon('Download',15)} Study PDF · 7 pages</a><button data-print-study="${id}">${icon('FileText',16)} Print this section</button>
    <button data-study="${isStudy?'methods':'report'}">${alternate}${icon('ArrowRight',14)}</button>
    <button data-report-zone="${isStudy?'report':'methods'}" title="Switch between EST and UTC">${icon('Clock3',14)}${s.utc?'UTC':'EST'}</button></div>
   <div class="paper-head">
    <div class="eyebrow">Independent analysis &nbsp; / &nbsp; December 22, 2026</div>
    <h2>${isStudy?'In-flight loss of control and component separation':'Calculation record'}</h2>
    <div class="paper-id">Learjet 60, N722BD · Greenacres, Florida · November 1, 2026</div>
    <p class="paper-note">This study is independent of the National Transportation Safety Board (NTSB). The information in investigation ERA27MA026 is preliminary and subject to change. Times are ${s.utc?'coordinated universal time (UTC)':'eastern standard time (EST, UTC−5)'} unless indicated.</p>
   </div>
   ${body}
  </div>
 </details>`
}

export function independentStudy(s,d){
 const m=studyMetrics(d)
 return `<div id="study-files">
  ${paper('independent-report','Independent accident study','Factual information, analysis, findings and references',factual(s,d,m)+analysisSheet(s,d,m)+conclusions(s,m),'Calculation record',s)}
  ${paper('calculation-record','Calculation record','Equations, units, adjustable inputs and worked results',calculationRecord(s,d,m),'Independent study',s)}
 </div>`
}

// The browser's print command uses a single open document. Preserve the
// reader's disclosure state and scroll position on return from the dialog.
let printing
export function printStudy(id){
 const target=document.getElementById(id)
 if(!target?.matches('.paper'))return
 printing?.()
 const wasOpen=target.open
 const scroll=$('#analysis').scrollTop,top=window.scrollY
 target.open=true
 target.classList.add('printing')
 document.body.classList.add('study-print')
 const cleanup=()=>{
  target.classList.remove('printing')
  document.body.classList.remove('study-print')
  target.open=wasOpen
  $('#analysis').scrollTop=scroll
  window.scrollTo(0,top)
  window.removeEventListener('afterprint',cleanup)
  printing=null
 }
 printing=cleanup
 window.addEventListener('afterprint',cleanup,{once:true})
 try{window.print()}catch(e){cleanup();throw e}
}
export function bindStudy(s,d,rerender){
 const render=()=>{
  $('#worksheet-time').value=s.calcTime
  $('#worksheet-label').textContent=clock(s.calcTime,s.utc,true)+(s.utc?' UTC':' EST')
  for(const b of $$('[data-calc-at]'))b.setAttribute('aria-pressed',String(+b.dataset.calcAt===s.calcTime))
  for(const b of $$('[data-calc-span]'))b.setAttribute('aria-pressed',String(+b.dataset.calcSpan===s.calcSpan))
  $('#worked').innerHTML=workedValues(s,d)
 }
 $('#worksheet-time').oninput=e=>{s.calcTime=+e.target.value;render()}
 for(const b of $$('[data-calc-at]'))b.onclick=()=>{s.calcTime=+b.dataset.calcAt;render()}
 for(const b of $$('[data-calc-span]'))b.onclick=()=>{
  if(calculationSpans.includes(+b.dataset.calcSpan)){s.calcSpan=+b.dataset.calcSpan;render()}
 }
 for(const b of $$('[data-print-study]'))b.onclick=()=>printStudy(b.dataset.printStudy)
 for(const b of $$('[data-report-zone]'))b.onclick=()=>{
  s.utc=!s.utc
  s.section=b.dataset.reportZone
  rerender()
  $('[data-report-zone="'+s.section+'"]').focus({preventScroll:true})
 }
}
