import {clock,fmt,sample,clamp} from './data.js'
import {$,$$,group,icon,kv,link} from './ui.js'

const afm='https://device.report/m/51868694713e7817646498a719dd58b5e7ca4ed92ba433c54dd36b8f11aaa1d8'
const reference='https://github.com/danielroy96/learjet-60/blob/main/docs/climb-performance.md'
export function whichClimb(t){
 if(t>=57311.44&&t<=57426.76)return 'texas'
 if(t>=64047.94&&t<=64101.47)return 'florida'
 return null
}
export function levelPlot(leg,region,p,utc){
 const start=leg.fixes[0][0],end=leg.fixes.at(-1)[0]
 const x=t=>66+450*(t-start)/(end-start)
 const y=alt=>24+(39500-alt)*194/5000
 const fl=region==='florida',next=fl?leg.fixes.findIndex(r=>r[0]>leg.requestUtc):-1
 const delay=fl?leg.fixes[next][0]:null
 const line=(i,color)=>`<path stroke="${color}" stroke-width="2.3" d="${leg.fixes.map((r,j)=>(j?'L':'M')+x(r[0])+' '+y(r[i])).join('')}" fill="none" stroke-dasharray="3 3"/>
  ${leg.fixes.map(a=>`<circle r="3.8" cx="${x(a[0])}" cy="${y(a[i])}" fill="${color}" stroke="#0c1622"/>`).join('')}
  <circle cx="${x(p.t)}" cy="${y(i===1?p.baro:p.geo)}" r="6.1" stroke-width="2" stroke="${color}" fill="#102130"/>`
 return `<svg viewBox="0 0 544 260" role="img" aria-label="Pressure altitude and geometric height in feet over ${fl?'Florida':'Texas'}. The 37,000 foot pressure level is marked.">
  ${fl?`<rect x="${x(delay)}" y="24" width="${x(leg.fixes[next+1][0])-x(delay)}" height="194" fill="#d4e8ff14"/>
    <text text-anchor="middle" x="${x((delay+leg.fixes[next+1][0])/2)}" y="16">12.44 s gap</text>`:''}
  ${[35000,36000,37000,38000,39000].map(alt=>`<text text-anchor="end" x="58" y="${y(alt)+5}">${alt/1000}k</text>
   <path d="M66 ${y(alt)}H516" stroke="${alt===37000?'#bcd7e5':'#34475b'}"/>`).join('')}
  ${[start,(start+end)*.5,end].map((t,i)=>`<text x="${x(t)}" text-anchor="${['start','middle','end'][i]}" y="245">${clock(t,utc)}</text>`).join('')}
  <path d="M${x(p.t)} 24V218" stroke="#e8f6ff"/>
  ${line(1,'#c5a4ff')}${line(2,'#ffb75c')}
 </svg>`
}

export function capabilityCard(d){
 const {florida:f,texas:t}=d['climb-performance']
 const a=t.air[1],b=f.air
 return `<details id="capability-test" class="timing-test">
  <summary>Could this Learjet climb from FL350 to FL370?</summary>
  <p>N722BD crossed both levels over Texas about <b>${fmt(t.elapsedSeconds,1)} s</b> apart on the same flight. In Florida it reached 37,325 ft on GNSS, but its pressure altitude peaked at 35,450 ft, <b>${fmt(f.shortfallFt)} ft short of FL370</b>. Flight levels use pressure altitude.</p>
  <div class="pressure-compare">
   <section>
    <div class="pressure-controls"><h3>Two heights · feet</h3>${group([['texas','Texas'],['florida','Florida']],'leg','florida')}</div>
    <div class="graph-legend"><span class="swatch pressure">Pressure</span><span class="swatch path">GNSS</span><span class="level-line">FL370 · pressure reference</span></div>
    <div id="leg-plot"></div>
    <label class="slider">Inspect time <output id="leg-now"></output><input id="leg-time" type="range" step=".01"></label>
    <div class="pressure-jumps" id="leg-stops"></div>
   </section>
   <section><div id="leg-values"></div>
    <button id="leg-replay" class="text-link">Open in flight replay ${icon('ArrowRight',14)}</button>
    <p class="fine" id="leg-note"></p>
   </section>
  </div>
  <p class="fine">Dots show archive positions. Dotted lines interpolate between fixes. The two charts have different time spans. Switching location returns to 35,450 ft pressure altitude.</p>
  <h3>Two different climbs</h3>
  <p>The jet was already climbing over Texas and averaged ${fmt(t.meanPressureFpm)} pressure ft/min between levels. In Florida it gained 375 pressure feet in 14.05 s from the first fix after the request to the local GNSS high, an average of about 1,600 ft/min. A 12.44 s gap covers most of that interval. The rates cannot show how long that climb could have continued.</p>
  <p>At 35,450 ft, NOAA HRRR puts the temperature near −49 °C in both places. Estimated tailwinds were ${fmt(a.tailwindKt)} kt over Texas and ${fmt(b.tailwindKt)} kt over Florida. After allowing for the wind, estimated horizontal airspeeds were ${fmt(a.horizontalAirKt)} and ${fmt(b.horizontalAirKt)} kt respectively.</p>
  <p><b>How much margin was left?</b> The jet had already flown higher. We lack its loading, engine settings and control history in the storm. The historical flight manual describes how stabilizer ice can alter elevator forces and cause buffet. The reports of ice do not locate it on the tail.</p>
  <p class="fine">${link(reference,'Performance and assumptions')} · ${link(afm+'#:~:text=Ice%20accumulation%20on%20the%20stabilizer','Historical FM-123, p. 4-3')} · ${link('./data/climb-performance.json','Fixes and weather')}</p>
  <button data-study="crest" class="text-link">Inspect the slowing climb ${icon('ArrowRight',14)}</button>
 </details>`
}

export function bindCapability(s,d){
 const data=d['climb-performance']
 const slider=$('#leg-time'),plot=$('#leg-plot'),stops=$('#leg-stops')
 let current
 function inspect(time){
  const region=whichClimb(time)||'florida'
  const leg=data[region],f=region==='florida'
  const min=leg.fixes[0][0],max=leg.fixes.at(-1)[0]
  const t=s.legTime=+clamp(time,min,max).toFixed(2)
  if(current!==region){
   current=region
   slider.min=min;slider.max=max
   $$('[data-leg]').forEach(b=>{
    const on=b.dataset.leg===region
    b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
   })
   const targets=f?[[leg.requestUtc,'Request'],[leg.highUtc,'GNSS high'],[leg.lastPressureHighUtc,'Pressure high ends']]:
    leg.crossings.map(row=>[row.utcSeconds,fmt(row.pressureFt)+' ft'])
   stops.innerHTML=targets.map(([v,label])=>`<button data-leg-time="${v}">${label}</button>`).join('')
   $('#leg-note').textContent=f?'The climb request is on the NTSB clock. The last two 35,450 ft pressure reports have different geometric heights.':'FL350 and FL370 crossing times are interpolated. The airframe continued climbing to FL410.'
  }
  slider.value=t
  const p=sample(d.rows,t),stamp=clock(t,s.utc,true)+' '+(s.utc?'UTC':'EST')
  $('#leg-now').textContent=stamp
  slider.setAttribute('aria-valuetext',stamp)
  plot.innerHTML=levelPlot(leg,region,p,s.utc)
  $$('[data-leg-time]').forEach(b=>{
   const on=+b.dataset.legTime===t
   b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)
  })
  const delta=37000-Math.round(p.baro)
  $('#leg-values').innerHTML=`<h3>${f?'Florida · final climb':'Texas · earlier climb'}</h3>
   ${kv('Archive',p.exact?'ADS-B fix':'Between fixes')}
   ${kv('Pressure altitude',fmt(p.baro)+' ft')}
   ${kv('GNSS height',fmt(p.geo)+' ft')}
   ${kv('Relative to FL370',delta===0?'At level':fmt(Math.abs(delta))+' ft '+(delta<0?'above':'below'))}
   ${kv('Groundspeed',fmt(p.gs)+' kt')}`
  $('#leg-replay').dataset.seek=t
 }
 $$('[data-leg]').forEach(b=>b.onclick=()=>inspect(b.dataset.leg==='texas'?data.texas.crossings[1].utcSeconds:data.florida.highUtc))
 stops.onclick=e=>{const hit=e.target.closest('[data-leg-time]');if(hit)inspect(+hit.dataset.legTime)}
 slider.oninput=()=>inspect(slider.valueAsNumber)
 function move(e){
  const box=plot.getBoundingClientRect()
  const fraction=clamp(((e.clientX-box.left)*544/box.width-66)/450,0,1)
  inspect(+slider.min+fraction*(slider.max-slider.min))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);move(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))move(e)}
 plot.onpointerup=e=>{move(e);slider.dispatchEvent(new Event('change',{bubbles:true}))}
 inspect(s.legTime)
}
