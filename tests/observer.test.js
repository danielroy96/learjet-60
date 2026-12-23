import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import {derive,END,rad,sample,clock} from '../src/data.js'
import {interpolator} from '../src/terrain.js'
import {readView,writeView} from '../src/view.js'
import {eyeHeight,observer,roadFrame,roadStart,roadFix,sightline,roadSpeeds} from '../src/observer.js'

const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
const end=rows.at(-1),start=sample(rows,roadStart)
const near=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)
const view=(south=false,trackJet=false)=>({south,trackJet})
test('both eye points remain on the west footpath 1.70 m above the rendered terrain',()=>{
 const buf=readFileSync('public/terrain/road.bin')
 const height=interpolator('road',buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.length))
 for(const s of [view(),view(true)]){
  const [x,y,z]=sightline(s,end).eye
  near(1000*(x+.036*z),-4)
  near((y-height(x,z))*1000,eyeHeight,.00001)
  near((y-height(x,z))*1000,1.70,.00001)
  assert.equal(observer(s).z,s.south?.16:-.15)
  assert.deepEqual(roadFrame(s,start,1).eye,[x,y,z])
 }
})
test('the archived endpoint is above and southeast of the origin, with distinct bearings from the two sites',()=>{
 const a=sightline(view(),end),b=sightline(view(true),end)
 assert.equal(end.geo,325)
 assert.equal(end.nic,0)
 near(a.x*1000,40.13235);near(a.z*1000,17.50608);near(a.y*1000,122.2248)
 near(a.range*1000,209.9604,.0001);near(b.range*1000,193.289,.001)
 near(a.bearing,166.9803,.0001);near(b.bearing,19.2970,.0001)
 near(a.elevation,35.0303,.0001);near(b.elevation,38.6395,.0001)
})
test('fixed wide views enclose the full eight-second path and the tracking lens rotates about the same eye',()=>{
 for(const south of [false,true]){
  for(const [w,h] of [[320,330],[390,388],[320,620],[580,446],[1080,667],[1680,990]]){
   const s=view(south),c=new PerspectiveCamera(36,w/h,.00012,60)
   const initial=roadFrame(s,start,c.aspect,1,0,0,h)
   const project=(l,{x,y,z})=>{
    c.fov=l.fov
    c.position.fromArray(l.eye)
    c.rotation.set(l.el,-l.az,0,'YXZ')
    c.updateProjectionMatrix();c.updateMatrixWorld()
    return new Vector3(x,y,z).project(c)
   }
   for(let i=0;i<=800;i+=5){
    const p=sample(rows,END-i/100),v=sightline(s,p)
    const fixed=roadFrame(s,p,c.aspect,1,0,0,h)
    assert.deepEqual(fixed,initial)
    const q=project(fixed,v)
    assert.ok(Math.abs(q.x)<.65&&q.y<1-112/h&&q.y>-.6&&q.z<1&&q.z>0)
    const l=roadFrame(view(south,true),p,c.aspect,1.7)
    assert.deepEqual(l.eye,initial.eye)
    near(2*Math.atan(Math.tan(7*rad)/1.7)/rad,l.fov)
    const a=project(l,v)
    near(a.x,0);near(a.y,0)
   }
  }
 }
})
test('stepping and untrusted times respect both observer limits',()=>{
 assert.equal(clock(roadStart,false,true),'12:49:24.75')
 const stops=[roadStart,...rows.filter(p=>p.t>roadStart).map(p=>p.t),IMPACT]
 for(const [i,t] of stops.entries()){
  assert.equal(roadFix(rows,t,1),stops[i+1]??IMPACT)
  assert.equal(roadFix(rows,t,-1),stops[i-1]??roadStart)
 }
 for(const [params,t] of [['',roadStart],['&t=NA',roadStart],['&t=64180',IMPACT],['&t=64172.75',END],['&t=-2',roadStart],['&t=64169',64169]]){
  const s=readView('#view=site&cam=ground&area=1&speed=120'+params)
  assert.deepEqual([s.t,s.speed,s.area,s.close,s.playing],[t,.25,false,true,false])
 }
})
test('road links preserve optical mode, location, bank model, times, rate and locator',()=>{
 for(const speed of roadSpeeds){
  const state=readView('#view=site&cam=ground&trackJet=1&south=1&locateJet=0&roll=1&utc=1&t=64172.30&speed='+speed)
  assert.deepEqual([state.speed,state.trackJet,state.south,state.locateJet],[speed,true,true,false])
  assert.deepEqual(readView(writeView(state)),state)
 }
})

