import './report.css'
import './descentProfile.css'
import {studyFields,clearStudyFields} from './controls/analysis/fields.js'
import {$,icon,kv,warn,sourceLink,row} from './ui.js'
import {END,PEAK,FREEZE,MAXRATE,radarSection,clock,sample,motion,fmt,turn,atmosphere,clamp} from './data.js'
import {sweepCard,bindSweeps} from './sweeps.js'
import {windStudy,bindWind} from './winds.js'
import {guidanceCard,bindGuidance} from './guidance.js'
import {nearbyStudy,bindNearby} from './nearby.js'
import {opticalStudy,bindOptical} from './optical.js'
import {bindGroups} from './groupStudy.js'
import {reportOverview,independentStudy} from './report.js'
import {bindStudy,unbindStudy} from './controls/paper/index.js'
import {bindGuide,unbindGuide} from './guide.js'
import {receiverStudy,bindReceivers} from './quality.js'
import {renderControls,clearControls} from './controls/render.js'
import BankStudy from './controls/analysis/BankStudy.vue'
import ElevatorImage from './controls/analysis/ElevatorImage.vue'
import ImpactEvidence from './controls/site/ImpactEvidence.vue'
import AirportStudy from './controls/analysis/AirportStudy.vue'
import {shallowReactive} from 'vue'
import {beamStudy} from './radar.js'
import {pressureStudy,bindPressure} from './pressure.js'
import {gapStudy,bindGap} from './gap.js'
import {clockCheck,bindClockCheck} from './timeCheck.js'
import {visibleStudy,bindVisibleStudy} from './visibleStudy.js'
import {heightMessages,bindHeightMessages} from './heightMessages.js'
import {releaseAirStudy,bindReleaseAir} from './releaseAir.js'
import {radarClock,bindRadarClock} from './radarClock.js'
import {areaStudy,bindAreaStudy} from './radarArea.js'
import {cloudStudy,bindCloudStudy} from './cloudStudy.js'
import {hypothesis,activateStudy,clearElevator} from './elevator.js'
const jump=(t,text,view='flight')=>`<button class="text-link" data-seek="${t}" data-to="${view}">${text}${icon('ArrowRight',14)}</button>`
import {observationsStudy} from './observations.js'
function table(labelId,head,body){
 return '<div class="table" tabindex="0" role="region" aria-labelledby="'+labelId+'"><table><thead><tr>'+head.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+body.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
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
// The report is always rebuilt from the selected inputs. Release its Vue
// controls and any queued disclosure handlers when leaving or replacing it.
export function unmountAnalysis(){
 const host=$('#analysis')
 if(!host.firstChild)return
 unbindGuide()
 unbindStudy()
 clearControls($('#bank-model'))
 clearControls($('#airport-model'))
 clearControls($('#video-model'))
 clearControls($('#silhouette-model'))
 clearElevator()
 clearStudyFields(host)
 for(const details of host.querySelectorAll('details'))details.ontoggle=null
 host.replaceChildren()
}

export function analysis(s,data){
 const r=data.rows,peak=sample(r,PEAK),p=atmosphere(data.profile,peak.geo+93,peak.gs,peak.track)
 const beamTime=Math.round(PEAK),beams=radarSection(data.section,beamTime)
 const strongest=beams.reduce((a,b)=>a[1]>=b[1]?a:b)
 const altitude=sample(r,beamTime).geo+93
 const closest=beams.reduce((a,b)=>Math.abs(a[0]-altitude)<Math.abs(b[0]-altitude)?a:b)
 const fix=sample(r,beamTime)
 const nearby=data.lightning.filter(([t,lat,lon])=>t>=63840&&t<64140&&Math.hypot(110.8*(lat-fix.lat),99.6*(lon-fix.lon))<=10).length
 unmountAnalysis()
 $('#analysis').innerHTML=`<div class="report">
  ${reportOverview(s,data)}
  <div class="guide" role="navigation" aria-label="Analysis sections"></div>
  ${independentStudy(s,data)}
  ${hypothesis(s,data)}
  ${releaseAirStudy(s)}
  <div class="study" id="channels">
   <article>
    <div class="section-title"><h2>Altitude and vertical speed</h2><div data-control="series"></div></div>
    <div id="graph"></div>
    <div class="graph-legend"><span class="swatch path" id="g1"></span><span class="swatch pressure" id="g2"></span></div>
    <label class="slider">Inspect a time <output id="read-time"></output><span data-control="focus"></span></label>
    <label class="slider">Rate window <output id="read-window"></output><span data-control="window"></span></label>
    <div id="calc"></div>
   </article>
   <article><h2>Limits of the reported altitude and rate fields</h2>
    <p>The replay’s geometric rate field first shows −32,640 ft/min at 17:49:04.08 UTC and the barometric field at 17:49:05.39. This is a reporting limit. About 18 seconds later the pressure altitude starts repeating at 8,750 ft.</p>
    <button class="text-link" data-study="heights">Compare five directly reported heights ${icon('ArrowRight',14)}</button>
    <p>Over the remaining 9.69 seconds, GNSS fell from 9,475 to 325 ft. That is about <b>56,700 ft/min</b> on average, consistent in scale with the NTSB’s calculation above 50,000 ft/min. The apparent plateau is unreliable.</p>
    ${jump(FREEZE,'Inspect the plateau')}<br>
    <button class="text-link" data-study="pressure">Compare heights with the atmosphere ${icon('ArrowRight',14)}</button>
    <h3>Horizontal and vertical velocity components</h3>
    <p>After peaking at 506.7 kt the horizontal speed more than halved. The vertical component was still increasing overall. Combining the two gives an approximate earth-relative speed. It cannot establish airspeed or structural loads.</p>
    ${sourceLink('track','Compare clocks & data sources')}
   </article>
  </div>
  <article class="clock-note">
   <div><h2>Final position and impact site</h2>
   <p>The archive ends about 44 m southeast of the NTSB site coordinate. The last reported navigation integrity category dropped to zero. That distance is approximate and cannot establish the final motion or heading.</p>
   <p>The report places the 325 ft sample 9.25 seconds later than adsb.lol. ATC times use the NTSB clock without correction. The final 0.36 seconds of the replay are a projection to nose contact on the archive clock. The time of impact remains undetermined.</p>
   ${jump(END,'Open the final sample')}</div>
   <div>${kv('FR24 last position','17:49:31.540')+kv('FR24 last velocity','17:49:32.166')+kv('adsb.lol final fix','17:49:32.750')+kv('NTSB final fix','17:49:42')+kv('Impact time · UTC','Unresolved')}</div>
   ${pressureStudy(s,data)}
   ${gapStudy(s)}
   <details class="timing-test" id="video-test">
    <summary>Video evidence · What does the image establish?</summary>
    <div id="video-model"></div>
   </details>
   <details class="timing-test" id="silhouette-test">
    <summary>Aircraft outline · Could a camera resolve the elevator sections?</summary>
    <div id="silhouette-model"></div>
   </details>
   ${clockCheck(s)}
   <details class="timing-test" id="airport-test">
    <summary>Airport noise monitors · Can the impact time be identified?</summary>
    <div id="airport-model"></div>
   </details>
   ${receiverStudy(s,data)}
   ${heightMessages(s,data)}
  </article>
  <div class="study equal" id="storm">
   <article><h2>Storm structure along the track</h2>
    <p>At the ${clock(beamTime,true)} UTC position, the highest sampled return was <b>${strongest[1]/2} dBZ near ${fmt(strongest[0])} ft</b>. The nearest beam to the aircraft’s height recorded ${closest[1]/2} dBZ near ${fmt(closest[0])} ft. Its ray passed this location ${fmt((closest[2]-strongest[2])/10)} seconds after the stronger return.</p>
    <div class="bars beam-bars">${beams.filter(([h])=>h<=41000).reverse().map(([h,z,t])=>`<div><span>${fmt(h)} ft</span><i style="width:${Math.max(0,z/1.25)}%"></i><b>${z===-100?'—':z/2}</b><time>${clock(t/10,true)}</time></div>`).join('')}</div>
    <p class="fine">KAMX beam centers above MSL, reflectivity in dBZ and UTC time of each ray. Nearest gates at the exact along-track location may differ from map grid cells.</p>
    <p>GOES-19 recorded ${nearby} quality-screened flash centroids within 10 km of that position between 17:44 and 17:49 UTC. That count uses a fixed location.</p>
    <button class="text-link" data-study="lightning">Compare flashes with the moving jet ${icon('ArrowRight',14)}</button><br>
    <button class="text-link" data-study="area">Compare radar coverage around the high point ${icon('ArrowRight',14)}</button><br>
    <button class="text-link" data-study="guidance">Compare the radar with turbulence reports ${icon('ArrowRight',14)}</button><br>
    ${jump(beamTime,'Inspect the radar volume','weather')}
   </article>
   <article>
    <h2>Aircraft performance in context</h2>
    <p>At the end of the brief climb, the pressure reading remained 1,550 ft below the cleared FL370. Geometric height was already 37,300 ft. A clearance to a flight level uses pressure altitude.</p>
    <p>Using the 18 UTC HRRR column at a height of about 37,393 ft MSL gives roughly ${fmt(p.temp,1)} °C. Subtracting its horizontal wind from the observed velocity gives a near-level reference of <b>${fmt(p.tas)} kt true airspeed, Mach ${p.mach.toFixed(2)}</b>. The published type reference is M 0.81. The interactive dynamic pressure study above includes the vertical velocity and the time-varying local wind. Both estimates depend on modelled conditions.</p>
    <h3>How bank changes lift demand</h3>
    <p>In a steady, coordinated <b>level</b> turn, lift must rise to hold altitude. Explore the effect of bank and a hypothetical loss of maximum lift coefficient.</p>
    <label class="slider">Bank angle <output id="bankVal"></output><span data-control="bank"></span></label>
    <label class="slider">Maximum lift coefficient loss <output id="lossVal"></output><span data-control="loss"></span></label>
    <div class="statrow" id="turn"></div>
    <p class="fine">The crew’s 60° bank report was during a descent. These level-turn equations cannot recover the accident load factor, stall margin or ice accumulation.</p>
    ${sourceLink('aircraft','Aircraft & aerodynamics references')}
   </article>
  </div>
  ${nearbyStudy(s,data)}
  ${guidanceCard()}
  ${opticalStudy(data)}
  ${cloudStudy(s,data)}
  ${visibleStudy(s)}
  ${beamStudy(data)}
  ${areaStudy(s)}
  ${radarClock(s,data)}
  ${sweepCard(s,data)}
  ${windStudy(s,data)}
  ${observationsStudy()}
  <article>
   <details><summary id="wind-profile">HRRR vertical profile · 18 UTC</summary>${table('wind-profile',['hPa','Height · ft','Temp · °C','RH · %','East wind · kt','North wind · kt'],data.profile.slice().reverse())}</details>
   ${sourceLink('weather','Weather observations & sources')}
  </article>
  <article id="unknown"><h2>Unresolved issues</h2>
   <p>Three left elevator pieces were recovered at two locations. Other fragments include delta fin and aileron skin. Recovery positions alone cannot establish whether a part separated before or after the upset. Wind, fall time, shape and tumbling affect drift.</p>
   <p>The available records do not resolve pilot inputs, angle of attack, aircraft loading, instantaneous wind, system status or the sequence of structural damage. The NTSB has not determined probable cause.</p>
   <button class="text-link" data-page="site">Explore the recovery locations ${icon('ArrowRight',14)}</button>
  </article>
  <div class="paper-actions"><button class="text-link" data-study="report">Independent accident study ${icon('ArrowRight',14)}</button><button class="text-link" data-study="methods">Equations and worked values ${icon('ArrowRight',14)}</button></div>
  <p class="fine">Independent reconstruction · Preliminary evidence · December 23, 2026</p>
 </div>`
 const ui=studyFields($('#analysis'))
 bindStudy(s,data,()=>analysis(s,data))
 const settings=shallowReactive(s)
 renderControls($('#video-model'),ImpactEvidence,{data,mode:'video',settings})
 renderControls($('#silhouette-model'),ElevatorImage,{record:data['elevator-image'],settings})
 renderControls($('#airport-model'),AirportStudy,{data,utc:s.utc,settings})
 renderControls($('#bank-model'),BankStudy,{data,utc:s.utc,settings})
 activateStudy(s,data,ui)
 bindGroups(s,data,ui)
 bindPressure(s,data,ui)
 bindGap(s,data,ui)
 bindClockCheck(data,ui)
 bindReceivers(data,ui)
 bindWind(s,data,ui)
 bindOptical(s,data,ui)
 bindNearby(s,data,ui)
 bindGuidance(s,data,ui)
 bindCloudStudy(s,data,ui)
 bindVisibleStudy(s,data,ui)
 bindAreaStudy(s,data,ui)
 bindRadarClock(s,data,ui)
 bindReleaseAir(s,data,ui)
 bindHeightMessages(s,data,ui)
 bindSweeps(s,data,ui)
 let key='alt'
 ui.choice('series','Flight profile',[['alt','Altitude'],['rate','Descent rate']],key,id=>{key=id;update()})
 const focus=ui.range('focus','Profile time',{min:64090,max:END,step:.01,value:64167.75})
 const span=ui.range('window','Vertical speed interval in seconds',{min:3,max:15,value:5})
 const bank=ui.range('bank','Bank angle in degrees',{min:0,max:70,value:60})
 const loss=ui.range('loss','Maximum lift coefficient loss in percent',{min:0,max:35,value:0})
 function update(){
  const t=focus.valueAsNumber,win=span.valueAsNumber
  const a=sample(r,t),m=motion(r,t,win)
  const time=clock(t,s.utc,true)+(s.utc?' UTC':' EST')
  $('#read-time').textContent=time
  focus.setAttribute('aria-valuetext',time)
  $('#read-window').textContent=win+' s'
  $('#graph').innerHTML=drawProfile(r,key,t,win,s.utc)
  $('#g1').textContent=key==='alt'?'GNSS · ft':'Derived · ft/min'
  $('#g2').textContent=key==='alt'?'Pressure · ft':'Rate field · ft/min'
  $('#calc').innerHTML=kv('GNSS / pressure',fmt(a.geo)+' / '+fmt(a.baro)+' ft')+kv('Derived vertical speed',fmt(m.vr)+' ft/min')+kv('Flight-path angle',fmt(m.slope,1)+'°')+kv('Earth-relative speed','≈ '+fmt(m.combined)+' m/s')+jump(t,'Replay this time')
 }
 function lift(){
  const phi=bank.valueAsNumber,reduction=loss.valueAsNumber,result=turn(phi,reduction)
  $('#bankVal').textContent=phi+'°';$('#lossVal').textContent=reduction+'%'
  $('#turn').innerHTML=row('Required lift',result.load.toFixed(2)+'<small> × weight</small>')+row('Stall speed','+'+fmt((result.stall-1)*100,1)+'<small>%</small>')
 }
 focus.oninput=span.oninput=update
 bank.oninput=loss.oninput=lift
 lift()
 update()
 bindGuide(s)
}
