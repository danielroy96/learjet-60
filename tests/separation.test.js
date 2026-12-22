import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Quaternion} from 'three'
import {derive,sample,local,sceneHeight} from '../src/data.js'
import {groundVector} from '../src/performance.js'
import {casesFor,options,withGlides} from '../src/drift.js'
import {displacement,measures,cutActive,surfaces} from '../src/separation.js'
import {readView,writeView} from '../src/view.js'
import {cutScene} from '../src/cutScene.js'
import {learjet} from '../src/aircraft.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:read('drift'),'group-releases':read('group-releases'),
 'forecast-check':read('forecast-check'),rows:derive(read('a9ab17').trace),air:read('air'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide')),
 separation:read('separation')}

test('the first 100 ms of every trajectory match the rounded world samples within 51 mm per axis',()=>{
 assert.equal(d.separation.stepMs,5)
 assert.ok(d.separation.refineMm<.05)
 assert.equal(d.separation.comparisons,options.length*surfaces.length)
 for(const [run] of options)for(const id of surfaces){
  const a=casesFor({run},d)[id-1]
  const p=sample(d.rows,a.release)
  const [x,z]=local(p.lat,p.lon)
  const origin=[x*1000,-z*1000,sceneHeight(p)*1000]
  const velocity=groundVector(d.rows,a.release)
  assert.deepEqual(displacement(d,run,id,-40),[0,0,0])
  for(let j=0;j<=20;j++){
   const [t,...position]=a.path[j]
   assert.equal(t,j*.005)
   const q=displacement(d,run,id,j*5)
   for(let k=0;k<3;k++){
    const reconstructed=origin[k]+velocity[k]*t+q[k]
    assert.ok(Math.abs(reconstructed-position[k])<.051,run+' '+id+' @ '+t)
   }
  }
 }
})
test('the moving frame and every displayed part return exactly to the joint at zero',()=>{
 const jet=learjet(()=>({getContext:()=>null}))
 const scene=cutScene(jet,new Group())
 for(const [run] of options)for(const id of surfaces){
  const s=readView('#view=aircraft&cut='+id+'&run='+run,d)
  const point=jet.userData.origin(id)
  const pose=scene.prepare(s,d)
  const mesh=scene.group.getObjectByName('Illustrative fragment '+id)
  assert.equal(mesh.visible,true)
  assert.ok(mesh.position.distanceTo(point)<1e-8)
  assert.ok(mesh.quaternion.angleTo(new Quaternion())<1e-6)
  assert.ok(pose.target.distanceTo(point)<1e-8)
  const simultaneous=casesFor(s,d).filter(a=>a.release===s.t&&surfaces.includes(a.id))
  assert.equal(scene.group.children.filter(b=>b.isGroup&&b.visible).length,simultaneous.length)
  s.cutMs=100
  const late=scene.prepare(s,d)
  assert.ok(Math.abs(late.length-measures(d,s))<1e-8)
  assert.ok(mesh.scale.toArray().every(v=>v===1))
  s.cutMs=-5;scene.prepare(s,d)
  assert.ok(mesh.position.distanceTo(point)<1e-8)
 }
 scene.prepare(readView('#view=aircraft'),d)
 assert.equal(scene.group.visible,false)
 for(const id of surfaces){
  const patch=jet.userData.fragment(id)
  assert.ok(patch.children.every(c=>jet.children.find(m=>m.geometry===c.geometry).visible))
 }
})
test('the same fitted time can give very different displacement with different drag parameters',()=>{
 const v=id=>measures(d,{run:'latePair',cut:id},100)
 assert.ok(v(1)>13&&v(1)<14)
 assert.ok(v(5)>.42&&v(5)<.45)
})
test('close-up links preserve the component, chosen scenario, highlight and model time',()=>{
 for(const id of surfaces){
  const s=readView('#view=aircraft&cut='+id+'&ms=76&run=baseGroup3&cutHighlight=0&cam=side',d)
  assert.ok(cutActive(s))
  assert.equal(s.cutMs,76)
  assert.equal(s.cutHighlight,false)
  assert.equal(s.t,casesFor(s,d)[id-1].release)
  assert.deepEqual(readView(writeView(s,d),d),s)
 }
 assert.equal(readView('#view=aircraft&cut=1&ms=500').cutMs,100)
 assert.equal(readView('#view=aircraft&cut=7&ms=-50').cutMs,-40)
 assert.equal(readView('#view=aircraft&cut=6').cut,0)
 assert.equal(readView('#view=flight&cut=2').cut,0)
})
