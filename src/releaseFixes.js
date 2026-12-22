import {clock,fmt,local,sample} from './data.js'
import {casesFor} from './drift.js'

// A fix is an archived aircraft position. Even a model time equal to a fix
// cannot establish a detachment. Never snap the model to a receiver report.
export function bracket(rows,t){
 const center=sample(rows,t)
 const left=rows[center.i-Number(center.exact)],right=rows[center.i+1]
 let across=null
 if(left&&right&&!center.exact){
  const [x,z]=local(left.lat,left.lon),[u,v]=local(right.lat,right.lon)
  across=1000*Math.hypot(x-u,z-v)
 }
 return {left,center,right,across}
}
export function checkReleases(s,d){
 const data=d['release-fixes']
 return casesFor(s,d).map(a=>({
  id:a.id,...bracket(d.rows,a.release),distances:data.distances_m[a.release.toFixed(2)]
 })).sort((a,b)=>a.center.t-b.center.t||a.id-b.id)
}

export function fixMarkers(s,d,lo,hi){
 if(s.partSpan!=='focus')return null
 return d.rows.filter(p=>p.t>=lo&&p.t<=hi).map(({t,geo,i})=>{
  const direct=d['height-mode']?.direct.some(p=>p.archive===t)??false
  const title='Fix '+(i+1)+' · '+clock(t,s.utc,true)+' '+(s.utc?'UTC':'EST')+' · '+fmt(geo)+' ft GNSS'+
   (direct?' · matches a direct GNSS height in RealTraffic':'')
  return {t,direct,title,at:100*(t-lo)/(hi-lo)}
 })
}

export function bindFixRow(root,d,lo,hi){
 const line=root.querySelector('.fix-ticks span')
 if(!line)return ()=>{}
 const state=root.querySelector('.fix-state')
 const readout=state.querySelector('span')
 const ticks=root.querySelectorAll('[data-fix-time]')
 let old
 return t=>{
  line.style.left=100*(t-lo)/(hi-lo)+'%'
  const p=sample(d.rows,t)
  const key=p.exact?p.i:-p.i
  if(key===old)return
  old=key
  state.classList.toggle('exact',p.exact)
  readout.textContent=p.exact?'Fix '+(p.i+1):p.gap.toFixed(2)+' s gap'
  state.title=(p.exact?'Cursor at an archived aircraft position':'Cursor between fixes '+(p.i+1)+' and '+(p.i+2))+'. Compare all releases'
  state.setAttribute('aria-description',state.title)
  for(const b of ticks)b.classList.toggle('exact',p.exact&&+b.dataset.fixTime===p.t)
 }
}
