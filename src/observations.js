import {clock,fmt,clamp,ORIGIN,sample,START,END,sectionStart} from './data.js'
import {$,$$,icon,kv,group,btn,warn,link,sourceLink} from './ui.js'
const categories=[['observations','Airports'],['minutes','1 min'],['reports','Pilots'],['advisories','SIGMET'],['forecasts','TAF']]
const ident=r=>r.label||r.station||r.aircraft
const wind=r=>String(r.windDeg).padStart(3,'0')+'° · '+r.windKt+' kt'+(r.gustKt!=null?' G'+r.gustKt:'')
const pad=t=>clock(t,true).slice(0,5)
const sourceNote='https://github.com/danielroy96/learjet-60/blob/main/docs/weather-observations.md'
const open=(type,label)=>'<button class="text-link" data-observations="'+type+'">'+label+icon('ArrowRight',14)+'</button>'
export const conditionsAt=(d,t)=>d.minutes.findLast(r=>r.t<=t&&t-r.t<60)
export function weatherStatus(s,d){
 const el=$('#weather-records'),obs=conditionsAt(d,s.t)
 if(!obs||el.dataset.sample===String(obs.t))return
 el.dataset.sample=obs.t
 el.innerHTML=kv('Surface wind · '+pad(obs.t)+' UTC',wind(obs))+'<p>KDJT · 3.2 NM from the site. Airport measurements describe surface conditions only.</p>'
}
export function weatherPanel(){
 return `<div class="rule"></div><h3>Convective SIGMET 45E</h3>
 <p>The warning covered the final flight path. Storm tops above FL450 were forecast within the region.</p>
 <div id="weather-records"></div>
 ${open('minutes','Explore airport observations')}<br>${open('reports','Pilot reports & warnings')}`
}

// The regional overview is plate carrée, with local km/degree scales. Symbols
// use the reported position. Changing a report never moves the flight path.
function contextMap(data,kind,record){
 const area=kind==='advisories',pilot=kind==='reports'
 const center=area?[26.72,-81.04]:pilot?[26.68,-80.1]:[26.73,-80.15]
 const scale=area?.43:pilot?1.12:5.3
 const px=lon=>318+scale*(lon-center[1])*99.584
 const py=lat=>123-scale*(lat-center[0])*110.798
 const xy=p=>px(p.lon).toFixed(2)+','+py(p.lat).toFixed(2)
 const circle=(p,r,color,stroke='#05141f')=>'<circle cx="'+px(p.lon)+'" cy="'+py(p.lat)+'" r="'+r+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="1.6"/>'
 const line=data.rows.filter(p=>p.t>=(area?START:63600)).map(xy).join(' ')
 const pos=record.lat!=null?record:data.observations.observations.find(r=>r.station===record.station)
 const at=record.t>=START&&record.t<=END?sample(data.rows,record.t):null
 const onScreen=at&&px(at.lon)>6&&px(at.lon)<630&&py(at.lat)>6&&py(at.lat)<240
 const [w,s,e,n]=data.bounds.gulf
 const description=area?'Advisory area':pilot?'Report location':'Airport location'
 const scaleKm=area?100:pilot?50:10
 let svg='<svg viewBox="0 0 636 246" class="weather-map" aria-label="Report location compared with the final flight path, north up" role="img">'
 svg+='<image href="./maps/gulf.webp" x="'+px(w)+'" y="'+py(n)+'" width="'+(px(e)-px(w))+'" height="'+(py(s)-py(n))+'" preserveAspectRatio="none"/>'
 if(area)svg+='<polygon points="'+record.polygon.map(([x,y])=>px(x)+','+py(y)).join(' ')+'" stroke-width="2" stroke="#5ad9e4" fill="#42c7e32d"/>'
 if(pilot)for(const r of data.observations.reports)svg+=circle(r,3.5,'#87a8be')
 svg+='<polyline points="'+line+'" stroke="#ffc161" stroke-width="2.4" fill="none"/>'
 svg+=circle({lat:ORIGIN[0],lon:ORIGIN[1]},5.5,'#ff7766')
 if(pos)svg+=circle(pos,9,'#103941','#69e8f8')+circle(pos,4,'#69e8f8','none')
 if(onScreen)svg+=circle(at,5,'#ffc161','#fff')
 const label=area?'Convective SIGMET':ident(record)
 const lx=area?137:px(pos.lon),ly=area?46:py(pos.lat)
 svg+='<text x="'+clamp(lx,34,596)+'" y="'+(ly<36?ly+28:ly-17)+'" text-anchor="middle">'+(area?record.label:label)+'</text>'
 svg+='<path d="M18 225v5h'+scaleKm*scale+'v-5" stroke="#d5e1ea" stroke-width="1.5" fill="none"/><text x="18" y="218">'+scaleKm+' km</text><text x="604" y="25">N ↑</text></svg>'
 return svg+'<div class="obs-legend"><span>'+description+'</span><span>Impact</span><span>Flight path'+(onScreen?' · dot at '+pad(at.t)+' UTC':'')+'</span></div>'
}
function minuteLine(d,index){
 const X=i=>25+577*i/(d.length-1),Y=v=>120-v*2.8
 const path=(k,color)=>'<polyline points="'+d.map((r,i)=>X(i)+','+Y(r[k])).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2"/>'
 return `<svg viewBox="0 0 634 150" role="img" aria-label="KDJT wind and five second gust in knots" id="surface-plot">
 ${[0,10,20,30,40].map(v=>'<path d="M25 '+Y(v)+'H602" stroke="#314154" stroke-dasharray="3,4"/><text x="3" y="'+(Y(v)+4)+'">'+v+'</text>').join('')}
 ${[0,30,60,90,120,149].map(i=>'<text x="'+X(i)+'" y="142" text-anchor="middle">'+pad(d[i].t)+'</text>').join('')}
 ${path('gustKt','#75d7db')}${path('windKt','#ffb65c')}
 <path d="M${X(109)} 8V120" stroke="#ff7163" stroke-dasharray="4,3"/>
 <path id="station-cursor" d="M0 8V120" stroke="#f1f5ff" transform="translate(${X(index)})"/>
 </svg>`
}
export function observationsDialog(s,data,dialog,type='reports'){
 const obs=data.observations
 let kind=type,index=0
 const time=s.page==='weather'?Math.min(s.t,END):END
 dialog('Weather records',`<div id="wx-browser">
  <p class="fine">1 November 2026 · All times UTC · Archived observations and bulletins</p>
  ${group(categories,'weather-type',type)}
  <div class="obs-control">${btn('prevObservation','ChevronLeft','Previous record')}<select aria-label="Choose a weather record"></select>${btn('nextObservation','ChevronRight','Next record')}</div>
  <div id="weather-content"></div>
  <div class="records-foot">${link(sourceNote,'Sources & coverage')}${link('./data/observations.json','Download all data')}</div>
 </div>`)
 const content=$('#weather-content'),select=$('.obs-control select')
 const back=$('[data-action="prevObservation"]'),next=$('[data-action="nextObservation"]')
 function show(i){
  const list=obs[kind]
  index=clamp(i,0,list.length-1)
  const r=list[index]
  select.value=String(index)
  back.disabled=index===0;next.disabled=index===list.length-1
  let html=''
  const stamp=pad(r.t)+' UTC'
  if(kind==='minutes'){
   html='<h3>KDJT · Surface wind and gusts</h3><div class="graph-legend"><span class="swatch path">Wind · kt</span><span class="swatch speed">5 s gust · kt</span><span class="swatch site">17:49 UTC</span></div>'+minuteLine(list,index)+
    '<label class="slider">Reading at <output>'+stamp+'</output><input aria-label="Airport observation minute" id="station-time" type="range" min="0" max="149" value="'+index+'"></label><div id="station-metrics"></div>'+
    '<p>Surface station 3.2 NM from the impact site. The three pressure sensors report station pressure. The METAR uses a different pressure reference.</p>'
  }else{
   html='<h3>'+ident(r)+' · '+stamp+'</h3><p>'+r.summary+'</p>'+contextMap(data,kind,r)
   if(kind==='observations')html+=kv('From impact site',r.distanceNm+' NM')+kv('Temperature / dew point',r.tempC+' / '+r.dewC+' °C')+kv('Altimeter',r.altimeterInHg.toFixed(2)+' inHg')
   if(kind==='reports'){
    html+=kv('Reported altitude',fmt(r.altitudeFt)+' ft')+kv('Estimated location',r.lat.toFixed(3)+'° N, '+(-r.lon).toFixed(3)+'° W')
    html+=r.aircraft==='LJ60'?warn('The report has no registration. Its estimated position is 9.5 NM from N722BD at 17:45. It may relay the same crew call, so it cannot provide independent confirmation.'):'<p>Coordinates are approximate. The radio navigation reference and report time can be rounded.</p>'
   }
   if(kind==='advisories')html+=kv('Replaced by next issue',pad(r.end)+' UTC')+kv('Printed expiry',pad(r.expires)+' UTC')+'<p>Area forecasts describe potential hazards over a region. Local conditions can differ. The polygons use IEM’s interpretation of the navigation references.</p>'
   if(kind==='forecasts')html+=kv('Valid from',pad(r.start)+' UTC')+kv('Valid until',pad(r.end)+' UTC · 2 Nov')+'<p>Terminal forecasts cover an airport and its vicinity. Actual weather can differ.</p>'
   html+='<pre class="wx-raw"></pre>'
  }
  const jump=r.t>=sectionStart&&r.t<=END&&kind!=='forecasts'
  content.innerHTML=html+'<div class="obs-links">'+link(r.bulletinUrl||r.url,'Original archive')+(jump?'<button data-seek="'+r.t+'" data-to="weather" class="text-link">Compare with flight '+icon('ArrowRight',14)+'</button>':'')+'</div>'
  if(r.raw)content.querySelector('pre').textContent=r.raw
  if(kind==='minutes'){
   const slider=$('#station-time')
   const refresh=()=>{
    index=+slider.value
    const entry=list[index]
    select.value=String(index)
    back.disabled=index===0;next.disabled=index===list.length-1
    $('#station-cursor').setAttribute('transform','translate('+(25+577*index/149)+')')
    $('#wx-browser output').textContent=pad(entry.t)+' UTC'
    $('#station-metrics').innerHTML=kv('Wind from',wind(entry))+kv('Gust from',entry.gustDeg+'° at '+entry.gustKt+' kt')+kv('Temperature / dew point',entry.tempF+' / '+entry.dewF+' °F')+kv('Precipitation',entry.precipIn==null?'—':entry.precipIn+' in')+kv('Station pressure · inHg',entry.pressureInHg.join(' / '))
    const links=$('.obs-links')
    const btn=links.querySelector('button')
    if(entry.t>=sectionStart&&entry.t<=END){
     if(!btn)links.insertAdjacentHTML('beforeend','<button data-to="weather" class="text-link">Compare with flight '+icon('ArrowRight',14)+'</button>')
     links.querySelector('button').dataset.seek=entry.t
    }else btn?.remove()
   }
   slider.oninput=refresh;refresh()
   $('#surface-plot').onclick=e=>{
    const rect=e.currentTarget.getBoundingClientRect()
    slider.value=Math.round(((e.clientX-rect.left)/rect.width*634-25)/577*149)
    refresh()
   }
  }
 }
 function choose(key){
  kind=key
  const list=obs[kind]
  $$('[data-weather-type]').forEach(el=>el.classList.toggle('active',el.dataset.weatherType===kind))
  select.innerHTML=list.map((r,i)=>'<option value="'+i+'">'+pad(r.t)+' · '+ident(r)+' · '+(r.summary||wind(r))+'</option>').join('')
  const at=kind==='reports'?list.findIndex(v=>v.aircraft==='LJ60'):kind==='observations'?list.findIndex(v=>v.t===64380):kind==='advisories'?list.findIndex(v=>v.label.endsWith('45E')):list.findLastIndex(r=>r.t<=time)
  show(at)
 }
 back.onclick=()=>show(index-1)
 next.onclick=()=>show(index+1)
 select.onchange=()=>show(+select.value)
 $$('[data-weather-type]').forEach(el=>el.onclick=()=>choose(el.dataset.weatherType))
 choose(type)
}
export function observationsStudy(){
 return `<article class="wx-study"><h2>What the archived weather records add</h2>
 <div class="obs-cards"><section><h3>Storms above FL450</h3><p>Convective SIGMET 45E covered the last five minutes of the track. The forecast described slow-moving storms with very high tops across a wide area. Neither cloud height over this particular aircraft nor cockpit radar settings are known.</p>${open('advisories','Map the advisory')}</section>
 <section><h3>Ice at FL350</h3><p>A 17:45 UTC Learjet 60 report describes light clear ice and −46 °C. Its time and details resemble N722BD’s call. Its position is approximate and no registration is given, so this may be the same observation relayed by ATC.</p>${open('reports','Read all 16 pilot reports')}</section>
 <section><h3>17 kt wind at the airport</h3><p>At 17:49 UTC, KDJT recorded wind from 086° at 17 kt with a five-second gust of 20 kt. The 33 kt peak in the 17:53 report occurred at 17:30. These conditions were measured 3.2 NM from the impact site at ground level.</p>${open('minutes','Inspect 150 one-minute readings')}</section></div>
 <div class="obs-links">${open('observations','20 surface reports')}${open('forecasts','Two terminal forecasts')}${sourceLink('weather','Weather sources')}</div>
 </article>`
}
