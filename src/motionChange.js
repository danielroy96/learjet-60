import {$,$$,group,icon,link} from './ui.js'
import {clock,clamp,fmt} from './data.js'
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/motion-change.md'
const trials=[['middle','1 · Middle'],['shared','1 + 5 · Shared'],['outboard','5 · Outer']]
const labels={speed:['Groundspeed','kt'],track:['Track','°'],height:['GNSS height','m'],position:['Position','m']}
export const changeChannels=Object.keys(labels)
export const changeWidths=[4,6,8]
export const normaliseChange=t=>clamp(Math.round(t*4)/4,64126,64154)
const errorRatio=(row,i)=>row[i+1]/row[i]
const signed=(n,d=2)=>fmt(n,d).replace('-','−')
const time=(t,s)=>clock(t,s.utc,true)+(s.utc?' UTC':' EST')

export function motionResult(s,file){
 const rows=file.rows[s.changeWidth],index=(s.changeTime-file.start)/file.step
 const row=rows[index]
 const channel=file.channels.indexOf(s.changeChannel)
 const trial=trials.find(([k])=>file.times[k]===s.changeTime)?.[0]??null
 const errors=file.channels.map((key,j)=>{
  const i=8+2*j
  return {key,smooth:row[i],joined:row[i+1],ratio:errorRatio(row,i)}
 })
 const ratios=rows.map(r=>errorRatio(r,8+2*channel))
 return {trial,row,errors,ratios,index,channel,check:trial&&file.checks[trial][s.changeWidth]}
}

// Only the three precomputed model fits can change release markers.
// Other times move the replay cursor on the normal eight-group fit.
export function replayChange(s,file){
 const {trial}=motionResult(s,file)
 s.t=s.changeTime
 s.piece=trial==='outboard'?5:1
 s.compare=trial==='shared'
 s.run=s.compare?'latePair':'main'
 s.range=3;s.speed=1;s.longFall=false;s.snap=false
 s.layer='none';s.flashes=false;s.releases=s.shedding=s.showAll=true
}
export function motionStudy(){
 return `<details class="limits-check" id="motion-check">
 <summary>Does the jet’s motion reveal when the elevator pieces came off?</summary>
 <p><b>No clear time stands out.</b> The descent was steepening. The jet was already turning right. A sudden change fits some measurements better, but the advantage shifts when we change the time span or the measurement.</p>
 <p>We removed one ADS-B fix at a time and predicted it from its neighbours. One curve changes smoothly. The other lets the turn rate or acceleration change abruptly at the selected time. The smaller error gives the closer prediction.</p>
 <div class="motion-picks">
  <div>Modelled release ${group(trials,'change-trial','shared')}</div>
  <div>Time on each side ${group(changeWidths.map(w=>[w,w+' s']),'change-width',6)}</div>
 </div>
 <div class="motion-layout">
  <section class="motion-errors">
   <div class="motion-grid"><span>Compare</span><span>Smooth</span><span>Joined</span><span>Ratio</span></div>
   ${changeChannels.map(key=>`<button class="motion-grid" data-change-channel="${key}"><span>${labels[key][0]}</span><span></span><span></span><span></span></button>`).join('')}
   <p class="fine">Select a row to plot its errors. A ratio below 1 means the joined curve predicts more closely. A ratio above 1 favours a smooth change.</p>
  </section>
  <section>
   <div class="motion-caption"><b id="change-name"></b><span>Joined ÷ smooth</span></div>
   <div id="change-plot"></div>
   <label class="slider">Test time <output id="change-stamp" for="change-slider"></output>
    <input type="range" id="change-slider" min="64126" max="64154" step=".25">
   </label>
  </section>
 </div>
 <div id="change-reading" aria-live="polite"></div>
 <button class="text-link" data-action="changeReplay">${icon('LocateFixed',15)}<span id="change-replay"></span>${icon('ArrowRight',14)}</button>
 <h3>Motion around the selected time</h3>
 <div id="change-trends"></div>
 <p class="fine">These are separate straight-line trends. Groundspeed measures horizontal motion. The stored vertical rates reach their encoding limit, so downward speed here comes from geometric height. The fit uses the original reports, including repeated values.</p>
 <details class="motion-notes"><summary>Could a real change go undetected?</summary>
  <p id="change-scale"></p>
  <p id="change-early"></p>
  <p>The measurements are correlated, and the aircraft track also went into the recovery model. These checks cannot confirm when a part came off, exclude earlier damage or give the probability of either sequence.</p>
  <button class="text-link" data-study="crest">Examine motion near the high point ${icon('ArrowRight',14)}</button>
 </details>
 <p class="fine">adsb.lol · root mean square errors · 0.25 s test grid. The three ticks mark model times, with no claim to that timing precision. ${link(method,'Calculations and sensitivity')} · ${link('./data/motion-change.json','Results')}</p>
 </details>`
}

const x0=64,x1=579
export function motionPlot(s,file,{ratios,index}){
 // Use a fixed domain per channel for all three windows.
 const [low,high]={speed:[.7,2.4],track:[.6,1.4],height:[.8,1.2],position:[.9,1.1]}[s.changeChannel]
 const x=t=>x0+(t-file.start)/(file.end-file.start)*(x1-x0)
 const y=v=>18+(high-v)/(high-low)*148
 const path=ratios.map((r,i)=>x(file.start+i*file.step).toFixed(2)+','+y(r).toFixed(2)).join(' ')
 const title=labels[s.changeChannel][0]+' error ratio at '+time(s.changeTime,s)+' is '+fmt(ratios[index],3)
 return `<svg viewBox="0 0 600 210" role="img" aria-label="${title}">
 ${[high,1,low].map(r=>`<text x="54" y="${y(r)+5}" text-anchor="end">${fmt(r,1)}</text>
 <path stroke="${r===1?'#88a4bc':'#304153'}" stroke-dasharray="${r===1?'6 4':'none'}" d="M${x0} ${y(r)}H${x1}"/>`).join('')}
 ${[file.start,file.start+14,file.end].map((t,i)=>`<text x="${x(t)}" y="201" text-anchor="${['start','middle','end'][i]}">${clock(t,s.utc)}</text>`).join('')}
 <polyline fill="none" stroke="#6ed8db" stroke-width="2.5" stroke-linejoin="round" points="${path}"/>
 ${trials.map(([k,name])=>`<path stroke="#a1b9ce" stroke-width="3" d="M${x(file.times[k])} 169v10"><title>${name} · ${time(file.times[k],s)}</title></path>`).join('')}
 <path stroke="#ffbc65" stroke-width="2" d="M${x(s.changeTime)} 12V179"/>
 <circle fill="#ffbc65" stroke="#111a25" stroke-width="2" r="6" cx="${x(s.changeTime)}" cy="${y(ratios[index])}"/>
 </svg>`
}

export function bindMotionChange(s,d){
 const file=d['motion-change'],slider=$('#change-slider'),plot=$('#change-plot')
 const trials=$$('[data-change-trial]'),widths=$$('[data-change-width]'),channels=$$('[data-change-channel]')
 const active=(el,value)=>{el.classList.toggle('active',value);el.setAttribute('aria-pressed',value)}
 function update(){
  const r=motionResult(s,file),{row,errors,trial,check,channel}=r
  for(const b of widths)active(b,+b.dataset.changeWidth===s.changeWidth)
  for(const b of trials)active(b,b.dataset.changeTrial===trial)
  for(const [i,b] of channels.entries()){
   const {key,smooth,joined,ratio}=errors[i],unit=labels[key][1]
   const value=n=>fmt(n,2)+(unit==='°'?'':' ')+unit
   b.children[1].textContent=value(smooth)
   b.children[2].textContent=value(joined)
   b.children[3].textContent=fmt(ratio,3)
   active(b,i===channel)
  }
  slider.value=s.changeTime
  slider.setAttribute('aria-valuetext',time(s.changeTime,s))
  $('#change-stamp').textContent=time(s.changeTime,s)
  $('#change-name').textContent=labels[s.changeChannel][0]
  plot.innerHTML=motionPlot(s,file,r)
  const delta=100*(errors[channel].ratio-1)
  const relative=Math.abs(delta)<.05?'changes the error by less than 0.05%':(delta<0?'reduces':'increases')+' the error by '+fmt(Math.abs(delta),1)+'%'
  const bracket=trial?file.checks[trial].bracket:null
  const note=bracket?`The two surrounding fixes are ${fmt(bracket[1]-bracket[0],2)} s apart, at ${clock(bracket[0],s.utc,true)} and ${time(bracket[1],s)}.`:'This is a comparison time. Replay keeps the separate release estimates.'
  const combined=check?` Allowing both gradual and abrupt change gives a ratio of ${fmt(check.combinedRatios[channel],2)} with one extra fitted term.`:''
  $('#change-reading').innerHTML=`<b>For ${labels[s.changeChannel][0]}, the joined curve ${relative}.</b> ${note}${combined}`
  $('#change-replay').textContent=trial==='shared'?'Replay the shared release':trial?'Replay group '+(trial==='middle'?'1':'5')+' at release':'See the jet at this time'
  const rows=[['Groundspeed change','kt/s',2],['Turn to the right','°/s',2],['Downward speed','m/s',0]]
  $('#change-trends').innerHTML=`<div><span>Linear trend</span><span>Before · ${row[0]} fixes</span><span>After · ${row[1]} fixes</span></div>`+rows.map(([name,unit,precision],k)=>`<div><span>${name}</span>${[2,3].map(offset=>`<span>${signed(row[2*k+offset],precision)} ${unit}</span>`).join('')}</div>`).join('')
  const demo=trial||'shared',sim=file.checks[demo][s.changeWidth].synthetic
  const early=file.checks.early[s.changeWidth].frRatios[0]
  $('#change-scale').innerHTML=`<b>Yes.</b> Using the real sample times around ${time(file.times[demo],s)}, we inserted a 1 m/s² step in vertical acceleration into a noiseless example. Over ${s.changeWidth} s each side the smooth prediction still missed by just ${fmt(sim[3][0],2)} m. The geometric reports come in 7.62 m steps. We have no measurement of the actual acceleration change at separation.`
  $('#change-early').textContent=`At the high point a 12.44 s gap leaves only two earlier fixes in these windows. The Flightradar24 file covers the gap. Using a +0.099 s clock shift and ${s.changeWidth} s on each side gives ratios of ${fmt(early[0],2)} for speed and ${fmt(early[1],2)} for track. Flightradar24 lacks comparable geometric heights. Both receivers can carry the same aircraft broadcasts.`
 }
 for(const b of widths)b.onclick=()=>{s.changeWidth=+b.dataset.changeWidth;update()}
 for(const b of trials)b.onclick=()=>{s.changeTime=file.times[b.dataset.changeTrial];update()}
 for(const b of channels)b.onclick=()=>{s.changeChannel=b.dataset.changeChannel;update()}
 slider.oninput=()=>{s.changeTime=+slider.value;update()}
 function move(e){
  const box=plot.getBoundingClientRect()
  const u=(600*(e.clientX-box.left)/box.width-x0)/(x1-x0)
  s.changeTime=normaliseChange(file.start+u*(file.end-file.start));update()
 }
 plot.onpointerdown=e=>{if(e.button===0){plot.setPointerCapture(e.pointerId);move(e)}}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))move(e)}
 plot.onpointerup=e=>{if(plot.hasPointerCapture(e.pointerId))slider.dispatchEvent(new Event('change',{bubbles:true}))}
 update()
}
