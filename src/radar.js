import {END,radarSection,local,sample,fmt,clock,clamp,colors,sectionStart} from './data.js'
import {link,icon,$} from './ui.js'

export const stations=[['KAMX','Miami'],['KMLB','Melbourne']]
export const coverage={inside:'Beam covers flight height',below:'Below radar coverage',gap:'Between beams',above:'Above radar coverage',unavailable:'Unavailable'}
export const dbz=v=>v==null?'No reading':v+' dBZ'
export const offset=v=>Math.abs(v)<.5?'Same second':fmt(Math.abs(v))+' s '+(v<0?'earlier':'later')
export const reference='https://github.com/danielroy96/learjet-60/blob/main/docs/beam-check.md'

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
export function beamStudy(d){
 const a=d['beam-check'],f=a.events.crest
 return `<article class="radar-study">
 <h2>Did two radars see the same weather?</h2>
 <p>Near the top of the climb, the aircraft passed the plotted position at 17:48:14.95 UTC, about ${fmt(f.altitudeFt)} ft MSL. No beam centred on the aircraft at that time. Miami’s closest overlapping ray arrived 74 seconds later. Melbourne’s nearest readings were about 200 seconds either side of passage.</p>
 <div class="table" tabindex="0" role="region" aria-label="Miami and Melbourne radar measurements"><table><thead><tr><th>Station</th><th>Ray · UTC</th><th>Timing</th><th>Beam centre</th><th>Reflectivity</th><th>Within 3 km</th></tr></thead><tbody>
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
