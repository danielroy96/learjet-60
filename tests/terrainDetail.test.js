import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {leafSpray,crownGeometry} from '../src/terrainFoliage.js'
import {facadePlan} from '../src/terrainFacade.js'
import {contactField} from '../src/terrainShade.js'
import {coversScreen} from '../src/terrain.js'

test('a split facade keeps window spacing and a single entrance across its start point',()=>{
 const pos=[[4,0],[8,0],[12,0],[12,4],[0,4],[0,0]].flatMap(([x,z])=>[x*.001,.004,z*.001])
 const faces=facadePlan(pos,0,6,false,.6,true)
 assert.equal(faces.length,6)
 assert.equal(faces.at(-1).right,faces[0].left)
 assert.equal(faces[0].right,faces[1].left)
 assert.equal(faces.filter(f=>f.left<=f.door&&f.door<f.right).length,1)
 assert.ok(facadePlan(pos,0,6,false,.6,false).every(f=>f.door<0))
})

test('repeatable foliage uses separate opaque leaves, gaps and reduced distant geometry',()=>{
 const leaves=leafSpray()
 const data=leaves.image.data
 assert.deepEqual(data,leafSpray().image.data)
 const opaque=data.filter((value,k)=>k%2&&value===255).length
 assert.ok(opaque>22000&&opaque<39000)
 for(const palm of [false,true]){
  const near=crownGeometry(true,palm)
  const far=crownGeometry(false,palm)
  assert.ok(near.attributes.position.count>far.attributes.position.count)
  for(const g of [near,far]){
   const {position,uv,normal}=g.attributes
   assert.equal(position.count,uv.count)
   assert.equal(position.count,normal.count)
   assert.ok(normal.array.every(Number.isFinite))
   assert.ok(position.array.every(Number.isFinite))
   assert.ok(position.count<=3*(g===near?320:40))
   g.dispose()
  }
 }
 leaves.dispose()
})

test('ambient contact field follows ground coordinates with no wrap or surface displacement',()=>{
 const f=contactField([0,0,.032,.032],32)
 f.wall(0,.0085,.0105,.0085)
 f.plant(.0205,.0285,.002,false)
 const t=f.texture()
 const at=(i,j)=>t.image.data[j*32+i]
 assert.ok(at(3,8)>=115&&at(3,8)<=123)
 assert.ok(at(3,9)>0&&at(3,9)<at(3,8))
 assert.equal(at(31,8),0)
 assert.equal(at(20,28),87)
 assert.equal(at(28,20),0)
 assert.equal(at(8,3),0)
})

test('coarser textures remain available at oblique angles, tile edges and clipping planes',()=>{
 const c=new PerspectiveCamera(36,1.5,.0001,50)
 function covered(x,y,z,aimZ=0){
  c.position.set(x,y,z)
  c.lookAt(x,0,aimZ)
  c.updateMatrixWorld()
  return coversScreen(c,[-.54,-.35,.16,.35],-.0021,.0026)
 }
 assert.ok(covered(-.18,.12,.03))
 assert.ok(!covered(.15,.08,.01))
 assert.ok(!covered(-.18,.12,.13,-.52))
 assert.ok(!covered(-.18,.002,.002))
 c.far=.08
 c.updateProjectionMatrix()
 assert.ok(!covered(-.18,.12,.03))
})
