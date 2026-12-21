import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive} from '../src/data.js'
import {siteGeometry,trueHeading} from '../src/siteGeometry.js'
const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
test('final path is steep across endpoint windows and heading remains separate from track',()=>{
 for(const [t,deg] of [[2,67.7],[2.5,67.5],[3,67.5],[5,67.9]]){
  const p=siteGeometry(rows,t)
  assert.equal(p.angle.toFixed(1),String(deg))
  assert.equal(p.track,289.9)
  assert.equal(Math.round(p.fixDistance),44)
  assert.equal(Math.round(p.delta),74)
 }
 assert.equal(trueHeading.toFixed(3),'3.466')
})
