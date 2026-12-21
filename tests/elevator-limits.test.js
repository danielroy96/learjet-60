import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parts,END,derive,local,sample,sceneHeight} from '../src/data.js'
const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const grid=json('elevator-limits'),splits=json('parent-check')
const {caps}=grid
test('drag limits preserve the recovery geometry and the original paired solution',()=>{
 assert.equal(grid.testCount,702*125)
 assert.equal(grid.series.length,grid.betaCount)
 const pair=json('elevator').pair
 for(const [i,cap] of caps.entries()){
  for(const key of ['crest','shared']){
   const pp=cap[key]
   assert.equal(pp[0].t,pp[1].t)
   if(key==='crest')assert.equal(pp[0].t,64094.95)
   else assert.ok(pp[0].t>64140&&pp[0].t<END)
   for(const [j,p] of pp.entries()){
    const pt=parts[j*4]
    assert.ok(Math.abs(Math.hypot(p.x-pt.x*1000,p.y+pt.z*1000)-p.miss)<.8)
    assert.ok(p.beta<=cap.maxBeta&&p.beta>0)
    if(cap.maxBeta===300){
     const orig=pair[key==='crest'?'earlyPair':'latePair'][j]
     assert.equal(p.t,orig.release)
     assert.ok(Math.abs(p.miss-orig.miss)<.3)
    }
   }
   if(i)assert.ok(Math.max(...pp.map(p=>p.miss))<=Math.max(...caps[i-1][key].map(p=>p.miss)))
  }
  if(cap.maxBeta<=100){assert.equal(cap.first,null);assert.equal(cap.last,null)}
  else assert.ok(cap.first<=cap.shared[0].t&&cap.shared[0].t<=cap.last)
  assert.ok(cap.sameBetaWorst>=2750)
 }
 assert.ok(caps.at(-1).crest[1].miss>5200)
 assert.equal(caps.at(-1).shared[0].t,64149.25)
})
test('drag-free reference conserves horizontal velocity and ballistic vertical motion',()=>{
 const [p,q]=grid.vacuum.crest
 const rows=derive(json('a9ab17').trace),r=sample(rows,p.t),[x,z]=local(r.lat,r.lon)
 const vz=(sample(rows,p.t+2.5).geo-sample(rows,p.t-2.5).geo)*.3048/5
 assert.equal(p.seconds,q.seconds)
 assert.ok(Math.abs(Math.hypot(p.x-x*1000,p.y+z*1000)-r.gs*1852/3600*p.seconds)<2)
 assert.ok(Math.abs(sceneHeight(r)*1000+vz*p.seconds-9.80665*p.seconds**2/2)<3)
})
test('each parent split precedes ground contact and both children respect the cap',()=>{
 assert.equal(splits.reduce((n,s)=>n+s.trials,0),573678)
 for(const s of splits){
  assert.equal(s.trials,s.parents*s.starts)
  for(const p of s.cases){
   assert.ok(p.delay>0&&p.split[2]>0)
   assert.ok([p.beta,...p.childBeta].every(b=>b>0&&b<=p.cap))
   assert.ok(p.miss.every((m,i)=>m>=p.independent[i]))
  }
 }
 assert.ok(splits[0].cases.at(-1).miss[1]>5200)
 assert.ok(splits.at(-1).cases[2].miss.every(v=>v<250))
})
