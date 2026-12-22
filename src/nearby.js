import {clock,fmt} from './data.js'
import {$,link,icon,kv} from './ui.js'

const miles=v=>v==null?'No sample':fmt(v,2)+' NM'

export function nearbyStudy(s,d){
 const data=d['nearby-flights'],u=data.sources
 return `<details id="nearby-test">
  <summary>Did another aircraft measure turbulence nearby?</summary>
  <p>Within 30 minutes either side of the high point, the closest archived turbulence reading at comparable height was 37.45 nautical miles away and more than 23 minutes earlier. The observations leave a gap around the Learjet. We cannot use that gap to infer calm air.</p>
  <div class="optical-shortcuts" role="group" aria-label="Time on either side of the climb high point">
   ${data.windows.map(r=>`<button data-near="${r.minutes}" aria-pressed="${s.nearMinutes===r.minutes}">±${r.minutes} min</button>`).join('')}
  </div>
  <div id="nearby-result"></div>
  <p class="fine">The reference stays over the climb high point. Counts cover a 60 NM radius and 31,000–39,000 ft reported altitude. ADS-B is sampled in 10-second intervals touching the selected window. A position report can be present without an aircraft weather report. The two archives have different coverage.</p>
  <p class="fine">The public collision avoidance log contained no match for N722BD as sender or identified threat on the day. It cannot establish which alerts the crew received.</p>
  <div class="nearby-sources">${link(u.method,'Method and coverage')} ${link(u.replay,'adsb.lol replay')} ${link('https://madis.ncep.noaa.gov/madis_acars.shtml','NOAA aircraft observations')}
  <button class="text-link" data-mosaic-jump="${data.crestUtc}">Weather at the high point ${icon('ArrowRight',14)}</button></div>
 </details>`
}
function distanceBar(label,n){
 return `<div class="nearby-bar"><div><span>${label}</span><b>${miles(n)}</b></div>
  <div class="nearby-track" aria-hidden="true">${n==null?'':`<i style="width:${n/60*100}%"></i>`}</div></div>`
}
export function bindNearby(s,d){
 const data=d['nearby-flights']
 const buttons=$('#nearby-test').querySelectorAll('[data-near]')
 const time=t=>clock(t,s.utc)
 const zone=s.utc?'UTC':'EST'
 function render(){
  const r=data.windows.find(v=>v.minutes===s.nearMinutes)
  const offset=r.minutes*60
  for(const button of buttons)button.setAttribute('aria-pressed',String(+button.dataset.near===r.minutes))
  $('#nearby-result').innerHTML=`<div class="peer-summary">
   <b>${time(data.crestUtc-offset)} – ${time(data.crestUtc+offset)} ${zone}</b><span>Climb high · ${clock(data.crestUtc,s.utc,true)}</span>
   </div>
   <div class="nearby-grid">
    <div>
     <h3>Nearest samples · 0 to 60 NM</h3>
     ${distanceBar('Other aircraft · ADS-B',r.closestNm)}
     ${distanceBar('ADS-B before the high point',r.earlierNm)}
     ${distanceBar('Turbulence report · NOAA',r.edrNm)}
     ${distanceBar('Wind report · NOAA',r.windNm)}
    </div>
    <div>
     <h3>Coverage at comparable height</h3>
     ${kv('Other tracks',r.tracks)}
     ${kv('ADS-B positions',r.samples)}
     ${kv('Nearest · reported altitude',fmt(r.closestFt)+' ft')}
     ${kv('Nearest · 10 s interval starts',time(r.closestUtc))}
     ${kv('Aircraft weather reports',r.madisRows)}
     ${kv('With turbulence values',r.edrRows)}
     ${r.edrRows?kv('Nearest turbulence report',time(r.edrUtc)):''}
    </div>
   </div>
   <p>${r.edrRows?'NOAA lists maximum eddy dissipation rate, a measure of turbulence, on '+r.edrRows+' reports. Their quality flags show no assessment.':'The NOAA archive has no eddy dissipation rate report for the selected time and height window.'} Across all altitudes the nearest aircraft weather report was ${miles(r.allMadisNm)} from the reference.</p>`
 }
 for(const button of buttons)button.onclick=()=>{s.nearMinutes=+button.dataset.near;render()}
 render()
}
