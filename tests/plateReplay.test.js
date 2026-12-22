import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D,Quaternion,Vector3} from 'three'
import {flowPose,rotateFragment,spinAxis} from '../src/partPose.js'
import {plateCases,plateModels,rules,loadCaps,pathsForGroup} from '../src/plateGlide.js'
import {positionAt,liftPhase,steps} from '../src/drift.js'
import {rad} from '../src/data.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const replay=read('plate-replay'),study=read('plate-glide')
const d={'plate-replay':replay,drift:read('drift'),elevator:{pair:replay}}
const near=(a,b,tolerance)=>assert.ok(Math.abs(a-b)<tolerance,a+' differs from '+b)

test('plate limits and map controls round trip and identify every grid test exactly once',()=>{
 const seen=new Set()
 assert.deepEqual(loadCaps,study.caps)
 assert.deepEqual(plateModels.map(p=>p[0]),study.models)
 assert.deepEqual(rules,Object.keys(study.rules))
 for(const plateLoad of loadCaps)for(const [plateModel] of plateModels)for(const plateRule of rules){
  const s={...readView('#view=analysis&section=plate'),plateLoad,plateModel,plateRule,plateGroup:1,plateElapsed:135}
  assert.deepEqual(readView(writeView(s,d),d),s)
  const pair=plateCases(s,study)
  assert.deepEqual(pair.map(r=>r.launch),['crest','later'])
  for(const item of pair){
   assert.ok(!seen.has(item));seen.add(item)
   assert.equal(item.cap,plateLoad)
   assert.equal(item.rule,plateRule)
   assert.equal(item.model,plateModel)
   assert.ok(item.first.every(x=>Number.isFinite(x)))
  }
 }
 assert.equal(seen.size,96)
 assert.deepEqual(readView('#plateModel=__proto__&plateRule=x&plateGroup=2&plateLoad=50&plateElapsed=nan'),readView(''))
 assert.equal(readView('#plateElapsed=900',d).plateElapsed,null)
 assert.equal(readView('#plateElapsed=-12',d).plateElapsed,0)
})

test('independent replay preserves the timing, atmosphere and misses of the original plate solver',()=>{
 const fitting=study.cases.find(c=>c.launch==='crest'&&c.rule==='higherBeta'&&c.cap===32&&c.model==='square')
 const added=study.sensitivity.find(c=>c.dragAdded===.005)
 const aligned=study.aligned.find(c=>c.model==='rectangle')
 for(const [j,id] of [1,5].entries()){
  const cases=pathsForGroup(replay,id)
  const [a,b,c]=cases.map(k=>k.p)
  assert.deepEqual(a.path.filter(p=>p[0]<=15),b.path.filter(p=>p[0]<=15))
  near(a.miss,fitting.pair[j].miss,.02)
  near(b.miss,added.miss[j],.02)
  near(c.miss,aligned.pair[j].miss,.02)
  near(a.sigma/b.glideBeta-a.sigma/a.glideBeta,.005,.000001)
  near(a.ratio/a.glideBeta,b.ratio/b.glideBeta,.000001)
  for(const {p,key} of cases){
   const times=steps({run:key},d)
   assert.equal(p.release,study.times.crest)
   assert.equal(p.delay,15)
   const start=p.release+p.delay,end=+(start+p.duration).toFixed(3)
   assert.ok(times.includes(start)&&times.includes(end))
   assert.equal(liftPhase(p,start),'Gliding')
   assert.equal(liftPhase(p,end),p.heightAtEnd===0?'':'Lift ended')
   near(positionAt(p,end)[3],p.heightAtEnd,.051)
   assert.equal(p.path.length,p.flow.length)
   assert.ok(p.flow.every(v=>v.length===3&&v.every(Number.isFinite)))
  }
 }
})

test('rendered plate pitch follows air-relative velocity with the prescribed angle and no pose jumps',()=>{
 const body=new Object3D(),release=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),1)
 for(const p of Object.values(replay).flat()){
  const spin=spinAxis(p.id)
  function pose(t){
   rotateFragment(body,p,release,null,spin,t)
   return body.quaternion.clone()
  }
  near(pose(0).angleTo(release),0,1e-6)
  for(const t of [0,.4,p.delay,p.delay+1.25,p.delay+p.duration]){
   near(pose(t).angleTo(pose(t+.00001)),0,.001)
  }
  for(const [i,[dt]] of p.path.entries()){
   const [e,n,u]=p.flow[i]
   const v=new Vector3(e,u,-n).normalize()
   const q=flowPose(p,dt,p.angle)
   const chord=new Vector3(0,0,-1).applyQuaternion(q)
   const face=new Vector3(0,1,0).applyQuaternion(q)
   near(v.angleTo(chord)/rad,p.angle,1e-6)
   near(face.dot(v),-Math.sin(p.angle*rad),1e-6)
   if(dt>p.delay+1.25&&dt<p.delay+p.duration)near(pose(dt).angleTo(q),0,1e-6)
   if(p.aligned&&dt>.5&&(dt<p.delay||dt>p.delay+p.duration+.25)){
    near(new Vector3(0,0,-1).applyQuaternion(pose(dt)).angleTo(v),0,1e-6)
   }
  }
 }
})
