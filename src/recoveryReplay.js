import {clamp} from './data.js'
import {positionAt} from './drift.js'

import {splitCases} from './recoveryView.js'
export {splitCases,turnCases} from './recoveryView.js'

// Here the time coordinate of every trace is seconds from aircraft release.
// The child traces can therefore begin at a nonzero time. Keep these models
// separate from the eight-piece flight replay until a piece exists on its own.
export function splitModel(file,key){
 const row=file.cases[key]
 return {...row,start:file.early,stop:Math.max(...splitCases.flatMap(([id])=>file.cases[id].children.map(p=>p.touch))),end:Math.max(...row.children.map(p=>p.touch)),targets:file.targets,
  lift:row.parent.length&&key!=='dragOnly'?row.release+row.delay:null}
}
export function assemblyModel(file,key){
 const row=file.cases[key]
 return {...row,start:file.early,stop:Math.max(...Object.values(file.cases).flatMap(v=>v.children.map(p=>p.touch))),
  end:Math.max(...row.children.map(p=>p.touch)),targets:file.targets,rotation:key==='free'}
}
export function turningModel(file,key){
 const children=file.replays[key]
 const {release,delay,duration,heightAtEnd}=children[1]
 const lift=release+delay
 return {start:file.starts[0][0],release,split:release,lift,targets:file.targets,
  liftEnd:heightAtEnd>0?lift+duration:null,
  stop:Math.max(...Object.values(file.replays).flat().map(p=>p.touch)),
  parent:[],children,end:Math.max(...children.map(p=>p.touch))}
}
export function extentFor(models){
 // The map scale remains constant when switching between hypotheses.
 const coords=models.flatMap(m=>[...m.targets,
  ...m.parent.map(p=>p.slice(1,3)),...m.children.flatMap(c=>c.path.map(p=>p.slice(1,3)))])
 const axis=i=>{
  const values=coords.map(p=>p[i])
  const lo=Math.min(...values),hi=Math.max(...values)
  return {mid:(hi+lo)/2,span:hi-lo}
 }
 const x=axis(0),y=axis(1)
 const width=Math.ceil(Math.max(x.span,y.span*700/530)*1.24/500)*500
 return {width,left:x.mid-width/2,top:y.mid+width*265/700}
}
// A release, division or ground contact can occur between milliseconds.
// Store and display the same millisecond on the same side of each event.
export function replayMillisecond(m,t){
 let ms=Math.round(t*1000)
 for(const event of [m.release,m.lift,m.liftEnd,m.split,...m.children.map(c=>c.touch)]){
  if(event==null)continue
  const first=Math.ceil(event*1000-1e-6)
  if(t>=event)ms=Math.max(first,ms)
  else if(ms>=first)ms=first-1
 }
 return ms/1000
}
export function recoveryState(m,time){
 const t=clamp(time,m.start,m.stop)
 const parts=m.children.map(p=>{
  const pos=t<m.split?null:positionAt({...p,release:m.release},t)
  return {id:p.id,pos,down:t>=p.touch}
 })
 const parent=m.parent.length&&t<m.split?positionAt({release:m.release,touch:m.split,path:m.parent},t):null
 const phase=t<m.release?'On aircraft':parent?(m.rotation?'One section · rotating':m.lift&&t>=m.lift?'One section · gliding':'One section · tumbling'):
  t>=m.end?'Both on ground':parts.some(p=>p.down)?'One group on ground':
  m.parent.length?'After division':m.liftEnd&&t>=m.liftEnd?'Both tumbling':
  m.lift&&t>=m.lift?(m.liftEnd?'Group 5 gliding':'Both gliding'):'Two groups in flight'
 return {t,phase,parts,parent}
}
