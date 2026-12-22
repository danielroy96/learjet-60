import {clock,fmt,parts} from './data.js'
import {casesFor} from './drift.js'
import {$,group,icon,kv,link} from './ui.js'
import {beamColor} from './radar.js'
import {releaseColumns,column,neighbours,flightHeight,layerBounds,NO_COVERAGE,NO_RETURN} from './mrms.js'

const note='https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md'
const available=()=>!$('#scene').classList.contains('no-webgl')
const orbit=s=>s.cam==='orbit'&&s.curtain&&available()
const zone=s=>s.utc?'UTC':'EST'
const km=n=>n+' km'
const dbz=v=>v===NO_COVERAGE?'No coverage':v===NO_RETURN?'No retained echo':v/10+' dBZ'
const height=v=>v===-3000?'No coverage':v===-1000?'No height':km(v/1000)
function product(s,f){
 const last=Math.max(...f.times)
 return clock(f.t,s.utc)+(last!==f.t?'–'+clock(last,s.utc).slice(-2):'')
}
export function mosaicControls(s,d){
 const m=d.mrms
 const modes=[[0,'Section'],[18,'18'],[30,'30'],[40,'40'],[50,'50']]
 const three=available()?`<div class="echo-controls">
   <span>3D radar · echo surface in dBZ</span>
   ${group(modes,'echo',orbit(s)?s.echo:-1)}
   ${orbit(s)&&s.echo?'<p class="fine">The surface follows the selected radar strength. Lines mark 2 km height steps. Gaps can reflect missing measurements.</p>':''}
  </div>`:''
 const option=(i,x,id)=>`<option value="${i}" ${i===id?'selected':''}>${x}</option>`
 return `<div class="mosaic-controls">
  <label>Volume · ${zone(s)}<select id="mosaic-frame"><option value="-1">Nearest time</option>${m.frames.map((f,i)=>option(i,product(s,f),s.mosaicFrame)).join('')}</select></label>
  <label>Map level · MSL<select id="mosaic-level"><option value="-1">Nearest height</option>${m.levels.map((z,i)=>option(i,km(z)+' · '+fmt(z/.0003048)+' ft',s.mosaicLevel)).join('')}</select></label>
  </div>${three}`
}
function profile(m,values,h,k){
 const X=v=>34+218*v/600
 const Y=z=>176-8.4*z
 const band=(i,v)=>{
  const [a,b]=layerBounds(m,i)
  const color=v===NO_COVERAGE?'url(#mrms-gap)':v===NO_RETURN?'#172230':v<100?'#4d7484':beamColor(v/10)
  return `<rect x="34" y="${Y(b)}" width="${v<=NO_RETURN?218:Math.max(1,X(v)-34)}" height="${Y(a)-Y(b)}" fill="${color}"/>`
 }
 const [a,b]=layerBounds(m,k)
 return `<svg viewBox="0 0 276 203" role="img" aria-label="Reflectivity by height. White outline at the map level. Orange line at aircraft altitude.">
  <defs><pattern id="mrms-gap" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 4L4 0" stroke="#5d6e85"/></pattern></defs>
  ${[0,5,10,15].map(z=>`<text x="27" y="${Y(z)+3}" text-anchor="end">${z}</text><path stroke="#344151" d="M34 ${Y(z)}h218"/>`).join('')}
  <text x="28" y="18" text-anchor="end">km</text>
  ${[0,20,40,60].map(z=>`<text x="${X(z*10)}" y="194" text-anchor="middle">${z}</text><path stroke="#344151" d="M${X(z*10)} 16V176"/>`).join('')}
  <text x="139" y="194" text-anchor="middle">dBZ</text>
  ${values.map((v,i)=>band(i,v)).join('')}
  <rect x="33" y="${Y(b)}" width="220" height="${Y(a)-Y(b)}" fill="none" stroke="#e9f5ff" stroke-width="1.2"/>
  <path stroke="#16110a" stroke-width="3" d="M32 ${Y(h)}H260"/>
  <path stroke="#ffba59" stroke-width="1.7" d="M32 ${Y(h)}H260"/><path d="M254 ${Y(h)}l9 -4v8Z" fill="#ffba59"/>
 </svg>`
}
function displayDistance(s,v){
 if(!s.echo||!orbit(s))return ''
 const a=v.nearest
 if(!a)return '<p class="fine">No qualifying cell in the loaded volume or the aircraft is outside the grid.</p>'
 const dy=fmt(Math.abs(a.vertical),1)+' km '+(a.vertical>0?'above':'below')
 const offset=v.frame.times[a.level]-s.t
 return `<div class="echo-near">
  <b>Nearest grid centre ≥ ${s.echo} dBZ</b>
  ${kv('3D distance',fmt(a.distance,1)+' km')}
  ${kv('Along the ground',fmt(a.horizontal,1)+' km')}
  ${kv('Relative height',Math.abs(a.vertical)<.05?'Within 50 m':dy)}
  ${kv('Grid sample',a.dbz+' dBZ · '+km(a.msl))}
  <p class="fine">White dot · ${clock(v.frame.times[a.level],s.utc)} ${zone(s)}${Math.abs(offset)<.05?'':' · '+fmt(Math.abs(offset),1)+' s '+(offset>0?'after':'before')+' passage'}. Distance to a grid centre, independent of the map level. A cloud can extend beyond the measured echoes.</p>
 </div>`
}
export function showMosaic(s,d,p){
 const m=d.mrms,v=d.mosaic,el=$('#wxdata')
 const links=$('.mosaic-links')
 if(!links.hasChildNodes())links.innerHTML=`<button class="text-link" data-mosaic-jump="64094.95">Inspect the climb high point ${icon('ArrowRight',14)}</button><br><button class="text-link" data-study="area">Compare two radar maps ${icon('ArrowRight',14)}</button><br>${link(note,'How to read the mosaic')}`
 const {frame,level,cell,grid}=v,h=flightHeight(p),at=m.levels[level]
 const label=product(s,frame)+' '+zone(s)
 const stamp=$('#mosaic-stamp')
 const name=orbit(s)&&s.echo?s.echo+' dBZ · '+label+' · '+km(at)+' map':'MRMS · '+label+' · '+km(at)+' MSL'
 const text=grid?name:v.failed?'Mosaic unavailable':'Loading MRMS…'
 if(stamp&&stamp.textContent!==text)stamp.textContent=text
 if(s.weatherParts)releaseTable(s,d,label)
 if(!grid){
  if(el.dataset.ready==='0'&&el.dataset.message===text)return
  el.dataset.ready='0'
  el.dataset.message=text
  el.innerHTML='<p>'+(v.failed?'Radar grid unavailable. Try another volume or reload.':'Loading radar volume for '+label+'…')+'</p>'
  return
 }
 const refresh=[v.key,cell,s.t.toFixed(1),h.toFixed(3),s.utc].join('/')
 if(el.dataset.ready==='1'&&el.dataset.position===refresh)return
 el.dataset.position=refresh
 const near=neighbours(m,grid,cell,level)
 const {profile:values,max,at:peak,tops}=column(m,grid,cell)
 const delta=frame.times[level]-s.t,relative=fmt(Math.abs(delta),1)+' s '+(delta<0?'before':'after')
 const peakLabel=max<=NO_RETURN?dbz(max):dbz(max)+' · '+km(m.levels[peak])
 el.dataset.ready='1'
 el.innerHTML=`<div class="mosaic-read">
  ${kv('Product stamp',label)}
  ${kv('Map level',km(at)+' MSL')}
  ${kv('Return at map level',dbz(values[level]))}
  ${kv('3 × 3 cells · '+near.length+' values',near.length?Math.min(...near)+'–'+Math.max(...near)+' dBZ':'No readings')}
  ${kv('Aircraft MSL','≈ '+fmt(h,2)+' km')}
  ${kv('Column peak',peakLabel)}
  <p class="fine">${Math.abs(delta)<.05?'Same clock time.':'Level stamp '+relative+' passage.'} ${h<.5?'Jet below the lowest grid level. ':''}The mosaic combines scans from different times.</p>
  ${displayDistance(s,v)}
  <div class="mosaic-profile">${profile(m,values,h,level)}</div>
  <div class="mosaic-key"><span>Aircraft</span><span>Map level</span><span>No coverage</span></div>
  <h3>Echo tops · MSL</h3>
  ${m.thresholds.map((v,i)=>kv(v+' dBZ',height(tops[i]))).join('')}
  <p class="fine">Each top marks a radar threshold. A missing top cannot establish clear air. The chart and 3D view use one volume across the flight path. A radar surface cannot establish the cloud boundary or turbulence. Select a fixed time to hold the volume while scrubbing.</p>
 </div>`
}

function releaseTable(s,d,label){
 const el=$('.release-echo'),v=d.mosaic
 if(!v.grid){el.hidden=true;return}
 el.hidden=false
 const key=[v.index,s.run,s.utc].join('/')
 if(key!==el.dataset.key){
  el.dataset.key=key
  const rows=releaseColumns(d,casesFor(s,d))
  el.innerHTML=`<h3>Radar near modelled separations</h3>
   <p class="fine">One volume · ${label}. Each row uses the level closest to the modelled release height. Select a row to follow that level.</p>
   <div class="echo-columns"><span>ID</span><span>Model · ${zone(s)}</span><span>km MSL</span><span>dBZ</span></div>
   ${rows.map(({id,release,height,value,stamp})=>{
    const text=clock(release,s.utc,true),tag=parts[id-1].name+' · '+text+' '+zone(s)+' · '+height+' km · '+dbz(value)+' at '+clock(stamp,s.utc)
    return `<button class="echo-columns" data-echo-release="${id}" title="${tag}" aria-label="${id} · ${tag}"><b>${id}</b><span>${text}</span><span>${height}</span><span>${value>NO_RETURN?value/10:value===NO_COVERAGE?'Gap':'None'}</span></button>`
   }).join('')}
   <p class="fine">The times come from the fragment model. Radar cannot date a separation. “Gap” means no coverage. “None” means no retained echo.</p>`
 }
 const current=casesFor(s,d)[s.piece-1]
 const id=Math.abs(s.t-current.release)<.001?s.piece:0
 if(el.dataset.current!==String(id)){
  el.dataset.current=id
  for(const row of el.querySelectorAll('button'))row.setAttribute('aria-pressed',String(+row.dataset.echoRelease===id))
 }
}
