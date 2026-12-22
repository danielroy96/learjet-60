import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END} from '../src/data.js'
import {acousticWinds,stationIds,soundPath,monitorOffset,arrivalStudy} from '../src/acoustics.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=read('airport-replay')
const data={'airport-replay':file,observations:read('observations'),'site-height':read('site-height'),rows:derive(read('a9ab17').trace)}
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)
test('display samples remain distinct from event durations and flight associations',()=>{
 for(const entry of [file.flightTable,file.expandedTable,file.noiseTable])assert.equal(entry.end-entry.start+1,entry.samples)
 assert.deepEqual(file.sites.map(s=>s.id),stationIds)
 const events=file.sites.flatMap(s=>s.events)
 assert.equal(events.length,9)
 assert.equal(events.filter(r=>r[3]).length,2)
 assert.ok(events.some(([a,b,d])=>b-a+1!==d))
 for(const [a,b,d,,repeat] of events){
  assert.ok(a>=file.noiseTable.start&&b<=file.noiseTable.end&&b>a&&d>0)
  if(repeat!==null)assert.ok(Math.abs(a-repeat)<=1&&repeat>=file.repeat.start&&repeat<=file.repeat.end)
 }
 assert.deepEqual(file.sites[0].events.map(r=>r[2]),[51,6,52])
})
test('map registration agrees at two separate zoom levels for NMS01',()=>{
 const a=monitorOffset(file.map,file.sites[0].marker)
 const b=monitorOffset({zoom:16,tile:[18197,27726],tileOrigin:[1372,882]},[977,495])
 assert.ok(Math.hypot(b.east-a.east,b.north-a.north)<10)
 near(Math.hypot(a.east,a.north),8533.34,.01)
})
test('the direct ray cancels the transverse wind, with the reported direction interpreted as from',()=>{
 const c=Math.sqrt(1.4*287.05*(26+273.15)),wind=20*1852/3600
 const offset={east:5000,north:0}
 near(soundPath(offset,26,90,20).effective,c-wind)
 near(soundPath(offset,26,270,20).effective,c+wind)
 near(soundPath(offset,26,0,20).effective,Math.sqrt(c*c-wind*wind))
 for(const s of file.sites){
  const p=monitorOffset(file.map,s.marker),ray=soundPath(p,26,80,16)
  const scale=ray.delay*16*1852/3600,from=80*Math.PI/180
  near(Math.hypot(p.east+scale*Math.sin(from),p.north+scale*Math.cos(from)),ray.c*ray.delay)
 }
 assert.throws(()=>soundPath({east:0,north:0},26,80,16),RangeError)
 assert.throws(()=>soundPath(offset,26,0,750),RangeError)
 assert.throws(()=>arrivalStudy(data,'variable'),RangeError)
})
test('no other displayed event coincides with the conditional signal on either time base',()=>{
 for(const observation of ['asos','metar'])for(const wind of acousticWinds){
  const analysis=arrivalStudy(data,wind,observation)
  near(analysis.track-END,.42289954)
  const overlaps=[]
  for(const s of analysis.sites){
   near(s.report-s.track,9.25)
   for(const [first,last] of s.events)for(const clock of ['track','report']){
    const t=s[clock]-file.reference
    if(first<=t&&t<=last)overlaps.push([s.id,first,clock])
   }
  }
  assert.deepEqual(overlaps,[['NMS01',62,'report']])
  if(observation==='asos'){
   near(analysis.temperature,26.111111)
   assert.equal(analysis.direction,wind==='gust'?83:86)
   assert.equal(analysis.speed,{calm:0,mean:17,gust:20}[wind])
  }
  if(wind==='mean'&&observation==='metar'){
   assert.equal(analysis.sites[0].id,'NMS07')
   const station=analysis.sites.find(s=>s.id==='NMS01')
   near(station.delay,25.119,.001)
   near(station.track-64140,58.29,.005)
   near(station.report-64140,67.54,.005)
  }
 }
})
test('monitor and wind settings round-trip on a shared link',()=>{
 const view=readView('#view=analysis&section=airport&soundWind=gust&soundObs=metar&soundSite=NMS07&utc=1')
 assert.deepEqual([view.section,view.soundWind,view.soundSite],['airport','gust','NMS07'])
 assert.deepEqual(readView(writeView(view)),view)
 const bad=readView('#soundSite=07&soundWind=-28')
 assert.deepEqual([bad.soundWind,bad.soundSite],['mean','NMS01'])
})
