import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample,local,ORIGIN,END} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {NO_RETURN,NO_COVERAGE,decodeMRMS,closestEcho,flightHeight} from '../src/mrms.js'
import {contour} from '../src/echoMesh.js'

const cube={width:2,height:2,north:ORIGIN[0]+.005,west:ORIGIN[1]-.005,step:.01,levels:[6.5,8]}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
test('surfaces use cell centres and physical spacing in all three directions',()=>{
 const X=[150,350,150,350,150,350,150,350]
 const Z=[150,150,350,350,150,150,350,350]
 const Y=[150,150,150,150,350,350,350,350]
 for(const [axis,grid,value] of [[0,X,99.584*.0025],[1,Y,6.5+1.5/4-.0051816],[2,Z,110.798*.0025]]){
  const {vertices,indices}=contour(cube,grid,20)
  assert.equal(vertices.length,12)
  assert.equal(indices.length,6)
  for(let j=0;j<4;j++)close(vertices[j*3+axis],value)
  assert.equal(new Set(indices).size,4)
  for(let k=0;k<8;k++)for(const gap of [NO_COVERAGE,NO_RETURN]){
   const bad=grid.slice()
   bad[k]=gap
   assert.deepEqual(contour(cube,bad,20).indices,[])
  }
 }
 assert.deepEqual(contour(cube,Array(8).fill(200),20).indices,[])
 assert.deepEqual(contour(cube,null,20).indices,[])
})
test('adjacent cubes share vertices without creating zero-length edges at the threshold',()=>{
 const grid=[150,200,350,150,200,350,150,200,350,150,200,350]
 const {indices,vertices}=contour({...cube,width:3},grid,20)
 assert.equal(indices.length,6)
 assert.equal(vertices.length,12)
 for(let j=0;j<4;j++)close(vertices[3*j],.99584)
 const adjacent=contour({...cube,width:3},[150,150,150,350,350,350,150,150,150,350,350,350],20)
 assert.equal(adjacent.indices.length,12)
 assert.equal(adjacent.vertices.length,18)
})
const data=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const m=data('mrms'),rows=derive(data('a9ab17').trace)
const read=i=>decodeMRMS(m,new Response(readFileSync('public/mrms/'+m.frames[i].file)))
const grid=await read(5)
const p=sample(rows,64094.95)
test('nearest ≥30 dBZ cell at the high point is below the aircraft in both bracketing volumes',async()=>{
 const previous=closestEcho(m,await read(4),p,30),near=closestEcho(m,grid,p,30)
 assert.equal(near.dbz,33)
 assert.equal(near.msl,10)
 assert.equal(near.horizontal.toFixed(3),'0.409')
 assert.equal(near.distance.toFixed(2),'1.46')
 assert.equal(near.vertical.toFixed(2),'-1.41')
 assert.equal(previous.dbz,33)
 assert.equal(previous.msl,8.5)
 assert.equal(previous.distance.toFixed(2),'2.93')
 assert.equal(closestEcho(m,grid,p,90),null)
 assert.equal(closestEcho(m,grid,rows[0],30),null)
})
test('nearest-point search matches exhaustive 3D search without using the echo-top products',()=>{
 const checks=[[64094.95,18],[64149.5,30],[64160,40],[END,50]]
 const n=m.width*m.height
 const coords=Array.from({length:n},(_,i)=>local(m.north-(Math.floor(i/m.width)+.5)*m.step,m.west+(i%m.width+.5)*m.step))
 for(const [t,threshold] of checks){
  const p=sample(rows,t),[a,b]=local(p.lat,p.lon),alt=flightHeight(p)
  let best=Infinity
  for(let k=0;k<m.levels.length;k++)for(let i=0;i<n;i++)if(grid[k*n+i]>=threshold*10){
   const [x,z]=coords[i]
   best=Math.min(best,(a-x)**2+(b-z)**2+(alt-m.levels[k])**2)
  }
  close(closestEcho(m,grid,p,threshold).distance,Math.sqrt(best))
 }
})
test('threshold links retain camera, layer and frame and ignore arbitrary levels',()=>{
 for(const n of [18,30,40,50]){
  const s=readView('#view=weather&layer=mrms&cam=orbit&echo='+n+'&mosaicFrame=4&weatherParts=1')
  assert.equal(s.echo,n)
  assert.deepEqual(readView(writeView(s)),s)
 }
 assert.equal(readView('#view=weather&echo=25').echo,0)
})
