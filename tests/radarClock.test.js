import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {stationRays,nearestRay} from '../src/radarClock.js'
import {readView,writeView} from '../src/view.js'

const record=JSON.parse(readFileSync('public/data/radar-times.json'))
const rays=stationRays(record)

test('ray selection distinguishes the nearest time, vertical overlap and angle to the beam',()=>{
 assert.equal(rays.length,27)
 for(const [i,r] of rays.entries()){
  assert.ok(i===0||r.t>rays[i-1].t)
  assert.equal(nearestRay(rays,42+(r.t-63820)*.98,278-10.8*r.centerKm),i)
 }
 const between=rays.filter(r=>r.between)
 assert.deepEqual([between.length,between.filter(r=>r.side==='above').length,between.filter(r=>r.side==='below').length],[7,2,5])
 assert.ok(between.every(r=>!r.inside.length))
 const closest=rays.toSorted((a,b)=>Math.abs(a.dt)-Math.abs(b.dt))[0]
 assert.equal(closest,rays[15])
 assert.equal(closest.side,'below')
 assert.equal(closest.centerKm,6.117)
 assert.equal(rays[9].station.id,'KMLB')
 assert.equal(rays[9].side,'overlap')
 assert.deepEqual(rays[9].inside,[])
 assert.ok(Math.abs(record.stamps[0]-rays[9].end-17.390)<.0001)
 assert.equal(rays[18].dbz,26)
 assert.deepEqual(rays[18].inside,[11,12])
 assert.ok(Math.abs(rays[18].t-record.stamps[1]-52.107)<.0001)
})

test('all four radar sites have shareable links to each selected ray on the same clock',()=>{
 for(const [i,r] of rays.entries()){
  const s=readView('#view=analysis&section=rays&rayIndex='+i)
  const link=readView(writeView(s))
  assert.equal(link.section,'rays')
  assert.equal(rays[link.rayIndex].t,r.t)
 }
 for(const v of ['','-1','2.5','27','NaN'])assert.equal(readView('#view=analysis&section=rays&rayIndex='+v).rayIndex,15)
})
