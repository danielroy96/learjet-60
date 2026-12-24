import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=read('shared-release'),groups=read('group-releases')
const cases=file.cases,main=cases.main
const OVERSPEED=64119,END=64172.75

test('every range is ordered and inside the archive',()=>{
 for(const [k,c] of Object.entries(cases)){
  for(const r of [c.first,c.last,...Object.values(c.pieces)])assert.ok(r[0]<=r[1]&&r[1]<=r[2]&&r[2]<=END,k)
  assert.ok(c.first[1]<=c.last[1]&&c.agree<1.05,k)
 }
})
test('the first release follows the overspeed call in every variation without gliding',()=>{
 assert.equal(Object.keys(cases).length,28)
 for(const [k,c] of Object.entries(cases))assert.ok(c.first[0]>OVERSPEED,k)
})
test('the last release is stable and the first is not',()=>{
 const seq=Object.entries(cases).filter(([k])=>k!=='one instant').map(e=>e[1])
 const span=k=>Math.max(...seq.map(c=>c[k][1]))-Math.min(...seq.map(c=>c[k][1]))
 assert.ok(span('last')<3&&span('first')>10)
})
test('the preference for a sequence nearly vanishes with more side force',()=>{
 const s=file.sequence_over_instant_log
 assert.ok(s.main>5&&s['side force 0.3']<1)
})
test('elevator order is unresolved',()=>{
 const d=main.outboard_minus_middle_elevator
 assert.ok(d[0]<0&&d[2]>0)
})
test('known sequences are recovered at about the stated rate',()=>{
 const r=file.recovered
 assert.ok(r.pieces===256&&r.pieces_inside/r.pieces>.85)
 assert.ok(r.inside.first/r.trials>.8&&r.inside.last/r.trials>.8)
 assert.ok(file.solver_check_m.p95<320)
})
test('the earlier three-time example fits, except the outboard elevator by half a second',()=>{
 const m=groups.models.main??groups.models[0]
 for(const b of m[2].blocks)for(const id of b.ids){
  const r=main.pieces[id]
  if(id===5)assert.ok(r[0]-b.t>0&&r[0]-b.t<1)
  else assert.ok(b.t>=r[0]&&b.t<=r[2],String(id))
 }
})
