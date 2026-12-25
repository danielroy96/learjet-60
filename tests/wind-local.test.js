import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url)))
const wind=read('wind-local.json'),falls=read('section-fall.json'),shared=read('shared-release.json')
const median=v=>v.toSorted((a,b)=>a-b)[v.length>>1]

test('radar over the fall area supports the corrected wind over HRRR',()=>{
 assert.ok(wind.TDJT.rms_used<2.5&&wind.TDJT.rms_hrrr>5)
 assert.ok(Math.abs(wind.KAMX.rms_used-wind.KAMX.rms_hrrr)<.3)
 for(const r of wind.TDJT.layers.filter(r=>r.height>=4500&&r.height<=6500))
  assert.ok(Math.abs(r.seen-r.used)<1&&Math.abs(r.seen-r.hrrr)>7)
})
test('airliners farther east do not share the correction',()=>{
 assert.equal(wind.aircraft.flights,12)
 assert.equal(wind.aircraft.east_km[1],30)
 assert.ok(wind.aircraft.rms_hrrr<wind.aircraft.rms_used/2)
})
test('the separate wind is cautious, but the side force is small for the middle section',()=>{
 const parts=['TDJT','KAMX'].flatMap(k=>wind[k].layers.map(r=>r.parts).filter(v=>v!=null))
 assert.ok(median(parts)<shared.assumptions.own)
 // Drift as a share of the 6.3 km fall, against the median of two random components.
 const allowed=shared.assumptions.side*Math.sqrt(2*Math.log(2))
 for(const k of ['outboard','outboard_loaded'])assert.ok(falls.main[k].drift[1]/6300<allowed/2,k)
 assert.ok(falls.main.middle.drift[1]/6300<allowed)
 assert.ok(falls.main.middle.drift[2]/6300>2*allowed)
 assert.ok(shared.cases['side force 0.3'].first[1]>shared.cases.main.first[1])
})
test('wind errors change over less height than assumed',()=>{
 for(const r of wind.depth)assert.ok(r.alike<r.assumed)
 assert.ok(Math.abs(shared.cases['wind depth 1 km'].first[1]-shared.cases.main.first[1])<1)
})
test('the measured wind keeps the release in the dive',()=>{
 const old=wind.release['as published'].first
 assert.ok(Math.abs(old[1]-shared.cases.main.first[1])<=.25)
 for(const [k,c] of Object.entries(wind.release)){
  assert.ok(c.agree<1.05,k)
  assert.ok(c.first[0]>64119,k)
  if(!k.includes('separate'))assert.ok(Math.abs(c.first[1]-old[1])<3,k)
 }
})
test('the study page quotes the stored result',()=>{
 const page=readFileSync(new URL('../src/controls/analysis/ReleaseEstimate.vue',import.meta.url),'utf8')
 assert.deepEqual(JSON.parse(page.match(/measured=(\[[^\]]+\])/)[1]),wind.release['measured wind'].first)
})
