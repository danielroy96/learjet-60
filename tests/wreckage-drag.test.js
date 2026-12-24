import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url)))
const d=read('wreckage-drag.json'),shared=read('shared-release.json')

test('published wreckage sits inside the assumed typical drag range',()=>{
 assert.deepEqual(d.used.middle,shared.assumptions.middle)
 const [low,high]=d.used.middle
 for(const v of [...d.ci611.skin,d.ci611.all[1],d.columbia.middle[1]])assert.ok(v>low&&v<high,v)
 for(const v of [d.ci611.skin[1],d.columbia.middle[1]])assert.ok(Math.abs(Math.log(v/d.used.centre))<.2,v)
})
test('the Columbia chart was read to within one per cent',()=>{
 assert.ok(Math.abs(d.columbia.read/d.columbia.stated-1)<.01)
})
test('747 pieces imply the drag of tumbling plates',()=>{
 const v=Object.values(d.ci611.drag)
 assert.equal(v.length,4)
 assert.ok(Math.min(...v)>.2&&Math.max(...v)<.7)
})
test('published ranges keep the release in the dive',()=>{
 const main=shared.cases.main
 assert.equal(Object.keys(d.release).length,4)
 for(const [k,c] of Object.entries(d.release)){
  assert.ok(c.agree<1.05,k)
  assert.ok(c.first[0]>64119,k)
  assert.ok(c.first[1]-main.first[1]>=-5&&c.first[1]-main.first[1]<=2,k)
  assert.ok(Math.abs(c.best-main.best)<2,k)
 }
})
