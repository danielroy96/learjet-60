import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {integers,sweep,weighted} from '../scripts/direction_check.mjs'
import {cellCheck,cellPaths} from '../src/partialLoss.js'
import {names} from '../src/inputs.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d=read('direction-check'),p=read('position-cells')
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,[a,b].join(' vs '))

test('integer airborne velocity components recover the open trace with trace formatting',()=>{
 const table=read('a9ab17').trace.filter(r=>r[0]>=64079&&r[0]<=64115)
 assert.equal(table.length,d.reconstruction.archive.unique)
 const rows=table.map(([t,,,,speed,track,,,ext])=>{
  const found=integers(speed,track)
  assert.equal(found.length,1)
  if(ext?.track!=null)close(found[0].direction,ext.track,.0051)
  return {t,track:found[0].direction}
 })
 const diff=weighted(rows,64109.98,64112.98)-weighted(rows,64094.95,64097.95)
 close(diff,d.reconstruction.archive.later)
 const sample=integers(447.8,99.2)[0]
 assert.equal(sample.east,442)
 assert.equal(sample.north,-72)
 assert.equal(integers(447.8,99.2,x=>+x.toFixed(1)).length,0)
 for(const u of Object.values(d.reconstruction)){
  assert.equal(u.unique,u.samples)
  assert.equal(u.extra,u.extraMatches)
  assert.deepEqual(u.nacv,[2])
  assert.ok(u.cell[0]>0&&u.later>u.cell[0]&&u.later<u.cell[1])
 }
})

test('irregular samples preserve a linear signal and the observed changes survive window variation',()=>{
 const points=[0,2,8,8.02,8.102,8.34,10,15,18].map(t=>({t,track:95+.1*t,speed:430}))
 const r=sweep(points)
 d.grid.forEach((t,i)=>close(r.means[i],95+t*.1))
 for(const v of Object.values(d.profiles)){
  assert.ok(v.sensitivity[0][0]>0&&v.sensitivity[1][1]<0&&v.sensitivity[2][0]>0)
  assert.ok(v.transverse[1]<-1.4&&v.transverse[1]>-1.6)
  v.change.forEach((delta,i)=>close(delta,v.means[i+1]-v.means[i]))
 }
 assert.ok(d.reconstruction.exchange.bounds[1][1]<0)
 assert.ok(Object.values(d.chart.counts).every(n=>n===0))
})

test('every archived horizontal position in the comparison has exactly one matching CPR grid',()=>{
 const c=p.feeds.archive.info
 const xy=read('a9ab17').trace.filter(r=>r[0]>=64079&&r[0]<=64116)
 assert.equal(xy.length,c.count)
 let odd=0
 for(const [,lat,lon] of xy){
  const hit=[0,1].filter(i=>[lat,lon].every((v,k)=>{
   const scale=360/(2**17*((k?53:60)-i))
   return Math.abs(Math.round(v/scale)*scale-v)<=.50001e-6
  }))
  assert.equal(hit.length,1)
  odd+=hit[0]
 }
 assert.equal(odd,c.odd)
})

test('cell comparisons distinguish clearance, additional allowance and the choice of trajectory',()=>{
 for(const key of ['direction-check','position-cells'])assert.ok(names.includes(key))
 for(const [k] of cellPaths){
  const [a,b,c]=cellCheck(p,k)
  assert.equal(a.cells,24)
  assert.equal(b.cells,37)
  assert.equal(c.cells,15)
  assert.ok(a.ok&&c.ok)
  assert.equal(b.ok,k==='integral')
  assert.ok(b.allowance<1)
 }
 const {early,later}=p.feeds.exchange.cases
 assert.ok(early.near.line[1]<0&&later.near.line[0]>0)
 for(const feed of Object.values(p.feeds))for(const r of Object.values(feed.cases)){
  assert.ok(r.resolution<.000012)
  assert.ok(r.quad.error<=r.line)
  assert.ok(r.near.integral.every(v=>v[1]<0))
  assert.ok(r.quad.interval[1][0]<0&&r.quad.interval[1][1]>0)
 }
})
