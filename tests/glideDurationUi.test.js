import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D,Quaternion} from 'three'
import {glideCaps,glideWinds,compareDuration} from '../src/glideDuration.js'
import {readView,writeView,initialView} from '../src/view.js'
import {casesFor,liftPhase,liftBounds,positionAt,steps,withGlides} from '../src/drift.js'
import {rotateFragment,spinAxis} from '../src/partPose.js'
const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=json('glide-duration')
const data={drift:json('drift'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),file)}

test('each saved glide comparison matches a duration, launch and weather in the actual table',()=>{
 assert.deepEqual(glideCaps,file.durations)
 const s=initialView()
 const fit=change=>compareDuration({...s,...change},file)
 assert.deepEqual(fit()[0].miss,[10.85,398.16])
 assert.deepEqual(fit()[0].low,[.5,1.75])
 assert.deepEqual(fit({liftCap:120})[0].miss,[10.85,2855.31])
 assert.equal(fit({liftCap:150})[0].miss[1],1186.31)
 assert.deepEqual(fit().map(a=>a.first),[165,0])
 assert.deepEqual(fit({liftBeta:100}).map(a=>a.first),[360,30])
 assert.deepEqual(fit({liftWind:'radar'}).map(a=>a.first),[195,0])
 assert.deepEqual(fit({liftWind:'forecast'}).map(a=>a.first),[180,60])
 for(const [liftWind] of glideWinds)for(const liftWait of [0,15])for(const liftCap of glideCaps)for(const liftBeta of [100,300]){
  const view={...s,page:'analysis',section:'duration',liftWind,liftWait,liftCap,liftBeta}
  const saved=readView(writeView(view))
  assert.deepEqual(saved,view)
  for(const a of compareDuration(saved,file)){
   assert.equal(a.both,glideCaps.indexOf(liftCap)>=a.r.firstIndex)
   assert.equal(a.both,a.low.every(x=>x!==null))
  }
 }
 assert.deepEqual(readView('#liftWait=1&liftWind=ice&liftBeta=0&liftCap='),s)
})
test('the green segment starts and stops on seekable instants, with spin resuming continuously',()=>{
 const s={...initialView(),run:'glide165',page:'fragments'}
 const paths=casesFor(s,data),mid=paths[0],outer=paths[4]
 assert.deepEqual(liftBounds(mid),[64109.95,64248.783])
 assert.deepEqual(liftBounds(outer),[64109.95,64274.95])
 assert.deepEqual(liftBounds(paths[1]),[])
 for(const a of [outer,mid]){
  const [start,end]=liftBounds(a)
  assert.ok([start,end].every(t=>steps(s,data).includes(t)))
  assert.equal(liftPhase(a,a.release-.01),'')
  assert.equal(liftPhase(a,start-.01),'Before glide')
  assert.equal(liftPhase(a,start),'Gliding')
  assert.equal(liftPhase(a,end-.01),'Gliding')
  assert.equal(liftPhase(a,end),a===mid?'':'Lift ended')
  assert.equal(liftPhase(a,a.touch),'')
  assert.ok(Math.abs(positionAt(a,end)[3]-a.heightAtEnd)<1)
 }
 const pose=t=>{
  const obj=new Object3D()
  rotateFragment(obj,outer,new Quaternion(),null,spinAxis(outer.id),t)
  return obj.quaternion
 }
 assert.ok(pose(17).angleTo(pose(180))<1e-6)
 assert.ok(pose(179.999).angleTo(pose(180.001))<1e-4)
 assert.ok(pose(180).angleTo(pose(181))>1)
})
