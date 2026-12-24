import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive} from '../src/data.js'
import {siteGeometry,trueHeading,contactOrientation,wingProjection} from '../src/siteGeometry.js'
import {Vector3} from 'three'
import {learjet} from '../src/aircraft.js'
import {flightPose} from '../src/performance.js'
import {IMPACT,contactCentre} from '../src/impact.js'
const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
test('final path is steep across endpoint windows and heading remains separate from track',()=>{
 for(const [t,deg] of [[2,67.7],[2.5,67.5],[3,67.5],[5,67.9]]){
  const p=siteGeometry(rows,t)
  assert.equal(p.angle.toFixed(1),String(deg))
  assert.equal(p.track,289.9)
  assert.equal(Math.round(p.fixDistance),44)
  assert.equal(Math.round(p.delta),74)
 }
 assert.equal(trueHeading.toFixed(3),'3.466')
})

test('the plan comparison matches the rendered axes, keeping nose, projected span and inferred heading distinct',()=>{
 const d={rows,air:JSON.parse(readFileSync('public/data/air.json'))}
 const jet=learjet(()=>({getContext:()=>null}))
 const bearing=v=>(Math.atan2(v.x,-v.z)*180/Math.PI+360)%360
 const rotated=(...xyz)=>new Vector3(...xyz).applyQuaternion(jet.quaternion)
 for(const roll of [false,true]){
  const pose=flightPose(d,END,roll)
  jet.userData.pose(pose.track,pose.slope,pose.bank)
  const p=contactOrientation(d,roll,END)
  const left=rotated(-6.656,.55,2.238),right=rotated(6.656,.55,2.238)
  assert.equal(right.y<left.y,roll)
  assert.ok(contactCentre.height+right.y>7)
  assert.ok(Math.abs(p.span-bearing(right.sub(left)))<1e-8)
  assert.ok(Math.abs(p.track-bearing(rotated(0,0,-1)))<1e-8)
  assert.ok(Math.abs((p.normal+90)%360-p.span)<1e-8)
  assert.deepEqual([p.track,p.bank,p.span,p.normal,p.offset].map(x=>+x.toFixed(1)),
   roll?[292,59.2,79.3,349.3,14.1]:[289.9,0,19.9,289.9,73.6])
 }
 // Roll alone does not change the azimuth of the longitudinal axis.
 const held=contactOrientation(d,true,IMPACT,false)
 assert.deepEqual(held,contactOrientation(d,true,END))
 assert.deepEqual(contactOrientation(d,true,END+.18,false),held)
 const fitted=contactOrientation(d,true)
 assert.ok(fitted.constrained)
 assert.deepEqual([fitted.track,fitted.bank,fitted.span,fitted.normal,fitted.offset].map(x=>+x.toFixed(1)),[289.9,74.8,93.5,3.5,0])
 const example=wingProjection({track:293.82,slope:-70.22,bank:70})
 assert.equal(example.normal.toFixed(1),'2.7')
 assert.equal(wingProjection({track:200,slope:0,bank:45}).normal,200)
 assert.equal(wingProjection({track:200,slope:0,bank:90}),null)
})

import {gapMethods,gapWindows,gapModel} from '../src/gap.js'
import {readView,writeView} from '../src/view.js'
import {END,ORIGIN,local} from '../src/data.js'
const conversion=JSON.parse(readFileSync('public/data/site-height.json')).result
const h=Number(conversion.t_z)
test('the local conversion uses the survey cell and retains the same site coordinate',()=>{
 assert.equal(conversion.t_v_frame,'ITRF2014')
 assert.equal(conversion.s_v_frame,'NAVD88')
 assert.deepEqual([+conversion.s_y,+conversion.s_x],ORIGIN)
 assert.equal(+conversion.s_z,5.18)
 assert.equal(h,-22.515)
 const m=gapModel(rows,h)
 assert.ok(Math.abs(m.h-121.575)<1e-6)
 assert.ok(Math.abs(m.duration-.423)<.001)
 assert.ok(Math.abs(m.end.run-51.822)<.01)
 assert.ok(Math.abs(m.miss-8.597)<.01)
 assert.ok(Math.abs(m.end.e+8.596)<.01)
 assert.ok(Math.abs(m.end.n-.133)<.01)
})
test('the final-gap study starts at the previous fix and stops at site elevation without snapping',()=>{
 const prior=rows.at(-2),[x,z]=local(prior.lat,prior.lon)
 const misses=[]
 for(const [method] of gapMethods)for(const interval of gapWindows)for(const gravity of [false,true])for(const bias of [-50,-25,0,25,50]){
  const m=gapModel(rows,h,method,interval,bias,gravity)
  assert.ok(Math.abs(m.before+END-prior.t)<1e-8)
  assert.ok(Math.abs(m.position(-1).e-x*1000)<1e-8)
  assert.ok(Math.abs(m.position(-1).n+z*1000)<1e-8)
  assert.ok(Math.abs(m.position(-1).h-((prior.geo+bias)*.3048-h))<1e-8)
  assert.ok(Math.abs(m.position(0).h-m.h)<1e-8)
  assert.ok(Math.abs(m.position(0).e-m.start.e)<1e-8)
  assert.ok(m.duration>.3&&m.duration<.5)
  assert.ok(m.end.h<1e-8)
  assert.deepEqual(m.position(10),m.end)
  assert.ok(m.position(m.duration-.001).h>.2)
  assert.ok(m.miss>0)
  if(!gravity&&!bias)misses.push(m.miss)
  const chord=Math.hypot(m.end.e-m.start.e,m.end.n-m.start.n)
  if(method==='turn'){
   assert.ok(chord<m.end.run)
   assert.ok(Math.abs(chord-2*m.speed/m.rate*Math.sin(m.duration*m.rate/2))<1e-8)
  }else assert.ok(Math.abs(chord-m.end.run)<1e-8)
 }
 assert.equal(Math.min(...misses).toFixed(1),'3.9')
 assert.equal(Math.max(...misses).toFixed(1),'16.8')
 assert.equal(rows.at(-1).t,END)
})
test('sharing a projection preserves the parameters without pushing the replay beyond its last fix',()=>{
 const s=readView('#view=analysis&section=gap&gapMethod=turn&gapWindow=3&gapBias=-25&gapGravity=1&gapStep=1385&t=69000')
 assert.equal(s.gapStep,1000)
 assert.equal(s.t,END)
 assert.equal(s.gapGravity,true)
 assert.equal(s.gapBias,-25)
 assert.equal(s.gapMethod,'turn')
 assert.equal(s.gapWindow,3)
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#gapMethod=unknown').gapMethod,'track')
})
