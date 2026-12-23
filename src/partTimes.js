import {clock,clamp,parts,END} from './data.js'
import {replayEnd} from './impact.js'
import {casesFor,simStart,shortNames} from './drift.js'

export const partSpans=['fit','focus','90']
const small=['Mid elevator','Right fin','Aileron','Fin skin','Outer elevator','Skin','Lower fin','Unknown']
export const orderedReleases=(s,d)=>casesFor(s,d).slice().sort((a,b)=>a.release-b.release||a.id-b.id)

// The plotted times are never displaced to accommodate labels. A window
// can end at the final fix even if that leaves a selected time off centre.
export function partBounds(s,d){
 if(s.partSpan==='90')return [simStart,replayEnd(s)]
 const rows=casesFor(s,d)
 if(s.partSpan==='focus'){
  const start=clamp(rows[s.piece-1].release-2,simStart,END-4)
  return [start,start+4]
 }
 const times=rows.map(a=>a.release)
 return [Math.max(simStart,Math.floor(Math.min(...times))-2),Math.min(END,Math.ceil(Math.max(...times))+2)]
}
export function partWindow(s,d){
 if(!s.partSpan||!partSpans.includes(s.partSpan)||s.range!==3||s.t<simStart||s.t>replayEnd(s))return ''
 if(s.page==='fragments'&&s.longFall)return ''
 if(s.page==='flight'&&!s.releases)return ''
 if(s.page==='weather'&&!s.weatherParts)return ''
 if(!['flight','weather','fragments'].includes(s.page))return ''
 const [a,b]=partBounds(s,d)
 return s.t<a||s.t>b?'90':s.partSpan
}
export function openParts(s,d,span='fit',jump=true){
 s.range=3;s.longFall=false;s.mapEnd=false
 if(s.page==='weather')s.weatherParts=true
 if(s.page==='flight')s.releases=s.shedding=true
 s.partSpan=span
 s.speed=span==='focus'?.25:1
 const target=casesFor(s,d)[s.piece-1]
 const [lo,hi]=partBounds(s,d)
 if(jump||s.t<lo||s.t>hi)s.t=target.release
}
export function laneValues(a,lo,hi){
 const x=t=>clamp((t-lo)/(hi-lo),0,1)*100
 const bands=a.windows.filter(([l,r])=>r>=lo&&l<=hi).map(([l,r])=>[x(l),x(r)-x(l)])
 const edge=a.release<lo?'before':a.release>hi?'after':''
 return {at:x(a.release),edge,bands}
}

export function laneRows(s,d,lo,hi){
 const zone=s.utc?'UTC':'EST'
 return orderedReleases(s,d).map(trial=>{
  const {id,release}=trial
  const stamp=clock(release,s.utc,true)
  const title='Group '+id+' · '+parts[id-1].name+' · estimated '+stamp+' '+zone
  const name=id===2?'Right fin skin':id===7?'Lower right fin':shortNames[id-1]
  return {trial,id,stamp,title,name,short:small[id-1],...laneValues(trial,lo,hi)}
 })
}

// The plot is continuous between reports. Keep the displayed hundredths
// consistent for pointer drags and keyboard steps, even near either edge.
export function scrubTime(lo,hi,fraction){
 const t=lo+(hi-lo)*clamp(fraction,0,1)
 return clamp(Math.round(t*100)/100,lo,hi)
}
export function stepTime(s,lo,hi,key){
 const step=s.partSpan==='focus'?.05:.25
 switch(key){
  case 'Home':return lo
  case 'End':return hi
  case 'ArrowLeft':case 'ArrowDown':return clamp(+(s.t-step).toFixed(2),lo,hi)
  case 'ArrowRight':case 'ArrowUp':return clamp(+(s.t+step).toFixed(2),lo,hi)
  default:return null
 }
}
