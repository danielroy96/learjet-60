import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,START,END,NIC,FREEZE} from '../src/data.js'
import {casesFor,withGlides,options} from '../src/drift.js'
import {fragmentSummary} from '../src/controls/replay/fragmentSummary.js'
import {positionDetails} from '../src/controls/replay/positionDetails.js'
import {categories,initialRecord,mapProjection,weatherValues} from '../src/controls/replay/observationSummary.js'
import {radarSummary} from '../src/controls/replay/radarSummary.js'
const file=id=>JSON.parse(readFileSync('public/data/'+id+'.json'))
const data={
 rows:derive(file('a9ab17').trace),drift:file('drift'),air:file('air'),
 'group-releases':file('group-releases'),'forecast-check':file('forecast-check'),
 elevator:withGlides(file('elevator'),file('glide-check'),file('changing-drag'),file('glide-duration'),file('plate-replay'),file('turning-glide'))
}

test('fragment side panel keeps every recovery group in release order, including tied times',()=>{
 for(const [run] of options){
  const paths=casesFor({run},data)
  const ids=paths.map(p=>p.id)
  for(let piece=1;piece<=8;piece++){
   const {order,a,target,spread,timing,release,recovery}=fragmentSummary({run,piece,utc:true},data)
   assert.equal(target.id,piece)
   assert.equal(a.id,piece)
   assert.equal(a.release,paths[piece-1].release)
   assert.deepEqual(order.map(p=>p.id).sort(),[1,2,3,4,5,6,7,8])
   assert.ok(order.every((p,i)=>{
    if(!i)return true
    const prev=order[i-1]
    return prev.release<p.release||prev.release===p.release&&prev.id<p.id
   }))
   assert.equal(spread.total,17)
   assert.doesNotMatch([release,recovery,timing].join(' '),/undefined|Infinity|NaN/)
   assert.deepEqual(paths.map(p=>p.id),ids)
  }
 }
})

test('timing explanations distinguish a fitted interval, forced release, shared fit and changes in drag',()=>{
 const note=(run,utc=true)=>fragmentSummary({run,utc,piece:1},data).timing
 assert.match(note('main'),/17:49:06\.00 – 17:49:11\.25 UTC/)
 assert.match(note('main',false),/12:49:06\.00 – 12:49:11\.25 EST/)
 assert.match(note('earlyPair'),/fixed/)
 assert.match(note('baseGroup2'),/No shared release/)
 assert.match(note('change'),/individual delays/)
 assert.match(note('plateDrag'),/without refitting/)
 assert.match(note('glide165'),/fixed at the geometric high/)
})

test('position dialog preserves absent, repeated and interpolated data, with the correct time zone',()=>{
 const at=(t,utc=true)=>positionDetails({t,utc},data)
 const start=Object.fromEntries(at(START).values)
 assert.equal(start['GNSS height · WGS84'],'—')
 assert.equal(start['Pressure altitude'],'275 ft')
 assert.equal(start['Derived vertical speed'],'—')
 assert.doesNotMatch(Object.fromEntries(at(FREEZE-.01).values)['Pressure altitude'],/held/)
 assert.match(Object.fromEntries(at(FREEZE).values)['Pressure altitude'],/held/)
 assert.equal(Object.fromEntries(at(NIC-.001).quality.values)['Containment radius · RC'],'75 m')
 assert.equal(Object.fromEntries(at(NIC).quality.values)['Containment radius · RC'],'0 · unknown')
 assert.equal(at(END-.1).record,'Interpolated between 17:49:32.30 and 17:49:32.75')
 assert.equal(at(END).record,'Archived ADS-B fix')
 assert.equal(at(END,false).when,'12:49:32.75 EST')
 assert.equal(at(END,false).quality.when,'12:49:31.64 EST')
 assert.equal(at(END,false).quality.age,'1.11 s')
})

test('observation tabs start on the contextual report or latest available minute',()=>{
 const obs=file('observations')
 const selected=(kind,time=END)=>obs[kind][initialRecord(kind,obs[kind],time)]
 assert.equal(selected('reports').aircraft,'LJ60')
 assert.equal(selected('observations').t,64380)
 assert.equal(selected('advisories').label,'Convective SIGMET 45E')
 assert.equal(selected('minutes').t,64140)
 assert.equal(selected('minutes',63059).t,63000)
 assert.equal(selected('forecasts').t,63420)
 assert.equal(Object.fromEntries(weatherValues('minutes',selected('minutes',63059)))['Gust from'],'70° at 33 kt')
 for(const [kind] of categories){
  for(const record of obs[kind]){
   const values=weatherValues(kind,record)
   assert.ok(values.length)
   assert.doesNotMatch(values.join(' '),/undefined|Infinity|NaN/)
  }
 }
})

test('observation maps clip the flight marker to the available track and chart extent',()=>{
 const bounds=JSON.parse(readFileSync('public/maps/bounds.json'))
 const map=kind=>mapProjection(kind,{bounds,rows:data.rows})
 const pilots=map('reports')
 assert.ok(pilots.frame.width>0&&pilots.frame.height>0)
 assert.equal(pilots.flightAt(63900).t,63900)
 assert.equal(pilots.flightAt(END+.01),null)
 assert.equal(map('advisories').flightAt(START-.01),null)
 assert.equal(map('forecasts').flightAt(63420),null)
})

test('radar comparison uses one aircraft time and preserves independent beam offsets',()=>{
 const archive=file('beam-check')
 const at=t=>radarSummary(archive,data.rows,t)
 const crest=at(archive.events.crest.t)
 assert.equal(crest.altitude,37418)
 assert.deepEqual(crest.rays.map(r=>r.summary),['Beam covers flight height · 74 s later','Beam covers flight height · 199 s earlier'])
 assert.equal(at(END).altitude,418)
 for(const ray of at(END).rays)assert.match(ray.summary,/Below radar coverage/)
 for(const t of [archive.t0,64094.95,64109,64143,END]){
  const sample=at(t)
  assert.equal(sample.t,t)
  for(const row of sample.rays){
   assert.equal(row.ray.t,t)
   assert.match(row.volume.url,/^https:/)
   assert.doesNotMatch(row.values.join(' '),/undefined|Infinity|NaN/)
  }
 }
})
