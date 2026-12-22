import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parts,colors,irColors,scanTimes} from '../src/data.js'
import {mapNumbers,mapAnchors,comparingParts,recoveryVector} from '../src/partMap.js'
import {mapFit} from '../src/plan.js'
import {surfaceKey,surfacePixels} from '../src/baseMap.js'
import {detailTiles} from '../src/planTiles.js'
import {options,withGlides,casesFor} from '../src/drift.js'
import {writeView,readView} from '../src/view.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'),json('turning-glide'))}
test('all eight map dots have checked aerial coverage, including the two adjacent skin markers',()=>{
 assert.equal(detailTiles.length,7)
 for(const p of parts){
  const tile=detailTiles.find(t=>t.url.endsWith('county-'+(p.id===7?6:p.id)+'.jpg'))
  const [w,n,e,s]=tile.box
  assert.ok(p.x-w>.18&&e-p.x>.18&&p.z-n>.18&&s-p.z>.18)
  assert.ok(Math.abs((e-w)-.5)<1e-8&&Math.abs((s-n)-.5)<1e-8)
  assert.ok(readFileSync('public/'+tile.url).readUInt16BE()===0xffd8)
 }
})
test('every part, trajectory and landing in each scenario fits the selected plan on a phone',()=>{
 for(const [run] of options){
  for(const a of casesFor({run},d)){
   const p=parts[a.id-1]
   for(const mapEnd of [false,true]){
    const points=[...(mapEnd?[a.path.at(-1)]:a.path).map(([,x,y])=>[x/1000,-y/1000]),[p.x,p.z]]
    const {cx,cy,scale}=mapFit(points,320,430,67,86,89,mapEnd?.12:.26)
    for(const [x,z] of points){
     const u=160+(x-cx)*scale,v=215+(z-cy)*scale
     assert.ok(u>=66&&u<=254&&v>=174&&v<=345)
    }
    const state=readView('#view=fragments&run='+run+'&cam=map&mapEnd='+Number(mapEnd)+'&release='+a.id,d)
    assert.equal(state.t,a.release)
    assert.equal(state.mapEnd,mapEnd)
    assert.equal(state.cam,'map')
    assert.deepEqual(readView(writeView(state,d),d),state)
   }
  }
 }
})
test('the map and 3D scenes share weather rasters, sampling windows and missing values',()=>{
 for(const [i,t] of scanTimes.entries()){
  const s={page:'weather',t,layer:'radar'}
  assert.equal(surfaceKey(s),['extra','early','prior','radar'][i])
  assert.equal(surfaceKey({...s,page:'site'}),null)
  assert.equal(surfaceKey({...s,page:'fragments'}),null)
  assert.equal(surfaceKey({...s,layer:'none'}),null)
 }
 assert.equal(surfaceKey({page:'flight',layer:'radar',t:scanTimes[0]-.001}),null)
 for(const [t,k] of [[63676,null],[63677,'ir0'],[63977,'ir1']])assert.equal(surfaceKey({page:'flight',layer:'infrared',t}),k)
 for(const [ir,values,color] of [[false,[20,-100],colors[0]],[true,[-80,127],irColors[0]]]){
  const rgba=surfacePixels(new Int8Array(values),ir)
  assert.equal(Buffer.from(rgba.slice(0,3)).toString('hex'),color.slice(1))
  assert.ok(rgba[3]>0&&rgba[7]===0)
 }
})

test('the all-groups map keeps eight distinct release buttons even with one shared time',()=>{
 const width=320,height=300
 const panels=[{top:0,left:0,bottom:72,right:250},{top:5,bottom:225,left:268,right:315},
  {top:260,bottom:295,left:10,right:168},{top:250,bottom:300,left:217,right:320}]
 for(const [run] of options){
  const state=readView('#view=fragments&cam=map&mapAll=1&partSpan=fit&run='+run+'&release=1',d)
  assert.ok(comparingParts(state))
  assert.equal(state.mapEnd,false)
  assert.deepEqual(readView(writeView(state,d),d),state)
  const trials=casesFor(state,d)
  const paths=trials.map(p=>({p,coords:p.path.map(([,x,y])=>[x/1000,-y/1000]),target:[parts[p.id-1].x,parts[p.id-1].z]}))
  const {cx,cy,scale}=mapFit(paths.flatMap(p=>[...p.coords,p.target]),width,height,66,55,33,.26)
  const xy=([x,z])=>[140+(x-cx)*scale,150+(z-cy)*scale]
  const points=mapAnchors(paths,xy)
  if(run==='baseGroup1')assert.equal(new Set(points.filter(t=>t.release).map(t=>String(t.point))).size,1)
  const slots=mapNumbers(points,width,height,panels,[xy([0,0])])
  assert.equal(slots.length,16)
  for(const [i,p] of slots.entries()){
   const {coords,target}=paths[p.id-1]
   assert.deepEqual(p.point,xy(p.release?coords[0]:target))
   for(const q of slots.slice(i+1))assert.ok(Math.hypot(q.a-p.a,q.b-p.b)>24)
   for(const {point:[x,y]} of points)assert.ok(Math.hypot(p.a-x,p.b-y)>17)
   for(const panel of panels)assert.ok(p.a+11<panel.left||p.a-11>panel.right||p.b+11<panel.top||p.b-11>panel.bottom)
  }
 }
 assert.ok(!comparingParts(readView('#view=site&mapAll=1',d)))
 assert.ok(!comparingParts(readView('#view=fragments&cam=top&mapAll=1',d)))
})
test('map ground bearings run from release to the registered dot independently of the simulated landing',()=>{
 for(const a of casesFor({run:'main'},d)){
  const v=recoveryVector(a)
  const i=a.id-1
  assert.equal(Math.round(v.distance),[4921,6981,4523,3850,959,2232,2179,1043][i])
  assert.equal(Math.round(v.bearing),[302,301,300,301,198,283,282,283][i])
  assert.deepEqual(recoveryVector({...a,path:[a.path[0],[0,0,0,0]]}),v)
 }
})
