import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {withGlides,options,casesFor,positionAt,trialSpread,simRange,steps} from '../src/drift.js'
import {local,parts,derive,END,sample,sceneHeight} from '../src/data.js'
const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const drift=json('drift'),elevator=withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'),json('turning-glide')),rows=derive(json('a9ab17').trace)
test('reference air grid spans the final descent in SI units',()=>{
 const a=json('air')
 assert.equal(a[0][0],63873);assert.equal(a.at(-1)[0],END)
 assert.ok(a.every(([t,e,n,w,rho,T,rh])=>Math.hypot(e,n)<40&&rho>.2&&rho<1.4&&T>195&&T<320&&Number.isFinite(rh)))
})
test('each unwarped fall starts at the tracked position and ends at its own landing',()=>{
 const data={drift,elevator,'forecast-check':json('forecast-check'),'group-releases':json('group-releases')}
 assert.equal(options.length,1+7*2+Object.keys(drift.scenarios).length+Object.keys(elevator.pair).length)
 for(const [key] of options){
  let s={run:key,longFall:true}
  const list=casesFor(s,data)
  assert.equal(list.length,8)
  assert.equal(simRange(s,data),steps(s,data).at(-1))
  list.forEach((a,i)=>{
   const p=sample(rows,a.release), [x,z]=local(p.lat,p.lon),hit=parts[i]
   assert.equal(a.id,hit.id)
   assert.equal(positionAt(a,a.release-.01),null)
   const [zero,e,n,h]=positionAt(a,a.release)
   assert.equal(zero,0)
   assert.ok(Math.hypot(x*1000-e,-z*1000-n,sceneHeight(p)*1000-h)<.12)
   const [fall,e1,n1,end]=positionAt(a,a.touch+10)
   assert.equal(end,0)
   assert.ok(Math.abs(a.release+fall-a.touch)<.002)
   const miss=Math.hypot(hit.x*1000-e1,-hit.z*1000-n1)
   assert.ok(Math.abs(miss-a.miss)<.15)
   assert.ok(a.path.every(([t,x,y,h],j)=>Number.isFinite(x+y+h)&&(!j||t>a.path[j-1][0])&&h>=0))
   assert.ok(a.release<=END&&a.touch>END)
  })
 }
})
test('sensitivity study reports misses, search boundaries and numerical checks',()=>{
 assert.equal(drift.sweep.times*drift.sweep.betas*drift.sweep.models,916300)
 assert.ok(drift.scenarios.main[4].edge)
 assert.ok(drift.scenarios.fixed5[4].miss>2000)
 assert.ok(drift.joint.main.all.minimax>1800)
 assert.ok(drift.limits.varyAll.minimax<500)
 assert.ok(drift.checks.maxMissChange<1)
 assert.ok(drift.checks.maxTimeError<.01)
 const a=trialSpread({drift},0)
 assert.ok(a.last-a.first>30)
})
test('paired elevator experiments preserve both fits and major discrepancies',()=>{
 const [a,b]=elevator.pair.earlyPair,[c,d]=elevator.pair.latePair
 assert.equal(a.release,b.release)
 assert.equal(c.release,d.release)
 assert.ok(a.miss>5000 && b.miss>10000 && c.miss<200 && d.miss<200)
 assert.ok(a.edge && b.edge && d.edge)
 assert.equal(elevator.wide[0].joint.worst,780)
})
test('three-dimensional wind correction and air loads stay distinct from recorded channels',async()=>{
 const {performanceAt}=await import('../src/performance.js')
 const data={rows,air:json('air')}
 assert.equal(performanceAt(data,60000),null)
 const crest=performanceAt(data,64097),overspeed=performanceAt(data,64119),late=performanceAt(data,64162)
 assert.ok(Math.abs(crest.mach-.744)<.002)
 assert.ok(Math.abs(overspeed.mach-.876)<.002)
 assert.ok(late.q>crest.q*4)
 assert.ok(performanceAt(data,64119,5,25).mach<.81)
 assert.ok(performanceAt(data,64119,5,-25).q>overspeed.q)
})
