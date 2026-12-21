import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {local,END,sample,derive,sectionStart,rangeStart} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {rayAt,sliceCells} from '../src/radar.js'
const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data={rows:derive(json('a9ab17').trace),section:json('section')}
const a=json('beam-check')
test('two radar stations, sampled independently with their actual ray times',()=>{
 assert.equal(rayAt(a,'KAMX',63000),null)
 const ma=rayAt(a,'KAMX',64094.95)
 assert.equal(ma.dbz,28.5)
 assert.equal(ma.dtSeconds,74.157)
 assert.equal(ma.centerFt,39188)
 const ml=rayAt(a,'KMLB',64094.95)
 assert.equal(ml.dbz,21.5)
 assert.equal(ml.dtSeconds,-198.791)
 assert.ok(ml.angularOffsetDeg>a.beamDeg/2)
 const both=[]
 for(let i=0;i<574;i++){
  const t=Math.min(END,sectionStart+i)
  const rays=['KAMX','KMLB'].map(key=>rayAt(a,key,t))
  for(const r of rays){
   assert.equal(r.t,t)
   assert.ok(r.lowFt<r.centerFt&&r.centerFt<r.highFt)
   assert.ok(r.dbz==null||r.dbz>=r.minDbz&&r.dbz<=r.maxDbz)
   assert.ok(Math.abs(r.rayUtc-t-r.dtSeconds)<.001)
  }
  if(rays.every(r=>r.coverage==='inside'&&r.dbz!=null&&Math.abs(r.dtSeconds)<30))both.push(t)
 }
 assert.equal(both.length,45)
 assert.equal(both[0],63850);assert.equal(both.at(-1),63896)
 assert.equal(rayAt(a,'KMLB',END).coverage,'below')
})
test('3D radar colours preserve the raw vertical section and use site-relative elevations',()=>{
 const cells=sliceCells(data,END-90)
 assert.ok(cells.length>400)
 const h=cells.find(v=>v.t===64097&&v.z===28.5)
 assert.ok(h.y0<11.4&&h.y1>11.4)
 assert.ok(cells.every(v=>v.y0<v.y1&&v.z>=10&&v.y1<=12.22))
 const first=sample(data.rows,END-90)
 assert.deepEqual(cells[0].p,local(first.lat,first.lon))
})
test('the long radar view begins at 17:40 UTC and survives link sharing',()=>{
 const view=readView('#view=weather&cam=orbit&t=63631.05&range=1')
 assert.equal(rangeStart(view),63600)
 assert.equal(view.t,63631.05)
 assert.deepEqual(readView(writeView(view)),view)
})
