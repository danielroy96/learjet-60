import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {derive,sample} from '../src/data.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const {texas,florida}=read('climb-performance')
const rows=derive(read('a9ab17').trace)
test('both climb samples preserve the original fixes and the distinct sources of vertical rate',()=>{
 for(const part of [texas,florida]){
  const selected=rows.filter(p=>p.t>=part.fixes[0][0]&&p.t<=part.fixes.at(-1)[0])
  assert.deepEqual(selected.map(p=>[p.t,p.baro,p.geo,p.grate,p.rate]),part.fixes)
  assert.ok(selected.every(p=>!(p.flags&4)))
 }
})
test('the earlier climb crossed FL350 and FL370 while the Florida high fell short',()=>{
 const times=texas.crossings.map(({pressureFt,utcSeconds,bracket:[lo,hi]})=>{
  const a=sample(rows,lo),b=sample(rows,hi)
  assert.ok(a.baro<pressureFt&&pressureFt<b.baro&&a.exact&&b.exact&&b.i===a.i+1)
  const t=lo+(hi-lo)*(pressureFt-a.baro)/(b.baro-a.baro)
  assert.ok(Math.abs(t-utcSeconds)<.0051)
  return t
 })
 const elapsed=times[2]-times[0]
 assert.equal(+elapsed.toFixed(2),texas.elapsedSeconds)
 assert.equal(Math.round(120000/elapsed),texas.meanPressureFpm)
 const high=sample(rows,florida.highUtc)
 assert.equal(high.geo,37325)
 assert.equal(high.baro,35450)
 assert.equal(37000-Math.max(...florida.fixes.map(f=>f[1])),florida.shortfallFt)
 assert.equal(texas.air[1].pressureFt,florida.air.pressureFt)
 assert.equal(texas.air[1].pressureHpa,florida.air.pressureHpa)
})

import {levelPlot,whichClimb} from '../src/flightLevels.js'
import {readView,writeView} from '../src/view.js'

test('the flight level comparison preserves the correct time and highlights only the Florida gap',()=>{
 for(const [key,leg] of Object.entries({texas,florida})){
  for(const [time] of leg.fixes){
   assert.equal(whichClimb(time),key)
   const s=readView('#view=analysis&section=capability&legTime='+time)
   assert.equal(readView(writeView(s)).legTime,time)
   const plot=levelPlot(leg,key,sample(rows,time),false)
   assert.equal(plot.includes('12.44 s gap'),key==='florida')
   assert.doesNotMatch(plot,/NaN|undefined/)
  }
 }
 assert.equal(readView('#view=analysis&legTime=5').legTime,florida.highUtc)
})
