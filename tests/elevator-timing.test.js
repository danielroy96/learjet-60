import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor,sourcePath} from '../src/inputs.js'
import {timeProfiles,trialComparison,trialAt,firstGroup,earliestComparison,timingSets,trialStart,trialEnd} from '../src/elevatorTiming.js'
import {readView,writeView} from '../src/view.js'
import {releaseChecks} from '../src/newStudies.js'

const load=k=>JSON.parse(readFileSync(new URL('../public/'+sourcePath(k),import.meta.url)))
const data=Object.fromEntries(['combined-release','elevator-order','elevator-validation','first-elevator'].map(k=>[k,load(k)]))
const {['elevator-order']:order,['elevator-validation']:check,['first-elevator']:joint}=data
const close=(a,b,eps)=>assert.ok(Math.abs(a-b)<=eps,a+' differs from '+b)
const groups=['middle','outboard']

test('the new trial changes only the release time constraint for one group',()=>{
 assert.deepEqual(order.marks,data['combined-release'].pins.times)
 assert.deepEqual(order.interval,[64060,64172.75])
 assert.equal(order.half_width,3)
 assert.equal(check.half_width,3)
 assert.equal(order.marks.length,13)
 assert.deepEqual(check.marks,Array.from({length:107},(_,i)=>trialStart+i))
 assert.equal(check.marks.at(-1),trialEnd)
 for(const [kind] of timingSets){
  const rows=trialComparison(data,kind)
  for(const key of ['paired',...groups])assert.equal(Math.max(...rows.map(r=>r[key])),0)
  const first=rows[0]
  assert.equal(first.t,64095)
  assert.ok(first.paired<first.outboard&&first.outboard<first.middle&&first.middle<0)
  assert.equal(rows.at(-1).outboard,0)
  for(const k of groups){
   const raw=order[kind][k]
   raw.log_ratio.forEach((v,i)=>{
    close(v-Math.max(...raw.log_ratio),rows[i][k],.00101)
    const a=order[kind].repeats
    close(a[0][k].relative[i],a[1][k].relative[i],.043)
   })
  }
 }
})

test('the dense integration verifies the 13 bridge estimates and tests the edge maximum',()=>{
 for(const [kind] of timingSets){
  const profile=timeProfiles(data,kind)
  for(const [i,key] of groups.entries()){
   const v=check[kind][key]
   assert.equal(profile[i].peak,v.peak)
   assert.equal(trialAt(profile,v.peak)[i],0)
   assert.ok(profile[i].points.every(([,score])=>score>=-12&&score<=0))
   for(const [j,t] of order.marks.entries())close(order[kind][key].log_ratio[j],v.log_ratio[check.marks.indexOf(t)],.03)
   for(const r of check[kind].repeats)close(r[key].peak,v.peak,1)
  }
  assert.ok(profile[1].peak>order.marks.at(-1))
  assert.ok(profile[1].peak<trialEnd)
  const {time,change}=firstGroup(data,kind)
  assert.ok(time[1]<Math.min(...groups.map(k=>order[kind][k].time[1])))
  assert.ok(change<0&&change>-1)
  time.forEach((v,i)=>close(v,check[kind].earlier.time[i],.5))
 }
})

test('the joint calculation compares either section early with both late, corrected for the prior area',()=>{
 assert.deepEqual(joint.landmarks,[64092,64094.95,64109,64119])
 for(const [kind] of timingSets)for(const name of ['baseline','adjusted']){
  const {trials,repeats}=joint[name][kind]
  assert.equal(trials.length,4)
  assert.equal(repeats.length,2)
  assert.equal(new Set(trials.map(r=>r.limits.join(','))).size,4)
  for(const [j,r] of trials.entries()){
   const [start,end]=r.limits
   for(const [i,t] of joint.landmarks.entries()){
    const prior=((end-t)/(end-start))**2,post=r.fitted_after[i]
    close(prior,r.prior_after[i],1e-7)
    const score=Math.log((post/(1-post))/(prior/(1-prior)))
    close(score,r.log_later[i],.0001)
    close(repeats[0][j].log_later[i],repeats[1][j].log_later[i],.048)
    assert.ok(r.log_later[i]>0)
   }
   assert.ok(Math.abs(r.log_middle_first)<1.2)
  }
  const shown=earliestComparison(data,kind)
  assert.equal(shown.lead,load('velocity-timing').windows['3'].fit.trace.used_s)
  assert.ok(shown.largest<.039)
  assert.ok(shown.landmarks.every(r=>r.low<=r.value&&r.value<=r.high))
 }
})

test('unadjusted fall library reproduces the original and the shift changes launches alone',()=>{
 const a=joint.baseline.meta,b=joint.adjusted.meta
 assert.equal(a.lead_s,0)
 assert.deepEqual(a.velocity_difference_m_s,[0,0,0])
 assert.ok(b.velocity_difference_m_s[2]>10)
 for(const k of ['shared-responses','shared-glides','shared-both','shared-stall']){
  assert.deepEqual(a[k].distance_m,[0,0,0])
  assert.equal(a[k].common,b[k].common)
  assert.equal(b[k].changed_coverage,0)
  assert.ok(b[k].distance_m[0]>0&&b[k].distance_m[0]<5)
 }
})

test('links preserve the selected second and assumptions and reject invalid values',()=>{
 const state=readView('#view=analysis&section=separate&trialTime=64148&trialMass=weighted&utc=1')
 const after=readView(writeView(state))
 assert.equal(after.section,'separate')
 assert.equal(after.trialTime,64148)
 assert.equal(after.trialMass,'weighted')
 for(const x of ['Infinity','bad',64062,64170,64101.9]){
  const bad=readView('#view=analysis&section=separate&trialMass=never&trialTime='+x)
  assert.equal(bad.trialMass,'broad')
  assert.equal(bad.trialTime,64095)
 }
 const spread=load('release-spread')
 const slim=inputFor('release-spread',spread)
 assert.deepEqual(releaseChecks.apart({'release-spread':slim}),releaseChecks.apart({'release-spread':spread}))
 assert.ok(JSON.stringify(slim).length<2000)
})
