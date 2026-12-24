import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {leafSpray,crownGeometry} from '../src/terrainFoliage.js'
import {onRoof} from '../scripts/canopy-review.mjs'
import {facadePlan} from '../src/terrainFacade.js'
import {contactField} from '../src/terrainShade.js'
import {coversScreen,readStructures,roofHeights} from '../src/terrain.js'
import {readTones,rooftopUnits} from '../src/terrainRoofs.js'
import {bodyKind,vehicles} from '../src/terrainVehicles.js'
import {bayLines,bedCurbs,plan} from '../src/streetSurface.js'

const numbers=path=>{const b=readFileSync(path);return new Int16Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))}

test('a split facade keeps window spacing and a single entrance across its start point',()=>{
 const pos=[[4,0],[8,0],[12,0],[12,4],[0,4],[0,0]].flatMap(([x,z])=>[x*.001,.004,z*.001])
 const faces=facadePlan(pos,0,6,false,.6,true)
 assert.equal(faces.length,6)
 assert.equal(faces.at(-1).right,faces[0].left)
 assert.equal(faces[0].right,faces[1].left)
 assert.equal(faces.filter(f=>f.left<=f.door&&f.door<f.right).length,1)
 assert.ok(facadePlan(pos,0,6,false,.6,false).every(f=>f.door<0))
})

test('a shopfront faces Military Trail and stays on the longest walls elsewhere',()=>{
 // Counter-clockwise in east and north, as the building files store them.
 const box=(x,z)=>[[0,0],[12,0],[12,-40],[0,-40]].flatMap(([a,b])=>[(x+a)*.001,.004,(z+b)*.001])
 const fronts=x=>facadePlan(box(x,20),0,4,3,.3,true).filter(f=>f.front)
 for(const [x,normal] of [[-60,1],[50,-1]]){
  assert.equal(fronts(x).length,1)
  assert.equal(-fronts(x)[0].dz,normal)
 }
 assert.ok(fronts(900)[0].width>39)
 assert.ok(facadePlan(box(-60,20),0,4,3,.3,false).every(f=>!f.front))
})

test('pitched roofs overhang their walls and flat ones stop behind a parapet',()=>{
 const plan=[[0,0],[12,0],[12,-9],[0,-9]]
 const file=(points,triangles)=>Int16Array.from([1,1,points.length,triangles.length/3,-10,0,4,...points.flatMap(([x,z,h])=>[x*10,h*100,z*10]),...triangles]).buffer
 const shade={wall(){}}
 const flat=file(plan.map(([x,z])=>[x,z,3.2]),[0,1,2,0,2,3])
 const hip=file([...plan.map(([x,z])=>[x,z,3]),[4.5,-4.5,4.5],[7.5,-4.5,4.5]],[0,1,5,0,5,4,1,2,5,2,3,4,2,4,5,3,0,4])
 const size=bytes=>{const [walls,roof]=readStructures(bytes,{},shade);for(const m of [walls,roof])m.geometry.computeBoundingBox();return [walls.geometry,roof.geometry]}
 const [level,cover]=size(flat)
 assert.ok(level.boundingBox.max.y>cover.boundingBox.max.y+.0002)
 assert.ok(Math.abs(level.boundingBox.max.x-cover.boundingBox.max.x)<1e-9)
 const [walls,roof]=size(hip),p=walls.attributes.position,f=walls.attributes.facade
 const wall=[...Array(p.count).keys()].filter(i=>f.getW(i)<5).map(i=>p.getX(i)),board=[...Array(p.count).keys()].filter(i=>f.getW(i)>=5)
 assert.ok(Math.max(...wall)<roof.boundingBox.max.x-.0002&&Math.min(...wall)>roof.boundingBox.min.x+.0002)
 assert.equal(board.length,16)
 assert.ok(board.every(i=>p.getY(i)<=.003+1e-9&&p.getY(i)>.0027))
})

test('vehicle bodies keep their surveyed size, near and far',()=>{
 assert.deepEqual([[4.6,1.5],[4.9,1.8],[5.6,1.85],[5.4,2.2],[6.1,2.8]].map(a=>bodyKind(...a)),['saloon','tall','pickup','van','box'])
 for(const [length,width,height] of [[4.62,1.86,1.52],[4.95,1.93,1.76],[5.85,2,1.85],[5.4,2,2.2],[6.1,2.35,2.8]]){
  const group=vehicles(()=>.002,{},'',[[3,-4,0,0x336699,length,width,height]])
  // One detailed body, one simpler body and the contact shadows.
  assert.equal(group.children.length,3)
  for(const mesh of group.children.slice(0,2)){
   const {hub,reach,normal,size}=mesh.geometry.attributes,m=new T.Matrix4(),box=new T.Box3()
   group.children[0].getMatrixAt(0,m)
   const scale=group.children[0].geometry.attributes.size.array
   assert.equal(size.count,1)
   for(let i=0;i<hub.count;i++)box.expandByPoint(new T.Vector3(hub.getX(i)*scale[0]+reach.getX(i),hub.getY(i)*scale[1]+reach.getY(i),hub.getZ(i)*scale[2]+reach.getZ(i)).applyMatrix4(m))
   const {min,max}=box
   assert.ok(Math.abs((max.z-min.z)*1000-length)<.02)
   assert.ok((max.x-min.x)*1000>=width-.01&&(max.x-min.x)*1000<width+.5)
   assert.ok(Math.abs((max.y-.002)*1000-height)<.05&&Math.abs(min.y-.002)<.00005)
   assert.ok(normal.array.every(Number.isFinite))
  }
 }
})

test('cars divide between the detailed and simpler bodies by distance, and drop out of view',()=>{
 const cars=[[0,-10,0,'336699',4.62,1.86,1.5],[0,-300,0,'336699',4.62,1.86,1.5],[0,50,0,'336699',4.62,1.86,1.5]]
 const group=vehicles(()=>0,{},'',cars),camera=new T.PerspectiveCamera(41,1.6,.0001,5)
 camera.position.set(0,.002,0);camera.updateMatrixWorld()
 group.userData.sort(camera)
 assert.deepEqual(group.children.slice(0,2).map(m=>m.count),[1,1])
 const at=new T.Matrix4();group.children[1].getMatrixAt(0,at)
 assert.ok(Math.abs(at.elements[14]+.3)<1e-6)
})

test('traced parking stands clear of the traffic lanes, and beds are closed curbs',()=>{
 for(const [x,z,,,length,width] of [...plan.parked,...plan.trailers]){
  const s=x+.036*z
  assert.ok(s<-3.2||s>24.7,`car at ${x},${z} is on the road`)
  assert.ok(length>2&&length<13&&width>1.4&&width<3.2)
 }
 for(const row of plan.rows)assert.ok(row[2]>=1&&Math.hypot(...row[3])>2&&Math.hypot(...row[3])<20)
 assert.ok(bayLines().length>250)
 const {position,tone,index}=bedCurbs(()=>.01)
 assert.equal(position.length,3*tone.length)
 assert.ok(position.every(Number.isFinite)&&index.every(i=>i<tone.length))
 const top=Math.max(...position.filter((_,i)=>i%3===1))
 assert.ok(Math.abs(top-.01015)<1e-6)
 // Every edge of the curbs and turf has two faces, except along the buried foot.
 const edges=new Map()
 for(let i=0;i<index.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){
  const k=[index[i+a],index[i+b]].sort((p,q)=>p-q).join();edges.set(k,(edges.get(k)??0)+1)
 }
 for(const [k,n] of edges)if(n===1)assert.ok(k.split(',').every(i=>tone[i]===.5))
})

test('repeatable foliage uses separate opaque leaves, gaps and reduced distant geometry',()=>{
 const leaves=leafSpray()
 const data=leaves.image.data
 assert.deepEqual(data,leafSpray().image.data)
 const share=data.filter((value,k)=>k%2&&value===255).length/(data.length/2)
 assert.ok(share>.34&&share<.6)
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

test('the canopy review removes clusters on bare roofs and keeps palms beside pavement',()=>{
 const grey={green:0,red:135,g:138,blue:142}
 const at=(x,height=9)=>({x,y:0,height})
 // Two featureless roof points, roof equipment beside them, a lower palm nearby
 // on grey pavement, the same palm far away, and a green crown.
 const clusters=[at(0),at(12),at(20),at(25,5),at(200),at(6)]
 const seen=[{...grey,spread:8},{...grey,spread:11},{...grey,spread:45},{...grey,spread:40},{...grey,spread:40},{...grey,green:.5,spread:9}]
 assert.deepEqual(onRoof(clusters,seen),[true,true,true,false,false,false])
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
 const c=new T.PerspectiveCamera(36,1.5,.0001,50)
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
test('the school stands in the survey data and its floodlights are not palms',()=>{
 const data=numbers('public/terrain/buildings.bin'),school=[]
 let i=1
 for(let b=0;b<data[0];b++){
  const [n,v,t,base,kind]=data.subarray(i,i+5)
  i+=5+n
  const heights=[],east=[],south=[]
  for(let j=0;j<v;j++,i+=3){east.push(data[i]);heights.push(data[i+1]-base);south.push(data[i+2])}
  i+=3*t
  assert.ok(Math.min(...heights)>150&&Math.max(...heights)<3300)
  if(kind===4)school.push(Math.max(...heights))
  if(kind===4)assert.ok(Math.min(...east)>=-6560&&Math.max(...east)<=-2490&&Math.min(...south)>=-460&&Math.max(...south)<=3310)
 }
 assert.equal(i,data.length)
 assert.ok(school.length>20)
 const plants=numbers('public/terrain/plants.bin')
 const masts=JSON.parse(readFileSync('src/floodlights.json'))
 assert.equal(masts.length,22)
 for(const [east,south,height] of masts){
  assert.ok(height>12&&height<25)
  for(let j=0;j<plants.length;j+=5)assert.ok(Math.hypot(plants[j]*.1-east,plants[j+2]*.1-south)>=1.1)
 }
})

test('cars in the outer lots stand outside the site photograph and clear of each other',()=>{
 assert.ok(plan.outer.length>900&&plan.outer.length<1400)
 for(const [x,z,,tone] of plan.outer){
  assert.ok(x>-1200&&x<600&&z>-900&&z<900)
  assert.ok(!(x>-535&&x<155&&z>-345&&z<345),`car at ${x},${z} repeats one of the site lots`)
  assert.match(tone,/^[0-9a-f]{6}$/)
 }
 const near=plan.outer.filter(([x,z],i)=>plan.outer.some(([u,v],j)=>j>i&&Math.hypot(x-u,z-v)<1.8))
 assert.equal(near.length,0)
})

test('every modelled roof has colours, and the rooftop units stand on their roofs',()=>{
 const file=name=>{const b=readFileSync(new URL('../public/terrain/'+name,import.meta.url));return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}
 const buildings=file('buildings.bin'),tones=file('roof-tones.bin'),count=new Int16Array(buildings)[0]
 assert.equal(readTones(tones,count).length,8*count)
 assert.throws(()=>readTones(tones,count+1),/Incomplete roof colours/)
 const shade={wall(){},plant(){}}
 const [,roof]=readStructures(buildings,{},shade,tones),{position,first,second,along}=roof.geometry.attributes
 for(const [a,size] of [[first,3],[second,3],[along,2]]){assert.equal(a.count,position.count);assert.equal(a.itemSize,size)}
 assert.ok(first.array.every(v=>v>=0&&v<=1))
 // Without the file, a negative colour leaves the photograph in place.
 assert.ok(readStructures(buildings,{},shade)[1].geometry.attributes.first.array.every(v=>v===-1))
 const at=roofHeights(roof.geometry)
 for(const [x,z] of plan.units)assert.ok(at(x*.001,z*.001)>.003,`unit at ${x},${z} misses its roof`)
 assert.equal(rooftopUnits(at,{},'').count,plan.units.length)
})
