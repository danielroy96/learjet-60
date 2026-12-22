import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {comparisonCases,comparisonTime,mapFrame} from '../src/comparePaths.js'
import {derive,local,sample,END,parts} from '../src/data.js'
import {withGlides,positionAt} from '../src/drift.js'
import {initialView,readView,writeView} from '../src/view.js'

const json=name=>JSON.parse(readFileSync('public/'+name+'.json'))
const pair=withGlides(json('data/elevator'),json('data/glide-check')).pair
const rows=derive(json('data/a9ab17').trace),bounds=json('maps/bounds').area
test('same clock across trials, no ghost parts before release and no extrapolation after landing',()=>{
 for(const id of [1,5]){
  const cases=comparisonCases(pair,id)
  const {start,end,t}=comparisonTime(cases,null)
  assert.equal(start,64094.95)
  assert.equal(t,end)
  assert.equal(comparisonTime(cases,0).t,start)
  assert.equal(comparisonTime(cases,69000).t,end)
  for(const {p} of cases){
   const fix=sample(rows,p.release),[east,south]=local(fix.lat,fix.lon)
   assert.equal(p.id,id)
   assert.equal(positionAt(p,p.release-.001),null)
   const [,e,n]=positionAt(p,p.release)
   assert.ok(Math.hypot(e-1000*east,n+1000*south)<.1)
   assert.deepEqual(positionAt(p,end),p.path.at(-1))
   assert.ok(positionAt(p,END)[3]>0)
   const [,x,y]=p.path.at(-1)
   const target=parts[id-1]
   assert.ok(Math.abs(p.miss-Math.hypot(x-1000*target.x,y+1000*target.z))<.15)
  }
 }
})
test('north up, equal scale in both axes, all paths fit and zoom centres on the correct recovery dot',()=>{
 for(const id of [1,5]){
  const {x,y,px,image}=mapFrame(id,false,bounds)
  assert.ok(image.x<0&&image.y<0&&image.x+image.w>700&&image.y+image.h>530)
  assert.ok(Math.abs(x(1)-x(0)-px)<1e-8)
  assert.ok(Math.abs(y(0)-y(1)-px)<1e-8)
  for(const {p} of comparisonCases(pair,id)){
   for(const [,e,n] of p.path){
    assert.ok(x(e)>0&&x(e)<700&&y(n)>0&&y(n)<530)
   }
  }
  const zoom=mapFrame(id,true,bounds)
  const {x:e,z}=parts[id-1]
  assert.equal(zoom.x(e*1000),350)
  assert.ok(Math.abs(zoom.y(-z*1000)-265)<.001)
  assert.equal(zoom.px,.7)
 }
})
test('share shortcuts retain the recovery point, magnification, time and zone',()=>{
 const s={...initialView(),page:'analysis',section:'elevator',pairGroup:5,pairTime:64149.5,pairZoom:true,utc:true}
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(readView('#pairGroup=7&pairTime=xyz').pairGroup,1)
 assert.equal(readView('#pairTime=xyz').pairTime,null)
})
