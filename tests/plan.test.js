import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parts,colors,irColors,scanTimes} from '../src/data.js'
import {mapFit} from '../src/plan.js'
import {surfaceKey,surfacePixels} from '../src/baseMap.js'
import {detailTiles} from '../src/planTiles.js'
import {options,withGlides,casesFor} from '../src/drift.js'
import {writeView,readView} from '../src/view.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'))}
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
