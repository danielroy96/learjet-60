import {clock,fmt,clamp} from './data.js'
import {$,$$,kv,link,icon,group} from './ui.js'
import {airComparison,loadStart,loadEnd,loadProfile} from './operating.js'

const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const moments=(d)=>[[loadStart,'Crest'],[64119,'Overspeed call'],[d.elevator.pair.latePair[0].release,'Later pair test'],[64162,'Last call']]
export function loadCard(s,d){
 const start=airComparison(d,64097),late=airComparison(d,64162)
 return `<article class="load-card">
 <h2>How fast was the jet moving through the air?</h2>
 <p>We combined horizontal and vertical motion, then subtracted the model wind. In the base model, the jet starts its descent below the published Mach limit and accelerates through it.</p>
 <button class="text-link" data-study="exposure">Compare all eight release estimates ${icon('ArrowRight',14)}</button>
 <div class="section-title">${group([['mach','Speed limit'],['q','Dynamic pressure']],'aero-plot',s.aeroPlot)}</div>
 <div id="aero-plot"></div>
 <div class="graph-legend" id="aero-legend"></div>
 <label class="slider">Inspect time <output id="aero-at"></output><input type="range" id="aero-time" min="${loadStart}" max="${loadEnd}" value="${s.aeroTime}" step="0.05"></label>
 <div class="aero-jumps">${moments(d).map(([t,name])=>'<button data-aero-time="'+t+'">'+name+'</button>').join('')}</div>
 <div id="aero-metrics"></div>
 <label class="slider">Extra wind along flight path <output id="bias-at"></output><input type="range" id="aero-bias" min="-30" max="30" step="1" value="${s.aeroBias}"></label>
 <div class="section-title"><span>Height change over</span>${group([3,5,8,10,15].map(t=>[t,t+' s']),'aero-seconds',s.aeroSeconds)}</div>
 <p class="fine" id="limit-crossing"></p>
 <button class="text-link" id="aero-reset">${icon('RotateCcw',13)} Reset wind and time window</button>
 <details><summary>How to read this comparison</summary>
 <p>Positive extra wind travels with the aircraft. The slider tests the effect of an unmeasured local wind along the estimated air path. It cannot reproduce the effect of a gust on the jet.</p>
 <p>The type schedule uses Mach at the higher levels and indicated knots below about 26,750 ft. We use pressure altitude to convert the lower limits to Mach, assuming zero instrument and position errors. Calibrated speed is an estimate. We have no cockpit speed reading or Mach trim status. The plot ends just before the pressure altitude stops updating.</p>
 <p>At fixed area and aerodynamic coefficient, force is proportional to dynamic pressure. With the base wind and a five-second window the estimate rises from ${fmt(start.q,1)} to ${fmt(late.q,1)} kPa between 17:48:17 and 17:49:22 UTC, about ${fmt(late.q/start.q,1)} times the starting value. This does not establish local loads or a failure threshold.</p>
 <p>${link(docs+'airspeed.md','Equations and checks')} · ${link(docs+'control-surfaces.md','Type schedule')}</p></details>
 </article>`
}
export function bindLoadCard(s,d){
 const slider=$('#aero-time'),bias=$('#aero-bias')
 const plot=$('#aero-plot')
 const zone=s.utc?'UTC':'EST'
 const X=t=>38+(t-loadStart)/(loadEnd-loadStart)*434
 const isMach=()=>s.aeroPlot==='mach'
 const Y=q=>isMach()?167-(q-.5)*245:167-q*2.5
 const pos=(a,k)=>X(a.t).toFixed(2)+','+Y(a[k]).toFixed(2)
 function read(){
  const a=airComparison(d,s.aeroTime,s.aeroBias,s.aeroSeconds)
  const h=clock(a.t,s.utc,true)+' '+zone
  slider.value=a.t
  $('#aero-at').textContent=h
  slider.setAttribute('aria-valuetext',h)
  $('#aero-cursor').setAttribute('transform','translate('+X(a.t)+' 0)')
  $('#aero-current').setAttribute('cy',Y(a[s.aeroPlot]))
  for(const b of $$('[data-aero-time]'))b.setAttribute('aria-pressed',String(+b.dataset.aeroTime===a.t))
  const limit=a.limit.mach?'Mach '+fmt(a.limit.mach,2):fmt(a.limit.kias)+' kt indicated'
  const model=a.mach<1?fmt(a.mach,3):'≥ 1 · outside model'
  $('#aero-metrics').innerHTML=kv('Pressure altitude',fmt(a.ft)+' ft')+kv('Estimated Mach',model)+kv('Nominal operating limit',limit)+kv('True airspeed',fmt(a.knots)+' kt')+kv('Calibrated speed estimate',a.calibrated==null?'Unavailable':fmt(a.calibrated)+' kt')+kv('Dynamic pressure',fmt(a.q,1)+' kPa')+kv('Model temperature',fmt(a.temp-273.15,1)+' °C')+
   '<button class="text-link" data-seek="'+a.t+'">Replay this time '+icon('ArrowRight',14)+'</button>'
 }
 function draw(){
  const profile=loadProfile(d,s.aeroBias,s.aeroSeconds)
  const mach=isMach(),ticks=mach?[.5,.6,.7,.8,.9,1,1.1]:[0,20,40,60]
  const line=(k,color,style='')=>'<polyline points="'+profile.map(a=>pos(a,k)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.4" '+style+'/>'
  const first=profile.find(p=>p.mach>=p.reference)
  const supersonic=mach&&profile.some(p=>p.mach>=1)
  const stamp=first?clock(Math.round(first.t),s.utc)+' '+zone:''
  const text=first===profile[0]?'Already above the reference at the start of the plot.':first?'First model sample at or above the reference around '+stamp+'.':'All samples below the reference.'
  $('#limit-crossing').textContent=text+' Wind uncertainty, instrument errors and clock differences prevent precise timing.'+(supersonic?' This trial exceeds the subsonic model’s range. It provides no evidence of supersonic flight.':'')
  $('#bias-at').textContent=(s.aeroBias>0?'+':'')+s.aeroBias+' m/s'
  bias.value=s.aeroBias
  $$('[data-aero-plot]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.toggle('active',b.dataset.aeroPlot===s.aeroPlot))))
  $$('[data-aero-seconds]').forEach(b=>b.setAttribute('aria-pressed',String(b.classList.toggle('active',+b.dataset.aeroSeconds===s.aeroSeconds))))
  $('#aero-legend').innerHTML=mach?'<span class="swatch speed">Estimated Mach</span><span class="swatch path">Operating reference</span>':'<span class="swatch speed">Modelled dynamic pressure · kPa</span>'
  const header=mach?'Estimated Mach and nominal operating limit':'Estimated dynamic pressure in kilopascals'
  plot.innerHTML=`<svg viewBox="0 0 490 198" role="img" aria-label="${header} over time">
   ${supersonic?'<rect x="38" y="14" width="434" height="31" fill="#db715d25"/>':''}
   ${ticks.map(q=>'<path stroke="#334459" stroke-dasharray="3 4" d="M38 '+Y(q)+'H472"/><text x="30" y="'+(Y(q)+4)+'" text-anchor="end">'+fmt(q,mach?1:0)+'</text>').join('')}
   ${[64100,64120,64140,64160].map(t=>'<text x="'+X(t)+'" y="188" text-anchor="middle">'+clock(t,s.utc)+'</text>').join('')}
   ${line(s.aeroPlot,'#65dce0')}${mach?line('reference','#ffb656','stroke-dasharray="5 3"'):''}
   <g id="aero-cursor"><path stroke="white" d="M0 14V167"/><circle id="aero-current" r="4.5" stroke="#112336" fill="#8ff8ff"/></g></svg>`
  read()
 }
 function seek(t){s.aeroTime=clamp(Math.round(t*20)/20,loadStart,loadEnd);read()}
 function drag(e){
  const box=plot.querySelector('svg').getBoundingClientRect()
  seek(loadStart+((e.clientX-box.left)*490/box.width-38)/434*(loadEnd-loadStart))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);drag(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))drag(e)}
 slider.oninput=()=>seek(+slider.value)
 bias.oninput=()=>{s.aeroBias=+bias.value;draw()}
 $('#aero-reset').onclick=()=>{s.aeroSeconds=5;s.aeroBias=0;draw()}
 for(const b of $$('[data-aero-time]'))b.onclick=()=>seek(+b.dataset.aeroTime)
 for(const b of $$('[data-aero-plot]'))b.onclick=()=>{s.aeroPlot=b.dataset.aeroPlot;draw()}
 for(const b of $$('[data-aero-seconds]'))b.onclick=()=>{s.aeroSeconds=+b.dataset.aeroSeconds;draw()}
 draw()
}
