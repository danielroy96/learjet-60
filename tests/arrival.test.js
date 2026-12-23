import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END} from '../src/data.js'
import {IMPACT,approach,contactDelay,contactVelocity,replayPoint} from '../src/impact.js'
import {advanceArrival,arrivalFrame,entryTime,glidePose,openingTime,startArrival} from '../src/arrival.js'

const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
const near=(a,b,tolerance=1e-9)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)
const speed=Math.hypot(...contactVelocity(rows))/1000
const to={aim:[-.00205,-.000085,0],az:-.12,el:.844,fov:41,offset:16,distance:.014}

test('the aircraft leaves at the velocity of the projected descent, without a pause',()=>{
 const [east,up,south]=contactVelocity(rows),a=approach(rows)
 near(east*contactDelay,a.dx);near(up*contactDelay,-a.drop);near(south*contactDelay,a.dz)
 const before=replayPoint(rows,IMPACT-.01),contact=replayPoint(rows,IMPACT)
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
  // The crater is complete before the camera settles at every speed.
  assert.ok(openingTime/rate<a.duration*.75)
  let steps=0
  while(advanceArrival(a,1/60))assert.ok(steps++<300)
  const end=arrivalFrame(a)
  assert.deepEqual([end.u,end.open,end.entering,end.veil],[1,1,false,0])
  // Fully opaque to the corners of the 178 m survey patch.
  assert.ok(end.reveal*.3>89*Math.SQRT2-1e-9)
 }
 assert.equal(startArrival(1,-.2).model,0)
 const first=arrivalFrame(startArrival(1))
 assert.deepEqual([first.u,first.open,first.reveal,first.entering,first.veil],[0,0,0,true,1])
})

test('each camera starts at its own pose and ends at the inspection pose',()=>{
 const starts=[
  {aim:[.00272,.00849,.00099],az:-.12,el:.68,distance:.053,fov:36,moving:true},
  {aim:[4,1,-3],az:-.42,el:.84,distance:17,fov:36},
  {aim:[0,0,0],az:0,el:1.5707,distance:.014,fov:36},
  {eye:[.0014,.0017,-.15],az:-2.48,el:-.68,fov:99}
 ]
 for(const from of starts){
  const first=glidePose(from,to,{u:0,model:0},speed),last=glidePose(from,to,{u:1,model:1},speed)
  near(first.az,from.az);near(first.el,from.el);near(first.fov,from.fov);near(first.offset,0)
  if(from.eye)from.eye.forEach((v,i)=>near(first.eye[i],v))
  else near(first.distance,from.distance)
  const direction=[Math.sin(to.az)*Math.cos(to.el),Math.sin(to.el),Math.cos(to.az)*Math.cos(to.el)]
  last.eye.forEach((v,i)=>near(v,to.aim[i]+direction[i]*to.distance))
  near(last.el,to.el);near(Math.sin(last.az-to.az),0);near(last.distance,to.distance)
  assert.deepEqual([last.fov,last.offset],[to.fov,to.offset])
  // Above the road, with no jump between display frames.
  let previous
  const a=startArrival(1)
  do{
   const pose=glidePose(from,to,{...arrivalFrame(a),model:a.model},speed)
   assert.ok(pose.eye[1]>.001)
   if(previous&&from.eye)assert.ok(Math.hypot(...pose.eye.map((v,i)=>v-previous.eye[i]))<.008)
   previous=pose
  }while(advanceArrival(a,1/60))
 }
})

test('a following camera keeps the speed of the aircraft through contact',()=>{
 const from={aim:[.00272,.00849,.00099],az:0,el:.68,distance:.053,fov:36,moving:true}
 const dt=1e-5
 const aim=t=>{const p=glidePose(from,to,{u:0,model:t},speed),d=p.distance
  return p.eye.map((v,i)=>v-[Math.sin(p.az)*Math.cos(p.el),Math.sin(p.el),Math.cos(p.az)*Math.cos(p.el)][i]*d)}
 const start=aim(0),next=aim(dt)
 near(Math.hypot(...next.map((v,i)=>v-start[i]))/dt/speed,1,.001)
 assert.ok(END<IMPACT)
})
