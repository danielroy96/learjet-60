import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rangeRows} from '../src/releaseRanges.js'
import {trialSpread} from '../src/drift.js'
const drift=JSON.parse(readFileSync('public/data/drift.json'))
test('release windows preserve gaps, include the fitted time within threshold and exclude fixed-time examples',()=>{
 for(let id=1;id<=8;id++){
  const rows=rangeRows({drift},id)
  assert.equal(rows.length,20)
  assert.ok(rows.slice(-3).every(p=>p.key.startsWith('fixed')))
  for(const {trial:p} of rows){
   for(const [key,max] of [['near',250],['windows',500],['wide',1000]]){
    assert.equal(p[key].some(([a,b])=>p.release>=a&&p.release<=b),p.miss<=max)
    assert.ok(p[key].every(([a,b],i)=>b>=a&&(!i||a>p[key][i-1][1])))
   }
  }
 }
 assert.deepEqual(trialSpread({drift},0),{first:64115.5,last:64160.25,count:17,total:17})
 assert.deepEqual(rangeRows({drift},1)[0].trial.windows,[[64145.5,64150.75]])
})
