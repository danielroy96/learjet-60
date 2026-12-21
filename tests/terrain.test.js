import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {interpolator} from '../src/terrain.js'
import {sunVector} from '../src/sky.js'

const file=name=>readFileSync('public/terrain/'+name+'.bin')
test('survey tiles use the same ground height at the impact point',()=>{
 for(const name of ['site','road','local','district']){
  const bytes=file(name)
  const sample=interpolator(name,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  assert.ok(Math.abs(sample(0,0))< (name==='district'?.006:.001))
 }
 const plants=file('plants')
 assert.equal(plants.length/10,8100)
})
test('November midday lighting is high in the southern sky in Greenacres',()=>{
 const v=sunVector()
 assert.ok(Math.abs(v.length()-1)<1e-8)
 assert.ok(v.z>0&&v.x<0&&v.y>.70&&v.y<.80)
})
