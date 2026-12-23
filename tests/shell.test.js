import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,clock,fmt,END,START} from '../src/data.js'
import {readView} from '../src/view.js'
import {cameraChoices,chartChoices,layerChoices} from '../src/controls/shell/options.js'
import {lookupTime,recordCells,surfaceRecords,surfaceXY} from '../src/controls/shell/archive.js'
import {rangeChart,tolerances} from '../src/controls/shell/ranges.js'

const record=JSON.parse(readFileSync('public/data/a9ab17.json'))
const flight=derive(record.trace)
const ground=surfaceRecords({a9ab17:record,rows:flight})
const view=hash=>readView('#view='+hash)
const keys=choices=>choices.map(([key])=>key)

test('camera choices distinguish a selected part map from a missing WebGL context',()=>{
 const map=view('fragments&cam=map')
 assert.deepEqual(keys(cameraChoices(map,false)),['orbit','top','follow','map'])
 assert.deepEqual(keys(cameraChoices(map,true)),['top','follow','map'])
 assert.deepEqual(keys(cameraChoices(view('flight'),false)),['orbit','top','follow','cockpit'])
 assert.deepEqual(keys(cameraChoices(view('flight'),true)),['top','follow'])
 assert.deepEqual(keys(cameraChoices(view('site&area=1'),true)),['top'])
 assert.deepEqual(keys(cameraChoices(view('site&cam=ground'),false)),[])
 assert.deepEqual(keys(cameraChoices(view('aircraft&cut=7'),true)),[])
 assert.deepEqual(cameraChoices(view('aircraft'),false).at(-1),['cockpit','Cockpit','View'])
 assert.deepEqual(cameraChoices(view('aircraft&cut=7'),false).at(-1),['top','Under'])
})

test('weather, flight and parts use their own replay intervals and layer names',()=>{
 const radar=view('weather'),mosaic=view('weather&layer=mrms&echo=30'),ir=view('weather&layer=infrared')
 assert.equal(chartChoices(radar)[0][1],'All rays')
 assert.equal(chartChoices(mosaic)[0][1],'Full section')
 assert.deepEqual(keys(chartChoices(view('flight'))),[0,1,2,3])
 assert.deepEqual(keys(chartChoices(view('fragments'))),['short','long'])
 assert.equal(Object.fromEntries(layerChoices(mosaic,false)).curtain,'3D echo surface')
 assert.equal(Object.fromEntries(layerChoices(radar,false)).curtain,'3D radar section')
 assert.equal(Object.fromEntries(layerChoices(ir,false)).curtain,'Altitude curtain')
 assert.equal(cameraChoices(ir,false)[0][1],'3D view')
 assert.equal(cameraChoices(radar,false)[0][1],'3D radar')
})

test('the pilot, fragment and recovery views exclude unrelated or unavailable switches',()=>{
 const layers=(hash,flat=false)=>keys(layerChoices(view(hash),flat))
 assert.deepEqual(layers('flight&cam=cockpit'),['deckRoll','deckClouds','deckScreens','buildings','releases'])
 assert.deepEqual(layers('fragments&cam=map',true),['daylight','labels'])
 assert.deepEqual(layers('site&area=1'),['daylight','buildings','labels'])
 assert.deepEqual(layers('site',true),['siteTrack','daylight','labels'])
 assert.ok(layers('fragments').includes('fragmentRoll'))
 assert.ok(!layers('flight',true).includes('roll'))
})

test('all archive records preserve units, times, missing values and coordinate precision',()=>{
 assert.deepEqual([ground.length,flight.length,ground.length+flight.length],[195,833,record.trace.length])
 assert.equal(flight[0].t,START)
 assert.equal(flight.at(-1).t,END)
 assert.ok(ground.at(-1).t<START)
 for(const {i,time,cells} of recordCells(flight,true,false)){
  const p=flight[i]
  assert.equal(time,clock(p.t,false,true))
  assert.deepEqual(cells,[fmt(p.geo),fmt(p.baro),fmt(p.gs,1),fmt(p.track,1),fmt(p.rate)])
 }
 const taxi=recordCells(ground,false,true)
 for(const p of ground){
  assert.equal(taxi[p.i].time,clock(p.t,true,true))
  assert.deepEqual(taxi[p.i].cells,[fmt(p.gs,1),p.lat.toFixed(6),p.lon.toFixed(6)])
  const [x,y]=surfaceXY(p)
  assert.ok(x>=0&&x<=170&&y>=0&&y<=180)
 }
})

test('time entry respects local and UTC bounds and snaps to real samples only when requested',()=>{
 const entered=lookupTime('12:49:32.29',flight,false,false)
 assert.equal(entered.time,64172.29)
 assert.equal(entered.row.t,64172.30)
 assert.match(entered.note,/Interpolated time/)
 assert.equal(lookupTime('174932.29',flight,true,true).time,64172.30)
 assert.equal(lookupTime('12:49:32.75',flight,false,true).time,END)
 assert.equal(lookupTime('12:49:32.76',flight,false,true).time,null)
 assert.equal(lookupTime('17:49:32.75',flight,false,false).row,null)
 assert.equal(lookupTime('invalid',flight,true,false).time,null)
 assert.equal(lookupTime('10:37:10.33',flight,false,true).time,null)
 assert.equal(lookupTime('10:37:11.33',ground,false,true).time,null)
 const t=lookupTime('09:50:00',ground,false,true)
 assert.ok(ground.some(p=>p.t===t.time))
})

test('range charts preserve disjoint intervals and exclude forecast and fixed cases from the count',()=>{
 const drift=JSON.parse(readFileSync('public/data/drift.json'))
 const forecast=JSON.parse(readFileSync('public/data/forecast-check.json'))
 const data={drift,'forecast-check':forecast}
 assert.deepEqual(keys(tolerances),['near','windows','wide'])
 for(let id=1;id<=8;id++)for(const [threshold] of tolerances){
  const {runs,note}=rangeChart(data,id,threshold,false)
  const standard=Object.entries(drift.scenarios).filter(([key])=>!key.startsWith('fixed'))
  const count=standard.filter(([,pieces])=>pieces[id-1][threshold].length).length
  assert.equal(runs.length,21)
  assert.ok(note.startsWith(count+' of 17 standard cases'))
  for(const row of runs){
   const trial=(row.key==='forecast'?forecast.trials:drift.scenarios[row.key])[id-1]
   assert.equal(row.closest,clock(trial.release,false,true).slice(3))
   assert.equal(row.bars.length,trial[threshold].length)
   assert.ok(parseFloat(row.left)>0&&parseFloat(row.left)<100)
   for(const bar of row.bars){
    assert.ok(parseFloat(bar.left)>=0&&parseFloat(bar.width)>0)
    assert.ok(parseFloat(bar.left)+parseFloat(bar.width)<=100)
   }
  }
 }
 const utc=rangeChart(data,8,'windows',true)
 const est=rangeChart({drift},8,'windows',false)
 assert.ok(utc.runs.some(row=>row.bars.length===2))
 assert.equal(est.runs.length,20)
 assert.match(utc.note,/17:49:32.75 UTC/)
 assert.match(est.note,/12:49:32.75 EST/)
})
