import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const {profiles,summary,tests}=json('wind-check')
test('TDJT differences project onto the meteorological test direction',()=>{
 const a=130*Math.PI/180
 assert.equal(profiles.length,5)
 const values=[]
 for(const p of profiles){
  assert.equal(p.rows.length,28)
  assert.ok(p.generated-p.t>360&&p.generated-p.t<380)
  for(const [h,e,n,u,v,d] of p.rows){
   assert.ok(Math.abs((e-u)*Math.sin(a)+(n-v)*Math.cos(a)-d)<.002)
   if(h<=35000)values.push(d)
  }
 }
 assert.equal(values.length,summary.samples)
 assert.equal(values.filter(x=>x<0).length,summary.opposed)
 assert.ok(Math.abs(values.reduce((a,b)=>a+b,0)/values.length-summary.mean)<.01)
 assert.equal(summary.opposed,128)
 assert.ok(summary.max<5)
})
test('only the atmosphere changes between the radar comparison and matched base trials',()=>{
 const ref=json('elevator-limits')
 for(const [i,b] of tests.base.entries()){
  const pair=ref.caps.find(p=>p.maxBeta===b.maxBeta)
  assert.equal(pair.shared[0].t,b.t)
  assert.deepEqual(b.miss,pair.shared.map(p=>p.miss))
  assert.deepEqual(b.crest,pair.crest.map(p=>p.miss))
  assert.equal(tests.adjusted[i].maxBeta,b.maxBeta)
 }
 const get=k=>tests[k].find(a=>a.maxBeta===300)
 assert.equal(get('adjusted').t-get('base').t,1)
 assert.ok(get('adjusted').miss.every(n=>n<500))
})
