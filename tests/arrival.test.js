import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END,local} from '../src/data.js'
import {IMPACT,approach,contactDelay,contactVelocity,replayPoint} from '../src/impact.js'
import {advanceArrival,arrivalFrame,entryTime,glidePose,openingTime,settledFrame,startArrival,vantage,watchPose,watchUntil} from '../src/arrival.js'
import {advanceAftermath,startAftermath} from '../src/aftermath.js'

const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
const speed=Math.hypot(...contactVelocity(rows))/1000
const to={aim:[-.00205,-.000085,0],az:-.12,el:.844,fov:41,offset:16,distance:.014}

test('the aircraft leaves at the velocity of the projected descent, without a pause',()=>{
 const [east,up,south]=contactVelocity(rows),a=approach(rows)
 // It keeps the last reported speed and track, with no step at either end.
 near(Math.hypot(east,south),a.last.gs*1852/3600);near(up*contactDelay,-a.drop)
 near((Math.atan2(east,-south)*180/Math.PI+360)%360,a.last.track)
 const before=replayPoint(rows,IMPACT-.01),contact=replayPoint(rows,IMPACT)
 const place=t=>{const p=replayPoint(rows,t);return local(p.lat,p.lon).map(k=>k*1000)}
 for(const [p,q] of [[END+1e-7,END+1e-4],[IMPACT-1e-4,IMPACT]]){
  const [x,z]=place(p),[u,w]=place(q)
  near((u-x)/(q-p),east,.1);near((w-z)/(q-p),south,.1)
 }
 near((contact.height-before.height)/.01,up,1e-4)
 // The whole airframe, 18 m long, is below the road before it is hidden.
 assert.ok(-up*entryTime>8.49+12)
 assert.ok(entryTime<openingTime)
})

test('time past contact carries over and the replay speed sets the rate',()=>{
 for(const [selected,rate] of [[.1,.1],[.25,.25],[1,1],[3,1],[30,1],[.01,.1]]){
  const a=startArrival(selected,.004)
  assert.equal(a.rate,rate)
  near(a.model,.004);near(a.wall,.004/rate)
  // Every speed eases to real time soon after contact, so the wait is short.
  const clock=startAftermath(a.rate,a.model)
  let steps=0,back
  while(advanceAftermath(clock,1/60),advanceArrival(a,1/60,clock.t)){
   assert.ok(steps++<60*21)
   const f=arrivalFrame(a)
   // The camera has settled on the fire well before it leaves for the crater.
   if(clock.t<watchUntil)assert.equal(f.u,0)
   if(!back&&f.back===1)back=clock.t
  }
  assert.ok(back<3&&openingTime<back)
  const end=arrivalFrame(a)
  // The finished move is exactly the settled view.
  assert.deepEqual(end,{...settledFrame})
 }
 assert.equal(startArrival(1,-.2).model,0)
 const first=arrivalFrame(startArrival(1))
 assert.deepEqual([first.u,first.back,first.open,first.reveal,first.entering,first.veil],[0,0,0,0,true,1])
 // A plan has no fire to watch and moves in at once.
 const flat=startArrival(1,0,0)
 let n=0
 while(advanceArrival(flat,1/60))n++
 assert.ok(n<60*4)
})

test('each camera starts at its own pose and ends at the inspection pose',()=>{
 const starts=[
  {aim:[.00272,.00849,.00099],az:-.12,el:.68,distance:.053,fov:36,moving:true},
  {aim:[4,1,-3],az:-.42,el:.84,distance:17,fov:36},
  {aim:[0,0,0],az:0,el:1.5707,distance:.014,fov:36},
  {eye:[.0014,.0017,-.15],az:-2.48,el:-.68,fov:99}
 ]
 for(const from of starts){
  const at=(back,u,model)=>glidePose(watchPose(from,{back,model},speed,to.aim),to,{u})
  const first=at(0,0,0),last=at(1,1,12)
  near(first.az,from.az);near(first.el,from.el);near(first.fov,from.fov);near(first.offset,0)
  if(from.eye)from.eye.forEach((v,i)=>near(first.eye[i],v))
  else near(first.distance,from.distance)
  const direction=[Math.sin(to.az)*Math.cos(to.el),Math.sin(to.el),Math.cos(to.az)*Math.cos(to.el)]
  last.eye.forEach((v,i)=>near(v,to.aim[i]+direction[i]*to.distance))
  near(last.el,to.el);near(Math.sin(last.az-to.az),0);near(last.distance,to.distance)
  assert.deepEqual([last.fov,last.offset],[to.fov,to.offset])
  // While the fire burns, the view looks towards the middle of it.
  const wait=watchPose(from,{back:1,model:4},speed,to.aim)
  if(from.eye)near(Math.tan(wait.az),(from.eye[0]-vantage.aim[0])/(from.eye[2]-vantage.aim[2]),1e-6)
  else{
   vantage.aim.forEach((v,i)=>near(wait.aim[i],v))
   near(wait.distance,vantage.distance)
  }
  // Above the road, with no jump between display frames.
  let previous
  const a=startArrival(1)
  do{
   const frame=arrivalFrame(a)
   const pose=glidePose(watchPose(from,{back:frame.back,model:a.model},speed,to.aim),to,frame)
   assert.ok(pose.eye[1]>.001)
   if(previous&&from.eye)assert.ok(Math.hypot(...pose.eye.map((v,i)=>v-previous.eye[i]))<.008)
   previous=pose
  }while(advanceArrival(a,1/60))
 }
})

test('the dashcam keeps its direction while the fire burns',()=>{
 const from={eye:[.0164,.0019,-.071],az:-3.1,el:.02,fov:39,held:true}
 assert.equal(watchPose(from,{back:.6,model:1},speed),from)
})

test('a following camera keeps the speed of the aircraft through contact',()=>{
 const from={aim:[.00272,.00849,.00099],az:0,el:.68,distance:.053,fov:36,moving:true}
 const dt=1e-5
 const aim=t=>{const p=glidePose(watchPose(from,{back:0,model:t},speed,to.aim),to,{u:0}),d=p.distance
  return p.eye.map((v,i)=>v-[Math.sin(p.az)*Math.cos(p.el),Math.sin(p.el),Math.cos(p.az)*Math.cos(p.el)][i]*d)}
 const start=aim(0),next=aim(dt)
 near(Math.hypot(...next.map((v,i)=>v-start[i]))/dt/speed,1,.001)
 assert.ok(END<IMPACT)
})
