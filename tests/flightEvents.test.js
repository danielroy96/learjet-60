import test from 'node:test'
import assert from 'node:assert/strict'
import {END,events} from '../src/data.js'
import {offsetsAt,referenceAt,referenceMarkers,references} from '../src/flightEvents.js'
import {cues,cueOffsets} from '../src/timeCheck.js'
import {uncutTime} from '../src/radioTimeline.js'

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
test('visible event markers share the plot scale and shift only their captions at narrow edges',()=>{
 const start=END-90
 const all=referenceMarkers(start,END,false)
 assert.deepEqual(all.map(m=>m.index),references.map(m=>m.index))
 for(const mark of all){
  assert.ok(Math.abs(start+mark.at*.9-mark.t)<1e-8)
  assert.ok(mark.title.includes('EST'))
 }
 assert.equal(all.at(-1).at,100)
 assert.equal(all.at(-1).beside,'end')
 assert.equal(all.at(-1).compact,true)
 assert.equal(all[0].beside,'start')
 const [only]=referenceMarkers(64146,64169,true)
 assert.equal(only.t,64162)
 assert.equal(only.beside,'end')
 assert.match(only.title,/17:49:22 · UTC · ATC/)
 assert.deepEqual(referenceMarkers(64164.25,64168.25,false),[])
})
test('a constant offset aligns the four caption onsets only after the removed audio is restored',()=>{
 for(const [t] of cues)assert.ok(events.some(([time,kind])=>time===t&&kind==='ATC'))
 assert.deepEqual(cues.map(c=>c[1]),[38.4,54.8,66.2,85])
 assert.deepEqual(cueOffsets(0),[0,-12.6,-11.2,-16.4])
 assert.deepEqual(cueOffsets(1),[12.6,0,1.4,-3.8])
 assert.deepEqual(cueOffsets(2),[11.2,-1.4,0,-5.2])
 assert.deepEqual(cueOffsets(3),[16.4,3.8,5.2,0])
 assert.deepEqual(cueOffsets(1,uncutTime),[.2,0,1.4,-.1])
})
