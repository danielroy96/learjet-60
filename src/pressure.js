import {END,FREEZE,clock,fmt,clamp} from './data.js'
import {$,$$,link,kv,group,icon} from './ui.js'
const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const crest=64094.95
export const atmospheres=[
 ['hourly',5,'HRRR · hourly analyses'],['earlier',6,'HRRR · 17 UTC forecast'],
 ['noon',8,'Miami balloon · 1 Nov 12 UTC'],['midnight',9,'Miami balloon · 2 Nov 00 UTC'],
 ['flat',7,'Hourly · omit gravity correction']
]
const periods=[[0,64080,'Before climb'],[64094.95,64116,'Initial descent'],[64116,64143,'Turn develops'],[64143,64161,'Later turn'],[FREEZE,END+.01,'Held field']]
const spans=[['all','5 min'],['dive','Before hold'],['held','Held field']]
const signed=(n,d=0)=>(n>0?'+':'')+fmt(n,d)
const feet=n=>fmt(n)+' ft'
const residual=(r,k)=>r[2]-r[k]
export const pressureRows=(rows,range)=>rows.filter(([t])=>range==='all'||(range==='held'?t>=FREEZE:t>=64080&&t<=FREEZE))

export function pressureAt(rows,time,k){
 if(time<rows[0][0]||time>rows.at(-1)[0])return null
 let lo=0,hi=rows.length-1
 while(hi-lo>1){
  const m=(lo+hi)>>1
  if(rows[m][0]>time)hi=m
  else lo=m
 }
 const a=rows[lo],b=rows[hi]
 return a[k]+(b[k]-a[k])*(time-a[0])/(b[0]-a[0])
}
export function lagSummary(rows,k,delta){
 return periods.map(([start,end,name])=>{
  const list=[]
  for(const r of rows){
   if(r[0]<start||r[0]>=end)continue
   const test=pressureAt(rows,r[0]+delta,k)
   if(test!==null)list.push(r[2]-test)
  }
  list.sort((a,b)=>a-b)
  const i=Math.floor(list.length/2)
  return {name,count:list.length,median:list.length%2?list[i]:(list[i-1]+list[i])/2}
 })
}

export function pressureStudy(s,d){
 const rows=d['pressure-check'].rows
 const high=rows.find(row=>row[0]===crest),last=rows.at(-1)
 return `<details id="pressure-test" class="timing-test">
  <summary>Does the difference between the two altitudes indicate a fault?</summary>
  <p><b>The large difference at the top of the climb is mostly expected.</b> Pressure altitude uses a standard atmosphere. Geometric height is referenced to an ellipsoid. At ${feet(high[1])} geometric the hourly weather model suggests a pressure altitude of ${feet(high[5])}. The receiver stored ${feet(high[2])}, only ${feet(Math.abs(residual(high,5)))} lower.</p>
  <p>The later hold is different. At the final fix, two weather runs and two regional balloon profiles suggest around 250–305 ft of pressure altitude. The archive still shows ${feet(last[2])}. We cannot determine what the crew’s instruments displayed.</p>
  <div class="pressure-controls">
   <label>Atmospheric profile <select id="pressure-source">${atmospheres.map(([key,,label])=>'<option value="'+key+'" '+(key===s.atmosphere?'selected':'')+'>'+label+'</option>').join('')}</select></label>
   ${group(spans,'pressure-span',s.pressureSpan)}
  </div>
  <div class="pressure-compare">
   <section>
    <h3>Stored minus expected pressure altitude</h3>
    <div id="pressure-plot"></div>
    <label class="slider">Inspect a fix <output id="pressure-at"></output><input type="range" id="pressure-position" min="0" step="0.01"></label>
    <div class="pressure-jumps">${[[crest,'Top of climb'],[64116,'Early dive'],[FREEZE,'Start of hold'],[END,'Last fix']].map(([t,name])=>'<button data-pressure-fix="'+t+'">'+name+'</button>').join('')}</div>
   </section>
   <section id="pressure-values"></section>
  </div>
  <p id="pressure-note" class="fine"></p>
  <h3>How much could a timing difference matter?</h3>
  <p>Compare each stored pressure altitude with the estimate from a slightly earlier or later geometric reading. The table shows median differences. This changes the comparison only. The chart and the replay keep their original times.</p>
  <div class="pressure-compare">
   <section>
    <label class="slider">Shift the estimate <output id="pressure-shift-value"></output><input type="range" id="pressure-shift" min="-10" max="10" step="1"></label>
    <div class="pressure-jumps">${[[-5,'0.5 s earlier'],[0,'Same time'],[5,'0.5 s later']].map(([v,text])=>'<button data-pressure-delta="'+v+'">'+text+'</button>').join('')}</div>
    <p class="fine">At 40,000 ft/min the jet moves about 333 ft vertically in half a second. Message timing, position errors, pressure disturbances and weather model errors can all contribute. A smaller difference at one offset does not establish a sensor delay.</p>
   </section>
   <section id="pressure-lag"></section>
  </div>
  <p class="fine">The receiver can combine barometric altitude and a reported height difference to estimate geometric altitude. This trace does not identify every such calculation. The two columns may share information. Later pressure messages are absent in the Flightradar24 file.</p>
  <p class="fine">${link(repo+'pressure.md','Data, equations and caveats')} · ${link('./data/pressure-check.json','All comparisons and balloon profiles')} · ${link('https://www.faa.gov/air_traffic/technology/equipadsb/resources/faq','FAA altitude definitions')}</p>
 </details>`
}

function plot(rows,k,sel,s){
 const left=65,width=456
 const from=rows[0][0],to=rows.at(-1)[0]
 const X=t=>left+width*(t-from)/(to-from)
 const tight=s.pressureSpan==='dive'
 const lo=tight?-800:-1000,hi=tight?400:9000
 const Y=v=>16+186*(hi-v)/(hi-lo)
 const ticks=tight?[-800,-600,-400,-200,0,200,400]:[0,2000,4000,6000,8000]
 const times=tight?[64090,64110,64130,64150]:s.pressureSpan==='held'?[64164,64166,64168,64170]:[63900,63960,64020,64080,64140]
 const dot=rows[sel]
 const series=rows.map(r=>X(r[0])+','+Y(residual(r,k))).join(' ')
 return `<svg viewBox="0 0 540 234" role="img" aria-label="Pressure altitude difference in feet at each fix. The gold area is the held field.">
  ${s.pressureSpan==='dive'?'':'<rect x="'+X(FREEZE)+'" y="16" width="'+(X(to)-X(FREEZE))+'" height="186" fill="#e9ad4717"/>'}
  ${ticks.map(v=>'<path stroke="'+(v?'#2f4255':'#a5b8ca')+'" d="M65 '+Y(v)+'H521"/><text x="55" y="'+(Y(v)+5)+'" text-anchor="end">'+(v?fmt(v):'0 ft')+'</text>').join('')}
  ${times.map(t=>'<text x="'+X(t)+'" y="226" text-anchor="middle">'+clock(t,s.utc)+'</text>').join('')}
  <polyline fill="none" stroke="#66dfe7" stroke-width="1.5" points="${series}"/>
  ${rows.map(r=>'<circle cx="'+X(r[0])+'" cy="'+Y(residual(r,k))+'" r="2" fill="#76dfed"/>').join('')}
  <path d="M${X(dot[0])} 12V205" stroke="#eef6ff"/>
  <circle cx="${X(dot[0])}" cy="${Y(residual(dot,k))}" r="5" fill="#ffbd68" stroke="#14202e" stroke-width="2"/>
 </svg>`
}
export function bindPressure(s,d){
 const all=d['pressure-check'].rows
 const source=$('#pressure-source'),slider=$('#pressure-position'),lag=$('#pressure-shift')
 const zone=s.utc?'UTC':'EST'
 const column=()=>atmospheres.find(([name])=>name===s.atmosphere)[1]
 const active=(buttons,check)=>buttons.forEach(b=>{
  b.setAttribute('aria-pressed',String(check(b)))
  b.classList.toggle('active',check(b))
 })
 let rows=[]
 const near=time=>rows.reduce((a,r,i)=>Math.abs(r[0]-time)<Math.abs(rows[a][0]-time)?i:a,0)
 const inspect=()=>{
  const i=near(rows[0][0]+slider.valueAsNumber),r=rows[i],k=column()
  const [t,geo,baro,offset,height]=r
  s.pressureTime=t
  $('#pressure-at').textContent=clock(t,s.utc,true)+' '+zone
  slider.setAttribute('aria-valuetext',$('#pressure-at').textContent)
  $('#pressure-plot').innerHTML=plot(rows,k,i,s)
  $('#pressure-values').innerHTML=`<h3>${clock(t,s.utc,true)} ${zone}</h3>
    ${kv('Geometric height',feet(geo))}${kv('Pressure altitude',feet(baro))}
    ${kv('Difference between fields',signed(geo-baro)+' ft')}
    ${kv('Expected pressure altitude',feet(r[k]))}
    ${kv('Stored minus expected',signed(residual(r,k))+' ft')}
    <button class="text-link" data-seek="${t}">Open this fix ${icon('ArrowRight',14)}</button>`
  const note=k===7?'This sensitivity test treats height above the geoid as geopotential height. It omits changes in gravity with height and latitude.':k>=8?'The two balloons were launched from Miami, about 100 km south of the climb, roughly six hours before and after the accident. Use them for regional context. Neither sampled the aircraft’s surroundings.':'The selected HRRR field gives pressure surfaces at the jet’s position. We convert geometric height to geopotential height and interpolate log pressure between those surfaces.'
  $('#pressure-note').textContent=note+' At this fix the EGM2008 geoid is '+fmt(-offset,1)+' m below the ellipsoid. The corrected geopotential height is '+fmt(height)+' m.'
  active($$('[data-pressure-fix]'),b=>+b.dataset.pressureFix===t)
 }
 const compare=()=>{
  const delta=s.pressureLag/10
  lag.value=s.pressureLag
  const label=delta?fmt(Math.abs(delta),1)+' s '+(delta>0?'later':'earlier'):'Same time'
  $('#pressure-shift-value').textContent=label
  lag.setAttribute('aria-valuetext',label)
  active($$('[data-pressure-delta]'),b=>+b.dataset.pressureDelta===s.pressureLag)
  $('#pressure-lag').innerHTML=lagSummary(all,column(),delta).map(v=>kv(v.name+' · '+v.count+' fixes',signed(v.median)+' ft')).join('')
 }
 const change=()=>{
  rows=pressureRows(all,s.pressureSpan)
  slider.max=(rows.at(-1)[0]-rows[0][0]).toFixed(2)
  slider.value=(rows[near(s.pressureTime)][0]-rows[0][0]).toFixed(2)
  active($$('[data-pressure-span]'),b=>b.dataset.pressureSpan===s.pressureSpan)
  inspect();compare()
 }
 slider.oninput=inspect
 slider.onchange=()=>{slider.value=(s.pressureTime-rows[0][0]).toFixed(2)}
 slider.onkeydown=e=>{
  const step={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
  if(!step)return
  e.preventDefault()
  const i=clamp(near(s.pressureTime)+step,0,rows.length-1)
  slider.value=(rows[i][0]-rows[0][0]).toFixed(2)
  inspect()
  slider.dispatchEvent(new Event('change',{bubbles:true}))
 }
 source.onchange=()=>{s.atmosphere=source.value;inspect();compare()}
 lag.oninput=()=>{s.pressureLag=lag.valueAsNumber;compare()}
 $$('[data-pressure-delta]').forEach(b=>b.onclick=()=>{s.pressureLag=Number(b.dataset.pressureDelta);compare()})
 $$('[data-pressure-span]').forEach(b=>b.onclick=()=>{s.pressureSpan=b.dataset.pressureSpan;change()})
 $$('[data-pressure-fix]').forEach(b=>b.onclick=()=>{
  s.pressureTime=+b.dataset.pressureFix
  s.pressureSpan=s.pressureTime>=FREEZE?'held':'dive'
  change()
 })
 const chart=$('#pressure-plot')
 const move=e=>{
  const box=$('#pressure-plot svg').getBoundingClientRect()
  const f=clamp(((e.clientX-box.left)*540/box.width-65)/456,0,1)
  slider.value=f*slider.max
  inspect()
 }
 chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);move(e)}
 chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))move(e)}
 chart.onpointerup=e=>{
  move(e)
  chart.releasePointerCapture(e.pointerId)
  slider.dispatchEvent(new Event('change',{bubbles:true}))
 }
 change()
}
