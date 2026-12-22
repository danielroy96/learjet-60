import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,rad,sample,END,NIC} from '../src/data.js'
import {flightPose,groundVector,modelOrientationAt,orientationAt} from '../src/performance.js'
import {fitPoseMotion} from '../src/pose.js'
import {poseCheck} from '../scripts/pose_check.mjs'

const data=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const flight={rows:derive(data('a9ab17').trace),air:data('air')}
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)
const g=9.80665

function example(){
 // Nonuniform samples, with the true track crossing north and different
 // curvatures in all three observed quantities.
 const rows=Array.from({length:51},(_,i)=>{
  const u=(i-25)*.4+.04*Math.cos(i)
  const east=2*u+.1*u*u,north=240-.4*u-.05*u*u
  return {t:u+10,gs:Math.hypot(east,north)*3600/1852,
   track:(360+Math.atan2(east,north)/rad)%360,geo:(11000+3*u-2*u*u)/.3048,nic:9}
 })
 const air=Array.from({length:22},(_,i)=>[i,0,20,3,1,255,0])
 return {rows,air}
}

test('local fits recover exact quadratic derivatives, true track wrap and wind projection',()=>{
 const d=example()
 const q=fitPoseMotion(d.rows,10)
 assert.equal(q.weight,1)
 for(const [i,x] of [0,240,3].entries())near(q.velocity[i],x)
 for(const [i,x] of [2,-.4,-4].entries())near(q.acceleration[i],x)
 const p=modelOrientationAt(d,10)
 near(p.slope,0)
 near(Math.sin(p.track*rad),0)
 near(p.right,2)
 near(p.normal,g-4)
 near(p.bank,Math.atan2(2,g-4)/rad)
 near(flightPose(d,10,true).bank,p.bank)
})

test('the fit respects gaps, missing heights, sparse reports and the integrity boundary',()=>{
 const {rows}=example()
 assert.equal(fitPoseMotion(rows,5),null)
 const blend=fitPoseMotion(rows,7)
 assert.ok(blend.weight>0&&blend.weight<1)
 for(const set of [
  rows.filter(p=>Math.abs(p.t-10)>1.6),rows.filter((_,i)=>i%4===0),
  rows.map((p,i)=>i===23?{...p,geo:null}:p),
  rows.map((p,i)=>i===29?{...p,nic:0}:p)
 ])assert.equal(fitPoseMotion(set,10),null)
 for(const t of [64085,64094.95,64109,64159.2,NIC,END]){
  assert.deepEqual(modelOrientationAt(flight,t),orientationAt(flight,t))
 }
 assert.equal(modelOrientationAt(flight,63000),null)
 assert.equal(flightPose(flight,64143,false).estimated,false)
 assert.equal(flightPose(flight,64143,true,true).bank,0)
})

test('a nearly ballistic path does not acquire an illustrative roll from fitting noise',()=>{
 const d=example()
 d.rows=d.rows.map(p=>({...p,gs:350,track:135,geo:(10000-.5*g*(p.t-10)**2)/.3048}))
 assert.ok(modelOrientationAt(d,10).magnitude<1)
 assert.equal(flightPose(d,10,true).estimated,false)
})

test('only the orientation uses the fitted motion, preserving release positions and velocities',()=>{
 const rows=flight.rows
 const expected=[[41.03635862,-221.06081172,-198.63138667],[19.89179791,-215.51759932,-204.65715789]]
 const releases=data('drift').scenarios.main.filter(x=>x.id===1||x.id===5)
 assert.deepEqual(releases.map(x=>x.release),[64148.5,64150.25])
 for(const [i,{release:t}] of releases.entries()){
  const original={...sample(rows,t)}
  const pose=flightPose(flight,t,true)
  assert.equal(pose.fitWeight,1)
  assert.ok(pose.bank<90&&orientationAt(flight,t).bank>90)
  assert.deepEqual(sample(rows,t),original)
  for(const [j,v] of groundVector(rows,t).entries())near(v,expected[i][j],1e-6)
 }
})

test('the displayed pose is less sensitive to omitted fixes without resolving the radio discrepancy',()=>{
 const {omissions:o,variation,early,interval,crewCall}=poseCheck()
 assert.deepEqual([o.count,o.rateCount],[89,60])
 assert.ok(o.display.bankRms<.7&&o.difference.bankRms>1.6)
 assert.ok(o.display.bankMax<2.5&&o.difference.bankMax>6.4)
 assert.ok(o.display.withheldRateRms<o.difference.withheldRateRms)
 assert.ok(o.display.withheldHorizontalRms<o.difference.withheldHorizontalRms)
 for(const {display,difference} of Object.values(variation)){
  assert.ok(display.secondRms<.25*difference.secondRms)
  assert.ok(display.stepMax<.5*difference.stepMax)
 }
 assert.ok(early.bank.max<.04&&early.magnitude.max<.01)
 assert.ok(Math.abs(interval.bank.mean)<.4&&interval.bank.max<8)
 const call=crewCall.find(p=>p.t===64143)
 assert.deepEqual(call.bank.map(Math.round),[83,82])
 assert.ok(crewCall.every(p=>p.bank[1]>79&&p.bank[1]<84))
})
