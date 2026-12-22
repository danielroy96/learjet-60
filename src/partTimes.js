import {clock,clamp,parts,END} from './data.js'
import {casesFor,simStart,shortNames} from './drift.js'
import {comparingParts} from './partMap.js'
import {fixRow,bindFixRow} from './releaseFixes.js'
import {referenceRow,bindReference} from './flightEvents.js'
import {releaseLocation} from './releases.js'
import {$,icon,group} from './ui.js'

export const partSpans=['fit','focus','90']
const small=['Mid elevator','Right fin','Aileron','Fin skin','Outer elevator','Skin','Lower fin','Unknown']
export const orderedReleases=(s,d)=>casesFor(s,d).slice().sort((a,b)=>a.release-b.release||a.id-b.id)

// The plotted times are never displaced to accommodate labels. A window
// can end at the final fix even if that leaves a selected time off centre.
export function partBounds(s,d){
 if(s.partSpan==='90')return [simStart,END]
 const rows=casesFor(s,d)
 if(s.partSpan==='focus'){
  const start=clamp(rows[s.piece-1].release-2,simStart,END-4)
  return [start,start+4]
 }
 const times=rows.map(a=>a.release)
 return [Math.max(simStart,Math.floor(Math.min(...times))-2),Math.min(END,Math.ceil(Math.max(...times))+2)]
}
export function partWindow(s,d){
 if(!s.partSpan||!partSpans.includes(s.partSpan)||s.range!==3||s.t<simStart||s.t>END)return ''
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
export const partTitle=()=>`<div class="pt-title"><b>Modelled separations</b>
 <button data-study="groups" title="Cyan bars mark tested times with a landing within 500 m">
 <i></i>Fits within 500 m ${icon('ArrowRight',12)}</button><span id="drift-phase" hidden></span></div>`

export function partTimeline(d,s,seek,highlight,remember){
 const root=$('#part-times')
 let cache,items=[],cursor,zone,lo,hi,scrub,hover=0,updateReference,updateFix
 const stamp=t=>clock(t,s.utc,true)
 function build(){
  const rows=orderedReleases(s,d)
  ;[lo,hi]=partBounds(s,d)
  const dt=hi-lo
  zone=s.utc?'UTC':'EST'
  const x=time=>100*(time-lo)/dt
  const caption=s.partSpan==='focus'?'4 s around group '+s.piece:s.partSpan==='fit'?'Fit to releases':'Final 90 seconds'
  const ticks=Array.from({length:5},(_,j)=>lo+j*dt/4)
  const tick=t=>`<time style="left:${x(t)}%">${stamp(t).slice(3)}</time>`
  const title=a=>'Group '+a.id+' · '+parts[a.id-1].name+' · estimated '+stamp(a.release)+' '+zone
  const names=rows.map(a=>`<button class="pt-name" data-lane-jump="${a.id}" title="${title(a)}" aria-label="${title(a)}">
   <i>${a.id}</i><span>${a.id===2?'Right fin skin':a.id===7?'Lower right fin':shortNames[a.id-1]}</span><small>${small[a.id-1]}</small></button>`)
  const times=rows.map(a=>`<button class="pt-clock" data-lane-jump="${a.id}" title="${title(a)}" aria-label="Go to ${title(a)}" tabindex="-1">
   <time><span>${stamp(a.release).slice(0,3)}</span>${stamp(a.release).slice(3)}</time></button>`)
  const lanes=rows.map(a=>{
   const {at,edge,bands}=laneValues(a,lo,hi)
   const marker=edge?icon(edge==='before'?'ChevronLeft':'ChevronRight',15):'<i></i>'
   return `<div data-lane="${a.id}" title="${title(a)}">
    ${bands.map(([left,width])=>`<em style="left:${left}%;width:${width}%"></em>`).join('')}
    <div class="pt-mark ${edge}" style="left:${at}%" data-pin="${a.id}">${marker}</div>
   </div>`
  })
  root.innerHTML=`<div class="pt-grid">
   <button class="pt-all" data-action="pairMap" title="${comparingParts(s)?'Show the selected path only':'Compare all release positions and recovery dots on the part map'}">${icon('Map',12)} ${comparingParts(s)?'Group '+s.piece+' only':'Map all 8'}</button>
   <div class="pt-axis" aria-hidden="true">${ticks.map(tick).join('')}</div>
   <button class="pt-zone" data-action="fixComparison" title="Compare release positions with archived aircraft fixes">Time · ${zone}${icon('ArrowUpRight',11)}</button>
   ${referenceRow(lo,hi,s.utc)}
   ${fixRow(s,d,lo,hi)}
   <div class="pt-names">${names.join('')}</div>
   <div class="pt-lanes" role="slider" tabindex="0" aria-label="Scrub modelled separations · ${caption}" aria-valuemin="${lo}" aria-valuemax="${hi}">
    ${lanes.join('')}<div class="pt-cursor" aria-hidden="true"></div>
   </div>
   <div class="pt-clocks">${times.join('')}</div>
  </div>
  <div class="pt-actions">
   ${group([['fit','All 8'],['focus','4 s'],['90','90 s']],'part-span',s.partSpan)}
   <div class="pt-watch">
    <button data-spread="${s.piece}" title="View timing ranges for group ${s.piece}">Ranges</button>
    <button data-study="exposure" title="Compare dynamic pressure and Mach at the eight modelled separations"><span>Air</span> loads</button>
    <button data-watch-jet="${s.piece}" title="Follow the jet as group ${s.piece} separates">${icon('Plane',13)}<span>Stay with</span> jet</button>
    <button data-watch="${s.piece}" title="Follow group ${s.piece} as it separates">${icon('Play',12)}<span>Watch </span>part ${s.piece}</button>
   </div>
  </div>`
  for(const [i,label] of ['Fit all eight groups','Four seconds around group '+s.piece,'Final 90 seconds'].entries()){
   const b=root.querySelectorAll('[data-part-span]')[i]
   b.title=label
   b.setAttribute('aria-label',label)
   b.setAttribute('aria-pressed',b.dataset.partSpan===s.partSpan)
  }
  updateReference=bindReference(root,s.utc)
  updateFix=bindFixRow(root,d,lo,hi)
  const nodes=selector=>root.querySelectorAll(selector)
  const columns=[nodes('.pt-name'),nodes('[data-lane]'),nodes('.pt-clock')]
  items=rows.map((a,i)=>{
   const els=columns.map(col=>col[i])
   for(const b of els){
    b.onpointermove=e=>{if(e.pointerType==='mouse'&&!scrub&&hover!==a.id){hover=a.id;update()}}
    b.onpointerleave=()=>{if(hover===a.id){hover=0;update()}}
   }
   return {a,els,location:releaseLocation(d.rows,a,simStart)}
  })
  const lanesEl=root.querySelector('.pt-lanes')
  cursor=lanesEl.lastElementChild
  function seekX(e){
   const rect=lanesEl.getBoundingClientRect()
   const u=clamp((e.clientX-rect.left)/rect.width,0,1)
   const t=clamp(Math.round((lo+dt*u)*100)/100,lo,hi)
   seek(t)
  }
  lanesEl.onpointerdown=e=>{
   if(e.button!==0||scrub)return
   const pin=e.target.closest('[data-pin]')
   scrub={id:e.pointerId,start:e.clientX,pin:pin?.dataset.pin}
   hover=0
   lanesEl.setPointerCapture(e.pointerId)
   if(!pin)seekX(e)
  }
  lanesEl.onpointermove=e=>{
   if(e.pointerId!==scrub?.id)return
   if(scrub.pin&&Math.abs(e.clientX-scrub.start)<3)return
   scrub.pin=null
   seekX(e)
  }
  lanesEl.onpointerup=e=>{
   if(e.pointerId!==scrub?.id)return
   const id=scrub.pin
   scrub=null
   if(id)root.querySelector('.pt-name[data-lane-jump="'+id+'"]').click()
   else {seekX(e);remember()}
  }
  lanesEl.onlostpointercapture=lanesEl.onpointercancel=()=>{scrub=null}
  lanesEl.onkeydown=e=>{
   const step=s.partSpan==='focus'?.05:.25
   const keys={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step,Home:lo-s.t,End:hi-s.t}
   if(!Object.hasOwn(keys,e.key))return
   e.preventDefault();e.stopPropagation()
   seek(clamp(+(s.t+keys[e.key]).toFixed(2),lo,hi));remember()
  }
 }
 function update(){
  if(!s.partSpan){
   if(cache){cache=null;items=[];hover=0;scrub=null;root.replaceChildren();highlight(null)}
   return
  }
  const key=[s.page,s.partSpan,s.run,s.piece,s.utc,comparingParts(s)].join('/')
  if(key!==cache){
   const focus=root.contains(document.activeElement)?document.activeElement:null
   cache=key;hover=0;scrub=null
   build()
   if(focus?.dataset.laneJump)root.querySelector('.pt-name[data-lane-jump="'+s.piece+'"]')?.focus({preventScroll:true})
  }
  const pos=clamp((s.t-lo)/(hi-lo),0,1)
  updateReference(s.t)
  updateFix(s.t)
  cursor.style.left=100*pos+'%'
  cursor.parentElement.setAttribute('aria-valuenow',s.t)
  cursor.parentElement.setAttribute('aria-valuetext',stamp(s.t)+' '+zone)
  let selected=null
  for(const {a,els,location} of items){
   const current=a.id===s.piece,at=Math.abs(s.t-a.release)<.001
   for(const b of els){
    b.classList.toggle('chosen',current)
    b.classList.toggle('past',s.t>=a.release)
    b.classList.toggle('now',at)
    b.classList.toggle('over',hover===a.id)
   }
   els[0].setAttribute('aria-pressed',current)
   if(s.partSpan==='focus'?current:hover?hover===a.id:at&&current&&!s.playing)selected=location
  }
  highlight(selected)
 }
 return update
}
