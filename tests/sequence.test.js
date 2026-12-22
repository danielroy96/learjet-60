import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {activeInterval,chapters,timingState,validAlternative,alternatives,later} from '../src/sequence.js'
import {derive,sample,events,END} from '../src/data.js'
import {withGlides,casesFor} from '../src/drift.js'
import {writeView,readView} from '../src/view.js'
import {performanceAt} from '../src/performance.js'
const file=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(file('a9ab17').trace),air:file('air'),drift:file('drift'),elevator:withGlides(file('elevator'),file('glide-check'),file('changing-drag'),file('glide-duration'),file('plate-replay'),file('turning-glide'))}
test('the order comparison uses the exact same flight and other six groups for all alternatives',()=>{
 for(const [run] of alternatives){
  const s=readView('#view=flight&compare=1&run='+run,d)
  assert.ok(s.compare&&s.shedding&&s.releases)
  assert.equal(s.t,64109)
  assert.equal(s.run,run)
  assert.deepEqual(readView(writeView(s,d),d),s)
  for(const a of casesFor(s,d)){
   if([1,5].includes(a.id))assert.equal(a.release,run==='latePair'?later:64094.95)
   else assert.equal(a,d.drift.scenarios.main[a.id-1])
  }
  const pair=d.elevator.pair[run]
  const t=pair[0].release
  assert.ok(timingState(t-.01,pair).parts.every(p=>p.position===null))
  assert.ok(timingState(t,pair).parts.every(p=>p.position[0]===0))
  assert.equal(timingState(t,pair).separated,true)
  assert.equal(timingState(64109,pair).separated,run!=='latePair')
  assert.equal(timingState(64119,pair).parts[1].phase,['glide165','turnGlide'].includes(run)?'Gliding':'')
  assert.equal(timingState(END,pair).index,chapters.length-1)
  for(const piece of [1,5]){
   const at=readView('#view=flight&compare=1&run='+run+'&release='+piece,d)
   assert.equal(at.t,t)
   assert.equal(at.piece,piece)
   assert.deepEqual(readView(writeView(at,d),d),at)
  }
 }
 assert.equal(readView('#view=analysis&compare=1').compare,false)
 assert.equal(readView('#view=flight&run=forecast&compare=1').run,'latePair')
 assert.equal(validAlternative('toString'),false)
})
test('the playback steps distinguish calls, original fixes and the later fit',()=>{
 for(const [i,[t,,kind]] of chapters.entries()){
  if(i)assert.ok(chapters[i-1][0]<t)
  if(kind==='ATC')assert.ok(events.some(e=>e[0]===t&&e[1]===kind))
  if(kind==='ADS-B')assert.equal(sample(d.rows,t).exact,true)
  if(kind==='Model')assert.equal(t,later)
 }
 const early=chapters[0][0]
 assert.equal(sample(d.rows,early).geo-sample(d.rows,64116).geo,2925)
 assert.equal((sample(d.rows,64116).track-sample(d.rows,early).track).toFixed(1),'0.6')
 assert.equal((performanceAt(d,later).q/performanceAt(d,early).q).toFixed(1),'3.2')
})

test('the four profile jumps highlight exactly the geometric rate averaging windows',()=>{
 const p=file('descent-profile')
 assert.deepEqual(p.centers,[64110,64120,64128,64138])
 assert.equal(p.channels.geo.windows[4].length,p.centers.length)
 for(const [i,t] of p.centers.entries()){
  assert.equal(activeInterval(p,t-2),-1)
  assert.equal(activeInterval(p,t-1.999),i)
  assert.equal(activeInterval(p,t),i)
  assert.equal(activeInterval(p,t+2),i)
  assert.equal(activeInterval(p,t+2.001),-1)
 }
})
