import {fmt,clock} from './data.js'
import {$,$$,icon,link,kv,group} from './ui.js'
const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const km=m=>fmt(m/1000,2)
export function cloudStudy(s,d){
 const {track,crest,satellite}=d.cloud
 const r=satellite.at(-1)
 const max=Math.max(...track.map(p=>p.liquid+p.frozen))
 return `<div class="study equal" id="cloud-study">
 <article>
  <div class="eyebrow">HRRR · 3 km model grid</div>
  <h2>What was at flight height?</h2>
  <p>The crew reported light clear ice. At that time, the model gives ${fmt(track[0].tempC,1)} °C and almost no liquid water. At the top of the climb it again favours frozen particles. Select a time to inspect the model.</p>
  <div id="cloud-track">
   <div class="cloud-line"><span>${s.utc?'UTC':'EST'}</span><span>km MSL</span><span>°C</span><span>g/m³</span></div>
   ${track.map((p,i)=>`<button class="cloud-line" data-cloud-point="${i}" aria-label="${clock(p.t,s.utc,true)}, ${km(p.heightM)} kilometres, ${fmt(p.tempC,1)} degrees Celsius, ${fmt(p.frozen,3)} grams per cubic metre frozen, ${fmt(p.liquid,3)} liquid">
    <time>${clock(p.t,s.utc)}</time><span>${km(p.heightM)}</span><span>${fmt(p.tempC,1)}</span><span class="cloud-mass"><i style="width:${100*p.frozen/max}%"></i><i style="width:${100*p.liquid/max}%"></i></span>
   </button>`).join('')}
  </div>
  <div class="graph-legend"><span class="swatch speed">Frozen</span><span class="swatch path">Liquid</span><span>0 – ${fmt(max,2)} g/m³</span></div>
  <div id="cloud-details"></div>
  <p class="fine">NOAA’s model links particle type to temperature. Cold air and a lack of simulated droplets share assumptions. The grid cannot resolve small pockets of water, earlier ice accumulation or instrument condition.</p>
 </article>
 <article>
  <div class="eyebrow">GOES-19 · Infrared cloud products</div>
  <h2>What did the satellite see?</h2>
  <p>During the ${clock(r.start,true)}–${clock(r.end,true)} UTC scan, every usable cloud-top pixel within 15 km of the high point showed ice. The tops were roughly 3 km above the jet. The satellite cannot see the mixture underneath.</p>
  <div class="section-title"><h3>Parallax test</h3>${group([['0','Off'],...r.parallax.map(x=>[String(x.assumedM),x.assumedM/1000+' km'])],'parallax','0')}</div>
  <div id="cloud-satellite"></div>
  <button class="text-link" data-visible-time="64094.95" data-visible-height="0">Apply this height to visible imagery ${icon('ArrowRight',14)}</button>
  <p class="fine">A satellite sees high clouds at an angle. Choose an assumed cloud-top height to shift the search area and repeat the count. Neighbouring pixels can sample the same cloud.</p>
  <h3>How much confidence in the amount?</h3>
  <p>At the same location and height, the two hourly analyses differ by a factor of ${fmt(crest.analysis18.frozen/crest.analysis17.frozen)} in frozen mass. A forecast for 18 UTC also differs from the analysis. We have more confidence in the likely particle type than the amount.</p>
  ${[['17 UTC analysis',crest.analysis17],['18 UTC forecast from 17 UTC',crest.forecast18],['18 UTC analysis',crest.analysis18],['Blend at the high point',crest]].map(([name,p])=>kv(name,fmt(p.frozen,3)+' g/m³')).join('')}
  <p class="fine">The 3D view uses the two analyses. Shape, detail and visibility are illustrative. No accumulation on the airframe or loss of control can be inferred from this layer.</p>
  <p>${link(docs+'cloud-data.md','Data and method')} · ${link('./data/cloud.json','Samples')} · ${link(r.phaseUrl,'Phase')} · ${link(r.topUrl,'Height')}</p>
 </article>
 </div>`
}
export function bindCloudStudy(s,d){
 const {track,crest,satellite}=d.cloud
 const r=satellite.at(-1)
 const points=$$('[data-cloud-point]'),buttons=$$('[data-parallax]')
 function at(i){
  const p=track[i]
  points.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
  const value=q=>q?fmt(q,3)+' g/m³':'&lt;0.001 g/m³'
  const title=p.t===crest.t?'Highest fix':i===0?'Ice report':i===4?'Mayday':i===5?'Overspeed report':i===track.length-1?'Last fix':'Model sample'
  $('#cloud-details').innerHTML='<h3>'+title+' · '+clock(p.t,s.utc,true)+' '+(s.utc?'UTC':'EST')+'</h3>'+kv('Ice, snow and graupel',value(p.frozen))+kv('Droplets and rain',value(p.liquid))+
   '<button class="text-link" data-cloud-time="'+p.t+'">'+icon('CloudRain',15)+' Follow the aircraft in 3D clouds '+icon('ArrowRight',14)+'</button>'
 }
 function compare(p){
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.classList.toggle('active',+b.dataset.parallax===p.assumedM))))
  $('#cloud-study [data-visible-time]').dataset.visibleHeight=p.assumedM
  $('#cloud-satellite').innerHTML=kv('Centre shifted',fmt(p.shiftM/1000,1)+' km')+kv('Cloud tops classed as ice',p.icePixels+' of '+p.goodPixels)+kv(p.topCount+' height samples',km(p.topMinM)+' – '+km(p.topMaxM)+' km')+kv('Median above aircraft',km(p.topMedianM-crest.heightM)+' km')
 }
 points.forEach((b,i)=>b.onclick=()=>at(i))
 buttons.forEach((b,i)=>b.onclick=()=>compare(i===0?r:r.parallax[i-1]))
 at(track.findIndex(t=>t.t===crest.t))
 compare(r)
}
