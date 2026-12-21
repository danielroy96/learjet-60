import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,FREEZE} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {operatingLimit,calibratedKnots,machForCalibrated,pressurePa,loadProfile,airComparison,loadStart,loadEnd} from '../src/operating.js'

const get=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(get('a9ab17').trace),air:get('air')}
const check=(seen,expected,eps=1e-4)=>assert.ok(Math.abs(seen-expected)<eps,`${seen} differs from ${expected}`)

test('nominal schedule switches units and preserves all pressure-altitude breakpoints',()=>{
 for(const [ft,limit] of [[0,300],[8000,300],[8001,340],[20000,340],[21500,335],[23000,330],[26749,330]]){
  assert.deepEqual(operatingLimit(ft),{kias:limit})
 }
 for(const [ft,limit] of [[26750,.81],[35000,.81],[37000,.81],[40000,.795],[43000,.78],[51000,.78]]){
  check(operatingLimit(ft).mach,limit)
 }
 for(const ft of [-1,null,NaN,51001])assert.equal(operatingLimit(ft),null)
 check(calibratedKnots(.81,26750),330,.1)
})
test('subsonic conversions round trip and recover the standard sea-level speed of sound',()=>{
 check(pressurePa(0),101325)
 check(pressurePa(10000/.3048),26436,1)
 check(calibratedKnots(.5,0)*2*1852/3600,340.29,.01)
 for(const ft of [0,7350,17860,22400,26750,35500])for(const m of [0,.4,.79,.81,.95,.999]){
  const v=calibratedKnots(m,ft)
  check(machForCalibrated(v,ft),m,1e-10)
 }
 for(const m of [1,1.1,-1,NaN])assert.equal(calibratedKnots(m,0),null)
 assert.equal(pressurePa(37000),null)
 assert.equal(machForCalibrated(700,0),null)
})
test('air comparison stays inside usable data and the wind perturbation moves the crossing',()=>{
 assert.ok(loadEnd<FREEZE)
 assert.equal(airComparison(d,FREEZE),null)
 assert.equal(airComparison(d,loadStart-1),null)
 const crossing=(wind,window)=>loadProfile(d,wind,window).find(p=>p.mach>=p.reference)
 assert.equal(crossing(0,5).t,64111)
 assert.equal(crossing(-10,5).t,64105.5)
 assert.equal(crossing(20,5).t,64119)
 assert.equal(crossing(30,5).limit.kias,330)
 for(const w of [3,5,8,10,15]){
  const r=crossing(0,w)
  assert.ok(r.t>=64110.5&&r.t<=64111)
  check(airComparison(d,64119,0,w).mach,.87,.0065)
 }
 const release=airComparison(d,get('elevator').pair.latePair[0].release)
 check(release.q,28.42,.01)
 check(release.calibrated,443,.5)
 assert.equal(release.limit.kias,340)
 assert.equal(airComparison(d,64159,-30).calibrated,null)
})
test('motion estimates close the vector sum and the extra climb fit spans the actual gap',()=>{
 const {bins,climb,method,sensitivity}=get('load-check')
 assert.equal(bins.length,5)
 for(const q of [...bins,climb]){
  const {accel:[e,n,u],velocity,wind,normal,right,up,total,along,checks,range}=q
  const v=velocity.map((v,i)=>v-wind[i])
  const force=[e/method.g,n/method.g,1+u/method.g]
  check(Math.hypot(...force),total)
  check((v[1]*force[0]-v[0]*force[1])/Math.hypot(v[0],v[1]),right)
  check(v.reduce((sum,x,i)=>sum+x*force[i],0)/Math.hypot(...v),along)
  check(Math.hypot(right,up),normal)
  check(Math.hypot(along,normal),total)
  assert.deepEqual([Math.min(...Object.values(checks)),Math.max(...Object.values(checks))],range)
 }
 assert.equal(d.rows.filter(p=>p.t>=climb.start&&p.t<=climb.end).length,2)
 assert.ok(climb.n>=20&&climb.range[0]>.95&&climb.range[1]<1.05)
 assert.equal(Object.keys(bins[1].checks).length,7)
 assert.ok(bins[1].range[0]>.48&&bins[1].range[1]<.52&&bins[1].right<.01)
 assert.ok(bins[2].right>.6&&bins[3].right>1)
 assert.ok(sensitivity.shifts.every(([,n])=>n>.43&&n<.58))
 assert.ok(!('baroRate' in bins.at(-1).checks))
})
test('a copied analysis link preserves the selected interval, speed model and plot',()=>{
 const s=readView('#view=analysis&section=loads&forceBin=1&aeroTime=64149.5&aeroBias=20&aeroSeconds=8&aeroPlot=q')
 assert.deepEqual(readView(writeView(s)),s)
 assert.equal(s.aeroTime,64149.5)
 const invalid=readView('#view=analysis&section=forces&forceBin=6&aeroTime=99999&aeroBias=-99&aeroSeconds=17&aeroPlot=other')
 assert.equal(invalid.forceBin,2)
 assert.equal(invalid.aeroTime,loadEnd)
 assert.equal(invalid.aeroBias,-30)
 assert.equal(invalid.aeroSeconds,5)
 assert.equal(invalid.aeroPlot,'mach')
})
