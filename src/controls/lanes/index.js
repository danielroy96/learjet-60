import {clock,clamp} from '../../data.js'
import {simStart} from '../../drift.js'
import {comparingParts} from '../../partMap.js'
import {bindFixRow} from '../../releaseFixes.js'
import {bindReference} from '../../flightEvents.js'
import {releaseLocation} from '../../releases.js'
import {laneRows,partBounds,scrubTime,stepTime} from '../../partTimes.js'
import {$} from '../../ui.js'
import {renderControls,clearControls} from '../render.js'
import PartTimeline from './PartTimeline.vue'

// Rebuild the Vue controls only when the plotted range or labels change.
// Pointer capture, cursor movement and scene highlights run on the replay clock.
export function partTimeline(d,s,seek,highlight,remember){
 const root=$('#part-times')
 let cache,items=[],cursor,zone,lo,hi,scrub,hover=0,updateReference,updateFix
 const stamp=t=>clock(t,s.utc,true)
 function build(){
  [lo,hi]=partBounds(s,d)
  zone=s.utc?'UTC':'EST'
  const rows=laneRows(s,d,lo,hi)
  renderControls(root,PartTimeline,{s,data:d,rows,lo,hi,zone})
  updateReference=bindReference(root,s.utc)
  updateFix=bindFixRow(root,d,lo,hi)
  const nodes=selector=>root.querySelectorAll(selector)
  const columns=[nodes('.pt-name'),nodes('[data-lane]'),nodes('.pt-clock')]
  items=rows.map(({trial:a},i)=>{
   const els=columns.map(col=>col[i])
   for(const b of els){
    b.onpointermove=e=>{if(e.pointerType==='mouse'&&!scrub&&hover!==a.id){hover=a.id;update()}}
    b.onpointerleave=()=>{if(hover===a.id){hover=0;update()}}
   }
   return {a,els,location:releaseLocation(d.rows,a,simStart)}
  })
  const lanesEl=root.querySelector('.pt-lanes')
  cursor=lanesEl.querySelector('.pt-cursor')
  function seekX(e){
   const rect=lanesEl.getBoundingClientRect()
   if(rect.width)seek(scrubTime(lo,hi,(e.clientX-rect.left)/rect.width))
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
  lanesEl.onlostpointercapture=lanesEl.onpointercancel=e=>{
   if(e.pointerId===scrub?.id)scrub=null
  }
  lanesEl.onkeydown=e=>{
   const t=stepTime(s,lo,hi,e.key)
   if(t==null)return
   e.preventDefault();e.stopPropagation()
   seek(t);remember()
  }
 }
 function update(){
  if(!s.partSpan){
   if(cache){
    clearControls(root)
    cache=cursor=updateReference=updateFix=scrub=null
    items=[];hover=0
    highlight(null)
   }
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
