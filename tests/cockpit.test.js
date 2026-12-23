import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Object3D,Vector3,Euler,Quaternion} from 'three'
import {derive,END,START,rad,sceneHeight,sample,windows} from '../src/data.js'
import {flightPose,useRoll} from '../src/performance.js'
import {readView,writeView} from '../src/view.js'
import {pilotCamera} from '../src/deckModel.js'
import {cockpitSurface} from '../src/jetFuselage.js'
import {headView,pilotEye,deckCues,inCockpit,deckViews,openCockpit} from '../src/cockpit.js'

const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const data={rows:derive(json('a9ab17').trace),air:json('air')}
const near=(a,b,err=1e-8)=>assert.ok(Math.abs(a-b)<err,a+' differs from '+b)
test('camera offset in the moving aircraft frame and view direction match both seats',()=>{
 const camera=new PerspectiveCamera(),jet=new Object3D()
 for(const t of [START,64064,64094.95,64119,64143,END-8,END]){
  for(const deckRoll of [false,true]){
   const {slope,track,bank}=flightPose(data,t,deckRoll)
   jet.position.set(-81.02,sceneHeight(sample(data.rows,t)),22.902)
   jet.rotation.set(slope*rad,-track*rad,-bank*rad,'YXZ')
   for(const deckRight of [false,true])for(const deckView of deckViews){
    for(const [yaw,pitch] of [[0,0],[.6,-.3],[-.4,.2]]){
     const head=headView({deckRight,deckView},1.55,1.2,yaw,pitch)
     const fixed=jet.quaternion.clone().invert()
     pilotCamera(camera,jet,head)
     const pos=camera.position.clone().sub(jet.position).multiplyScalar(1000).applyQuaternion(fixed)
     near(pos.distanceTo(new Vector3(...pilotEye(deckRight))),0)
     const unit=camera.getWorldDirection(new Vector3()).applyQuaternion(fixed)
     const local=new Vector3(0,0,-1).applyEuler(new Euler(head.pitch,-head.yaw,0,'YXZ'))
     near(local.distanceTo(unit),0)
     if(deckView==='forward'&&!yaw&&!pitch)near(unit.z,-1)
     const inside=new Quaternion().setFromEuler(new Euler(head.pitch,-head.yaw,0,'YXZ'))
     near(Math.abs(fixed.multiply(camera.quaternion).dot(inside)),1)
     near(camera.fov,head.fov)
    }
   }
  }
 }
})
test('symmetrical glazing, inward-looking wide and panel views and bounded optics',()=>{
 const [x,y,z]=pilotEye(true)
 near(z+8.95,3.35)
 near(x-pilotEye(false)[0],.776)
 for(const u of [.4,.5,.6]){
  const low=cockpitSurface(1,u,0),high=cockpitSurface(1,u,1)
  assert.ok(low[1]<y&&high[1]>y&&high[2]<z)
  for(const v of [0,.5,1]){
   const right=cockpitSurface(1,u,v),left=cockpitSurface(-1,u,v)
   near(right[0]+left[0],0)
   near(right[1],left[1]);near(right[2],left[2])
  }
 }
 for(const aspect of [.6,1,1.8,2.9])for(const deckView of deckViews){
  const opt={deckView},a=headView(opt,aspect),b=headView({...opt,deckRight:true},aspect)
  near(a.yaw,-b.yaw);near(a.pitch,b.pitch)
  assert.ok(a.yaw>=0&&a.pitch<=0)
  for(const sign of [-1,1]){
   const h=headView(opt,aspect,1,999*sign,999*sign)
   assert.ok(Math.abs(h.yaw)<Math.PI/2&&Math.abs(h.pitch)<Math.PI/2)
  }
  near(Math.tan(headView(opt,aspect,2).fov*rad/2),Math.tan(a.fov*rad/2)/2)
 }
})
test('cockpit links isolate camera settings from Follow and preserve early times and rates',()=>{
 for(const t of [START,64094.95,END])for(const deckView of deckViews)for(const value of [0,1]){
  const s=readView('#view=flight&cam=cockpit&t='+t+'&speed=30&deckView='+deckView+
   '&deckRight='+value+'&deckRoll='+value+'&deckClouds='+value+'&deckScreens='+value+'&roll='+(1-value))
  assert.ok(inCockpit(s))
  assert.equal(s.t,t)
  assert.equal(s.speed,30)
  assert.equal(useRoll(s),!!value)
  assert.equal(useRoll({...s,cam:'follow'}),!value)
  assert.deepEqual(readView(writeView(s)),s)
 }
 assert.equal(readView('#view=site&cam=cockpit').cam,'orbit')
 assert.equal(readView('#view=flight&cam=cockpit&deckView=unknown').deckView,'wide')
})
test('jump cues keep the correct replay window and distinguish contact from the archive endpoint',()=>{
 const s=readView('#view=flight&compare=1&partSpan=fit&speed=30')
 for(const [t] of deckCues){
  openCockpit(s,t)
  assert.equal(s.t,t)
  assert.ok(inCockpit(s)&&!s.compare&&!s.shedding&&!s.partSpan)
  assert.equal(s.speed,1)
  assert.ok(windows[s.range][1]<=t&&t<=IMPACT)
 }
 openCockpit(s,END+10)
 assert.equal(deckCues.at(-2)[0],END)
 assert.equal(s.t,IMPACT)
 assert.equal(flightPose(data,START,true).estimated,false)
 assert.equal(flightPose(data,END,true).estimated,true)
})
