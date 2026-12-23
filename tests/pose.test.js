import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,rad,END} from '../src/data.js'
import {flightPose,orientationAt,useRoll} from '../src/performance.js'
import {readView,writeView} from '../src/view.js'
const data=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(data('a9ab17').trace),air:data('air')}

test('a level, still-air turn reproduces the expected finite-difference roll with correct sign',()=>{
 for(const rate of [-3,0,3]){
  const rows=Array.from({length:21},(_,t)=>({t,geo:5000,gs:100*3600/1852,track:90+rate*(t-10)}))
  const air=rows.map(({t})=>[t,0,0,0,1,255,0])
  const expected=Math.atan(100*2*Math.sin(rate*rad*4)/8/9.80665)/rad
  const result=orientationAt({rows,air},10)
  assert.ok(Math.abs(result.bank-expected)<1e-8)
  assert.equal(result.slope,0)
  assert.ok(Math.abs(result.track-90)<1e-8)
  assert.ok(!result.shortened)
 }
})
test('a constant descent in crosswind changes air track but requires no lateral force',()=>{
 const rows=Array.from({length:21},(_,t)=>({t,geo:10000-t*100/.3048,gs:100*3600/1852,track:0}))
 const air=rows.map(({t})=>[t,10,0,0,1,255,0])
 const pose=orientationAt({rows,air},10)
 assert.ok(Math.abs(pose.bank)<1e-7)
 assert.ok(pose.track>354&&pose.track<355)
 assert.ok(pose.slope>-45&&pose.slope<-44)
 assert.equal(flightPose({rows,air},10,true,true).slope,0)
})
test('bank estimates are conditional on time, velocity window and display mode',()=>{
 assert.deepEqual([3,5,8,12].map(v=>Math.round(orientationAt(d,64143,v).bank)),[104,88,83,80])
 assert.ok(orientationAt(d,END).shortened)
 assert.equal(orientationAt(d,63500),null)
 assert.equal(flightPose(d,64143,false).bank,0)
 assert.equal(flightPose(d,64143,true,true).bank,0)
 assert.equal(flightPose(d,64143,true).estimated,true)
 assert.ok(useRoll(readView('#view=fragments')))
 assert.ok(useRoll(readView('')))
 for(const view of ['flight&cam=follow','site&cam=ground','weather']){
  const base='#view='+view+'&t='+END
  assert.ok(useRoll(readView(base)))
  assert.ok(useRoll(readView(base+'&roll=1')))
  assert.equal(readView(base).wingFit,true)
  const held=readView(base+'&wingFit=0')
  assert.ok(useRoll(held)&&!held.wingFit)
  assert.match(writeView(held),/wingFit=0/)
  assert.deepEqual(readView(writeView(held)),held)
  const level=readView(base+'&roll=0')
  assert.ok(!useRoll(level))
  assert.match(writeView(level),/roll=0/)
  assert.deepEqual(readView(writeView(level)),level)
 }
 const x=readView('#view=fragments&fragmentRoll=0&roll=1')
 assert.deepEqual(readView(writeView(x)),x)
})
test('the close view resolves the first tenth of a second from the release state',()=>{
 for(const cases of Object.values(data('drift').scenarios)){
  for(const a of cases){
   assert.equal(a.path[1][0],.005)
   assert.equal(a.path[20][0],.1)
  }
 }
})
