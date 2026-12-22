import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {interpolator} from '../src/terrain.js'
import {outerTiles,focused,recoveryArea} from '../src/recoveryArea.js'
import {readView,writeView} from '../src/view.js'
import {detailTiles} from '../src/planTiles.js'
import {options} from '../src/drift.js'
import {parts} from '../src/data.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),
 'recovery-height':json('recovery-height'),elevator:json('elevator')}

test('outer meshes use the exact same area as their corresponding county photos',()=>{
 assert.equal(outerTiles.length,6)
 for(const tile of outerTiles){
  const p=parts[tile.id-1]
  assert.deepEqual(tile.box,detailTiles[tile.id-1].box)
  const name='group-'+tile.id
  const bytes=readFileSync('public/terrain/'+name+'.bin')
  assert.equal(bytes.length,tile.count*tile.count*2)
  const sample=interpolator(name,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  const h=d['recovery-height'].locations[p.id]
  assert.ok(h.low<=h.height&&h.height<=h.high&&h.low>2&&h.high<8)
  assert.ok(Math.abs(sample(p.x,p.z)*1000+5.18-h.height)<.011)
  if(tile.id===6){
   const g=parts[6],h7=d['recovery-height'].locations[7]
   assert.equal(h7.frame,6)
   assert.ok(Math.abs(sample(g.x,g.z)*1000+5.18-h7.height)<.05)
  }
 }
})
test('all eight markers open and share with the selected simulation and camera',()=>{
 for(const p of parts){
  const s=readView('#view=site&area=1&part='+p.id+'&siteFit=1&cam=top')
  assert.ok(focused(s))
  assert.equal(s.part,p.id)
  assert.deepEqual(readView(writeView(s)),s)
  const a=recoveryArea(s,d)
  assert.equal(a.show,true)
  assert.equal(a.radius,.035)
  assert.equal(a.h.frame,p.id===7?6:p.id)
  assert.ok(Math.abs(Math.hypot(a.x-p.x,a.z-p.z)*1000-a.a.miss)<.15)
 }
 assert.equal(focused(readView('#view=site&area=1&close=1')),false)
 assert.equal(focused(readView('#view=flight&area=1')),false)
 assert.equal(readView('#view=site&area=1&cam=street').cam,'orbit')
})
test('model landings are never pulled onto the survey tile',()=>{
 const state={...readView('#view=site&area=1&part=5&siteFit=1'),run:'earlyPair'}
 assert.equal(recoveryArea(state,d).show,false)
 for(const [run] of options)for(const {id:part} of parts){
  const {frame,x,z,show}=recoveryArea({...state,run,part},d)
  if(frame&&show){
   const [w,n,e,s]=frame.box
   assert.ok(x>w&&x<e&&z>n&&z<s)
  }
 }
})
