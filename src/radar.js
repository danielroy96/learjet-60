import {END,radarSection,local,sample,fmt,clock,clamp,colors,sectionStart} from './data.js'
import {link,icon,$,kv,group} from './ui.js'

const stations=[['KAMX','Miami'],['KMLB','Melbourne']]
const coverage={inside:'Height overlaps',below:'Below radar coverage',gap:'Between beams',above:'Above radar coverage',unavailable:'Unavailable'}
const dbz=v=>v==null?'No reading':v+' dBZ'
const offset=v=>Math.abs(v)<.5?'Same second':fmt(Math.abs(v))+' s '+(v<0?'earlier':'later')
const reference='https://github.com/danielroy96/learjet-60/blob/main/docs/beam-check.md'

export function rayAt(archive,site,t){
 if(t<archive.t0||t>archive.end)return null
 const event=Object.values(archive.events).find(p=>Math.abs(p.t-t)<.001)
 if(event)return {...event[site].selected,t:event.t}
 const i=Math.min(Math.round((t-archive.t0)/archive.step),archive[site].rows.length-1)
 const row=archive[site].rows[i],time=Math.min(archive.end,archive.t0+i*archive.step)
 return {...Object.fromEntries(archive.columns.map((k,n)=>[k,row[n]])),t:time,dtSeconds:row[4]-time}
}
export function beamColor(z){
 return colors[clamp(Math.floor((z-10)/8),0,7)]
}
// Each cell corresponds to a single sampled ray. Neither interpolation of
// reflectivity nor extrusion of the map's maximum into a storm is used.
export function sliceCells(data,start){
 const cells=[]
 const geo=t=>{
  const p=sample(data.rows,t)
  return local(p.lat,p.lon)
 }
 for(let s=Math.max(sectionStart,Math.round(start));s<=END;s++){
  const t0=Math.max(start,s-.5),t1=Math.min(END,s===Math.floor(END)?END:s+.5)
  if(t1<=t0)continue
  const col=radarSection(data.section,s)
  const p=geo(t0),q=geo(t1)
  col.forEach(([h,z],i)=>{
   if(z<20)return
   const lo=i===0?h:(h+col[i-1][0])/2
   const hi=Math.min(40093,i===col.length-1?h:(h+col[i+1][0])/2)
   if(lo>=hi)return
   cells.push({t:s,p,q,y0:(lo-17)*.0003048,y1:(hi-17)*.0003048,z:z/2})
  })
 }
 return cells
}
export function rayPanel(s,data){
 const archive=data['beam-check']
 const el=$('#ray-panel')
 const first=rayAt(archive,'KAMX',s.t)
 if(!first||!el||el.dataset.stamp===String(first.t))return
 el.dataset.stamp=first.t
 el.innerHTML=stations.map(([k,city])=>{
  const r=rayAt(archive,k,s.t)
  return '<div class="radar-row"><div>'+city+'<b>'+dbz(r.dbz)+'</b></div><span>'+coverage[r.coverage]+' · '+offset(r.dtSeconds)+'</span></div>'
 }).join('')
}
export function beamAction(text){
 return '<button class="text-link" data-action="rays">'+text+' '+icon('ArrowRight',14)+'</button>'
}
function beamPlot(archive,rows,t){
 const point=rayAt(archive,'KAMX',t)
 const alt=sample(rows,point.t).geo+archive.geoidFt
 const y=h=>236-h/50000*208
 const flightY=y(alt)
 let drawing='<svg viewBox="0 0 600 280" class="ray-chart" role="img" aria-label="Geometric altitude above mean sea level and the vertical beams at the flight path">'
 for(let h=0;h<=50000;h+=10000){
  drawing+='<path stroke="#304054" stroke-dasharray="4 4" d="M70 '+y(h)+'H580"/><text x="6" y="'+(y(h)+5)+'">'+(h?h/1000+'k':'0')+'</text>'
 }
 stations.forEach(([k,label],i)=>{
  const r=rayAt(archive,k,t),x=90+256*i
  const c=r.dbz==null?'#93a2af':beamColor(r.dbz)
  drawing+='<rect x="'+x+'" y="'+y(r.highFt)+'" width="200" height="'+(y(r.lowFt)-y(r.highFt))+'" stroke="'+c+'" fill="'+c+'60" rx="3"/>'
   +'<path d="M'+x+' '+y(r.centerFt)+'h200" stroke="'+c+'" stroke-width="2"/>'
   +'<text x="'+(x+100)+'" y="260" text-anchor="middle">'+label+' · '+dbz(r.dbz)+'</text>'
 })
 drawing+='<path d="M65 '+flightY+'H574" stroke="#ffc26c" stroke-width="2.5"/>'
 for(const x of [190,446])drawing+='<circle cx="'+x+'" cy="'+flightY+'" r="4" fill="#ffc26c" stroke="#132233"/>'
 return drawing+'</svg>'
}
export function beamDialog(s,d,dialog){
 const a=d['beam-check']
 const crest=a.events.crest.t
 const t=s.page==='weather'?clamp(s.t,a.t0,END):crest
 const picks=[[crest,'GNSS high'],[64109,'Mayday'],[64143,'Bank call'],[END,'Last fix']]
 dialog('Weather radar at flight height',`<div id="rays">
 <p>Compare the closest rays with nominal vertical coverage, including scans made after the aircraft passed. Each band spans the beam’s half-power limits in feet MSL.</p>
 ${group(picks,'radartime',t)}
 <div id="ray-chart"></div>
 <div class="graph-legend"><span class="swatch path" id="ray-alt"></span><span>Bars show beam depth</span></div>
 <label class="slider">Track time · UTC <output id="ray-at"></output><input type="range" aria-label="Radar comparison time" min="${a.t0}" max="${END}" value="${t}" step=".01" id="ray-time"></label>
 <div id="ray-cards"></div>
 <p class="fine">A height overlap can still miss the jet sideways. A missing value can mean a weak or invalid return. The local range uses gates within 3 km. These are precipitation measurements. They cannot resolve a gust or establish icing.</p>
 <p id="ray-jump"></p>
 <p>${link(reference,'Beam geometry & limitations')} · ${link('./data/beam-check.json','All ray comparisons')}</p></div>`)
 const input=$('#ray-time')
 function update(){
  const t=+input.value,r=rayAt(a,'KAMX',t)
  for(const b of document.querySelectorAll('[data-radartime]'))b.classList.toggle('active',Math.abs(+b.dataset.radartime-t)<.001)
  $('#ray-chart').innerHTML=beamPlot(a,d.rows,t)
  $('#ray-alt').textContent='Aircraft ≈ '+fmt(sample(d.rows,r.t).geo+a.geoidFt)+' ft MSL'
  $('#ray-at').textContent=clock(r.t,true,true)
  $('#ray-cards').innerHTML=stations.map(([k,name])=>{
   const z=rayAt(a,k,t)
   const ref=a[k].volumes[z.volumeIndex]
   return `<section>
   <h3>${name} · ${k}</h3>
   <p>${coverage[z.coverage]} · ${offset(z.dtSeconds)}</p>
   ${kv('Ray · UTC',clock(z.rayUtc,true,true))+kv('Centre',fmt(z.centerFt)+' ft')+kv('Height band',fmt(z.lowFt)+'–'+fmt(z.highFt)+' ft')+kv('Nearest gate',dbz(z.dbz))+kv('Within 3 km',z.minDbz==null?'—':z.minDbz+' to '+dbz(z.maxDbz))}
   ${z.angularOffsetDeg!=null?kv('Angular offset',z.angularOffsetDeg.toFixed(3)+'°'):''}
   <p>${link(ref.url,'Level II · '+clock(ref.start,true))}</p></section>`
  }).join('')
  $('#ray-jump').innerHTML='<button class="text-link" data-seek="'+r.t+'" data-to="weather" data-slice="1">View in 3D '+icon('ArrowRight',14)+'</button>'
 }
 input.oninput=update
 for(const b of document.querySelectorAll('[data-radartime]'))b.onclick=()=>{input.value=b.dataset.radartime;update()}
 update()
}
export function beamStudy(d){
 const a=d['beam-check'],f=a.events.crest
 return `<article class="radar-study">
 <h2>Did two radars see the same weather?</h2>
 <p>Near the top of the climb, the aircraft passed the plotted position at 17:48:14.95 UTC, about ${fmt(f.altitudeFt)} ft MSL. No beam centred on the aircraft at that time. Miami’s closest overlapping ray arrived 74 seconds later. Melbourne’s nearest readings were about 200 seconds either side of passage.</p>
 <div class="table"><table><thead><tr><th>Station</th><th>Ray · UTC</th><th>Timing</th><th>Beam centre</th><th>Reflectivity</th><th>Within 3 km</th></tr></thead><tbody>
 ${stations.map(([id,name])=>['before','after'].map(i=>{
  const r=f[id][i]
  return '<tr><td>'+name+'</td><td>'+clock(r.rayUtc,true,true)+'</td><td>'+offset(r.dtSeconds)+'</td><td>'+fmt(r.centerFt)+' ft</td><td>'+dbz(r.dbz)+'</td><td>'+r.minDbz+'–'+dbz(r.maxDbz)+'</td></tr>'
 }).join('')).join('')}
 </tbody></table></div>
 <p>Melbourne’s two rays were off-axis. Both had a measured reflectivity value, with a separate correlation field flagged for range folding. Neither station provides a simultaneous sample of the air at the aircraft. Local variation and storm motion limit comparisons.</p>
 <h3>Compare the multi-radar mosaic</h3>
 <p>The NOAA MRMS grid stamped 17:48:37 UTC combines several scans. At the nearest grid point the peak was 49.5 dBZ at 3.5–4.5 km MSL. The aircraft was about 11.4 km high at the local crest. The two levels on either side gave 27 dBZ at 11 km and 20.5 dBZ at 12 km. The product time falls about 22 seconds after passage. The mosaic can reuse the same radar observations.</p>
 <p>In this volume the closest grid centre reaching 30 dBZ was 1.5 km from the jet, about 1.4 km below it. Open the mosaic and select <b>30</b> to see that grid centre and the surrounding echoes.</p>
 <button class="text-link" data-mosaic-jump="64094.95">Open the 3D radar mosaic ${icon('ArrowRight',14)}</button><br>
 <button class="text-link" data-study="rays">Check beam times at four radars ${icon('ArrowRight',14)}</button><br>
 ${beamAction('Explore both radar beams')} · ${link(reference,'Source records and quality checks')}
 </article>`
}
