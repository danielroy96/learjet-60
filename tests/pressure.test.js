import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readView,writeView} from '../src/view.js'
import {END,FREEZE,derive,clamp} from '../src/data.js'
import {pressurePa} from '../src/operating.js'
import {atmospheres,lagSummary,pressureRows,pressureAt} from '../src/pressure.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const {rows,soundings}=json('pressure-check')
const fixes=derive(json('a9ab17').trace).filter(r=>r.t>=END-300)
test('all atmospheric estimates use existing final-five-minute heights and the geoid correction has the right sign',()=>{
 assert.equal(fixes.length,171)
 assert.equal(rows.length,fixes.length)
 for(const [i,r] of rows.entries()){
  const {t,geo,baro}=fixes[i]
  assert.deepEqual(r.slice(0,3),[t,geo,baro])
  assert.ok(r.every(Number.isFinite))
  const z=geo*.3048-r[3]
  assert.ok(r[3]<-26&&r[3]>-29&&z>r[4])
  assert.ok(r[5]<r[7]&&r[7]-r[5]<130)
 }
 assert.deepEqual(atmospheres.map(([,k])=>Math.round(rows.at(-1)[k])),[249,280,304,301,250])
 const r=rows.find(([t])=>t===64094.95)
 assert.deepEqual([r[1],r[2],Math.round(r[5]),Math.round(r[2]-r[5])],[37325,35450,35495,-45])
 assert.equal(pressureRows(rows,'held').length,20)
 assert.ok(pressureRows(rows,'held').every(r=>r[2]===8750))
 assert.equal(pressureRows(rows,'dive').at(-1)[0],FREEZE)
})
test('standard pressure inversion agrees with the balloon columns independently of the GRIB interpolation',()=>{
 assert.deepEqual(soundings.map(a=>a.rows.length),[221,193])
 for(const [index,s] of soundings.entries()){
  for(const r of rows){
   const z=r[4],h=s.rows
   const i=h.findIndex(a=>a[0]>=z)
   assert.ok(i>0)
   const [z0,p]=h[i-1],[z1,q]=h[i]
   const f=clamp((z-z0)/(z1-z0),0,1)
   assert.ok(Math.abs(pressurePa(r[8+index])/100-p*(q/p)**f)<.001)
  }
 }
})
test('clock offset sensitivity never extrapolates and cannot shift the aircraft clock',()=>{
 assert.equal(pressureAt(rows,END+.01,5),null)
 assert.equal(pressureAt(rows,rows[0][0]-.01,5),null)
 const summary=v=>lagSummary(rows,5,v)
 assert.deepEqual(summary(0).map(a=>Math.round(a.median)),[-53,21,-272,-387,3904])
 assert.equal(Math.round(summary(.5)[3].median),-32)
 assert.equal(rows.at(-2)[0],END-.45)
 assert.equal(summary(.5)[4].count,18)
 for(const [,k] of atmospheres)for(let m=-10;m<=10;m++)assert.ok(lagSummary(rows,k,m/10).every(v=>v.count>0&&Number.isFinite(v.median)))
 const s=readView('#view=analysis&section=pressure&atmosphere=midnight&pressureSpan=held&pressureTime=64172.75&pressureLag=-5')
 assert.equal(s.pressureTime,END)
 assert.equal(s.pressureLag,-5)
 assert.equal(s.atmosphere,'midnight')
 assert.equal(s.t,64126.43)
 assert.deepEqual(readView(writeView(s)),s)
})
