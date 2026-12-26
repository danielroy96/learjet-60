import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor,names} from '../src/inputs.js'
import {clockCheck} from '../src/timeCheck.js'

const read=k=>JSON.parse(readFileSync(new URL('../public/data/'+k+'.json',import.meta.url)))
const files=['vertical-timing','velocity-timing','rate-sources']
const d=Object.fromEntries(files.map(k=>[k,read(k)]))
const v=d['vertical-timing'],timing=d['velocity-timing'],sources=d['rate-sources']

test('the vertical comparison selects matches before looking at rates and retains the failures',()=>{
 assert.equal(v.alignment_s,timing.receiver.seconds[1])
 const a=read('a9ab17').trace
 for(const block of Object.keys(v.blocks)){
  const [lo,hi]=v.blocks[block]
  const raw=a.filter(r=>r[0]>=lo&&r[0]<=hi)
  assert.ok(raw.every(r=>(r[6]&12)===0&&Number.isFinite(r[7])&&Number.isFinite(r[11])))
  for(const c of [v.pairs,v.narrow]){
   const row=c[block]
   assert.equal(row.rows,raw.length)
   assert.ok(row.rows>=row.candidate&&row.candidate>=row.unique)
   assert.equal(row.unique,row.pressure_only+row.geometric_only+row.both+row.neither)
   assert.ok(row.geometric_only<=row.different)
  }
 }
 assert.equal(v.pairs.earlier.unique,0)
 assert.equal(v.pairs.descent.geometric_only,32)
 assert.equal(v.narrow.descent.neither,2)
 assert.deepEqual(sources.alignment.seconds,[.064288,.142004,.214689])
 assert.equal(sources.alignment.n,98)
 for(const test of Object.values(sources.cases)){
  for(const key of ['geometric','pressure'])for(const [label,m] of Object.entries(test[key])){
   assert.equal(m.granular,m.pairs+m.unmatched)
   assert.ok(m.equal<=m.pairs&&m.pairs<=m.chart)
   assert.equal(m.format,key==='geometric'?17:18)
   assert.equal(m.expectedFormat,m.pairs)
   if(key==='geometric')assert.equal(m.equal,m.pairs,label)
  }
 }
 const {main,tight,raw}=sources.cases
 assert.deepEqual([main,tight,raw].map(v=>v.geometric.all.pairs),[93,92,85])
 assert.equal(main.geometric.all.granular,125)
 assert.equal(main.geometric.onset.pairs,38)
 assert.equal(main.geometric.onset.unmatched,9)
 assert.equal(main.pressure.all.equal,27)
 assert.equal(main.pressure.all.pairs,42)
})

test('vertical fits use the turn only and preserve their offset and sample counts on the earlier block',()=>{
 assert.deepEqual(v.blocks,{fit:[64116,64143],earlier:[64093.34,64113],descent:[64093.34,64143]})
 assert.deepEqual(v.grid,[-1,1,.01])
 for(const key of ['geom','granular','pressure','granular_pressure']){
  const horizontal=timing.windows[3].fit[key.startsWith('granular')?'granular':'trace'].used_s
  for(const {fit,earlier} of Object.values(v[key])){
   assert.equal(fit.aligned.offset_s,fit.best_s)
   assert.equal(earlier.aligned.offset_s,fit.best_s)
   for(const row of [fit,earlier]){
    assert.equal(row.horizontal.offset_s,horizontal)
    assert.equal(row.profile_m.length,201)
    const at=s=>row.profile_m[Math.round(100*(s+1))]
    assert.equal(at(row.best_s),Math.min(...row.profile_m))
    for(const k of ['zero','horizontal','aligned']){
     const s=row[k]
     assert.ok(Math.abs(s.median_m-at(s.offset_s))<=.00056)
     assert.ok(s.better<=row.count)
    }
   }
  }
 }
 assert.equal(v.granular[3].earlier.count,14)
 assert.equal(v.granular[3].earlier.zero.median_m,3.113)
 assert.equal(v.granular[3].earlier.horizontal.median_m,4.349)
 assert.deepEqual(v.granular.guard,v.granular[3])
 assert.equal(v.geom.guard.earlier.count,13)
 assert.ok(v.granular[2].fit.best_s>0&&v.granular[3].fit.best_s<0&&v.granular[5].fit.best_s>0)
})

test('the timing note uses the published numbers and does not require the full error grids',()=>{
 const selected=Object.fromEntries(files.map(k=>[k,inputFor(k,d[k])]))
 for(const k of files)assert.ok(names.includes(k))
 for(const utc of [false,true]){
  const html=clockCheck({utc},selected)
  assert.equal(html,clockCheck({utc},d))
  assert.match(html,/49 of 54 overlapping windows/)
  assert.match(html,/125 Flightradar24 rates, 93 matched/)
  assert.match(html,/3\.1 to 4\.3 m/)
  assert.doesNotMatch(html,/undefined|NaN|Infinity/)
 }
})
