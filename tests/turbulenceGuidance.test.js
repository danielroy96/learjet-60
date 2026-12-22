import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

import {readView,writeView} from '../src/view.js'
import {calls,guidanceSample} from '../src/guidance.js'
import {events as timeline} from '../src/data.js'

const load = name => JSON.parse(readFileSync('public/data/' + name + '.json'))
const data = load('turbulence-guidance')
const {events, runs} = data
const beams = load('beam-check')
const track = load('a9ab17').trace.filter(r => r[0] >= 63600 && r[0] <= 64094.95)

function pressure(ft) {
 const z = ft * 0.3048
 return z <= 11000
  ? 101325 * (1 - 0.0065 * z / 288.15) ** 5.25588
  : 22632.06 * Math.exp((11000 - z) / 6341.62)
}

test('event positions distinguish pressure altitude from geometric height', () => {
 assert.equal(data.date,'2026-11-01')
 assert.deepEqual([data.sampledFixes,data.firstUtc,data.lastUtc],[track.length,track[0][0],track.at(-1)[0]])
 assert.deepEqual(events.map(e => e.t),[63849,63969,64029,64080,64094.95])
 for (const e of events) {
  const j = track.findIndex(row => row[0] >= e.t)
  const a = track[j-1], b = track[j]
  const at = k => a[k] + (b[k] - a[k]) * (e.t - a[0]) / (b[0] - a[0])
  assert.ok(Math.abs(e.lat-at(1)) < 1e-6 && Math.abs(e.lon-at(2)) < 1e-6)
  assert.equal(e.mslFt,Math.round(at(10)+beams.geoidFt))
  assert.ok(Math.abs(e.pressureFt-at(3)) < 0.01)
  assert.ok(Math.abs(e.pressurePa-pressure(at(3))) < 0.01)
 }
 assert.deepEqual([events.at(-1).pressureFt,events.at(-1).mslFt],[35450,37418])
})

test('operational snapshots use their own valid times, pressure brackets and packing scales', () => {
 assert.equal(runs.length,8)
 for (const r of runs) {
  const hrrr = r.model === 'HRRR'
  assert.equal(r.gridM,hrrr ? 3000 : 13545)
  assert.equal(r.stepJkg,hrrr ? 0.25 : 0.125)
  assert.equal(r.floorJkg,0.00005)
  assert.equal(r.validUtc,r.cycleUtc+3600*r.leadHours)
  assert.ok(r.indexUrl.includes('.20261101/') && r.indexUrl.includes('t'+r.cycleUtc/3600+'z.'))
  assert.ok(r.indexUrl.endsWith('f0'+r.leadHours+'.grib2.idx'))
  assert.deepEqual(r.events.map(q => q.pressureFt),events.map(e => e.pressureFt))
  assert.deepEqual(r.crestLevels.map(q => q.pressureFt),[35000,36000,37000])
  for (const q of [...r.events,...r.crestLevels]) {
   const a=q.nearest
   assert.equal(a.levels[0]+1,a.levels[1])
   assert.ok(a.levels.every(l => data.levels.includes(l)))
   const p = pressure(q.pressureFt)
   assert.ok(a.pressurePa[0] >= p && p > a.pressurePa[1])
   assert.deepEqual(a.tkeJkg,[r.floorJkg,r.floorJkg])
   assert.ok(a.distanceKm < 0.75*r.gridM/1000)
   assert.ok(q.near15.count < q.near30.count)
   assert.ok(q.near15.aboveFloor <= q.near30.aboveFloor)
   for (const area of [q.near15,q.near30]) {
    const n = (area.maxJkg-r.floorJkg)/r.stepJkg
    assert.ok(n >= 0 && Math.abs(n-Math.round(n)) < 1e-8)
    assert.equal(n > 0, area.aboveFloor > 0)
    assert.ok(area.aboveFloor >= 0 && area.aboveFloor <= area.count)
   }
  }
  for (const q of [r.events.at(-1),...r.crestLevels]) {
   assert.deepEqual(q.near15,{count:hrrr ? 81 : 4,aboveFloor:0,maxJkg:r.floorJkg})
  }
 }
 const duplicates = runs.filter(r => r.sameFieldsAs)
 assert.deepEqual(duplicates.map(r => [r.id,r.sameFieldsAs]),[['RAP-18f00','RAP-17f01']])
 assert.deepEqual(duplicates[0].events,runs.find(r => r.id === 'RAP-17f01').events)
})

test('the trajectory comparison counts fixes separately from shared grid columns', () => {
 assert.equal(track.length,85)
 const [older,newer] = runs
 assert.equal(older.id,'HRRR-16f02')
 assert.equal(newer.id,'HRRR-17f01')
 assert.equal(older.validUtc,newer.validUtc)
 assert.equal(older.events.at(-1).near30.aboveFloor,5)
 assert.equal(newer.events.at(-1).near30.aboveFloor,0)
 assert.ok(runs.slice(1).every(r => !r.routeAboveFloor.length))
 assert.deepEqual(older.routeAboveFloor.map(p => p.t),[63902.14,63908.08,63912.78,63917.44])
 assert.equal(new Set(older.routeAboveFloor.map(p => p.column)).size,2)
 for (const p of older.routeAboveFloor) {
  const pa = pressure(track.find(r => r[0] === p.t)[3])
  assert.ok(p.pressurePa[0] >= pa && pa > p.pressurePa[1])
  assert.deepEqual(p.tkeJkg,[0.25005,0.25005])
 }
})

test('each radar sample matches the time and height of its selected reflectivity ray', () => {
 for (const s of ['KAMX','KMLB']) {
  for (const {volumeIndex,...source} of data.radarSources[s]) {
   assert.deepEqual(source,beams[s].volumes[volumeIndex])
  }
  for (const e of events) {
   const reference = e.id === 'crest'
    ? [beams.events.crest[s].before,beams.events.crest[s].after]
    : [Object.fromEntries(beams.columns.map((k,i) => [k,beams[s].rows[e.t-beams.t0][i]]))]
   assert.equal(e.radar[s].length,reference.length)
   for (const [i,d] of e.radar[s].entries()) {
    const b = reference[i]
    assert.equal(b.coverage,'inside')
    for (const k of ['rayUtc','tiltDeg','dbz','volumeIndex','lowFt','centerFt','highFt']) {
     assert.equal(d[k],b[k])
    }
    assert.ok(d.lowFt <= e.mslFt && d.highFt >= e.mslFt)
    assert.ok(Math.abs(d.rayUtc-e.t-d.dtSeconds) < 1e-6)
    assert.equal(d.gateSlantKm,2.125+d.gateIndex*0.25)
    assert.equal(d.widthTransectMs.length,9)
    assert.equal(d.widthTransectMs[4],d.widthMs)
   }
  }
 }
})

test('raw velocity and spectrum-width bytes preserve direction and reserve range-folded returns', () => {
 // Direct check of the compressed Archive II Message 31 moment blocks, independent of MetPy.
 const codes = {KAMX:[[113,131],[133,134],[140,135],[139,135],[154,135],[142,136]],
                KMLB:[[1,1],[1,1],[121,138],[1,1],[1,1],[1,1]]}
 for (const [s,pairs] of Object.entries(codes)) {
  const selected = events.flatMap(e => e.radar[s])
  assert.equal(selected.length,pairs.length)
  for (const [i,d] of selected.entries()) {
   for (const [j,key] of ['velocity','width'].entries()) {
    const b = pairs[i][j]
    assert.equal(d[key+'Status'], b === 1 ? 'folded' : 'valid')
    assert.equal(d[key+'Ms'], b === 1 ? null : (b-129)/2)
   }
  }
 }
 assert.deepEqual(events.at(-1).radar.KAMX.map(d => d.dtSeconds),[-240.217,74.157])
 assert.deepEqual(events.at(-1).radar.KMLB.map(d => d.dtSeconds),[-198.791,202.448])
})

test('event switch keeps all beams and both weather models on the displayed clock',()=>{
 assert.deepEqual(calls.map(([id])=>id),events.map(e=>e.id))
 for(const [id] of calls){
  const s=readView('#view=analysis&section=guidance&guidance='+id)
  assert.equal(s.guidance,id)
  assert.deepEqual(readView(writeView(s)),s)
  const report=guidanceSample(id,data)
  assert.ok(timeline.some(e=>e[0]===report.event.t))
  assert.equal(report.floor,true)
  assert.equal(report.runs.length,8)
  assert.ok(report.runs.every(r=>r.entry.pressureFt===report.event.pressureFt))
  assert.ok(report.rays.every(r=>Math.abs(r.dtSeconds)<300))
  if(id==='crest'){
   assert.equal(report.closest.radar,'KAMX')
   assert.equal(report.closest.dtSeconds,74.157)
   assert.deepEqual(report.valid.map(r=>r.widthMs),[3,3.5])
  }
  if(id==='turbulence'){
   assert.equal(report.closest.radar,'KMLB')
   assert.equal(report.closest.widthMs,null)
   assert.equal(report.valid[0].dtSeconds,-114.7)
   assert.equal(report.valid[0].widthMs,2.5)
  }
 }
 assert.equal(readView('#guidance=toString').guidance,'crest')
})
