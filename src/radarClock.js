import {fmt,clock,clamp} from './data.js'
import {$,icon,link} from './ui.js'
const doc='https://github.com/danielroy96/learjet-60/blob/main/docs/radar-times.md'
const palette=['#73dfeb','#b99ae8','#91cb86','#ed8db0']
const ms=(t,utc)=>new Date(Math.round(t*1000)-(utc?0:18000000)).toISOString().slice(11,23)
const X=t=>42+(t-63820)*.98
const Y=z=>278-10.8*z
const label=(t,utc)=>clock(t,utc).slice(3)
const relative=v=>fmt(Math.abs(v),1)+' s '+(v<0?'before':'after')
const zone=s=>s.utc?'UTC':'EST'

export function stationRays(record){
 const [start,end]=record.stamps
 return record.stations.flatMap((station,i)=>[...station.rays,...station.between].map(r=>{
  const inside=record.levelsKm.filter((_,k)=>r.angularOffsetDeg[k]<=record.beamDeg/2)
  const below=r.highKm<record.levelsKm[0]
  const above=r.lowKm>record.levelsKm.at(-1)
  return {...r,station,color:palette[i],inside,side:below?'below':above?'above':'overlap',
   between:r.t>start&&r.t<end,dt:r.t-record.crest.t}
 })).sort((a,b)=>a.t-b.t)
}
export function nearestRay(rays,x,y){
 const dist=r=>Math.hypot(X(r.t)-x,Y(r.centerKm)-y)
 return rays.reduce((best,r,i)=>dist(r)<dist(rays[best])?i:best,0)
}
const path=(t,z)=>X(t)+' '+Y(z)
function picture(rays,record,s){
 const [lo,hi]=record.stamps
 const z=(record.crest.geometricFt+93)*.0003048
 return `<svg viewBox="0 0 620 311" id="rc-plot" role="img" aria-label="Times and beam heights of four radars at the nearest mosaic column. The 11 to 12 km band is clear of nominal beams between the two product stamps.">
  <rect x="${X(lo)}" width="${X(hi)-X(lo)}" y="26" height="252" fill="#23384c"/>
  <rect x="42" y="${Y(12)}" width="550" height="${Y(11)-Y(12)}" fill="#86cee4" opacity=".22"/>
  ${[0,5,10,15,20].map(k=>`<path d="M42 ${Y(k)}h550" stroke="#344a5d" stroke-dasharray="3 4"/><text text-anchor="end" x="33" y="${Y(k)+4}">${k}</text>`).join('')}
  <text x="9" y="31">km</text>
  ${[63840,63960,64080,64200,64320].map(t=>`<text x="${X(t)}" y="301" text-anchor="middle">${label(t,s.utc)}</text>`).join('')}
  ${[lo,hi].map((sec,i)=>`<path stroke="#90a9c2" d="M${X(sec)} 26V278"/><text x="${X(sec)}" y="17" text-anchor="middle">${label(sec,s.utc)}</text>`).join('')}
  <path d="M${X(record.crest.t)} 26V278" stroke="#f6ac4f" stroke-dasharray="5 4"/>
  <path d="M${path(record.crest.t,z)}m0 -6 6 6-6 6-6-6Z" fill="#ffb656" stroke="#131c2a"/>
  ${rays.map((r,i)=>`<g stroke="${r.color}" data-rc-ray="${i}">
   <path d="M${path(r.t,r.lowKm)}V${Y(r.highKm)}" stroke-width="3" stroke-linecap="round" opacity=".75"/>
   <path d="M${path(r.start,r.centerKm)}H${X(r.end)}" stroke-width="1.7"/>
   <circle cx="${X(r.t)}" cy="${Y(r.centerKm)}" r="4.4" fill="${r.dbz==null?'#111a25':r.color}" stroke-width="2"/>
  </g>`).join('')}
  <circle id="rc-selected" r="9" fill="none" stroke="#fff" stroke-width="1.8"/>
 </svg>`
}

export function radarClock(s,d){
 const record=d['radar-times'],rays=stationRays(record),[lo,hi]=record.stamps
 const between=rays.filter(r=>r.between)
 const outside=between.filter(r=>r.side!=='overlap').length
 const stamp=t=>clock(t,s.utc)+' '+zone(s)
 const grid=(t,k)=>record.productFields.find(p=>p.t===t&&p.levelKm===k).dbz
 return `<details id="radar-clock">
  <summary>When did the radar beams pass the high point?</summary>
  <p>NOAA’s maps changed at 11 and 12 km. We checked ${between.length} radar beams that crossed this bearing between the two map times. <b>All ${outside} passed above or below the layer</b> in the nominal beam model. A map can change when earlier scans arrive or the system blends them differently.</p>
  <div class="rc-maps">${[lo,hi].map((t,i)=>`<button data-mosaic-jump="${record.crest.t}" data-pin-frame="${4+i}" data-pin-level="24">
   <time>${stamp(t)}</time>
   <span>11 km · <b>${grid(t,11)} dBZ</b></span><span>12 km · <b>${grid(t,12)} dBZ</b></span>
   ${icon('ArrowUpRight',14)}</button>`).join('')}</div>
  <div class="rc-layout">
   <div>
    <div class="rc-key">${record.stations.map((st,i)=>`<span style="--station:${palette[i]}">${st.name}</span>`).join('')}<span style="--station:#ffb656">Aircraft high</span></div>
    ${picture(rays,record,s)}
    <p class="fine">Mean sea level · ${s.utc?'17':'12'}h ${zone(s)}. The dark blue interval lies between the map stamps. The horizontal band marks 11–12 km. A vertical bar spans the nominal beam height. A short horizontal line spans the whole sweep. Hollow circles lack a numeric return.</p>
    <label class="slider">Inspect a ray <output id="rc-at"></output>
     <input type="range" id="rc-range" min="0" max="${rays.length-1}" step="1" value="${s.rayIndex}"></label>
    <div class="rc-steps">
     <button data-ray-step="-1" aria-label="Previous ray">${icon('ChevronLeft',14)}</button>
     <button data-ray-pick="9">Before maps</button>
     <button data-ray-pick="15">Nearest in time</button>
     <button data-ray-pick="18">Miami · high beam</button>
     <button data-ray-step="1" aria-label="Next ray">${icon('ChevronRight',14)}</button>
    </div>
   </div>
   <div id="rc-detail" aria-live="polite"></div>
  </div>
  <p>Each ray points as close as available to the same grid centre, ${record.cell.distanceM} m from the aircraft’s high point. Even that distance matters. Miami’s later high beam reads 26 dBZ at the grid column versus 28.5 dBZ at the gate nearest the aircraft track.</p>
  <p class="fine">The chart includes the rays just above and below each level in two volumes per station, plus in-range primary reflectivity sweeps between map stamps. Nominal beam width is ${record.beamDeg}°. The angular check includes bearing error. The real beam fades gradually. The archived grids do not identify the exact source rays, their weights or when the processor received them. These are weather data and cannot confirm aircraft positions, airframe loads or a gust.</p>
  <div class="ra-links"><button class="text-link" data-study="area">Compare the maps ${icon('ArrowRight',14)}</button>
  ${link(doc,'Coverage and selection')} ${link('./data/radar-times.json','Ray times and sources')}</div>
 </details>`
}

export function bindRadarClock(s,d){
 const record=d['radar-times'],rays=stationRays(record)
 const root=$('#radar-clock'),slider=$('#rc-range'),plot=$('#rc-plot')
 const stamp=t=>ms(t,s.utc)
 function inspect(i){
  s.rayIndex=clamp(i,0,rays.length-1)
  const r=rays[s.rayIndex],v=r.station.volumes[r.volumeIndex]
  const [lo,hi]=record.stamps
  const nearest=Math.abs(r.t-lo)<Math.abs(r.t-hi)?lo:hi
  const interval=r.side==='overlap'?'Reaches the 11–12 km layer':r.side==='below'?'Below the 11–12 km layer':'Above the 11–12 km layer'
  const date=stamp(r.t)+' '+zone(s)
  slider.value=s.rayIndex
  slider.setAttribute('aria-valuetext',date+' · '+r.station.name+' · '+fmt(r.centerKm,2)+' km')
  $('#rc-at').textContent=(s.rayIndex+1)+' of '+rays.length+' · '+date
  const focus=$('#rc-selected')
  focus.setAttribute('cx',X(r.t))
  focus.setAttribute('cy',Y(r.centerKm))
  const sweepDelay=r.end-nearest
  const fact=(name,value)=>`<div><span>${name}</span><b>${value}</b></div>`
  $('#rc-detail').innerHTML=`<div class="rc-readout">
   <span style="color:${r.color}">${r.station.id} · ${r.station.name} · ${fmt(r.station.rangeKm)} km</span>
   <time>${date}</time>
   <b>${interval}</b>
   <p>${relative(r.dt)} the aircraft’s high point. The sweep ended ${relative(sweepDelay)} the ${clock(nearest,s.utc)} product stamp.</p>
   ${fact('Beam centre',fmt(r.centerKm,2)+' km')}
   ${fact('Nominal extent',fmt(r.lowKm,2)+'–'+fmt(r.highKm,2)+' km')}
   ${fact('Nearest gate',r.dbz==null?'No reading':r.dbz+' dBZ')}
   ${fact('Elevation',fmt(r.tiltDeg,2)+'°')}
   ${fact('Sweep duration',fmt(r.end-r.start,1)+' s')}
   ${fact('Offset in plan',fmt(r.offsetKm*1000)+' m')}
   <p>Within the nominal half-power angle at ${r.inside.length?r.inside.join(' and ')+' km':'neither level'}.</p>
   ${link(v.url,'Original NOAA volume')}
  </div>`
  for(const b of root.querySelectorAll('[data-ray-pick]'))b.setAttribute('aria-pressed',+b.dataset.rayPick===s.rayIndex)
  for(const b of root.querySelectorAll('[data-ray-step]'))b.disabled=!rays[s.rayIndex+Number(b.dataset.rayStep)]
 }
 const pick=e=>{
  const rect=plot.getBoundingClientRect()
  inspect(nearestRay(rays,620*(e.clientX-rect.left)/rect.width,311*(e.clientY-rect.top)/rect.height))
 }
 plot.onpointerdown=e=>{plot.setPointerCapture(e.pointerId);pick(e)}
 plot.onpointermove=e=>{if(plot.hasPointerCapture(e.pointerId))pick(e)}
 plot.onpointerup=()=>slider.dispatchEvent(new Event('change',{bubbles:true}))
 slider.oninput=()=>inspect(+slider.value)
 for(const b of root.querySelectorAll('[data-ray-pick]'))b.onclick=()=>inspect(+b.dataset.rayPick)
 for(const b of root.querySelectorAll('[data-ray-step]'))b.onclick=()=>inspect(s.rayIndex+Number(b.dataset.rayStep))
 inspect(s.rayIndex)
}
