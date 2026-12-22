import {inCockpit} from './cockpit.js'
import {syncControls,updateDeckPanel} from './flightUi.js'
import {renderReplayPanel} from './controls/replay/index.js'
import {sitePanel} from './controls/site/index.js'
import {casesFor} from './drift.js'
import {visibleLayer} from './visible.js'
import {showVisible} from './visiblePanel.js'
import {isMRMS} from './mrms.js'
import {showMosaic} from './mosaicPanel.js'
import {orderTelemetry} from './sequence.js'
import {highlightEvents} from './eventLog.js'
import {rayPanel} from './radar.js'
import {weatherStatus} from './observations.js'
import {fragmentTelemetry} from './fragmentPanel.js'
import {$,kv} from './ui.js'
import {fmt,clock,parts,FREEZE,NIC,radarSection,radarIndex,scanTimes,scanNames,wxValue,atmosphere} from './data.js'

export function panel(s,data){
 if(s.page==='site'||s.page==='aircraft')sitePanel(s,data)
 else renderReplayPanel(s,data)
 syncControls(s)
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
