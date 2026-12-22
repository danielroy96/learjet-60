import test from 'node:test'
import assert from 'node:assert/strict'
import {END,events} from '../src/data.js'
import {offsetsAt,referenceAt,references} from '../src/flightEvents.js'
import {cues,cueOffsets} from '../src/timeCheck.js'

test('flight anchors use the event log without changing the timing of the model or the calls',()=>{
 assert.deepEqual(references.map(r=>r.t),[64094.95,64109,64119,64143,64162,64172.75])
 assert.deepEqual(references.map(r=>r.source),['ADS-B','ATC','ATC','ATC','ATC','ADS-B'])
 for(const a of references){
  assert.equal(events[a.index][0],a.t)
  assert.equal(referenceAt(a.t),a)
 }
 assert.equal(referenceAt(64083),references[0])
 assert.equal(referenceAt(64161.99).label,'60° bank')
 assert.equal(referenceAt(64166.25).label,'Last call')
 assert.equal(referenceAt(END).t,END)
 assert.deepEqual(offsetsAt(64148.5).map(r=>r.delta),[53.55,39.5,29.5,5.5,-13.5,-24.25])
 assert.deepEqual(offsetsAt(64094.95).map(r=>r.delta),[0,-14.05,-24.05,-48.05,-67.05,-77.8])
 assert.equal(offsetsAt(64166.25)[4].delta,4.25)
})
test('the four community caption onsets cannot be aligned to the calls by a constant offset',()=>{
 for(const [t] of cues)assert.ok(events.some(([time,kind])=>time===t&&kind==='ATC'))
 assert.deepEqual(cues.map(c=>c[1]),[38.4,54.8,66.2,85])
 assert.deepEqual(cueOffsets(0),[0,-12.6,-11.2,-16.4])
 assert.deepEqual(cueOffsets(1),[12.6,0,1.4,-3.8])
 assert.deepEqual(cueOffsets(2),[11.2,-1.4,0,-5.2])
 assert.deepEqual(cueOffsets(3),[16.4,3.8,5.2,0])
})
