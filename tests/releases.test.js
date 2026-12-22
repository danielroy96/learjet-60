import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample} from '../src/data.js'
import {cardPosition,projectedWindows} from '../src/releaseOverlay.js'
import {spaceMarkers,releaseLocation} from '../src/releases.js'
import {casesFor,options,simRange,simStart,withGlides} from '../src/drift.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data={drift:read('drift'),'forecast-check':read('forecast-check'),'group-releases':read('group-releases'),elevator:read('elevator')}
test('separate release labels while retaining the time and order of simultaneous releases',()=>{
 assert.deepEqual(spaceMarkers([100,160,220],0,300,26),[100,160,220])
 assert.deepEqual(spaceMarkers([110,110],0,300,26),[97,123])
 for(const [run] of options)for(const longFall of [true,false]){
  const state={run,longFall}
  const xs=casesFor(state,data).map(p=>p.release).sort((a,b)=>a-b)
  for(const w of [314,480,690,980,1660]){
   const anchor=xs.map(x=>36+(w-69)*(x-simStart)/(simRange(state,data)-simStart))
   const left=anchor[3]<w/2?15:93,right=anchor[3]<w/2?w-93:w-15
   const labels=spaceMarkers(anchor,left,right,26)
   assert.ok(labels[0]>=left&&labels.at(-1)<=right+1e-8)
   assert.ok(labels.every((x,i)=>i===0||x-labels[i-1]>=25.99))
   assert.ok(anchor.every(x=>x>=36&&x<=w-33+1e-8))
  }
 }
})

test('the selected location and each timing band follow the recorded route for every model',()=>{
 const d={...data,elevator:withGlides(data.elevator,read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'))}
 const rows=derive(read('a9ab17').trace)
 for(const [run] of options)for(const a of casesFor({run},d)){
  const spot=releaseLocation(rows,a,simStart)
  assert.deepEqual(spot.at,sample(rows,a.release))
  assert.equal(spot.id,a.id)
  assert.equal(spot.segments.length,a.windows.filter(([lo,hi])=>hi>=simStart).length)
  for(const seg of spot.segments){
   const start=seg[0].t,end=seg.at(-1).t
   assert.ok(a.windows.some(([lo,hi])=>Math.max(lo,simStart)===start&&hi===end))
   assert.deepEqual(seg.slice(1,-1),rows.filter(p=>p.t>start&&p.t<end))
  }
 }
})
test('the projector preserves disjoint windows, single-time fits and camera clipping',()=>{
 const intervals=[[1,2,3,4,5],[8],[10,11]]
 const d=projectedWindows(intervals,t=>t===3?null:[t,1])
 assert.equal(d,'M1.0 1.0L2.0 1.0M4.0 1.0L5.0 1.0M8.0 1.0h0.1M10.0 1.0L11.0 1.0')
})

test('the release card keeps the point visible when a side or overhead position is available',()=>{
 for(const [w,h,x,y] of [[1020,630,815,389],[320,460,276,314],[320,456,158,306],[370,440,126,265],[660,400,212,347]]){
  const {left,top}=cardPosition(w,h,240,202,w*.76,[x,y],[x,y+12])
  assert.ok(left-120>=0&&left+120<=w&&top>=0&&top+202<h)
  assert.ok(Math.abs(x-left)>=140||top+202<=y-20||top>=y+20)
 }
})
