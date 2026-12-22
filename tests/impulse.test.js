import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {comparisonFor} from '../src/impulse.js'
import {initialView,readView,writeView} from '../src/view.js'
import {parts} from '../src/data.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d=json('separation-speed')
test('nested direction grids, selected flight paths and step check',()=>{
 assert.equal(d.scan.count,d.scan.times.length*(5*d.directions+1)*d.betas)
 assert.equal(d.crestCheck.count,(5*d.crestCheck.directions+1)*d.betas)
 assert.equal(d.scan.invalid,0)
 for(const trial of [...d.tests,d.crestCheck]){
  assert.ok(trial.integrationCheckM<.5)
  assert.equal(trial.invalid,0)
  for(const {ceiling,rows} of trial.cases)for(const row of rows){
   assert.ok(row.common>=row.free)
   assert.equal(Math.max(...row.group.map(p=>p.miss)),row.free)
   for(const {speed,beta,delta,id,east,north,miss} of row.group){
    assert.ok(Math.abs(Math.hypot(...delta)-speed)<.001)
    assert.ok(beta<=row.cap&&speed<=ceiling)
    const p=parts[id-1]
    assert.ok(Math.abs(Math.hypot(east-1000*p.x,north+1000*p.z)-miss)<.13)
   }
  }
 }
})
test('an identical push is a subset of independent changes, and increasing the budget never worsens a fit',()=>{
 const {times,tests}=d.scan
 for(const [i,row] of tests.entries())for(const [j,choice] of row.rows.entries()){
  assert.ok(choice.common.miss>=choice.free.miss)
  for(const key of ['free','common']){
   const m=choice[key]
   assert.ok(times.includes(m.release))
   assert.ok(!i||tests[i-1].rows[j][key].miss>=m.miss)
   assert.ok(!j||row.rows[j-1][key].miss>=m.miss)
   assert.equal(m.miss<=500,!!m.within.length)
   for(const [a,b] of m.within)assert.ok(a<=b&&times.includes(a)&&times.includes(b))
   const contains=t=>m.within.some(([a,b])=>a<=t&&t<=b)
   for(const q of comparisonFor(d,i,choice.cap,key).cases)assert.equal(contains(q.time),q.miss<=500)
  }
 }
})
test('no push reproduces the standard common window and the crest stress test distinguishes the drag caps',()=>{
 const main=json('drift').joint.main.leftElevator
 const base=comparisonFor(d,0,300,'free')
 assert.deepEqual(base.current.within,main.windows)
 assert.equal(base.current.release,main.release)
 assert.ok(Math.abs(base.current.miss-main.minimax)<1)
 assert.ok(comparisonFor(d,5,300,'free').check>9700)
 assert.ok(comparisonFor(d,5,10000,'free').check<500)
 const s={...initialView(),page:'analysis',section:'impulse',kickSpeed:4,kickCap:10000,kickShared:true,utc:true}
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#kickCap=999&kickSpeed=6').kickCap,300)
 assert.equal(readView('#kickSpeed=6').kickSpeed,2)
})
