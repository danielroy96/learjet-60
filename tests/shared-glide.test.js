import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const file=JSON.parse(readFileSync('public/data/shared-glide.json'))
const {cases,elevators}=file
const MAYDAY=64109,OVERSPEED=64119
const at=(label,t)=>{const s=elevators.cases[label].score;return s[elevators.times.indexOf(t)]-Math.max(...s)}

test('gliding barely moves a single sequence',()=>{
 for(const [k,c] of Object.entries(cases)){
  assert.ok(c.first[0]<=c.first[1]&&c.first[1]<=c.last[1]&&c.agree<1.05,k)
  if(k.includes('separate'))continue
  assert.ok(Math.abs(c.first[1]-cases['no glide'].first[1])<4&&c.first[0]>OVERSPEED,k)
 }
})
test('with separate times a glide lets the range begin before Mayday',()=>{
 assert.ok(cases['ahead, separate times'].first[0]<MAYDAY)
 assert.ok(cases['separate times'].first[0]<OVERSPEED)
})
test('every elevator case prefers a late release, long heavy glides least',()=>{
 for(const k of Object.keys(elevators.cases)){
  assert.ok(at(k,64095)<-5,k)
  assert.ok(elevators.times[elevators.cases[k].score.indexOf(Math.max(...elevators.cases[k].score))]>=64148,k)
  assert.ok(Math.min(...elevators.cases[k].winds)>=100,k)
 }
 const crest=Object.keys(elevators.cases).map(k=>at(k,64095))
 assert.equal(Math.max(...crest),at('ahead, up to 1800 s, heavy',64095))
})
test('early glides reach both sites but rarely',()=>{
 const r=elevators.reach['64095'],late=elevators.reach['64148']
 assert.ok(r['any 1'][1]<100&&r['any 5'][1]<100)
 assert.ok(r['any 5'][0]<.001&&late['any 5'][0]>50*r['any 5'][0]&&r['any 5'][2]>165)
 assert.equal(r['plain 5'][0],0)
})
test('published glide examples and known sequences are recovered',()=>{
 assert.deepEqual(file.checks.published_examples_m,[466,493,139,117])
 assert.ok(file.checks.step.p99<2&&file.checks.wind_response.p90<200)
 assert.ok(file.recovered.pieces_inside/file.recovered.pieces>.85)
})
