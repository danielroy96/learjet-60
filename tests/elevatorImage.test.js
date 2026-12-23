import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {END,derive} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {contactDelay,replayPoint} from '../src/impact.js'
import {projectRoad} from '../src/videoProjection.js'
import {expose,setup} from '../scripts/elevator-image.mjs'

const study=JSON.parse(readFileSync('public/data/elevator-image.json'))
const rows=derive(JSON.parse(readFileSync('public/data/a9ab17.json')).trace)
const {PNG}=createRequire(import.meta.url)('playwright-core/lib/utilsBundle')
const sheet=PNG.sync.read(readFileSync('src/controls/site/elevator-image.png'))
const near=(a,b,tol=.0001)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('the silhouette atlas contains both views and the enlarged difference for all 40 cases',()=>{
 const {t0,parts,width,height,views,shutter}=study
 assert.deepEqual(parts,[1,5])
 assert.deepEqual(study.sensor,[1920,1080])
 assert.deepEqual(shutter,[0,500,120,60,30])
 assert.equal(t0,END+contactDelay/2)
 assert.equal(views.length,8)
 assert.equal(new Set(views.map(v=>[v.south,v.level,v.roll].join())).size,8)
 assert.equal(sheet.width,width*3*views.length)
 assert.equal(sheet.height,height*shutter.length)
 for(const [i,v] of views.entries()){
  const project=t=>projectRoad(replayPoint(rows,t),{south:v.south,levelRoad:v.level})
  assert.equal(v.left+width/2,Math.round(project(t0).x))
  assert.equal(v.top+height/2,Math.round(project(t0).y))
  assert.equal(v.frames.length,shutter.length)
  for(const [j,f] of v.frames.entries()){
   const half=j?0.5/shutter[j]:0
   const p=project(t0-half),q=project(t0+half)
   near(f.travel,Math.hypot(q.x-p.x,q.y-p.y))
   assert.ok(f.loss>0&&f.loss/f.area<.01)
   assert.equal(f.shiftedPeaks.length,3)
   assert.ok([f.peak,...f.shiftedPeaks].every(p=>p>0&&p<=1))
   let amber=0,peak=0
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const offset=4*((j*height+y)*sheet.width+i*3*width+x)
    const change=sheet.data[offset]-sheet.data[offset+4*width]
    assert.ok(change>=0)
    peak=Math.max(peak,change)
    if(sheet.data[offset+8*width]===255)amber++
   }
   near(peak/(226-11),f.peak,1/215+.0001)
   assert.ok(amber>0&&amber%4===0)
  }
 }
})

test('the projected mesh reproduces the static and exposed silhouettes independently of the display',()=>{
 for(const [index,j] of [[0,0],[1,1],[6,2],[7,3]]){
  const v=study.views[index]
  const model=setup(v.south,v.level,v.roll)
  near(model.pose.bank,v.bank)
  const {metrics,full,delta}=expose(model,study.shutter[j],j?study.grid:study.stillGrid,study.samples[j])
  assert.deepEqual(metrics,v.frames[j])
  for(let i=0;i<full.length;i++)assert.ok(0<=delta[i]&&delta[i]<=full[i]&&full[i]<=1)
 }
})

test('exposure and pose links preserve the instantaneous option and reject unsupported values',()=>{
 const url='#view=analysis&section=silhouette&imageShutter=0&imageRoll=1&imageLevel=1&imageSouth=1'
 const s=readView(url)
 assert.equal(s.section,'silhouette')
 assert.equal(s.imageShutter,0)
 assert.ok(s.imageRoll&&s.imageLevel&&s.imageSouth)
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#view=analysis&imageShutter=1000').imageShutter,60)
})
