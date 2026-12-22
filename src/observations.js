import {clock,sample} from './data.js'
import {$,icon,kv,link,sourceLink} from './ui.js'
export const ident=r=>r.label||r.station||r.aircraft
export const wind=r=>String(r.windDeg).padStart(3,'0')+'° · '+r.windKt+' kt'+(r.gustKt!=null?' G'+r.gustKt:'')
export const pad=t=>clock(t,true).slice(0,5)
const open=(type,label)=>'<button class="text-link" data-observations="'+type+'">'+label+icon('ArrowRight',14)+'</button>'
export const conditionsAt=(d,t)=>d.minutes.findLast(r=>r.t<=t&&t-r.t<60)
export function weatherStatus(s,d){
 const el=$('#weather-records'),obs=conditionsAt(d,s.t)
 if(!obs||el.dataset.sample===String(obs.t))return
 el.dataset.sample=obs.t
 el.innerHTML=kv('Surface wind · '+pad(obs.t)+' UTC',wind(obs))+'<p>KDJT · 3.2 NM from the site. Airport measurements describe surface conditions only.</p>'
}
export function observationsStudy(){
 return `<article class="wx-study"><h2>What the archived weather records add</h2>
 <div class="obs-cards"><section><h3>Storms above FL450</h3><p>Convective SIGMET 45E covered the last five minutes of the track. The forecast described slow-moving storms with very high tops across a wide area. Neither cloud height over this particular aircraft nor cockpit radar settings are known.</p>${open('advisories','Map the advisory')}</section>
 <section><h3>Ice at FL350</h3><p>A 17:45 UTC Learjet 60 report describes light clear ice and −46 °C. Its time and details resemble N722BD’s call. Its position is approximate and no registration is given, so this may be the same observation relayed by ATC.</p>${open('reports','Read all 16 pilot reports')}</section>
 <section><h3>17 kt wind at the airport</h3><p>At 17:49 UTC, KDJT recorded wind from 086° at 17 kt with a five-second gust of 20 kt. The 33 kt peak in the 17:53 report occurred at 17:30. These conditions were measured 3.2 NM from the impact site at ground level.</p>${open('minutes','Inspect 150 one-minute readings')}</section></div>
 <div class="obs-links">${open('observations','20 surface reports')}${open('forecasts','Two terminal forecasts')}${sourceLink('weather','Weather sources')}</div>
 </article>`
}
