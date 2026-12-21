import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {radarCell} from '../src/sweeps.js'
import {readView,initialView,writeView} from '../src/view.js'
import {ORIGIN} from '../src/data.js'
const m=JSON.parse(readFileSync('public/data/local-sweeps.json')),binary=readFileSync('public/data/sweeps.bin')
const {grid:g,site,frames,crossChecks:c}=m
test('local low sweeps recover the archived site gate at all 13 distinct times',()=>{
 assert.equal(frames.length,13)
 assert.equal(binary.length,frames.length*g.width*g.height*3)
 for(const [i,frame] of frames.entries()){
  const r=radarCell(m,binary,i,site.col,site.row)
  assert.equal(r.lat,ORIGIN[0]);assert.equal(r.lon,ORIGIN[1])
  assert.equal(r.z,frame.siteDbz);assert.equal(r.v,frame.siteMps)
  assert.equal(r.t,frame.siteTime)
  assert.ok(frame.siteTime>=frame.t&&frame.siteTime<=frame.end)
  assert.equal(frame.siteBeamFt-frame.siteAglFt,site.groundFt)
  assert.ok(frame.rawUrl.startsWith('https://unidata-nexrad-level2.'))
  for(let row=0;row<g.height;row+=7)for(let col=0;col<g.width;col+=5){
   const cell=radarCell(m,binary,i,col,row)
   assert.ok(cell.t>=frame.t&&cell.t<=frame.end)
  }
 }
 assert.equal(radarCell(m,binary,13,0,0),null)
 assert.equal(radarCell(m,binary,2,g.width,0),null)
 assert.deepEqual(frames.slice(5,7).map(f=>[f.siteTime,f.siteDbz,f.siteMps]),[[64137,4,-9.5],[64180,6.5,-10]])
 assert.equal(c.longRange.siteTime,64164)
})
test('high sweep gaps remain explicit and site map links preserve product and time',()=>{
 assert.equal(c.nearby.length,2)
 assert.ok(c.nearby.every(p=>p.dt>=7&&p.separationM<150))
 assert.equal(c.atRayTime.gapFt,5370)
 assert.ok(c.within2s.every(p=>p.edgeGapFt>3500))
 const s={...initialView(),page:'analysis',section:'sweeps',sweep:5,product:'v'}
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#view=analysis&section=sweeps&sweep=-1&product=other').sweep,6)
})
