import test from 'node:test'
import {IMPACT} from '../src/impact.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {END,derive,parts} from '../src/data.js'
import {roadStart} from '../src/observer.js'
import {areaReadings,cutReadings,roadClock,roadReadings,siteReadings} from '../src/controls/site/readings.js'

const read=name=>JSON.parse(readFileSync(new URL('../public/data/'+name+'.json',import.meta.url)))
const data={
 rows:derive(read('a9ab17').trace),drift:read('drift'),elevator:read('elevator'),
 'recovery-height':read('recovery-height'),'recovery-check':read('recovery-check'),
 separation:read('separation')
}
const state={run:'main',part:1,siteFit:true,south:false,speed:.25,utc:false,roll:false,t:END}

test('observer map renders one interpolated start, the archived fixes and the visible releases only',()=>{
 const north=roadReadings(state,data),south=roadReadings({...state,south:true,utc:true},data)
 assert.equal(north.lens.key,'north')
 assert.equal(south.lens.key,'south')
 assert.equal(north.points,south.points)
 const points=north.points.split(' ')
 assert.equal(points.length,17)
 assert.equal(points[0],'957,-119')
 assert.equal(points.at(-1),'40,18')
 assert.deepEqual(north.separations.map(x=>x.id),[8,6,7])
 assert.equal(north.separations[0].time,'12:49:26.00')
 assert.equal(south.separations[0].time,'17:49:26.00')
 assert.equal(south.separations[2].release,64166.5)
})

test('road time range uses hundredths of a second and places 16 ticks at observation times',()=>{
 const start=roadClock({...state,t:roadStart},data),end=roadClock(state,data)
 assert.equal(start.time,0)
 assert.equal(end.time,800)
 assert.equal(end.ticks.length,16)
 assert.deepEqual(start.ticks,end.ticks)
 assert.equal(roadClock({...state,t:IMPACT},data).time,836)
 assert.equal(end.ticks.at(-1),80000/836)
 const raw=data.rows.filter(row=>row.t>=roadStart)
 for(const [i,x] of end.ticks.entries()){
  const value=roadClock({...state,t:raw[i].t},data)
  assert.equal(value.time,Math.round(8.36*x))
 }
})

test('site overview links to the base trial while the focused area compares the selected model',()=>{
 for(const p of parts){
  const selected={...state,part:p.id}
  const list=siteReadings(selected,data),area=areaReadings(selected,data)
  assert.equal(list.selected,p)
  assert.equal(area.selected,p)
  assert.equal(area.comparison[0][1],list.release)
  assert.equal(list.bearing,data['recovery-check'].groups[p.id-1].bearingDeg)
 }
 const early={...state,run:'earlyPair',utc:true}
 const overview=siteReadings(early,data),detail=areaReadings(early,data)
 assert.equal(overview.release,'17:49:08.50 UTC')
 assert.equal(detail.comparison[0][1],'17:48:14.95 UTC')
 assert.equal(detail.comparison[1][1],'5,267 m')
 assert.equal(detail.nearby,false)
 assert.equal(detail.show,false)
 assert.equal(areaReadings(state,data).show,true)
 assert.equal(areaReadings({...state,siteFit:false},data).show,false)
})

test('close-up captions use the chosen drag model and only include identifiable surfaces',()=>{
 const initial=cutReadings({...state,cut:1},data)
 assert.deepEqual(initial.surfaces.map(x=>x.id),[1,5,2,7])
 assert.equal(initial.reference[0][1],'12:49:08.50 EST')
 assert.equal(initial.reference[2][1],'13.40 m')
 const paired=cutReadings({...state,run:'earlyPair',cut:5,utc:true},data)
 assert.equal(paired.reference[0][1],'17:48:14.95 UTC')
 assert.equal(paired.reference[2][1],'15.4 cm')
 assert.match(paired.note,/group 1 at this instant/)
 assert.match(paired.note,/boundary/)
})
