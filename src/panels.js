import {inCockpit} from './cockpit.js'
import {syncControls,updateDeckPanel} from './flightUi.js'
import {fromRoad} from './observer.js'
import {roadPanel,roadLink} from './observerPanel.js'
import {cutActive,cutPanel} from './separation.js'
import {casesFor,options} from './drift.js'
import {satelliteLayer,visibleLayer} from './visible.js'
import {visibleControls,showVisible} from './visiblePanel.js'
import {isMRMS} from './mrms.js'
import {mosaicControls,showMosaic} from './mosaicPanel.js'
import {areaPanel,focused} from './recoveryArea.js'
import {orderPanel,orderTelemetry} from './sequence.js'
import {eventLog,highlightEvents} from './eventLog.js'
import {rayPanel,beamAction} from './radar.js'
import {weatherPanel,weatherStatus} from './observations.js'
import {fragmentPanel,fragmentTelemetry} from './fragmentPanel.js'
import {btn,icon,$,kv,row,group,link,sourceLink,warn} from './ui.js'
import {sample,motion,fmt,clock,parts,END,PEAK,FREEZE,NIC,radarSection,radarIndex,scanTimes,scanNames,wxValue,atmosphere,colors,irColors} from './data.js'
export const metrics=[['geo','GNSS altitude','ft','ArrowUpDown'],['gs','Groundspeed','kt','Gauge'],['vs','Vertical speed','ft/min','ArrowDownRight'],['course','Ground track','°','Compass']]
const detailTitle=(ico,title,tail='')=>'<div class="section-title">'+icon(ico,18)+'<h2>'+title+'</h2>'+tail+'</div>'
const climateLegend=ir=>'<div class="palette">'+(ir?irColors:colors).map(c=>'<i style="background:'+c+'"></i>').join('')+'</div><div class="units">'+(ir?'<span>−80 °C</span><span>−40</span><span>0</span>':'<span>10 dBZ</span><span>26</span><span>42</span><span>58</span><span>74+</span>')+'</div>'
export function panel(s,data){
 renderPanel(s,data)
 // Some controls replace the side panel without rebuilding the scene.
 syncControls(s)
}
function renderPanel(s,data){
 if(cutActive(s))return cutPanel(s,data)
 if(fromRoad(s))return roadPanel(s,data)
 if(s.page==='fragments')return fragmentPanel(s,data)
 let aside=$('aside')
 if(s.page==='flight'){
  aside.innerHTML=`<div class="telemetry">
  ${detailTitle('Activity','Flight data','<button data-source="track" class="type" id="quality"></button>')}
  <div class="metrics">${metrics.map(([id,label,unit,ico])=>`<div><label>${icon(ico,14)}${label}</label><b id="${id}"></b> <small>${unit}</small></div>`).join('')}</div>
  <button class="coords" data-action="sample">${icon('Crosshair',15)}<span id="coords"></span>${icon('ChevronRight',14)}</button>
  <div class="quality-note"></div>
  <div class="flight-jumps"><button class="time-jump" data-action="records">${icon('Clock3',13)} Go to time or fix</button>
   <button class="time-jump" data-action="sequence" aria-pressed="${s.compare}">${icon(s.compare?'Radio':'ArrowUpDown',13)} ${s.compare?'Event log':'Elevator timing'}</button></div>
  </div>
  ${inCockpit(s)?'<div id="pilot-controls" class="flight-ui dark"></div>':s.compare?orderPanel(s,data):eventLog(s,data)+'<button class="panel-link" data-source="track">'+icon('Info',14)+'Timing & data limits '+icon('ChevronRight',14)+'</button>'}`
 }
 if(s.page==='weather'){
  aside.innerHTML=`<div class="scroll-pad">
  ${detailTitle('CloudLightning',satelliteLayer(s)?'Satellite':'Weather radar','<button class="log-parts" data-check="weatherParts" aria-pressed="'+s.weatherParts+'" title="Show or hide modelled separations on the weather timeline">'+icon(s.weatherParts?'Check':'Plus',13)+'Parts</button>')}
  ${s.weatherParts?'<button class="log-case" data-page="fragments" title="Change the separation scenario"><span>Model · '+options.find(([id])=>s.run===id)?.[1]+'</span>'+icon('ChevronRight',13)+'</button><div id="weather-release"></div>':''}
  <p>${isMRMS(s)?'NOAA · Multi-Radar Multi-Sensor':visibleLayer(s)?'GOES-19 · Visible red band · 0.64 µm':s.layer==='infrared'?'GOES-19 · Band 13':'Miami KAMX · NEXRAD Level II'}</p>
  <div class="weather-switch">${group([['radar','Miami'],['mrms','MRMS'],['infrared','Infrared'],['visible','Visible']],'layer',s.layer)}</div>
  ${isMRMS(s)?mosaicControls(s,data):''}
  ${visibleLayer(s)?visibleControls(s,data):'<div class="wx-legend">'+climateLegend(s.layer==='infrared')+'</div>'}
  <div id="wxdata"></div>
  ${s.weatherParts&&isMRMS(s)?'<div class="release-echo"></div>':''}
  ${isMRMS(s)?'<div class="mosaic-links"></div>':''}
  <button class="check-row" data-check="flashes">${icon('CloudLightning')}Lightning · last 60 s<i class="switch ${s.flashes?'on':''}"></i></button>
  <button class="text-link" data-study="lightning">Satellite lightning along the flight ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-study="clouds">Cloud ice at flight height ${icon('ArrowRight',14)}</button>
  <div class="rule"></div><h3>Radar near flight height</h3>
  <div id="ray-panel"></div>
  ${beamAction('Compare Miami and Melbourne')}<br>
  <button class="text-link" data-study="guidance">Turbulence and radar timing ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-study="nearby">Traffic and turbulence reports ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-study="sweeps">Palm Beach radar at the site ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-study="wind">Compare radar and model winds ${icon('ArrowRight',14)}</button>
  <div class="rule"></div><h3>${isMRMS(s)?'Single radar':'Vertical section'} · Miami</h3>
  ${!$('#scene').classList.contains('no-webgl')&&s.cam!=='orbit'&&!satelliteLayer(s)?'<button class="text-link" data-seek="'+s.t+'" data-to="weather" data-slice="1">Open 3D section '+icon('ArrowRight',14)+'</button>':''}
  <p>${isMRMS(s)?'These separate values come from a':'The chart and 3D section use a'} single volume starting at 17:45:48 UTC. Bands extend halfway between beam centres. The comparison above uses the closest ray in time across four volumes from each radar.</p>
  <div id="beam"></div>
  ${weatherPanel()}
  ${warn('Reflectivity measures returned energy. It cannot establish turbulence intensity, icing or what appeared on the cockpit display.')}
  ${sourceLink('weather','Weather sources & method')}</div>`
 }
 if(s.page==='aircraft'){
  aside.innerHTML=`<div class="scroll-pad">
   ${detailTitle('Plane','Learjet 60','<span class="type">60-271</span>')}
   <p>Built in 2004 · Registration N722BD</p>
   <img class="photo" src="./n722bd.jpg" alt="N722BD with navy tail, gold registration and white fuselage">
   <small class="attribution">${link('https://commons.wikimedia.org/wiki/File:N722BD_Sint_Maarten_(1).jpg','Mike Illien')} · ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</small>
   <h3>Inspect a component</h3>
   ${[['','Complete airframe'],['elevator','Left elevator'],['aileron','Ailerons'],['fin','Right delta fin']].map(([key,name])=>`<button class="select-row ${key===s.component?'active':''}" data-component="${key}">${name}${icon(key===s.component?'Check':'ChevronRight',15)}</button>`).join('')}
   <p>${({elevator:'The elevator controls pitch. Three pieces of the left elevator were recovered at two locations.',aileron:'Ailerons control roll. The NTSB map identifies a skin fragment without specifying a side.',fin:'The delta fins are fixed surfaces beneath the aft fuselage. Right fin skin was recovered northwest of impact.'})[s.component]||'Original exterior model based on type dimensions and photographs. The intact geometry does not establish the condition of the aircraft in the descent.'}</p>
   ${s.component?`<button class="text-link" data-part="${s.component==='aileron'?3:s.component==='fin'?2:1}">Show on recovery map ${icon('ArrowRight')}</button>`:''}
   <h3>Slow motion · first 0.1 seconds</h3>
   <div class="cut-choices"><button data-cut-part="1">${icon('Focus',15)} Left elevator</button><button data-cut-part="2">${icon('Focus',15)} Right fin</button></div>
   <h3>Type specifications</h3>
   ${kv('Wingspan','13.34 m')+kv('Overall length','17.9 m')+kv('Height on gear','4.48 m')+kv('Engines','2 × PW305A')+kv('Static takeoff thrust','4,600 lbf each')+kv('Standard MTOW','22,750 lb')+kv('Published maxima','M 0.81 · 340 KIAS')+kv('Certified ceiling','51,000 ft')}
   <p>Model references only. Optional 23,100 and 23,500 lb takeoff weights exist. Actual loading, configuration and applicable speed schedule remain unverified.</p>
   <h3>Accident flight</h3>
   ${kv('Registered owner','LR60271 LLC')+kv('Operator','Aurora Aviation')+kv('Trading as','Upper Jets')+kv('Flight rules','IFR · Part 135')+kv('Mode S','A9AB17')+kv('Route','AUS → MYEH')}
   <p>The flight data recorder was no longer installed. The damaged cockpit voice recorder was under evaluation when the preliminary report appeared.</p>
   <h3>Earlier records · serial 271</h3>
   <p>Under earlier registrations the public record includes a 2012 engine fastener finding and a likely 2019 bird strike involving the wing and fuselage. Neither establishes a link to this accident. The matched FAA service reports contain no elevator finding. The maintenance history is incomplete.</p>
   ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/additional-records.md','Review the records and limits')}<br>
   ${sourceLink('aircraft')}</div>`
 }
 if(s.page==='site'){
  if(focused(s)){aside.innerHTML=areaPanel(s,data);return}
  const hit=parts[s.part-1]
  const point=data['recovery-check'].groups[s.part-1]
  const trial=data.drift.scenarios.main[s.part-1]
  aside.innerHTML=`<div class="scroll-pad">
   ${detailTitle('MapPinned',s.close?'Impact site':'Recovery locations')}
   <p>Greenacres, Florida · 1 November 2026</p>
   ${s.close?`<h3>South Military Trail</h3>
   ${roadLink()}
   <p>The initial impact crossed the sidewalk and westernmost lane. Soil was displaced west. The right wing and winglet left an adjacent impression consistent with the heading below.</p>
   ${kv('NTSB latitude','26.632833° N')+kv('NTSB longitude','80.113077° W')+kv('Crater','≈ 19 × 15 ft')+kv('Impact heading','011° magnetic · ≈ 003° true')}
   <button class="text-link" data-action="groundCompare">Compare track, heading and slope ${icon('Compass',15)}</button>
   <p>The last archived position projects about 44 m southeast of the reported site coordinate. The trace ends above the ground with NIC 0, so the final position is uncertain.</p>
   <button class="text-link" data-study="gap">Test the final gap ${icon('ArrowRight',14)}</button><br>
   <button class="text-link" data-seek="${END}">Open the last fix ${icon('ArrowRight')}</button>
   <p>The shaded area marks where most wreckage was found. Fragments reached the canal, school grounds, manufactured homes, roadway, field and nearby businesses. The cockpit voice recorder came from the crater.</p>
   ${warn('The site uses county aerial imagery and LiDAR-derived elevations. Traffic and shadows in the imagery belong to the aerial survey. Buildings and trees are approximations. The debris boundary was traced from Figure 4. The crater ellipse represents size only.')}
   <button class="text-link" data-close="false">Show outlying parts ${icon('ArrowRight')}</button>`:`
   <button class="select-row" data-close="true">${icon('Crosshair')}Primary impact & debris field ${icon('ChevronRight')}</button>
   ${roadLink()}
   ${parts.map(p=>`<button class="select-row ${p.id===s.part?'active':''}" data-part="${p.id}"><i>${p.id}</i>${p.name}${icon('ChevronRight',14)}</button>`).join('')}
   ${hit?`<h3>${hit.name}</h3><button class="text-link" data-area="${hit.id}">${icon('LocateFixed',14)} Inspect recovery area</button><p>${hit.detail}</p><p class="mono">≈ ${hit.lat.toFixed(3)}° N, ${-hit.lon.toFixed(3)}° W</p><p>About ${fmt(hit.mi,2)} mi from the impact point, bearing ${fmt(point.bearingDeg)}° true.</p>
   <details class="registered"><summary>How the marker was located</summary><p>We matched the NTSB map to aerial landmarks. This point is ${fmt(point.deltaM)} m from a simpler estimate using the printed scale bar. The original dot is approximate. It could mark recovery after a piece moved on the ground.</p>
   ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/recovery-map.md','Map checks')} · ${link('./data/recovery-check.json','Coordinates')}</details>
   <button class="text-link" data-jump-release="${hit.id}">Model release · ${clock(trial.release,s.utc,true)} ${s.utc?'UTC':'EST'} ${icon('ArrowRight',14)}</button><br>${hit.component?`<button class="text-link" data-component="${hit.component}">Identify on aircraft ${icon('ArrowRight')}</button>`:''}`:''}
   ${warn('Approximate positions from NTSB Figure 4. Recovery locations alone cannot tell us when or where pieces separated.')}`}
   <button class="text-link" data-sim="${s.part}">Model the fragment’s fall ${icon('ArrowRight')}</button><br>
   ${sourceLink('official','NTSB report & map method')}
   </div>`
 }
}
export function telemetry(s,data,p,m){
 if(s.page==='fragments')return fragmentTelemetry(s,data)
 if(s.page==='flight'){
  $('#geo').textContent=fmt(p.geo);$('#gs').textContent=fmt(p.gs)
  $('#vs').textContent=fmt(m.vr);$('#course').textContent=String(Math.round(p.track)%360).padStart(3,'0')
  $('#coords').textContent=p.lat.toFixed(5)+'° N   '+(-p.lon).toFixed(5)+'° W'
  $('#quality').textContent=p.exact?'ADS-B fix':'Interpolated'
  $('.quality-note').textContent=p.t>=NIC?'NIC 0 · Horizontal integrity unknown':p.t>=FREEZE?'Pressure altitude held at 8,750 ft':p.t>=64145.39?'Rate field capped · GNSS slope shown':'Vertical speed from GNSS · 5 s window'
  if(visibleLayer(s))showVisible(s,data,p,0)
  if(inCockpit(s))updateDeckPanel(s,data)
  else if(s.compare)orderTelemetry(s,data)
  else highlightEvents(s.t,s.piece,$('.log'))
 }else if(s.page==='weather'){
  const ir=s.layer==='infrared',idx=ir?(s.t>=63977?1:s.t>=63677?0:-1):radarIndex(s.t)
  const grid=data.grids[ir?'ir'+idx:scanNames[idx]]
  const value=wxValue(grid,p.lat,p.lon)
  const n=data.lightning.filter(([t,lat,lon])=>s.t>=t&&s.t-t<60&&Math.hypot((lat-p.lat)*110.8,(lon-p.lon)*99.6)<10).length
  const profile=atmosphere(data.profile,p.geo+93,p.gs,p.track)
  const stamp=ir?[63677,63977][idx]:scanTimes[idx]
  if(s.weatherParts){
   const note=$('#weather-release'),cases=casesFor(s,data)
   const ids=cases.filter(a=>Math.abs(a.release-s.t)<.001).map(a=>a.id)
   const selected=ids.includes(s.piece)?s.piece:ids[0]
   const caption=selected?'Modelled release '+selected+' · '+parts[selected-1].name+
    (ids.length>1?' · also '+ids.filter(id=>id!==selected).join(', '):''):'Select a numbered marker to inspect the weather near a modelled separation.'
   if(note.textContent!==caption)note.textContent=caption
  }
  if(visibleLayer(s))showVisible(s,data,p,n)
  else if(isMRMS(s))showMosaic(s,data,p)
  else $('#wxdata').innerHTML=idx<0||value===null?'<p>No scan at this time or location.</p>':kv('Map scan start · UTC',clock(stamp,true))+kv(ir?'Brightness temp.':'Column maximum',ir?(value===127?'—':value+' °C'):(value<=-100?'No echo':value/2+' dBZ'))+kv('Flashes · 10 km / 60 s',s.t<63660?'Partial interval':n)+kv('Model air temp. · 18Z',profile?fmt(profile.temp,1)+' °C':'—')+'<p>'+(ir?'GOES-19 band 13. Cloud tops may appear displaced by parallax.':'Column maximum spans multiple heights and scan times. See the section for the nearest beam.')+'</p>'
  const btnOpen=$('aside [data-slice]')
  if(btnOpen)btnOpen.dataset.seek=s.t
  weatherStatus(s,data.observations)
  rayPanel(s,data)
  let column=radarSection(data.section,s.t)
  if(column){
   let [h,z,t]=column.reduce((a,b)=>Math.abs(a[0]-p.geo-93)<Math.abs(b[0]-p.geo-93)?a:b)
   $('#beam').innerHTML=kv('Nearest beam center',fmt(h)+' ft MSL')+kv('Ray time · UTC',clock(t/10,true))+kv('Reflectivity at beam',z===-100?'No echo':z/2+' dBZ')+(p.geo+93<column[0][0]?'<p>Aircraft below the lowest beam center.</p>':'')
  }else $('#beam').innerHTML='<p>Cross-section begins at 17:40 UTC.</p>'
 }
}
