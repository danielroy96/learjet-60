import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {casesFor,options,simStart,withGlides} from '../src/drift.js'
import {readView,writeView,initialView} from '../src/view.js'
import {END} from '../src/data.js'
import {markerPosition} from '../src/falling.js'
import {laneRows,laneValues,orderedReleases,partBounds,partSpans,partWindow,openParts,scrubTime,stepTime} from '../src/partTimes.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={drift:read('drift'),'group-releases':read('group-releases'),'forecast-check':read('forecast-check'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}

test('one lane per group in time order, including the quarter-second cluster and simultaneous model releases',()=>{
 const s={...initialView(),partSpan:'fit'}
 assert.deepEqual(orderedReleases(s,d).map(a=>a.id),[1,5,2,4,3,8,6,7])
 assert.deepEqual(partBounds(s,d),[64146,64169])
 s.partSpan='focus'
 s.piece=6
 const bounds=partBounds(s,d)
 assert.deepEqual(bounds,[64164.25,64168.25])
 assert.deepEqual(orderedReleases(s,d).slice(-3).map(a=>laneValues(a,...bounds).at),[43.75,50,56.25])
 for(const [run] of options){
  s.run=run
  for(const span of partSpans){
   s.partSpan=span
   const [lo,hi]=partBounds(s,d)
   assert.ok(lo>=simStart&&hi<=(span==='90'?IMPACT:END)&&hi-lo>=2)
   for(const a of orderedReleases(s,d)){
    const {edge,at,bands}=laneValues(a,lo,hi)
    if(span!=='focus'||a.id===s.piece)assert.equal(edge,'')
    if(edge)assert.equal(edge,a.release<lo?'before':'after')
    else assert.ok(Math.abs(a.release-(lo+at*(hi-lo)/100))<1e-7)
    assert.ok(bands.every(([x,w])=>x>=0&&w>=0&&x+w<=100.000001))
   }
  }
 }
 assert.deepEqual(laneValues({release:6,windows:[[1,2],[3,5],[6,6],[7,10],[16,25]]},4,8),
  {edge:'',at:50,bands:[[0,25],[50,0],[75,25]]})
})
test('lane labels, clocks and pointer positions follow the same ordered releases in each time zone',()=>{
 const s=readView('#view=flight&partSpan=focus&release=6',d)
 const bounds=partBounds(s,d)
 const rows=laneRows(s,d,...bounds)
 assert.equal(rows.length,8)
 assert.equal(rows.filter(r=>r.edge==='before').length,5)
 assert.equal(rows[0].stamp,'12:49:08.50')
 assert.equal(rows.find(r=>r.id===2).name,'Right fin skin')
 assert.equal(rows.find(r=>r.id===7).short,'Lower fin')
 const utc=laneRows({...s,utc:true},d,...bounds)
 for(const [i,row] of rows.entries()){
  assert.equal(row.id,row.trial.id)
  assert.equal(row.at,utc[i].at)
  assert.equal(utc[i].stamp,'17'+row.stamp.slice(2))
  assert.ok(utc[i].title.endsWith(utc[i].stamp+' UTC'))
  if(!row.edge)assert.equal(scrubTime(...bounds,row.at/100),row.trial.release)
 }
})
test('dragging and keyboard steps respect focused and full intervals without snapping to nearby fixes',()=>{
 const s={partSpan:'focus',t:64166.25}
 const bounds=[64164.25,64168.25]
 assert.equal(stepTime(s,...bounds,'ArrowUp'),64166.30)
 assert.equal(stepTime(s,...bounds,'ArrowLeft'),64166.20)
 assert.equal(stepTime(s,...bounds,'Home'),bounds[0])
 assert.equal(stepTime(s,...bounds,'End'),bounds[1])
 assert.equal(stepTime({...s,t:bounds[0]},...bounds,'ArrowDown'),bounds[0])
 assert.equal(stepTime(s,...bounds,'Enter'),null)
 assert.equal(stepTime({...s,partSpan:'90'},simStart,END,'ArrowRight'),64166.5)
 assert.equal(scrubTime(simStart,END,.5),64127.75)
 assert.equal(scrubTime(...bounds,-1),bounds[0])
 assert.equal(scrubTime(...bounds,1.01),bounds[1])
 assert.equal(scrubTime(...bounds,.501),64166.25)
})
test('links to a separation or an intermediate time retain the right clock, speed and model',()=>{
 for(const page of ['flight','weather','fragments'])for(const [run] of options)for(const partSpan of partSpans){
  for(const piece of [1,5,7]){
   const s=readView('#view='+page+'&partSpan='+partSpan+'&release='+piece+'&run='+run,d)
   const a=casesFor(s,d)[s.piece-1]
   assert.equal(s.piece,piece)
   assert.equal(s.t,a.release)
   assert.equal(s.partSpan,partSpan)
   assert.equal(s.range,3)
   assert.equal(s.speed,partSpan==='focus'?.25:1)
   if(page==='flight')assert.ok(s.shedding&&s.releases)
   if(page==='weather')assert.ok(s.weatherParts)
   for(const speed of [1,.25]){
    s.speed=speed
    for(const t of [a.release,+(partBounds(s,d)[0]+.10).toFixed(2)]){
     s.t=t
     const other=readView(writeView(s,d),d)
     for(const k of ['piece','run','partSpan','speed','page','range','t','longFall'])assert.equal(other[k],s[k],k+' in '+writeView(s,d))
    }
   }
  }
 }
 assert.equal(readView('#partSpan=invalid',d).partSpan,'')
 assert.equal(readView('#view=aircraft&partSpan=fit',d).partSpan,'')
})
test('time navigation only widens the interval when necessary',()=>{
 const s={...initialView(),range:0,t:62000}
 openParts(s,d,'fit',false)
 assert.equal(s.t,64148.5)
 s.t+=.75
 openParts(s,d,'focus',false)
 assert.equal(s.t,64149.25)
 assert.equal(partWindow(s,d),'focus')
 s.t=64103
 assert.equal(partWindow(s,d),'90')
 s.t=64000
 assert.equal(partWindow(s,d),'')
})
test('labels above a dense cluster clear the right hand toolbar and the aircraft detail inset',()=>{
 const width=390,height=360
 const hud=[{left:335,right:380,top:10,bottom:222},{left:10,right:244,top:10,bottom:74}]
 const avoid=[{card:true,left:215,top:132},{left:308,top:210}]
 const origin={left:349,top:175}
 for(let i=0;i<8;i++){
  const pt=markerPosition(origin,avoid,width,height,hud)
  assert.ok(!hud.some(r=>pt.left>=r.left-12&&pt.left<=r.right+12&&pt.top>=r.top-12&&pt.top<=r.bottom+12))
  assert.ok(!avoid.some(p=>Math.hypot(p.left-pt.left,p.top-pt.top)<25.99))
  assert.ok(pt.left>=14&&pt.left<=width-14&&pt.top>=17&&pt.top<=height-35)
  avoid.push(pt)
 }
 assert.deepEqual(origin,{left:349,top:175})
})
