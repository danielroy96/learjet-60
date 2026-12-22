import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {splitCases,splitModel,extentFor,recoveryState} from '../src/recoveryReplay.js'
import {mapFrame} from '../src/comparePaths.js'

const file=JSON.parse(readFileSync('public/data/elevator-split.json'))
const scenarios=splitCases.map(([k])=>splitModel(file,k))
const bounds=JSON.parse(readFileSync('public/maps/bounds.json')).area
test('a shared north-up view contains every release, path sample and target with identical horizontal and vertical scales',()=>{
 const frame=mapFrame(1,false,bounds,extentFor(scenarios))
 for(const m of scenarios){
  for(const [,e,n] of [...m.parent,...m.children.flatMap(c=>c.path),...m.targets.map(t=>[0,...t])]){
   assert.ok(frame.x(e)>20&&frame.x(e)<680)
   assert.ok(frame.y(n)>20&&frame.y(n)<510)
  }
 }
 assert.ok(Math.abs(frame.x(100)-frame.x(0)+frame.y(100)-frame.y(0))<1e-9)
})
test('both children begin at the last position of the parent, including on rewind',()=>{
 for(const m of scenarios.filter(c=>c.parent.length)){
  const a=recoveryState(m,m.split-.0001),b=recoveryState(m,m.split)
  assert.equal(b.parent,null)
  assert.ok(a.parts.every(p=>!p.pos))
  for(const p of b.parts)for(let i=1;i<4;i++)assert.ok(Math.abs(a.parent[i]-p.pos[i])<.01)
  assert.deepEqual(recoveryState(m,m.split-.0001),a)
 }
})
test('case changes preserve a common clock even after a landing or before the later release',()=>{
 const last=Math.max(...scenarios.map(m=>m.end))
 for(const m of scenarios){
  assert.equal(m.stop,last)
  const landed=recoveryState(m,last)
  assert.equal(landed.t,last)
  assert.ok(landed.parts.every((p,i)=>p.down&&p.pos===m.children[i].path.at(-1)))
  const release=recoveryState(m,m.release)
  assert.ok(release.parent||release.parts.every(p=>p.pos))
  if(m.release>m.start)assert.equal(recoveryState(m,m.start).phase,'On aircraft')
 }
})
