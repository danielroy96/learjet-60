import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Object3D,Vector3,Euler,Quaternion} from 'three'
import {derive,END,PEAK,START,rad,sceneHeight,sample,windows} from '../src/data.js'
import {flightPose,useRoll} from '../src/performance.js'
import {readView,writeView} from '../src/view.js'
import {pilotCamera} from '../src/deckModel.js'
import {deckPhase,deckState,flightAlerts,flightData,phases} from '../src/deckState.js'
import {lower,pointerAngle} from '../src/deckLayout.js'
import {annunciatorRows,annunciatorBlock} from '../src/deckArt.js'
import {replayPoint} from '../src/impact.js'
import {breakers} from '../src/deckBreakers.js'
import {cockpitSurface} from '../src/jetFuselage.js'
import {headView,pilotEye,deckCues,inCockpit,seated,onDeck,takeSeat,deckViews,openCockpit} from '../src/cockpit.js'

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
 near(z+8.95,3.45)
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
test('the parked cockpit belongs to the aircraft page and keeps its seat in links',()=>{
 for(const deckView of deckViews)for(const value of [0,1]){
  const s=readView('#view=aircraft&cam=cockpit&component=elevator&deckView='+deckView+'&deckRight='+value+'&deckScreens='+value)
  assert.ok(seated(s)&&onDeck(s)&&!inCockpit(s))
  assert.equal(s.component,'')
  assert.equal(s.deckRight,!!value)
  assert.deepEqual(readView(writeView(s)),s)
 }
 // The slow-motion inspection has its own cameras.
 const cut=readView('#view=aircraft&cam=cockpit&cut=1&ms=20')
 assert.ok(!seated(cut)&&cut.cut===1)
 takeSeat(cut)
 assert.ok(seated(cut)&&!cut.cut&&!cut.component)
 openCockpit(cut)
 assert.ok(inCockpit(cut)&&!seated(cut))
})
test('the outer camera takes the scale of the scene around the aircraft',()=>{
 const camera=new PerspectiveCamera(),jet=new Object3D(),head=headView({deckView:'wide'},1.6)
 pilotCamera(camera,jet,head,1)
 near(camera.position.distanceTo(new Vector3(...pilotEye(false))),0)
 pilotCamera(camera,jet,head)
 near(camera.position.multiplyScalar(1000).distanceTo(new Vector3(...pilotEye(false))),0)
})
test('both breaker panels are drawn from complete rows with one legend for each breaker',()=>{
 for(const [side,count] of [['left',114],['right',122]]){
  assert.deepEqual(breakers[side].map(row=>row.length),[28,28,28,28,28])
  assert.equal(breakers[side].flat().filter(b=>b.kind!=='blank').length,count)
 }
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

const moment=t=>{const f=flightData(data,replayPoint(data.rows,t));return {f,alerts:flightAlerts(f,flightPose(data,t,true))}}
test('typical deck states name real switches and lights, and follow the phases in order',()=>{
 const seen=[],ids=new Set(lower.toggles.map(([,,id])=>id))
 const legends=new Set([...annunciatorRows.flat(),...annunciatorBlock].map(x=>x.replace(/\n/g,' ')))
 for(const t of [null,...Array.from({length:700},(_,i)=>START+(END-START)*i/699)]){
  const s=deckState(t,data.rows)
  assert.ok(phases[s.phase])
  if(seen.at(-1)!==s.phase)seen.push(s.phase)
  for(const name in s.switches)assert.ok(ids.has(name)||['pitchTrim','apr'].includes(name),name+' is not on the panel')
  for(const name in s.annunciators)assert.ok(legends.has(name),name+' has no legend')
  assert.equal(s.fuel.total,s.fuel.left+s.fuel.right+s.fuel.fuselage)
  assert.ok(s.cabin.difference<9.5&&s.gear>=0&&s.gear<=1)
 }
 assert.deepEqual(seen,['parked','takeoff','climb','cruise','descent','weather','held'])
})
test('systems keep their state after the pressure altitude peak and show no failure',()=>{
 const before=deckState(PEAK,data.rows)
 for(const t of [PEAK+1,64119,64143,END]){
  const s=deckState(t,data.rows)
  assert.equal(deckPhase(t),'held')
  assert.deepEqual(s.modes,[])
  for(const key of ['switches','annunciators','fuel','thrust','flaps','gear','trim'])assert.deepEqual(s[key],before[key],key)
  // Engine digits wander a little, as they do in steady flight.
  for(const [key,most] of Object.entries({n1:.4,itt:4,n2:.4,flow:20}))s.engine[key].forEach((v,i)=>near(v,before.engine[key][i],most))
  near(s.cabin.altitude,before.cabin.altitude)
  assert.ok(Object.values(s.annunciators).every(color=>color==='green'))
 }
})
test('display alerts follow the reconstructed path and stay off in ordinary flight',()=>{
 for(let t=START+120;t<PEAK;t+=20){
  const {alerts}=moment(t)
  assert.ok(!alerts.overspeed&&!alerts.pullUp&&!alerts.attitude,'alert at '+t)
 }
 assert.ok(moment(64119).alerts.overspeed)
 for(const t of [64119,64143,64165])assert.ok(!moment(t).alerts.pullUp)
 assert.ok(moment(64172).alerts.pullUp&&moment(64172).f.radio<2450)
 for(const t of [START,63800,64119,END]){
  const {f}=moment(t)
  assert.ok([f.ft,f.ias,f.mach,f.heading,f.sat,f.leg.distance].every(Number.isFinite))
 }
 assert.ok(pointerAngle('cabinAltitude',5000)<pointerAngle('cabinAltitude',8000))
})
