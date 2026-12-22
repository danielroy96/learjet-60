import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,events} from '../src/data.js'
import {withGlides} from '../src/drift.js'
import {initialView} from '../src/view.js'
import {eventRows} from '../src/eventLog.js'
const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(json('a9ab17').trace),drift:json('drift'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'),json('turning-glide'))}
test('recorded log stays separate by default, with both local altitude peaks represented',()=>{
 const raw=eventRows(initialView(),d)
 assert.deepEqual(raw.map(e=>e.time),events.map(e=>e[0]))
 assert.equal(raw.some(e=>e.id!=null),false)
 assert.deepEqual(raw.filter(e=>e.time>=64090&&e.time<64100).map(e=>e.time),[64094.95,64096.99])
})
test('all eight estimated releases merge in time order and maintain their group numbers',()=>{
 const opt={...initialView(),shedding:true}
 for(const run of ['main','latePair','glide15','fixed20','change']){
  const events=eventRows({...opt,run},d)
  assert.ok(events.every((e,i)=>i===0||e.time>=events[i-1].time))
  assert.deepEqual(events.filter(x=>x.id).map(x=>x.id).sort(),[1,2,3,4,5,6,7,8])
  assert.ok(events.every(e=>e.id?e.source==='Model'&&/estimated/i.test(e.desc):e.source!=='Model'))
  if(run==='glide15')assert.deepEqual(events.filter(x=>x.time===64094.95).map(x=>x.source),['ADS-B','Model','Model'])
  if(run==='latePair')assert.deepEqual(events.filter(x=>x.time===64149.5).map(x=>x.id),[1,5])
 }
 const filtered=eventRows({...opt,filter:'atc'},d)
 assert.ok(filtered.every(e=>['Model','ATC'].includes(e.source)))
 assert.equal(filtered.filter(e=>e.source==='ATC').length,events.filter(e=>e[1]==='ATC').length)
})
