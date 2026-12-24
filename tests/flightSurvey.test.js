import test from 'node:test'
import assert from 'node:assert/strict'
import {inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {interpolator} from '../src/terrain.js'
import {readFileSync} from 'node:fs'
import {derive,local} from '../src/data.js'
import {casesFor,options,withGlides} from '../src/drift.js'
import {framingPoints} from '../src/framing.js'
import {readView} from '../src/view.js'
import {PerspectiveCamera} from 'three'
import {flightTileAt,groundInView,routeTiles,surveyEnabled,tilesInView} from '../src/flightSurvey.js'
const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(read('a9ab17').trace),drift:read('drift'),'group-releases':read('group-releases'),'forecast-check':read('forecast-check'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}

const checksum=bytes=>createHash('sha256').update(bytes).digest('hex')

test('all four-second segments have real terrain coverage at the release and along the aircraft and fragment paths',()=>{
 const used=new Set()
 for(const [run] of options)for(let i=1;i<=8;i++){
  const s=readView('#view=flight&partSpan=focus&cam=top&run='+run+'&release='+i,d)
  const {aircraft,pieces}=framingPoints(s,d)
  const [,east,north]=casesFor(s,d)[i-1].path[0]
  const tile=flightTileAt(east/1000,-north/1000)
  assert.ok(tile,run+' group '+i)
  assert.ok(surveyEnabled(s,1))
  assert.ok(surveyEnabled({...s,cam:'follow'},1))
  const [w,n,e,b]=tile.box
  const gap=(x,z)=>Math.min(x-w,e-x,z-n,b-z)
  assert.ok(gap(east/1000,-north/1000)>.55)
  for(const [x,,z] of [...aircraft,...pieces])assert.ok(gap(x,z)>.15)
  used.add(tile.key)
 }
 assert.equal(used.size,6)
 assert.equal(flightTileAt(-300,43),undefined)
 for(const [page,cam,range,span] of [['site','top',3,1],['flight','follow',3,10],['flight','top',2,1],
  ['fragments','map',3,1],['weather','orbit',3,4]])assert.equal(surveyEnabled({page,cam,range},span),false)
})

test('views from the aircraft use the two photographs under most of the ground in view',()=>{
 const camera=new PerspectiveCamera(50,1.6,.001,100)
 const look=(from,to)=>{camera.position.set(...from);camera.lookAt(...to);camera.updateMatrixWorld();return groundInView(camera)}
 for(const tile of routeTiles){
  const [w,n,e,s]=tile.box,x=(w+e)/2,z=(n+s)/2
  assert.equal(tilesInView(look([x,.8,z+.01],[x,0,z]))[0],tile)
 }
 const west=look([.9,1.5,-.4],[-1.5,0,.2]),keys=points=>tilesInView(points).map(t=>t.key)
 assert.deepEqual(keys(west).sort(),['flight-end','flight-west'])
 const holds=({box:[w,n,e,s]},[x,z])=>x>=w&&x<=e&&z>=n&&z<=s
 const mapped=west.filter(p=>routeTiles.some(t=>holds(t,p)))
 assert.ok(mapped.length>40&&mapped.filter(p=>tilesInView(west).some(t=>holds(t,p))).length>mapped.length*.8)
 // No ground within reach, and none that a photograph covers.
 assert.deepEqual(look([0,2,0],[5,3,0]).filter(([x,z])=>Math.hypot(x,z)>6),[])
 assert.deepEqual(tilesInView([]),[])
 assert.deepEqual(tilesInView(look([20,1,20.01],[20,0,20])),[])
})

test('a photograph in use gives way only to one that is clearly better',()=>{
 const [end,west]=['flight-end','flight-west'].map(k=>routeTiles.find(t=>t.key===k))
 const only=(tile,other,n)=>{
  const [w,no,e,s]=tile.box,out=[]
  for(let i=0;out.length<n;i++){
   const p=[w+(e-w)*((i*.37)%1),no+(s-no)*((i*.61)%1)]
   if(!routeTiles.some(t=>t!==tile&&p[0]>=t.box[0]&&p[0]<=t.box[2]&&p[1]>=t.box[1]&&p[1]<=t.box[3]))out.push(p)
  }
  return out
 }
 const points=[...only(end,west,20),...only(west,end,24)]
 assert.equal(tilesInView(points)[0],west)
 assert.equal(tilesInView(points,['flight-end'])[0],end)
 assert.equal(tilesInView([...points,...only(west,end,10)],['flight-end'])[0],west)
})

test('the unmodified county JPEGs and USGS meshes share the source coordinates and dimensions',()=>{
 const m=read('flight-survey')
 assert.equal(m.gridVertices,257)
 assert.equal(m.elevationPixels,513)
 assert.equal(m.frames.length,routeTiles.length)
 for(const [i,tile] of routeTiles.entries()){
  const a=m.frames[i]
  assert.equal(tile.key,'flight-'+a.name)
  const image=readFileSync('public/terrain/'+tile.key+'.jpg')
  const buffer=readFileSync('public/terrain/'+tile.key+'.bin')
  assert.equal(checksum(image),a.imageSha256)
  assert.equal(checksum(buffer),a.gridSha256)
  assert.equal(image.readUInt16BE(0),0xffd8)
  const start=image.indexOf(Buffer.from([0xff,0xc0]))
  assert.ok(start>0)
  assert.equal(image.readUInt16BE(start+5),a.width)
  assert.equal(image.readUInt16BE(start+7),a.width)
  // The service appends a compressed coverage mask after the JPEG.
  const end=image.lastIndexOf(Buffer.from([0xff,0xd9]))
  assert.ok(end>start)
  const bits=inflateSync(image.subarray(end+2))
  assert.equal(bits.length*8,a.width**2)
  assert.ok(bits.every(v=>v===255))
  assert.equal(buffer.byteLength,m.gridVertices**2*2)
  const [w,s,e,n]=a.bounds
  const box=[...local(n,w),...local(s,e)]
  box.forEach((x,i)=>assert.ok(Math.abs(x-tile.box[i])<1e-8))
  assert.ok(Math.abs((box[2]-box[0])*1000-a.width)<1e-4)
  const grid=interpolator(tile.key,buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength))
  assert.equal(grid(box[0]-.1,box[1]-.1),buffer.readInt16LE(0)*1e-5)
  assert.equal(grid(box[2]+.1,box[3]+.1),buffer.readInt16LE(buffer.length-2)*1e-5)
  const heights=new Int16Array(buffer.buffer,buffer.byteOffset,buffer.byteLength/2)
  assert.ok(Math.abs(Math.min(...heights)*.01+m.originM-a.minM)<.011)
  assert.ok(Math.abs(Math.max(...heights)*.01+m.originM-a.maxM)<.011)
  for(const src of [a.image,a.elevation]){
   const params=new URL(src).searchParams
   assert.deepEqual(params.get('bbox').split(',').map(Number),a.bounds)
   const size=src===a.image?a.width:m.elevationPixels
   assert.equal(params.get('size'),size+','+size)
   assert.equal(params.get('imageSR'),'4326')
  }
 }
})
