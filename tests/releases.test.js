import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample,rangeStart,END} from '../src/data.js'
import {cardPosition,projectedWindows} from '../src/releaseOverlay.js'
import {spaceMarkers,releaseLocation,releaseLayout} from '../src/releases.js'
import {casesFor,options,simRange,simStart,withGlides} from '../src/drift.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data={
 rows:derive(read('a9ab17').trace),
 drift:read('drift'),'forecast-check':read('forecast-check'),'group-releases':read('group-releases'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))
}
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
 const {rows}=data
 for(const [run] of options)for(const a of casesFor({run},data)){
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

const plot={w:800,h:125,left:55,right:46,top:14,base:100}

test('the overview locates the earliest release and the full interval on both long scales',()=>{
 for(const range of [0,1]){
  const state={page:'flight',range,run:'main'}
  const {items,overview}=releaseLayout(data,state,plot)
  assert.deepEqual(items,[])
  const start=rangeStart(state)
  const x=t=>55+(t-start)/(IMPACT-start)*(800-55-46)
  const times=casesFor(state,data).map(a=>a.release)
  assert.equal(overview.id,1)
  assert.ok(Math.abs(overview.window.x-x(Math.min(...times)))<1e-8)
  assert.ok(Math.abs(overview.window.width-Math.max(1,x(Math.max(...times))-x(Math.min(...times))))<1e-8)
 }
})

test('release leaders stay on the flight curve across models, time spans and height datums',()=>{
 const views=[
  {page:'flight',range:3,altLine:true},{page:'flight',range:2,altLine:false},
  {page:'weather',range:1},{page:'fragments',range:3},{page:'fragments',range:3,longFall:true}
 ]
 for(const [run] of options)for(const view of views){
  const state={run,...view}
  const {items}=releaseLayout(data,state,plot)
  const sim=view.page==='fragments',start=sim?simStart:rangeStart(state)
  const end=sim?simRange(state,data):view.page==='weather'?END:IMPACT
  assert.equal(items.length,8)
  for(const [i,mark] of items.entries()){
   if(i)assert.ok(mark.x-items[i-1].x>=28.99)
   const x=55+(mark.release-start)/(end-start)*(800-55-46)
   const ft=sample(data.rows,mark.release).geo+(sim?76:0)
   const y=28+100-(view.altLine===false?0:ft/40000*86)
   // SVG attributes are rounded to hundredths of a CSS pixel.
   assert.ok(Math.abs(Number(mark.ax)-x)<.005001)
   assert.ok(Math.abs(Number(mark.ay)-y)<.005001)
   assert.equal(mark.bands.length,mark.location.segments.length)
   assert.ok(mark.bands.every(b=>b.width>=1&&b.height===86&&b.y===42))
  }
 }
})

test('popup text distinguishes ties and model assumptions without obscuring the clock reference',()=>{
 const layout=(run,utc=true)=>releaseLayout(data,{run,page:'flight',range:3,utc},plot)
 const one=(run,utc)=>layout(run,utc).items.find(m=>m.id===1)
 assert.match(one('main').label,/17:49:08\.50 UTC/)
 assert.match(one('main',false).range,/12:49:06\.00–12:49:11\.25/)
 assert.equal(one('earlyPair').together,'group 5')
 assert.match(one('earlyPair').range,/fixed/)
 assert.equal(one('baseGroup2').together,'groups 2, 4, 5')
 assert.match(one('baseGroup2').range,/No common time/)
 assert.match(one('change').range,/drag changes/)
 const tie=layout('earlyPair').items.filter(item=>[1,5].includes(item.id))
 assert.equal(tie[0].ax,tie[1].ax)
 assert.notEqual(tie[0].x,tie[1].x)
})
