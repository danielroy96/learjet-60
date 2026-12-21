import {$,$$,icon,kv,warn,sourceLink,row,group} from './ui.js'
import {END,PEAK,FREEZE,MAXRATE,clock,sample,motion,fmt,turn,atmosphere,clamp} from './data.js'
export {sourceDialog} from './sources.js'
import {hypothesis,activateStudy} from './elevator.js'
const jump=(t,text,view='flight')=>`<button class="text-link" data-seek="${t}" data-to="${view}">${text}${icon('ArrowRight',14)}</button>`
const surface=[
 ['16:38','KDJT','090° 17 G27','8','5,500','26 / 23','Light rain'],
 ['16:53','KDJT','090° 20 G30','10','5,500','27 / 23','Light rain'],
 ['17:53','KDJT','080° 16 G28','10','6,000','26 / 23','Light rain'],
 ['17:55','KLNA','090° 12 G19','7','2,100','27 / 22','Nearby thunderstorm'],
 ['17:55','KF45','090° 8','5','2,700','25 / 23','Thunder nearby, rain & mist'],
 ['18:02','KDJT','080° 18 G24','8','4,800','26 / 23','Thunderstorm with light rain'],
 ['18:28','KDJT','100° 16 G22','2','3,000','26 / 23','Thunderstorm, heavy rain & mist']
]
function table(head,body){
 return '<div class="table"><table><thead><tr>'+head.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
function drawProfile(rows,key,focus,window,utc){
 let a=64090,b=END
 const x=t=>40+(t-a)/(b-a)*572
 const mode=key==='alt',max=mode?40000:65000
 const y=v=>180-v/max*150
 let pts=Array.from({length:240},(_,i)=>a+(b-a)*i/239)
 function path(fn,color){return '<polyline fill="none" stroke="'+color+'" stroke-width="2.3" stroke-linejoin="round" points="'+pts.map(t=>x(t).toFixed(1)+','+y(fn(sample(rows,t))).toFixed(1)).join(' ')+'"/>'}
 let svg='<svg viewBox="0 0 638 218" role="img" aria-label="Comparison of altitude or vertical speed sources over the final descent">'
 for(let i of [0,10000,20000,30000,40000,50000,60000]){
  if(i>max)break
  svg+='<path stroke="#303e50" stroke-dasharray="3 5" d="M40 '+y(i)+'h575"/><text x="6" y="'+(y(i)+4)+'">'+i/1000+'k</text>'
 }
 for(let t of [64100,64120,64140,64160])svg+='<text text-anchor="middle" x="'+x(t)+'" y="203">'+clock(t,utc)+'</text>'
 const t0=mode?FREEZE:MAXRATE
 svg+='<rect x="'+x(t0)+'" y="25" width="'+(x(b)-x(t0))+'" height="155" fill="#b995ee14"/>'
 svg+=path(p=>mode?p.baro:-p.rate,'#bd9cff')
 svg+=path(p=>mode?p.geo:Math.max(0,-motion(rows,p.t,window).vr),'#ffb657')
 const v=sample(rows,focus)
 svg+='<path d="M'+x(focus)+' 15V181" stroke="#ebf5ff"/><circle cx="'+x(focus)+'" cy="'+y(mode?v.geo:Math.max(0,-motion(rows,focus,window).vr))+'" r="4" fill="#ffb657"/>'
 return svg+'</svg>'
}
export function analysis(s,data){
 const r=data.rows,peak=sample(r,PEAK),p=atmosphere(data.profile,peak.geo+93,peak.gs,peak.track)
 const last=sample(r,END),airtime=END-PEAK,loss=peak.geo-last.geo
 $('#analysis').innerHTML=`<div class="report">
  <div class="eyebrow">1 November 2026 &nbsp; / &nbsp; Greenacres, Florida &nbsp; / &nbsp; ERA27MA026</div>
  <h1>What the flight data shows</h1>
  <p class="lead">The aircraft turned right as its descent accelerated. Two flight-tracking fields stopped reflecting the motion. Geometric altitude continued updating almost to ground level.</p>
  <div class="statrow">${row('GNSS height lost',fmt(loss)+' <small>ft</small>')+row('Elapsed time',fmt(airtime,2)+' <small>s</small>')+row('Track change','+191<small>°</small>')+row('Mean descent rate',fmt(loss*60/airtime)+' <small>ft/min</small>')}</div>
  <p class="fine">From the last 35,450 ft pressure sample at ${clock(PEAK,s.utc,true)} to the last fix at ${clock(END,s.utc,true)} ${s.utc?'UTC':'EST'}. Height loss uses geometric endpoints only.</p>
  ${hypothesis(s,data)}
  <div class="study">
   <article>
    <div class="section-title"><h2>Two channels, one descent</h2>${group([['alt','Altitude'],['rate','Descent rate']],'series','alt')}</div>
    <div id="graph"></div>
    <div class="graph-legend"><span class="swatch path" id="g1"></span><span class="swatch pressure" id="g2"></span></div>
    <label class="slider">Inspect a time <output id="read-time"></output><input id="focus" type="range" min="64090" max="${END}" step="0.01" value="64167.75"></label>
    <label class="slider">Rate window <output id="read-window"></output><input id="window" type="range" min="3" max="15" step="1" value="5"></label>
    <div id="calc"></div>
   </article>
   <article><h2>Why the trace appears to level off</h2>
    <p>The broadcast rate reached −32,640 ft/min at 17:49:05.39 UTC. The format cannot encode a larger descent. About 18 seconds later the pressure altitude stopped at 8,750 ft.</p>
    <p>Over the remaining 9.69 seconds, GNSS fell from 9,475 to 325 ft. That is about <b>56,700 ft/min</b> on average, consistent in scale with the NTSB’s calculation above 50,000 ft/min. The apparent plateau is unreliable.</p>
    ${jump(FREEZE,'Inspect the plateau')}
    <h3>Groundspeed tells only part of the story</h3>
    <p>After peaking at 506.7 kt the horizontal speed more than halved. The vertical component was still increasing overall. Combining the two gives an approximate earth-relative speed. It cannot establish airspeed or structural loads.</p>
    ${sourceLink('track','Compare clocks & data sources')}
   </article>
  </div>
  <article class="clock-note">
   <div><h2>The last fix and the impact point</h2>
   <p>The archive ends about 44 m southeast of the NTSB site coordinate. The last reported navigation integrity category dropped to zero. That distance is approximate and cannot establish the final motion or heading.</p>
   <p>The report places the 325 ft sample 9.25 seconds later than adsb.lol. ATC times use the NTSB clock without correction. The replay ends at the archived fix and does not extend to a guessed impact time.</p>
   ${jump(END,'Open the final sample')}</div>
   <div>${kv('FR24 last position','17:49:31.540')+kv('FR24 last velocity','17:49:32.166')+kv('adsb.lol final fix','17:49:32.750')+kv('NTSB final fix','17:49:42')+kv('Impact time · UTC','Unresolved')}</div>
  </article>
  <div class="study equal">
   <article><h2>Storm structure along the track</h2>
    <p>At the position near 17:48:17 UTC the KAMX volume shows 56 dBZ around 8,943 ft, compared with 25.5 dBZ in the beam centered near 39,187 ft. The higher beam passed this azimuth almost three minutes after the lower one. A strong column return cannot be assigned to the jet’s height.</p>
    <div class="bars">${data.section[477].slice(0,8).reverse().map(([h,z,t])=>`<div><span>${fmt(h)} ft</span><i style="width:${z/1.25}%"></i><b>${z/2}</b></div>`).join('')}</div>
    <p class="fine">Beam centers above MSL and reflectivity in dBZ. Nearest gates at the exact along-track location may differ from map grid cells.</p>
    <p>GOES-19 recorded 14 quality-screened flash centroids within 10 km of that position between 17:44 and 17:49 UTC. Lightning nearby does not establish a strike.</p>
    ${jump(PEAK,'Inspect the radar volume','weather')}
   </article>
   <article>
    <h2>Aircraft performance in context</h2>
    <p>At the end of the brief climb, the pressure reading remained 1,550 ft below the cleared FL370. Geometric height was already 37,300 ft. A clearance to a flight level uses pressure altitude.</p>
    <p>Using the 18 UTC HRRR column at a height of about 37,393 ft MSL gives roughly ${fmt(p.temp,1)} °C. Subtracting its horizontal wind from the observed velocity gives a near-level reference of <b>${fmt(p.tas)} kt true airspeed, Mach ${p.mach.toFixed(2)}</b>. The published type reference is M 0.81. The interactive dynamic pressure study above includes the vertical velocity and the time-varying local wind. Both estimates depend on modelled conditions.</p>
    <h3>How bank changes lift demand</h3>
    <p>In a steady, coordinated <b>level</b> turn, lift must rise to hold altitude. Explore the effect of bank and a hypothetical loss of maximum lift coefficient.</p>
    <label class="slider">Bank angle <output id="bankVal"></output><input type="range" id="bank" min="0" max="70" value="60"></label>
    <label class="slider">Maximum lift coefficient loss <output id="lossVal"></output><input type="range" id="loss" min="0" max="35" value="0"></label>
    <div class="statrow" id="turn"></div>
    <p class="fine">The crew’s 60° bank report was during a descent. These level-turn equations cannot recover the accident load factor, stall margin or ice accumulation.</p>
    ${sourceLink('aircraft','Aircraft & aerodynamics references')}
   </article>
  </div>
  <article><h2>Local weather observations</h2>
   <p>The NTSB lists daylight and instrument meteorological conditions. KDJT, 3.2 NM away, recorded 30.06 inHg at 17:53 UTC. These surface observations cannot describe the air at FL350.</p>
   ${table(['UTC','Station','Wind · kt','Visibility · mi','Ceiling · ft AGL','Temp / dew · °C','Conditions'],surface)}
   <p>The weather compilation also reproduces a 17:45 UTC Learjet 60 pilot report of light clear ice at FL350 and −46 °C, and a regional convective advisory valid to 17:55 UTC. These are secondary records. The crew’s ice report does not determine ice type or quantity on any particular surface.</p>
   <details><summary>HRRR vertical profile · 18 UTC</summary>${table(['hPa','Height · ft','Temp · °C','RH · %','East wind · kt','North wind · kt'],data.profile.slice().reverse())}</details>
   ${sourceLink('weather','Weather observations & sources')}
  </article>
  <article><h2>What remains unresolved</h2>
   <p>Three left elevator pieces were recovered at two locations. Other fragments include delta fin and aileron skin. Recovery positions alone cannot establish whether a part separated before or after the upset. Wind, fall time, shape and tumbling affect drift.</p>
   <p>The available records do not resolve pilot inputs, angle of attack, aircraft loading, instantaneous wind, system status or the sequence of structural damage. The NTSB has not determined probable cause.</p>
   <button class="text-link" data-page="site">Explore the recovery locations ${icon('ArrowRight',14)}</button>
  </article>
  <article><details><summary>Equations, assumptions and precision</summary>
  <p>Let h be GNSS height in feet and t be seconds. We use 60 × Δh / Δt for vertical speed, selecting endpoints half a window either side and shortening the interval at the trace boundaries. Quantization, system latency and endpoint choice affect the result.</p>
  <p>With ground speed G and vertical speed w converted to m/s, the flight-path angle is atan2(w, G) and the speed magnitude is √(G² + w²). The result combines a smoothed vertical velocity with instantaneous horizontal velocity.</p>
  <p>For the near-level example, resolve G by true track into east and north components. Subtract the interpolated HRRR wind vector at one grid column. Divide the resulting magnitude in m/s by √(1.4 × 287.05 × T), where T is model temperature in kelvin. The example assumes negligible vertical motion. Storm gusts, local vertical winds and time variation remain unknown.</p>
  <p>The level-turn model holds mass, configuration and density fixed. For bank φ, n = 1 / cos φ. At maximum lift, L = ½ ρ V² S Cᴸmax. For a fractional loss f, stall-speed ratio relative to wings level and undamaged is √(n / (1 − f)). This illustrative slider does not model high-altitude buffet or provide operating guidance.</p></details></article>
  <p class="fine">Independent reconstruction · Preliminary evidence · December 21, 2026</p>
 </div>`
 activateStudy(s,data)
 let key='alt'
 function update(){
  const t=+$('#focus').value,win=+$('#window').value
  const a=sample(r,t),m=motion(r,t,win)
  $('#read-time').textContent=clock(t,s.utc,true)+(s.utc?' UTC':' EST')
  $('#read-window').textContent=win+' s'
  $('#graph').innerHTML=drawProfile(r,key,t,win,s.utc)
  $('#g1').textContent=key==='alt'?'GNSS · ft':'Derived · ft/min'
  $('#g2').textContent=key==='alt'?'Pressure · ft':'Rate field · ft/min'
  $('#calc').innerHTML=kv('GNSS / pressure',fmt(a.geo)+' / '+fmt(a.baro)+' ft')+kv('Derived vertical speed',fmt(m.vr)+' ft/min')+kv('Flight-path angle',fmt(m.slope,1)+'°')+kv('Earth-relative speed','≈ '+fmt(m.combined)+' m/s')+jump(t,'Replay this time')
 }
 function lift(){
  let phi=+$('#bank').value,loss=+$('#loss').value,result=turn(phi,loss)
  $('#bankVal').textContent=phi+'°';$('#lossVal').textContent=loss+'%'
  $('#turn').innerHTML=row('Required lift',result.load.toFixed(2)+'<small> × weight</small>')+row('Stall speed','+'+fmt((result.stall-1)*100,1)+'<small>%</small>')
 }
 $$('[data-series]').forEach(b=>b.onclick=()=>{key=b.dataset.series;$$('[data-series]').forEach(c=>c.classList.toggle('active',b===c));update()})
 $('#focus').oninput=$('#window').oninput=update;$('#bank').oninput=$('#loss').oninput=lift;lift();update()
}
