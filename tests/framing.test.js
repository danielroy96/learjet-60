import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Quaternion,Vector3,PerspectiveCamera,Box3} from 'three'
import {rad,derive} from '../src/data.js'
import {casesFor,options,withGlides} from '../src/drift.js'
import {frameInsets,frameViewport,framingKey,framingPoints,groundRange} from '../src/framing.js'
import {readView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(read('a9ab17').trace),drift:read('drift'),'group-releases':read('group-releases'),'forecast-check':read('forecast-check'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}

test('focusing on a group uses four seconds of the track plus the parts that separate within that interval',()=>{
 const s=readView('#view=flight&partSpan=focus&release=6',d)
 const {aircraft,pieces,bounds,azimuth}=framingPoints(s,d)
 assert.ok(aircraft.length>4&&pieces.length>50&&Number.isFinite(azimuth))
 assert.deepEqual(bounds,[64164.25,64168.25])
 for(const p of casesFor(s,d)){
  const [,e,n,u]=p.path[0]
  const match=pieces.find(r=>r[0]===e/1000&&r[1]===u/1000&&r[2]===-n/1000)
  assert.equal(!!match,[6,7,8].includes(p.id))
 }
 assert.equal(framingKey(s),'focus:6:main')
 assert.equal(framingKey({...s,cam:'top'}),'focus:6:main')
 assert.equal(framingKey({...s,cam:'follow'}),'')
 assert.equal(framingKey({...s,cam:'map'}),'')
 assert.equal(framingKey({...s,partSpan:'fit'}),'overview')
 assert.equal(framingKey({...s,partSpan:''}),'')
 assert.equal(framingPoints({...s,page:'weather'},d).pieces.length,0)
})

test('all simulated releases fit inside the camera margins without moving the data or changing physical scale',()=>{
 for(const [run] of options)for(let i=1;i<=8;i++){
  const s=readView('#view=flight&partSpan=focus&run='+run+'&release='+i,d)
  const {aircraft,pieces,azimuth}=framingPoints(s,d)
  const original=[...aircraft,...pieces].map(r=>new Vector3(...r))
  for(const [w,h,top] of [[320,260,false],[600,190,false],[1050,538,false],[320,270,true]]){
   const c=new PerspectiveCamera(36,w/h,.0001,2000)
   const el=top?1.5707:.57,az=top?0:azimuth
   const ray=new Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
   c.position.copy(ray);c.lookAt(0,0,0)
   const inv=new Quaternion().copy(c.quaternion).invert()
   const pts=original.map(p=>top?new Vector3(p.x,0,p.z):p)
   const mid=new Box3().setFromPoints(pts).getCenter(new Vector3())
   const cameraPts=pts.map(p=>p.clone().sub(mid).applyQuaternion(inv))
   const centre=new Box3().setFromPoints(cameraPts).getCenter(new Vector3())
   for(const p of cameraPts)p.sub(centre)
   const insets=frameInsets(w,h,{offsetTop:10,offsetHeight:77},{offsetLeft:w-58},true)
   const f=frameViewport(cameraPts,w,h,insets,.98,c.fov)
   const aim=new Vector3(f.x,f.y,0).add(centre).applyQuaternion(c.quaternion).add(mid)
   c.position.copy(aim).addScaledVector(ray,f.distance);c.lookAt(aim);c.updateMatrixWorld()
   for(const p of pts){
    const v=p.clone().project(c)
    const x=w*(v.x+1)/2,y=h*(1-v.y)/2
    assert.ok(x>=insets.left-1e-7&&x<=w-insets.right+1e-7)
    assert.ok(y>=insets.top-1e-7&&y<=h-insets.bottom+1e-7)
    assert.ok(Math.abs(v.z)<1)
   }
  }
  assert.ok(aircraft.every(r=>r.every(Number.isFinite)))
  const first=aircraft[0],last=aircraft.at(-1)
  assert.ok(Math.hypot(...last.map((v,k)=>v-first[k]))>.3)
 }
})

test('keeps the ground in front of the haze at every zoom level',()=>{
 // The orbit camera turns about a point on the flight path, km above ground.
 for(const height of [0,.02,4.7,11])for(const el of [.35,.67,.84,1.5707])for(const distance of [.022,.5,5,40]){
  const ground=(distance*Math.sin(el)+height)/Math.sin(el)
  assert.ok(Math.abs(groundRange(distance,height,el)-ground)<1e-9)
 }
 assert.equal(groundRange(3,0,.7),3)
 assert.ok(Number.isFinite(groundRange(3,5,.06)))
})
