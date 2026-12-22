import {clock,fmt,local,sample} from './data.js'
import {casesFor} from './drift.js'
import {icon} from './ui.js'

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
export function fixRow(s,d,lo,hi){
 if(s.partSpan!=='focus')return ''
 const fixes=d.rows.filter(p=>p.t>=lo&&p.t<=hi)
 const marks=fixes.map(({t,geo,i})=>{
  const direct=d['height-mode']?.direct.some(p=>p.archive===t)
  const title=`Fix ${i+1} · ${clock(t,s.utc,true)} ${s.utc?'UTC':'EST'} · ${fmt(geo)} ft GNSS`+(direct?' · matches a direct GNSS height in RealTraffic':'')
  return `<button class="fix-tick${direct?' direct':''}" style="left:${100*(t-lo)/(hi-lo)}%" data-fix-time="${t}" title="${title}" aria-label="${title}"><i></i></button>`
 })
 return `<button class="fix-name" data-action="fixComparison" title="Compare the fixes used to place each model release">ADS-B fixes ${icon('ArrowUpRight',12)}</button>
  <div class="fix-ticks" role="group" aria-label="Aircraft fixes in this four-second window">${marks.join('')}<span></span></div>
  <button class="fix-state" data-action="fixComparison"></button>`
}
export function bindFixRow(root,d,lo,hi){
 const line=root.querySelector('.fix-ticks span')
 if(!line)return ()=>{}
 const state=root.querySelector('.fix-state')
 const ticks=root.querySelectorAll('[data-fix-time]')
 let old
 return t=>{
  line.style.left=100*(t-lo)/(hi-lo)+'%'
  const p=sample(d.rows,t)
  const key=p.exact?p.i:-p.i
  if(key===old)return
  old=key
  state.classList.toggle('exact',p.exact)
  state.textContent=p.exact?'Fix '+(p.i+1):p.gap.toFixed(2)+' s gap'
  state.title=(p.exact?'Cursor at an archived aircraft position':'Cursor between fixes '+(p.i+1)+' and '+(p.i+2))+'. Compare all releases'
  state.setAttribute('aria-label',state.title)
  for(const b of ticks)b.classList.toggle('exact',p.exact&&+b.dataset.fixTime===p.t)
 }
}
