import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {ORIGIN,derive,sample,sceneHeight,local} from '../src/data.js'
import {readView,writeView,initialView} from '../src/view.js'

const c=JSON.parse(readFileSync('public/data/cloud.json'))
const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
const bytes=readFileSync('public/data/cloud.bin')
test('both weather volumes match the documented grid and native flight-height estimates',()=>{
 assert.deepEqual(ORIGIN,c.origin)
 assert.equal(createHash('sha256').update(bytes).digest('hex'),c.sha256)
 const [nx,ny,nz]=c.shape
 assert.equal(bytes.length,2*nx*ny*nz*4)
 assert.deepEqual(c.frames.map(f=>f.offset),[0,bytes.length/2])
 const raw=sample(rows,c.crest.t)
 const [x,z]=local(raw.lat,raw.lon)
 const p=[x,sceneHeight(raw)+.0003048*17,z].map((v,i)=>(v-c.minKm[i])/c.stepKm[i])
 const [ix,iy,iz]=p.map(Math.floor)
 assert.ok(ix>=0&&ix<nx-1&&iy>=0&&iy<ny-1&&iz>=0&&iz<nz-1)
 const f=(c.crest.t-c.frames[0].t)/(c.frames[1].t-c.frames[0].t)
 const values=[0,0,0,0]
 for(const [i,a] of c.frames.entries())for(let k=0;k<8;k++){
  const bits=[k&1,(k>>1)&1,(k>>2)&1]
  const w=p.reduce((acc,v,i)=>acc*(1-Math.abs(v-Math.floor(v)-bits[i])),i?f:1-f)
  const offset=a.offset+4*(ix+bits[0]+nx*(iy+bits[1]+ny*(iz+bits[2])))
  values.forEach((_,j)=>{values[j]+=w*c.encoding.factor*(2**(c.encoding.power*bytes[offset+j]/255)-1)})
 }
 assert.ok(Math.abs(values[1]+values[3]-c.crest.frozen)<.01)
 assert.ok(values[0]+values[2]<1e-6)
 assert.ok(Math.abs(c.crest.frozen-(1-f)*c.crest.analysis17.frozen-f*c.crest.analysis18.frozen)<.00001)
 for(const p of c.track){
  assert.ok(Math.abs(p.heightM-sceneHeight(sample(rows,p.t))*1000-.3048*17)<1)
  assert.ok(Math.abs(p.frozen-p.cloudIce-p.snow-p.graupel)<.000002)
  assert.ok(Math.abs(p.liquid-p.cloudWater-p.rain)<.000002)
 }
})
test('cloud-top products retain their own scan intervals, counts and parallax cases',()=>{
 const a=c.satellite.at(-1)
 assert.ok(a.start<c.crest.t&&a.end>c.crest.t)
 for(const obs of c.satellite){
  for(const q of [obs,...obs.parallax]){
   assert.ok(q.goodPixels<=q.totalPixels&&q.icePixels===q.goodPixels&&q.goodPixels>=120)
   assert.ok(q.topCount>0&&q.topMinM<=q.topMedianM&&q.topMedianM<=q.topMaxM)
   assert.ok(q.topMinM>c.crest.heightM)
  }
 }
 assert.equal(a.goodPixels,147)
 assert.equal(a.parallax.find(p=>p.assumedM===14000).goodPixels,140)
})
test('weather is drawn from the start, can be switched off and is kept in a replay link',()=>{
 assert.equal(initialView().clouds,true)
 const s=readView('#view=flight&cam=follow&clouds=1&t=64094.95')
 assert.ok(s.clouds&&s.daylight)
 assert.deepEqual(readView(writeView(s)),s)
 const off={...s,clouds:false}
 assert.deepEqual(readView(writeView(off)),off)
 assert.equal(readView('#view=analysis&section=clouds').section,'clouds')
})
