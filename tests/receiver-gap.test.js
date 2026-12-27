import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {clockShift,compare} from '../scripts/receiver_gap.mjs'
import {inputFor} from '../src/inputs.js'
import {derive,END} from '../src/data.js'
import {readView,writeView} from '../src/view.js'
import {receiverReading,receiverPlot} from '../src/receiverGap.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data=read('receiver-gap')
const archive=derive(read('a9ab17').trace)
const [a,b]=archive.filter(p=>p.t>=data.from&&p.t<=data.to)
const approx=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)

test('Hermite curve through two fixes keeps both positions and follows endpoint speed and direction',()=>{
 for(const p of [a,b]){
  const {linear,cubic}=compare(a,b,p)
  for(const key of ['distance','geo','baro']){
   approx(linear[key],0)
   approx(cubic[key],0)
  }
  const dt=p===a?.0001:-.0001
  const {along,right}=compare(a,b,p,p.t+dt).cubic
  approx(Math.hypot(along,right)/Math.abs(dt),p.gs*1852/3600,.001)
 }
 const q=compare(a,b,{...a,t:(a.t+b.t)/2})
 assert.ok(q.correction>7&&q.correction<9)
 const dueNorth={...a,lat:0,lon:0,t:0,track:0,gs:100},turn={...dueNorth,lat:.01,t:10}
 const r=compare(dueNorth,turn,{...dueNorth,lon:.001,lat:.005,t:5})
 approx(r.linear.right,111.31949,.0001)
 approx(r.linear.along,0)
 approx(r.cubic.right,r.linear.right)
})

test('receiver alignment discards duplicate and many-to-one candidates',()=>{
 const ref=archive.slice(-24)
 const shifted=ref.map(p=>({...p,t:p.t-.037}))
 const duplicate=[...shifted,shifted[0]]
 const cal=clockShift(duplicate,[...ref,ref[1]])
 assert.equal(cal.n,22)
 assert.deepEqual(cal.seconds,[.037,.037,.037])
})

test('pressure rates in DF18 end earlier than the final position and supply no position of their own',()=>{
 const {counts}=data.messages,raw=read('height-mode').fields
 const sum=key=>Object.values(counts).reduce((n,r)=>n+(key?r.full[key].n:r.full.messages),0)
 assert.equal(sum(),raw.messages)
 assert.equal(sum('position'),raw.positions)
 assert.equal(counts[18].full.position.n,0)
 assert.equal(counts[18].late.pressureRate.n,54)
 approx(END-counts[18].late.pressureRate.end,35.193)
 assert.equal(counts[17].late.direct.n,5)
 assert.equal(counts[17].late.geometricRate.n,raw.geometricRate.late)
 assert.equal(counts[17].late.pressure.end,64164.685)
})

test('gap measurements are distinct from the clock calibration and playback',()=>{
 const slim=inputFor('receiver-gap',data)
 assert.equal(data.sha256['lj-gr'],read('velocity-timing').sha256['lj-gr'])
 approx(data.to-data.from,12.44)
 assert.equal(b.i,a.i+1)
 assert.equal(data.controlWindows,21)
 for(const id of ['fr','rt','exchange']){
  const {gap,clock,control,late,sensitivity}=data[id]
  assert.equal(clock.possible,archive.filter(p=>p.t>data.to).length)
  assert.deepEqual(sensitivity.map(p=>p.by),[-.1,-.05,0,.05,.1])
  assert.equal(gap.linear.distance.median,sensitivity[2].linear)
  assert.equal(gap.cubic.distance.median,sensitivity[2].cubic)
  assert.ok(gap.cubic.right.median<gap.linear.right.median)
  assert.equal(control.turning.wins,7)
  assert.ok(control.straight.wins<=control.straight.intervals/2)
  assert.equal(late.repeats,0)
  assert.ok(late.minimum>46)
  assert.equal(receiverPlot(data[id]),receiverPlot(slim[id]))
  assert.equal(receiverReading(data[id]),receiverReading(slim[id]))
  const s=readView('#view=analysis&section=crest&gapSource='+id)
  assert.equal(readView(writeView(s)).gapSource,id)
 }
 assert.equal(readView('#gapSource=unavailable').gapSource,'fr')
 assert.equal(data.fr.outside.turning.wins,30)
 assert.equal(data.fr.outside.turning.intervals,39)
})
