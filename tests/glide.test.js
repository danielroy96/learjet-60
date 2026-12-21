import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readView,initialView,writeView} from '../src/view.js'
const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const g=json('glide-check'),s=json('glide-sensitivity'),r=json('glide-weather')
test('every glide case keeps the two pieces on one glide plane and uses the exact measured crest',()=>{
 assert.equal(g.analytic.n,144)
 assert.ok(g.analytic.delta.every(v=>v<.001))
 for(const q of [...g.tests,...r]){
  const [a,b]=q.pair
  assert.equal(a.toward,b.toward)
  assert.equal(a.ratio,b.ratio)
  assert.equal(a.release,b.release)
  assert.equal(a.release,64094.95)
  assert.ok(a.beta!==b.beta)
  assert.ok(q.invalid>0&&q.invalid<q.n)
  assert.equal(q.n,g.directions.length*g.ratios.length*77)
  assert.ok(Math.abs(Math.max(a.miss,b.miss)-Math.min(...q.common))<1)
 }
})
test('a common early glide fits, changes with direction and duration, and can be refitted in alternate winds',()=>{
 const ex=s[1]
 assert.equal(ex.delay,15)
 assert.ok(ex.ref.every(n=>n<140))
 assert.ok(ex.radar.every(n=>n>1200))
 assert.ok(r[1].pair.every(p=>p.miss<110))
 assert.notEqual(g.tests[1].pair[0].ratio,r[1].pair[0].ratio)
 assert.ok(ex.cut[2].miss.every(n=>n>4700))
 assert.ok(ex.direction.find(a=>a.offset===5).miss.every(n=>n>950))
 assert.ok(s.every(p=>p.maxNumericalChange<=.01))
 const state={...initialView(),page:'fragments',run:'glide60',longFall:true,t:g.tests.at(-1).pair[0].touch}
 assert.deepEqual(readView(writeView(state)),state)
})
