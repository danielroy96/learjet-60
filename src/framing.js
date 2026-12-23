import {clamp,local,rad,sample,sceneHeight} from './data.js'
import {casesFor,positionAt,showParts} from './drift.js'
import {partBounds} from './partTimes.js'

// Zoom only the timeline's free cameras. Following the jet, following a
// fragment and comparing a landing retain their own camera controls.
export function framingKey(s){
 if(!s.partSpan||!['orbit','top'].includes(s.cam))return ''
 return s.partSpan==='focus'?[s.partSpan,s.piece,s.run].join(':'):'overview'
}
export function framingPoints(s,d){
 const bounds=partBounds(s,d)
 const [lo,hi]=bounds
 const selected=casesFor(s,d)[s.piece-1]
 const fix=sample(d.rows,selected.release)
 const reports=[sample(d.rows,lo),...d.rows.filter(r=>r.t>lo&&r.t<hi),sample(d.rows,hi)]
 const aircraft=reports.map(r=>{
  const [x,z]=local(r.lat,r.lon)
  return [x,sceneHeight(r),z]
 })
 const pieces=[]
 if(showParts(s))for(const a of casesFor(s,d)){
  if(a.release<lo||a.release>hi)continue
  if(s.page==='fragments'&&!s.showAll&&a.id!==s.piece&&!a.forced)continue
  const path=a.path.filter(([dt])=>dt<hi-a.release)
  path.push(positionAt(a,hi))
  for(const [,e,n,u] of path)pieces.push([e/1000,u/1000,-n/1000])
 }
 // The projected horizontal velocity goes towards screen right in the
 // default oblique view. The top view remains north up.
 return {aircraft,pieces,bounds,azimuth:Math.PI/2-fix.track*rad}
}

// Find the minimum camera distance that keeps a set of points inside
// an asymmetric rectangle. Each screen edge gives a linear bound on the
// optical centre at a given distance. Combine in camera axes, in km.
export function frameViewport(points,width,height,insets,minimum,verticalFov=36){
 const focal=height/(2*Math.tan(verticalFov*rad/2))
 const sides=(axis,low,high)=>{
  const a=low/focal,b=high/focal
  let min=-Infinity,max=Infinity
  for(const p of points){
   min=Math.max(min,p[axis]+p.z*b)
   max=Math.min(max,p[axis]+p.z*a)
  }
  return {distance:(min-max)/(b-a),target:d=>clamp(0,min-d*b,max-d*a)}
 }
 const x=sides('x',insets.left-width/2,width/2-insets.right)
 const y=sides('y',insets.bottom-height/2,height/2-insets.top)
 const nearest=Math.max(...points.map(p=>p.z))
 const distance=Math.max(x.distance,y.distance,minimum,nearest+.025)
 return {distance,x:x.target(distance),y:y.target(distance)}
}
// Distance to the ground along the view axis, in km. The orbit camera turns
// about a point on the flight path, so the ground stays far away however close
// the camera comes to that point. Haze must start beyond the ground.
export function groundRange(distance,height,el){
 return distance+Math.max(0,height)/Math.max(.3,Math.sin(el))
}
export function frameInsets(width,height,controls,tools,focus){
 const narrow=width<=600
 // Reserve the camera switches and model count, and allow for the impact
 // label beneath its true position. Clamp for short landscape windows.
 return {
  left:Math.min(width*.14,narrow?24:43),
  right:Math.min(width*.26,width-tools.offsetLeft+17),
  top:Math.min(height*.37,controls.offsetTop+controls.offsetHeight+19),
  bottom:Math.min(height*.32,focus?(narrow?54:65):(narrow?53:59))
 }
}

// A moving callout can hide the point where a piece first falls behind.
// Use one position for the whole four-second arc until the camera changes.
export function insetPosition(arc,boxes,width,height){
 const small=width<=600
 const w=small?56:85,h=small?40.5:56.5
 const [x,y]=arc[Math.floor(arc.length/2)]
 const horizontal=[x+w+50,x-w-50,w+9,width-w-9,...boxes.map(r=>r.left-10-w)]
 const vertical=[y-h-13,y+h+13,h+9,height-h-49,y,...boxes.map(r=>r.bottom+10+h)]
 let best
 for(const col of horizontal)for(const row of vertical){
  const left=clamp(col,w+6,width-w-6),top=clamp(row,h+5,height-h-12)
  const blocked=boxes.some(b=>left-w-5<b.right&&left+w+5>b.left&&top-h-5<b.bottom&&top+h+5>b.top)
  if(blocked)continue
  const inside=arc.filter(([u,v])=>Math.abs(u-left)<w+16&&Math.abs(v-top)<h+16).length
  const cost=1000*inside+Math.hypot(left-x,top-y)+Math.max(0,top-y)*.06
  if(!best||cost<best.cost)best={left,top,cost}
 }
 return best
}
