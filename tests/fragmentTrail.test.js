import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,Vector3} from 'three'
import {Line2} from 'three/addons/lines/Line2.js'
import {LineGeometry} from 'three/addons/lines/LineGeometry.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'
import {derive,local,sample,sceneHeight} from '../src/data.js'
import {casesFor,options,withGlides} from '../src/drift.js'
import {falling} from '../src/falling.js'
import {trailCursor} from '../src/fragmentTrail.js'

const load=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const data={rows:derive(load('a9ab17').trace),air:load('air'),drift:load('drift'),
 'group-releases':load('group-releases'),'forecast-check':load('forecast-check'),
 elevator:withGlides(load('elevator'),load('glide-check'),load('changing-drag'),
                     load('glide-duration'),load('plate-replay'),load('turning-glide'))}
const point=([,e,n,h])=>new Vector3(e/1000,h/1000,-n/1000)
const vertex=(a,i)=>new Vector3().fromBufferAttribute(a,i)
const near=(p,q)=>assert.ok(p.distanceTo(q)<.000003,p.toArray()+' vs '+q.toArray())
const tip=g=>vertex(g.attributes.instanceEnd,g.instanceCount-1)
function thick(points,color,linewidth,opacity=1,dashed=false){
 const geometry=new LineGeometry().setPositions(points.flatMap(p=>p.toArray()))
 return new Line2(geometry,new LineMaterial({color,linewidth,opacity,dashed})).computeLineDistances()
}

test('nonzero split clocks clip both Line2 prefixes, preserve dash scale and restore every buffer',()=>{
 const path=load('elevator-split').cases.staged.children[0].path
 const pts=path.map(point),n=path.length-1
 const a=thick(pts,0,1).geometry,b=thick([...pts].reverse(),0,1,1,true).geometry
 const buffers=[a.attributes.instanceEnd.data,b.attributes.instanceEnd.data,b.attributes.instanceDistanceEnd.data]
 const before=buffers.map(v=>v.array.slice())
 const seek=trailCursor(path,a,b)
 function verify(t,position,solid,dashed){
  seek(t,position)
  assert.equal(a.instanceCount,solid)
  assert.equal(b.instanceCount,dashed)
  if(solid)near(tip(a),position)
  if(dashed){
   near(tip(b),position)
   const {instanceDistanceStart:d0,instanceDistanceEnd:d1,instanceStart:start}=b.attributes
   const i=dashed-1
   assert.ok(Math.abs(d1.getX(i)-d0.getX(i)-vertex(start,i).distanceTo(position))<.000004)
  }
  const versions=buffers.map(v=>v.version)
  seek(t,position)
  assert.deepEqual(buffers.map(v=>v.version),versions)
 }
 for(const i of [0,1,15,n-1,85,40,0,n-2]){
  for(const f of [.1,.96,.3]){
   const dt=path[i][0]+(path[i+1][0]-path[i][0])*f
   verify(dt,pts[i].clone().lerp(pts[i+1],f),i+1,n-i)
  }
 }
 assert.ok(buffers.every(v=>v.version>0))
 for(const i of [n,0,85,1]){
  verify(path[i][0]-1e-11,pts[i],i,n-i)
  buffers.forEach((v,j)=>assert.deepEqual(v.array,before[j]))
 }
})

// Use the same LineGeometry buffers as the scene, without a DOM or GPU.
function fixture(){
 const state={page:'fragments',cam:'follow',piece:5,run:'main',showAll:true,fallLines:true}
 const lines=[],bodies=[],origin=new Vector3(-1.8,.9,6.75)
 const jet={userData:{fragment(){
  const body=new Group()
  bodies.push(body)
  return body
 },origin:()=>origin,separate(){}}}
 const renderer=falling({scene:new Group(),state,data,jet,
  label:()=>({dataset:{},setAttribute(){},classList:{toggle(){},add(){}}}),
  place:()=>null,thick(...args){
   const line=thick(...args)
   lines.push(line)
   return line
  }})
 function seek(t){
  state.t=t
  const pos=renderer.prepare()
  const index=state.piece-1
  const [future,past]=lines.slice(lines.length-24+3*index)
  const body=bodies[index]
  return {pos,body,past,future,a:past.geometry,b:future.geometry}
 }
 return {state,seek,origin,draw:()=>renderer.draw(false,1,[],1000,700,[])}
}

test('the interpolated outboard mesh and both trails meet even across the 264 m gap',()=>{
 const {state,seek,origin,draw}=fixture()
 const row=casesFor(state,data)[4],release=row.release
 const fix=sample(data.rows,release),[x,z]=local(fix.lat,fix.lon)
 for(const roll of [false,true]){
  state.fragmentRoll=roll
  const start=seek(release)
  assert.equal(start.a.instanceCount,0)
  near(tip(start.b),start.pos)
  near(start.pos,new Vector3(x,sceneHeight(fix),z).addScaledVector(origin.clone().applyQuaternion(start.body.quaternion),.001))
  const i=row.path.findIndex(p=>p[0]===15)
  assert.ok(point(row.path[i]).distanceTo(point(row.path[i+1]))>.264)
  const {pos,body,a,b,past,future}=seek(release+17.95)
  draw()
  assert.ok(body.visible&&past.visible&&future.visible)
  near(body.position,pos)
  near(tip(a),pos)
  near(tip(b),pos)
  assert.ok(tip(a).distanceTo(point(row.path[i]))>.25)
  seek(row.touch)
  draw()
  assert.equal(b.instanceCount,0)
  assert.ok(!body.visible&&past.visible&&!future.visible)
  near(tip(a),point(row.path.at(-1)))
  seek(release-1)
  draw()
  assert.equal(a.instanceCount,0)
  assert.equal(b.instanceCount,row.path.length-1)
  assert.ok(!body.visible&&!past.visible&&future.visible)
  near(tip(b),start.pos)
  state.fallLines=false
  const rewind=seek(release+.35)
  draw()
  assert.ok(!future.visible&&past.visible)
  near(tip(a),rewind.pos)
  near(tip(b),rewind.pos)
  state.fallLines=true
 }
})

test('every replay joins solid and predicted paths during playback, jumps and reverse scrubbing',()=>{
 const {state,seek}=fixture()
 for(const [run] of options){
  state.run=run
  for(const row of casesFor(state,data)){
   state.piece=row.id
   const n=row.path.length-1
   for(const i of [0,n-1,Math.floor(n/2),1]){
    const t=row.release+.5*(row.path[i][0]+row.path[i+1][0])
    const {pos,body,a,b}=seek(t)
    assert.equal(a.instanceCount,i+1)
    assert.equal(b.instanceCount,n-i)
    near(tip(a),body.position)
    near(tip(b),pos)
   }
   const landed=seek(row.touch+2)
   assert.equal(landed.a.instanceCount,n)
   assert.equal(landed.b.instanceCount,0)
   near(tip(landed.a),point(row.path[n]))
  }
 }
})
