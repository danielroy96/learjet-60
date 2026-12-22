import {clamp,clock,fmt} from './data.js'
import {$,$$,group,icon,kv,link} from './ui.js'

const ftmin=60/.3048
const fpm=x=>fmt(Math.round(x)||0)+' ft/min'
const stamp=(s,t)=>clock(Math.round(t*100)/100,s.utc,true)
const tones=['#6ce1ef','#c7a9ff']
export const climbEnd=22
export const climbWindows=[6,8,10,12]
export const climbPairs=[2,3,4,5,6]

export function climbAt(series,time,step){
 const x=clamp(time/step,0,series.values.length-1)
 const left=Math.min(Math.floor(x),series.values.length-2)
 return series.values[left].map((v,i)=>v+(series.values[left+1][i]-v)*(x-left))
}
export function climbStudy(s,d){
 const h=d['climb-check'],zone=s.utc?'UTC':'EST'
 const names=['Aligned','CSV timestamps','0.5 s earlier','0.5 s later']
 return `<details id="climb-test" class="timing-test">
  <summary>When did the aircraft stop climbing?</summary>
  <p>Geometric altitude reached a local high of <b>37,325 ft at ${stamp(s,h.zero+h.high)} ${zone}</b>. Flightradar24’s reported vertical rate puts the transition near the same time. The slope of its pressure altitude crosses zero later. Neither gives the time of a failure.</p>
  <div class="pressure-compare">
   <div>
    <div class="pressure-controls"><h3>Climb rate · ft/min</h3>${group(climbWindows.map(t=>[t,t+' s']),'climb-span',s.climbSpan)}</div>
    <div id="climb-legend"><span>Rate fit</span><span>Pressure slope</span><span>adsb.lol geometric rate</span></div>
    <div id="climb-plot"></div>
    <label class="slider">Inspect time <output id="climb-at"></output><input type="range" min="0" max="${climbEnd}" step="0.01" id="climb-time"></label>
    <div class="pressure-jumps"><button data-climb-fix="0">Geometric high</button><button data-climb-fix="1">Rate zero</button><button data-climb-fix="2">Pressure peak</button></div>
   </div>
   <section id="climb-reading"></section>
  </div>
  <p class="fine">The shaded gap lasts 12.44 s in adsb.lol. Both curves use Flightradar24 reports, including those inside the gap. Each fit uses reports from both sides of the selected time. Filtering and message timing can shift the apparent peak. The two archives can contain the same transmissions.</p>
  <h3>Was the climb slowing before the high point?</h3>
  <p>The higher-rate trace shows 37,325 ft twice, at ${stamp(s,h.zero+13.81)} and ${stamp(s,h.zero+14.96)} ${zone}, with a 25 ft dip between. It places zero geometric rate at the later sample. This makes the exact instant of the high point uncertain.</p>
  <p class="exchange-credit">Data courtesy of ADS-B Exchange · ${link('https://www.adsbexchange.com/data-products/sample-data/','High-resolution trace archive')}</p>
  <p>Compare two adjacent periods using Flightradar24 reports up to the selected cutoff. At either equal high all 20 choices of clock and period give a lower, still positive second average. Stopping earlier, at the first fix after the gap, gives 19 lower averages and one tie.</p>
  <div class="pressure-compare">
   <div><div class="pressure-controls">
    <label>Stop at <select id="climb-cut">${[[13.34,'First fix after gap'],[13.81,'First equal high'],[14.95,'Replay high'],[14.96,'Second equal high']].map(([t,name])=>`<option value="${t}" ${s.climbCut===t?'selected':''}>${stamp(s,h.zero+t)} · ${name}</option>`).join('')}</select></label>
    <span class="fine">Period length</span>${group(climbPairs.map(t=>[t,t+' s']),'climb-bin',s.climbPair)}
    <label>Report clock <select id="climb-shift">${names.map((label,i)=>'<option value="'+i+'" '+(i===s.climbShift?'selected':'')+'>'+label+'</option>').join('')}</select></label>
   </div>
   <p class="fine">Alignment adds ${fmt(h.offset,3)} s to Flightradar24 timestamps. The half-second shifts are relative to that alignment. This clock control affects only the two averages.</p></div>
   <section id="climb-bins"></section>
  </div>
  <p class="fine">${link('https://github.com/danielroy96/learjet-60/blob/main/docs/climb.md','Method and limitations')} · ${link('./data/climb-check.json','Fitted rates and averages')} · <button class="text-link" data-study="pressure">Compare altitude sources ${icon('ArrowRight',14)}</button></p>
 </details>`
}
function plot(s,d,pair,now){
 const h=d['climb-check']
 const X=t=>65+456*t/climbEnd,Y=v=>27+193*(2500-v)/7500
 const dots=d.rows.filter(p=>p.t>=h.zero&&p.t<=h.zero+climbEnd&&p.grate!=null)
 const start=clock(h.zero,s.utc)
 return `<svg viewBox="0 0 540 272" role="img" aria-label="Fitted vertical rates compared with geometric rate reports. Negative rates show descent.">
  <rect x="${X(h.gap[0])}" y="24" width="${X(h.gap[1])-X(h.gap[0])}" height="196" fill="#ffba5911"/>
  <text x="${X((h.gap[0]+h.gap[1])/2)}" y="16" text-anchor="middle">adsb.lol gap</text>
  ${[2000,0,-2000,-4000].map(v=>`<text x="57" text-anchor="end" y="${Y(v)+5}">${fmt(v)}</text><path d="M65 ${Y(v)}h456" stroke="${v?'#354557':'#7992ab'}"/>`).join('')}
  ${[0,5,10,15,20].map(t=>`<text x="${X(t)}" y="239" text-anchor="middle">${t}</text>`).join('')}
  <text x="293" y="264" text-anchor="middle">Seconds since ${start} ${s.utc?'UTC':'EST'}</text>
  <path stroke="#ffbf66" stroke-dasharray="4 5" d="M${X(h.high)} 23V220"/>
  ${pair.map((r,i)=>`<polyline fill="none" stroke="${tones[i]}" stroke-width="2.7" stroke-linejoin="round" stroke-dasharray="${i?'6 3':'none'}" points="${r.values.map(([v],j)=>X(j*h.step).toFixed(2)+','+Y(v*ftmin).toFixed(2)).join(' ')}"/>`).join('')}
  ${dots.map(p=>`<circle cx="${X(p.t-h.zero)}" cy="${Y(p.grate)}" r="4.3" fill="#ffbf66" stroke="#172230" stroke-width="1.5"/>`).join('')}
  <path d="M${X(s.climbTime)} 23V220" stroke="#fff"/>
  ${now.map(([v],i)=>`<circle cx="${X(s.climbTime)}" cy="${Y(v*ftmin)}" r="6.2" fill="none" stroke="${tones[i]}" stroke-width="2"/>`).join('')}
 </svg>`
}
export function bindClimb(s,d){
 const h=d['climb-check'],zone=s.utc?'UTC':'EST'
 const chart=$('#climb-plot'),slider=$('#climb-time')
 const setActive=(list,match)=>$$(list).forEach(b=>{
  b.classList.toggle('active',match(b))
  b.setAttribute('aria-pressed',String(match(b)))
 })
 const points=()=>[h.high,...h.windows[s.climbSpan].map(v=>Math.round(v.zero*100)/100)]
 function inspect(t){
  s.climbTime=+clamp(t,0,climbEnd).toFixed(2)
  slider.value=s.climbTime
  const pair=h.windows[s.climbSpan]
  const now=pair.map(r=>climbAt(r,s.climbTime,h.step))
  const a=h.zero+s.climbTime
  const label=stamp(s,a)+' '+zone
  $('#climb-at').textContent=label
  slider.setAttribute('aria-valuetext',label)
  setActive('[data-climb-fix]',b=>s.climbTime===points()[+b.dataset.climbFix])
  setActive('[data-climb-span]',b=>s.climbSpan===+b.dataset.climbSpan)
  chart.innerHTML=plot(s,d,pair,now)
  $('#climb-reading').innerHTML=`<h3>${label}</h3>
   ${kv('Fitted rate',fpm(now[0][0]*ftmin))}
   ${kv('Pressure slope',fpm(now[1][0]*ftmin))}
   <h3>End of climb · ${s.climbSpan} s fit</h3>
   ${kv('Vertical rate',stamp(s,h.zero+pair[0].zero))}
   ${kv('Pressure altitude',stamp(s,h.zero+pair[1].zero))}
   ${kv('Timing difference',fmt(pair[1].zero-pair[0].zero,2)+' s')}
   <p class="fine">Crossing times locate points on the curves. Their decimals exceed the timing precision of the evidence.</p>
   <button class="text-link" data-seek="${a}">Open in replay ${icon('ArrowRight',14)}</button>`
 }
 function before(){
  setActive('[data-climb-bin]',b=>s.climbPair===+b.dataset.climbBin)
  const pairs=h.cutoffs[s.climbCut]||h.before
  const pair=pairs[s.climbPair][s.climbShift]
  const time=h.zero+s.climbCut
  $('#climb-bins').innerHTML=pair.map(({n,fpm:v},i)=>{
   const end=time-(1-i)*s.climbPair
   return `<div class="climb-bar"><div>${stamp(s,end-s.climbPair)}–${stamp(s,end)} ${zone} · ${n} reports</div>
    <div><i style="width:${100*v/1600}%"></i><strong>${fpm(v)}</strong></div></div>`
  }).join('')+kv('Change in mean rate',fpm(pair[1].fpm-pair[0].fpm))
 }
 slider.oninput=()=>inspect(slider.valueAsNumber)
 $$('[data-climb-span]').forEach(b=>b.onclick=()=>{s.climbSpan=+b.dataset.climbSpan;inspect(s.climbTime)})
 $$('[data-climb-fix]').forEach(b=>b.onclick=()=>inspect(points()[+b.dataset.climbFix]))
 $$('[data-climb-bin]').forEach(b=>b.onclick=()=>{s.climbPair=+b.dataset.climbBin;before()})
 $('#climb-cut').onchange=e=>{s.climbCut=+e.target.value;before()}
 $('#climb-shift').onchange=e=>{s.climbShift=+e.target.value;before()}
 const move=e=>{
  const box=chart.querySelector('svg').getBoundingClientRect()
  inspect(((e.clientX-box.left)*540/box.width-65)*climbEnd/456)
 }
 chart.onpointerdown=e=>{chart.setPointerCapture(e.pointerId);move(e)}
 chart.onpointermove=e=>{if(chart.hasPointerCapture(e.pointerId))move(e)}
 chart.onpointerup=e=>{move(e);chart.releasePointerCapture(e.pointerId)}
 inspect(s.climbTime)
 before()
}
