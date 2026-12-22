import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readView,writeView} from '../src/view.js'
const d=JSON.parse(readFileSync('public/data/nearby-flights.json'))

test('nearby transmissions and separate NOAA observations use the same search window',()=>{
 assert.equal(d.validation.matched,145)
 assert.equal(d.crestUtc,64094.95)
 assert.deepEqual(d.heightFt,[31000,39000])
 assert.equal(d.radiusNm,60)
 assert.deepEqual(d.windows.map(r=>r.tracks),[3,4,9,16])
 assert.deepEqual(d.windows.map(r=>r.edrRows),[0,0,0,13])
 assert.equal(d.windows[1].closestNm,18.22)
 assert.equal(d.windows[3].edrNm,37.45)
 assert.equal(d.windows[3].edrUtc,62683)
 assert.equal(d.windows[2].madisRows,0)
 for(const r of d.windows){
  assert.ok(r.earlierNm>=r.closestNm&&r.closestNm<=d.radiusNm)
  assert.ok(r.earlierUtc+d.bucketSec<=d.crestUtc)
  assert.ok(Math.abs(r.closestUtc-d.crestUtc)<=60*r.minutes+d.bucketSec)
  assert.ok(r.edrRows<=r.madisRows)
  assert.equal(r.edrNm===null,r.edrRows===0)
  const s=readView('#view=analysis&section=nearby&nearMinutes='+r.minutes)
  assert.equal(s.nearMinutes,r.minutes)
  assert.deepEqual(readView(writeView(s)),s)
 }
 assert.equal(readView('#view=analysis&section=nearby&nearMinutes=31').nearMinutes,5)
})
test('the collision avoidance log count accounts for entries without threat addresses',()=>{
 assert.ok(d.acas.withThreatId<d.acas.records)
 assert.equal(d.acas.nearby,0)
 assert.equal(d.acas.senderMatches,0)
 assert.equal(d.acas.threatMatches,0)
})
