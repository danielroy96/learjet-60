import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {interpolator} from '../src/terrain.js'
import {outerTiles,surroundTiles,focused,recoveryArea} from '../src/recoveryArea.js'
import {readView,writeView} from '../src/view.js'
import {detailTiles} from '../src/planTiles.js'
import {options} from '../src/drift.js'
import {parts} from '../src/data.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),
 'recovery-height':json('recovery-height'),elevator:json('elevator')}

test('outer meshes use the exact same area as their corresponding county photos',()=>{
 assert.equal(outerTiles.length,6)
 for(const tile of outerTiles){
  const p=parts[tile.id-1]
  assert.deepEqual(tile.box,detailTiles[tile.id-1].box)
  const name='group-'+tile.id
  const bytes=readFileSync('public/terrain/'+name+'.bin')
  assert.equal(bytes.length,tile.count*tile.count*2)
  const sample=interpolator(name,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength))
  const h=d['recovery-height'].locations[p.id]
  assert.ok(h.low<=h.height&&h.height<=h.high&&h.low>2&&h.high<8)
  assert.ok(Math.abs(sample(p.x,p.z)*1000+5.18-h.height)<.011)
  if(tile.id===6){
   const g=parts[6],h7=d['recovery-height'].locations[7]
   assert.equal(h7.frame,6)
   assert.ok(Math.abs(sample(g.x,g.z)*1000+5.18-h7.height)<.05)
  }
 }
})
test('all eight markers open and share with the selected simulation and camera',()=>{
 for(const p of parts){
  const s=readView('#view=site&area=1&part='+p.id+'&siteFit=1&cam=top')
  assert.ok(focused(s))
  assert.equal(s.part,p.id)
  assert.deepEqual(readView(writeView(s)),s)
  const a=recoveryArea(s,d)
  assert.equal(a.show,true)
  assert.equal(a.radius,.035)
  assert.equal(a.h.frame,p.id===7?6:p.id)
  assert.ok(Math.abs(Math.hypot(a.x-p.x,a.z-p.z)*1000-a.a.miss)<.15)
 }
 assert.equal(focused(readView('#view=site&area=1&close=1')),false)
 assert.equal(focused(readView('#view=flight&area=1')),false)
 assert.equal(readView('#view=site&area=1&cam=street').cam,'orbit')
})
test('model landings are never pulled onto the survey tile',()=>{
 const state={...readView('#view=site&area=1&part=5&siteFit=1'),run:'earlyPair'}
 assert.equal(recoveryArea(state,d).show,false)
 for(const [run] of options)for(const {id:part} of parts){
  const {frame,x,z,show}=recoveryArea({...state,run,part},d)
  if(frame&&show){
   const [w,n,e,s]=frame.box
   assert.ok(x>w&&x<e&&z>n&&z<s)
  }
 }
})

test('recovery structures fit the correct local frame and decoded mesh bounds',()=>{
 for(const tile of outerTiles){
  const read=name=>{
   const file=readFileSync('public/terrain/group-'+tile.id+'-'+name+'.bin')
   return new Int16Array(file.buffer,file.byteOffset,file.length/2)
  }
  const data=read('buildings')
  // Stepped roofs are stored as one section per level.
  assert.equal(data[0],[4,20,34,250,61,63][tile.id-1])
  let i=1
  for(let b=0;b<data[0];b++){
   assert.equal(data[i+4]===2,tile.id===1)
   const [n,v,t,base]=data.subarray(i,i+5)
   i+=5
   assert.ok(n>0&&v>=3&&t>0)
   assert.ok(data.slice(i,i+n).reduce((a,b)=>a+b,0)<=v)
   i+=n
   for(let j=0;j<v;j++){
    const [east,z,south]=data.subarray(i,i+3)
    assert.ok(Math.abs(east)<=2011&&Math.abs(south)<=2011)
    assert.ok(z>base&&z-base<7500)
    i+=3
   }
   for(let j=0;j<3*t;j++,i++)assert.ok(data[i]>=0&&data[i]<v)
  }
  assert.equal(i,data.length)
  const trees=read('plants')
  assert.equal(trees.length%5,0)
  assert.equal(trees.length/5,[176,553,555,499,374,302][tile.id-1])
  for(let j=0;j<trees.length;j+=5){
   const [east,,south,height,radius]=trees.subarray(j,j+5)
   assert.ok(Math.abs(east)<1901&&Math.abs(south)<1901)
   assert.ok(height>=28&&height<=280&&radius>=9&&radius<=56)
  }
  const {box:[w,n,e,s]}=surroundTiles[tile.id-1]
  assert.ok(Math.abs(e-w-1.6)<1e-8&&Math.abs(s-n-1.6)<1e-8)
  assert.ok(Math.abs((w+e)/2-parts[tile.id-1].x)<1e-8)
  assert.ok(Math.abs((n+s)/2-parts[tile.id-1].z)<1e-8)
  const image=readFileSync('public/maps/context-'+tile.id+'.jpg')
  assert.equal(image.readUint16BE(0),0xffd8)
  // The county service appends a compressed mask after the JPEG end marker.
  const frame=image.indexOf(Buffer.from([0xff,0xc0]))
  assert.ok(frame>0)
  assert.equal(image.readUint16BE(frame+5),1600)
  assert.equal(image.readUint16BE(frame+7),1600)
  assert.ok(image.lastIndexOf(Buffer.from([0xff,0xd9]))>image.length-1024)
 }
})
