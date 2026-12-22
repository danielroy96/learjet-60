import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Quaternion,Vector3,Euler} from 'three'
import {broadsideFrames,platePose} from '../src/partPose.js'
import {getDragCase} from '../src/changingDrag.js'
import {readView,writeView} from '../src/view.js'
import {casesFor,withGlides,steps} from '../src/drift.js'
const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const drag=json('changing-drag')
const w=drag.switch
const d={drift:json('drift'),elevator:withGlides(json('elevator'),json('glide-check'),drag)}

test('the illustrated broadside surface follows local relative flow until its fitted switch',()=>{
 const release=new Quaternion().setFromEuler(new Euler(-1.2,2,-.74,'YXZ'))
 const trial=casesFor({run:'change'},d)
 for(const a of w.trial){
  assert.ok(a.relative.length===a.path.length)
  assert.equal(a,trial[a.id-1])
  const frames=broadsideFrames(a,release)
  const q=new Quaternion()
  assert.equal(platePose(q,a,release,frames,0),0)
  assert.ok(q.angleTo(release)<1e-6)
  for(const [i,[t]] of a.path.entries()){
   const [e,n,u]=a.relative[i]
   const flow=new Vector3(e,u,-n)
   assert.ok(Math.abs(flow.length()-1)<1e-5)
   const spin=platePose(q,a,release,frames,t)
   assert.ok(Math.abs(q.length()-1)<1e-7)
   if(t<.18)continue
   if(t<=a.switchDelay){
    assert.equal(spin,0)
    const normal=new Vector3(0,1,0).applyQuaternion(q)
    assert.ok(Math.abs(normal.dot(flow.normalize()))>.99999)
   }else assert.ok(spin>0)
  }
  assert.ok(steps({run:'change'},d).includes(a.release+a.switchDelay))
 }
})

test('drag choices, time and parameters are recoverable from a shared link',()=>{
 for(const law of ['plate','thinPlate','fixed','free'])for(const mode of ['either','lowerDrag','higherDrag'])for(const cap of [100,300,10000]){
  const state=readView('#view=analysis&section=drag&dragLaw='+law+'&dragMode='+mode+'&dragCap='+cap)
  const c=getDragCase(w,state.dragLaw,state.dragMode,state.dragCap)
  assert.equal(c.cap,['plate','thinPlate'].includes(law)?300:cap)
  assert.equal(c.mode,law==='fixed'?'constant':mode)
  assert.equal(Math.min(...c.worst),c.best.worst)
  assert.deepEqual(readView(writeView(state)),state)
 }
 const s=readView('#view=fragments&run=change&release=5',d)
 assert.equal(s.t,w.trialSpec.time)
 assert.equal(s.run,'change')
 assert.equal(s.piece,5)
})
test('both HRRR weather fields exclude the same three early regions for drag alone',()=>{
 const f=json('forecast-bound')
 assert.ok(f.up>=json('forecast-check').upRanges[1][1])
 const base=[...drag.bound.milestones,{high:drag.bound.spans.at(-1).high,radius:drag.bound.spans[0].radius}]
 for(const [i,check] of f.tests.slice(1).entries()){
  assert.equal(check.low,64080)
  assert.equal(check.high,base[i].high)
  assert.equal(check.radius,base[i].radius)
  assert.equal(check.spans[0].low,check.low)
  assert.equal(check.spans.at(-1).high,check.high)
  assert.ok(check.spans.every((c,j)=>c.gap>c.radius+1&&c.up===f.up&&(!j||c.low===check.spans[j-1].high)))
 }
 assert.equal(f.atStart,null)
})
