import {clock,fmt,rad,sample,sectionStart} from './data.js'
import {$,$$,icon,link,kv} from './ui.js'

const methods='https://github.com/danielroy96/learjet-60/blob/main/docs/lightning.md'
const km=v=>fmt(v/1000,2)+' km'
export function opticalList(data){
 return data.scans.flatMap(({satellite,flashes})=>flashes.map(f=>({
  ...f,satellite,key:satellite+'-'+f.id,pixel:Math.min(...f.events.map(p=>p[5]))
 }))).sort((a,b)=>a.start-b.start)
}
export function opticalStudy(d){
 const n=d.optical.scans.reduce((a,b)=>a+b.files,0)
 const list=opticalList(d.optical)
 const within=list.filter(f=>f.satellite===19&&f.distance<=10000).length
 return `<details id="optical-test">
  <summary>How close was lightning to the aircraft?</summary>
  <p>GOES-19 detected ${within} flash centres within 10 km of the moving jet. The closest was <b>4.67 km away, 2.82 seconds before the local GNSS high</b>. Satellite imagery shows light spread through clouds. These positions cannot establish a strike, the height of a discharge or what caused the descent.</p>
  <div class="optical-shortcuts">
   <button data-opt="19-47986">Closest flash centre</button>
   <button data-opt="18-42512">Closest pixel centre</button>
   <button data-opt="19-53642">Compare satellites</button>
  </div>
  <div class="optical-select">
   <button id="opt-prev" aria-label="Previous flash">${icon('ChevronLeft',16)}</button>
   <select id="opt-list" aria-label="Select satellite and flash"></select>
   <button id="opt-next" aria-label="Next flash">${icon('ChevronRight',16)}</button>
  </div>
  <div class="optical-grid">
   <div>
    <div id="opt-map"></div>
    <div class="opt-key"><span>Jet track</span><span>Flash centre</span><span>Pixel centres</span></div>
    <label for="opt-step">Optical group <output id="opt-time"></output></label>
    <input id="opt-step" type="range" min="0" step="1">
    <div id="opt-read"></div>
   </div>
   <div id="opt-card"></div>
  </div>
  <p class="fine">Each event is light registered in one pixel. A group combines nearby detections in one frame. Each satellite combines groups into flashes. Dots mark pixel centres at their published positions. The physical pixels span roughly 8–14 km. Repeated events can overlap. The white cross marks the brightness-weighted flash centre.</p>
  <p class="fine">Across ${fmt(n)} files, ${list.length} quality-screened reports have a centre or a constituent pixel centre within 30 km of the moving aircraft. Each sensor is counted separately. The satellites have different fields of view and can report the same flash differently. Missing detections cannot exclude lightning.</p>
  <p class="fine">${link(methods,'Method and limitations')} · ${link('./data/optical.json','Events and groups')} · ${link('./data/optical-files.json','NOAA file inventory')}</p>
 </details>`
}
// The schematic is centred on the jet at flash onset. Reported distances use
// WGS84 geodesics at each instant, from scripts/lightning_path.py.
function plot(d,f,twin,step){
 const jet=sample(d.rows,f.start)
 const m=Math.sin(jet.lat*rad)**2
 const dx=111.31949*Math.cos(jet.lat*rad)/Math.sqrt(1-.00669438*m)
 const dy=110.57428/(1-.00669438*m)**1.5
 const extent=Math.max(...[f,twin].filter(Boolean).map(p=>Math.max(p.distance,...p.events.map(e=>e[5]))))/1000
 const radius=Math.max(13,Math.ceil(extent/5)*5+3)
 const R=198/radius
 const x=lon=>260+(lon-jet.lon)*dx*R
 const y=lat=>223-(lat-jet.lat)*dy*R
 // Only use an image if the bounds cover the whole frame.
 const key=['area','zone','fl','gulf'].find(k=>{
  const [w,s,e,n]=d.bounds[k]
  return x(w)<=0&&y(n)<=0&&x(e)>=520&&y(s)>=446
 })
 let base=''
 if(key){
  const [w,s,e,n]=d.bounds[key]
  const mapY=lat=>key==='gulf'?y(lat):223+(Math.asinh(Math.tan(jet.lat*rad))-Math.asinh(Math.tan(lat*rad)))*Math.cos(jet.lat*rad)*dy*R/rad
  base=`<image href="./maps/${key}.webp" preserveAspectRatio="none" x="${x(w)}" y="${mapY(n)}" width="${x(e)-x(w)}" height="${mapY(s)-mapY(n)}" opacity=".36"/>`
 }
 const coords=p=>x(p.lon).toFixed(2)+','+y(p.lat).toFixed(2)
 const fixes=d.rows.filter(q=>Math.abs(q.t-f.start)<radius*9).concat(jet).sort((a,b)=>a.t-b.t)
 const path=fixes.map(coords).join(' ')
 const ring=radius<=15?5:radius<=30?10:20
 const dots=new Map()
 for(const [,lat,lon,,index] of f.events){
  const where=lon+','+lat
  const on=step===0||index===step-1
  if(!on&&dots.has(where))continue
  dots.set(where,{on,svg:`<circle cx="${x(lon)}" cy="${y(lat)}" r="${on?5:4}" opacity="${on?1:.22}" fill="#64e4f5" stroke="#081827" stroke-width="1.5"/>`})
 }
 const centre=(p,color)=>`<g transform="translate(${coords(p)})" stroke="${color}" stroke-width="3.5"><path d="M-10 0H10 M0 -10V10" stroke="#101d2b" stroke-width="6"/><path d="M-10 0H10 M0 -10V10"/></g>`
 const ringLabels=[]
 // Pick one clear spoke so the range scale does not cover a flash or the route.
 const avoid=[...fixes,f,twin,...f.events.map(([,lat,lon])=>({lat,lon}))].filter(Boolean)
 const choices=[0,-45,45,-90,90,135,-135,180].map(a=>{
  const dx=Math.sin(a*rad)*R,dy=-Math.cos(a*rad)*R
  let clear=4
  for(let n=ring;n<=radius;n+=ring)for(const p of avoid)clear=Math.min(clear,Math.hypot((260+dx*n-x(p.lon))/48,(223+dy*n-y(p.lat))/24))
  return {dx,dy,clear}
 })
 const spoke=choices.sort((a,b)=>b.clear-a.clear)[0]
 for(let n=ring;n<=radius;n+=ring)ringLabels.push(`<circle cx="260" cy="223" r="${R*n}" fill="none" stroke="#e3f3ff" opacity=".4" stroke-dasharray="4 5"/><text x="${260+spoke.dx*n}" text-anchor="middle" y="${229+spoke.dy*n}">${n} km</text>`)
 return `<svg viewBox="0 0 520 446" role="img" aria-label="Flash centre ${km(f.distance)} from the aircraft. North is up.">
  <rect width="520" height="446" fill="#0d1926"/>${base}${ringLabels.join('')}
  <polyline points="${path}" fill="none" stroke="#ffb656" stroke-width="2.5"/>
  ${[...dots.values()].sort((a,b)=>a.on-b.on).map(q=>q.svg).join('')}
  ${twin?'<line x1="'+x(f.lon)+'" y1="'+y(f.lat)+'" x2="'+x(twin.lon)+'" y2="'+y(twin.lat)+'" stroke="#f1a5df" stroke-width="2" stroke-dasharray="4 3"/>'+centre(twin,'#ffabe8'):''}
  ${centre(f,'white')}
  <path transform="translate(260,223) rotate(${jet.track})" d="M0 -13L9 10 0 6 -9 10Z" fill="#ffb656" stroke="#1b2330" stroke-width="2"/>
  <text x="474" y="33">N ↑</text>
  <text x="12" y="432" class="opt-credit">${key==='gulf'?'Natural Earth':key?'USGS / USDA · NAIP':''}</text>
 </svg>`
}
export function bindOptical(s,d){
 const list=opticalList(d.optical)
 const select=$('#opt-list'),slider=$('#opt-step'),prev=$('#opt-prev'),next=$('#opt-next')
 const when=t=>clock(Math.round(t*100)/100,s.utc,true)
 const zone=s.utc?'UTC':'EST'
 select.innerHTML=list.map((f,i)=>`<option value="${f.key}">${i+1} · GOES-${f.satellite} · ${when(f.start)} ${zone} · ${km(f.distance)}</option>`).join('')
 function update(key,step=0){
  const f=list.find(p=>p.key===key)||list.find(p=>p.key==='19-47986')
  s.flashId=select.value=f.key
  const twin=f.match&&list.find(p=>p.key===f.match.key)
  prev.disabled=select.selectedIndex===0
  next.disabled=select.selectedIndex===list.length-1
  for(const b of $$('.optical-shortcuts button'))b.setAttribute('aria-pressed',String(b.dataset.opt===f.key))
  $('#opt-card').innerHTML=`
   <h3>GOES-${f.satellite} · Flash ${f.id}</h3>
   ${kv('First detection',when(f.start)+' '+zone)}
   ${kv('Jet to flash centre',km(f.distance))}
   ${kv('Jet to closest pixel centre',km(f.pixel))}
   ${kv('Area of illuminated pixels',fmt(f.area)+' km²')}
   ${kv('Flash duration',fmt((f.end-f.start)*1000)+' ms')}
   ${kv('Groups / events',f.groups.length+' / '+f.events.length)}
   <p class="fine">The replay position at the first detection sits between fixes ${fmt(f.nextFix-f.firstFix,2)} s apart.${f.frDistance!=null?' Using Flightradar24’s timestamps gives a centre distance of '+km(f.frDistance)+'.':''}</p>
   ${twin?`<p class="opt-other"><b>Pink cross · GOES-${twin.satellite}</b><br>Its first detection is within 1 ms. The two centres are ${km(f.match.separation)} apart. Similar timing alone cannot confirm a match.</p>
    <button class="text-link" data-opt="${twin.key}">Switch satellite ${icon('ArrowRight',14)}</button><br>`:''}
   <button class="text-link" data-seek="${Math.round(f.start*1000)/1000}" data-to="${f.start>=sectionStart?'weather':'flight'}">View aircraft at flash time ${icon('ArrowRight',14)}</button>
   <p class="fine">${link(f.url,'NOAA · source file')}</p>`
  const peer=$('#opt-card [data-opt]')
  if(peer)peer.onclick=()=>update(twin.key)
  slider.max=f.groups.length
  slider.value=Math.min(step,f.groups.length)
  slider.oninput=()=>{
   const n=s.optStep=slider.valueAsNumber
   const g=f.groups[n-1]
   const events=n?f.events.filter(row=>row[4]===n-1):f.events
   $('#opt-map').innerHTML=plot(d,f,twin,n)
   const u=g?n+' of '+f.groups.length+' · +'+fmt((g[0]-f.start)*1000)+' ms':'All '+f.groups.length+' groups'
   $('#opt-time').textContent=u
   slider.setAttribute('aria-valuetext',u)
   $('#opt-read').textContent=events.length+(events.length===1?' event':' events')+' · Nearest pixel centre '+km(Math.min(...events.map(v=>v[5])))
  }
  slider.oninput()
 }
 select.onchange=()=>update(select.value)
 prev.onclick=()=>update(list[select.selectedIndex-1].key)
 next.onclick=()=>update(list[select.selectedIndex+1].key)
 $$('.optical-shortcuts button').forEach(b=>b.onclick=()=>update(b.dataset.opt))
 update(s.flashId,s.optStep)
}
