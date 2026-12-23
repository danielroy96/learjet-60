import {replayEnd} from './impact.js'
import {clock,fmt,clamp,sample,rangeStart,parts} from './data.js'
import {casesFor,simRange,simStart} from './drift.js'

// Keep each leader anchored at its original time. Only the number bubbles move.
// Pool adjacent out-of-order runs after subtracting the required button spacing.
export function spaceMarkers(xs,left,right,spacing){
 if(!xs.length)return []
 const step=Math.min(spacing,(right-left)/Math.max(1,xs.length-1))
 const runs=[]
 xs.forEach((x,i)=>{
  runs.push({mean:x-step*i,n:1})
  while(runs.length>1 && runs.at(-1).mean<runs.at(-2).mean){
   const b=runs.pop(),a=runs.pop()
   runs.push({mean:(a.mean*a.n+b.mean*b.n)/(a.n+b.n),n:a.n+b.n})
  }
 })
 return runs.flatMap(r=>Array(r.n).fill(clamp(r.mean,left,right-step*(xs.length-1)))).map((x,i)=>x+i*step)
}
// Include original fixes at every change of direction. The shaded interval
// joins tested times for display only. Keep disjoint intervals separate.
export function releaseLocation(rows,a,start){
 const at=sample(rows,a.release)
 const segments=a.windows.filter(([,hi])=>hi>=start).map(([lo,hi])=>{
  const first=Math.max(start,lo)
  return first===hi?[sample(rows,first)]:[sample(rows,first),
   ...rows.filter(p=>p.t>first&&p.t<hi),sample(rows,hi)]
 })
 return {id:a.id,at,segments}
}

function timingNote(a,utc){
 const intervals=a.windows.map(([lo,hi])=>clock(lo,utc,true)+'–'+clock(hi,utc,true)).join(' or ')
 if(a.shared)return intervals?'Shared fit · 500 m · '+intervals:'No common time fits within 500 m.'
 if(a.switchDelay!=null)return 'Shared fit · drag changes at +'+a.switchDelay+' s.'
 if(a.forced)return 'Release time fixed for this test.'
 return intervals?'Landings within 500 m · '+intervals:'No release within 500 m in this run.'
}

// The canvas starts immediately below the 28 px strip. Leaders terminate
// on the flight curve even when coincident times force labels far apart.
export function releaseLayout(data,state,{w,top,base,left,right}){
 const sim=state.page==='fragments',weather=state.page==='weather'
 const start=sim?simStart:rangeStart(state),end=sim?simRange(state,data):replayEnd(state)
 const list=casesFor(state,data).slice().sort((a,b)=>a.release-b.release||a.id-b.id)
 const X=t=>left+(t-start)/(end-start)*(w-left-right)
 const band=(lo,hi)=>{
  const x=X(Math.max(start,lo)),x2=X(Math.min(end,hi))
  return {x,y:top+28,width:Math.max(1,x2-x),height:base-top}
 }
 if(state.page==='flight'&&state.range<2){
  const first=list[0],window=band(first.release,list.at(-1).release)
  return {overview:{id:first.id,window,right:w-window.x+10},items:[]}
 }

 const anchors=list.map(p=>X(p.release)),textRight=anchors[3]<w/2
 const margin=w<400?81:w<650?123:218
 const positions=spaceMarkers(anchors,textRight?15:margin+12,w-(textRight?margin+12:15),w<500?26:29)
 const zone=state.utc?'UTC':'EST'
 const items=list.map((a,i)=>{
  const {id,release}=a,name=parts[id-1].name
  const when=clock(release,state.utc,true)+' '+zone
  const location=releaseLocation(data.rows,a,start)
  const {geo,lat,lon}=location.at
  const place=lat.toFixed(3)+'° N, '+(-lon).toFixed(3)+'° W'
  // fragmentChart uses height above the site. Flight and weather show
  // GNSS height, or the baseline if the height trace is switched off.
  const y=sim||weather||state.altLine?base-(base-top)*(geo+(sim?76:0))/40000:base
  const x=positions[i]
  const others=list.filter(v=>v.id!==id&&v.release===release).map(v=>v.id)
  const together=others.length?(others.length>1?'groups ':'group ')+others.join(', '):''
  const label='Modelled separation '+id+' · '+name+' at '+when+(together?', with '+together:'')
  const bands=a.windows.filter(([lo,hi])=>hi>=start&&lo<=end).map(([lo,hi])=>band(lo,hi))
  return {
   id,release,name,when,location,place,together,label,bands,
   height:fmt(geo)+' ft GNSS',range:timingNote(a,state.utc),
   x,aim:clamp(x,122,w-122),ax:anchors[i].toFixed(2),ay:(y+28).toFixed(2)
  }
 })
 return {
  caption:w<400?'Modelled':w<650?'Model times':'Modelled separations',
  edge:{[textRight?'right':'left']:w<650?'9px':'13px'},
  weather,map:state.cam==='map',items
 }
}
