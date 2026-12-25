import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,events} from '../src/data.js'
import {performanceAt} from '../src/performance.js'
import {identChanges,liftAt,liftEnd,liftRows,liftStart,upsetModels} from '../src/liftHistory.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=read('lift-history'),rows=liftRows(file)
const data={rows:derive(read('a9ab17').trace),air:read('air')}
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,a+' differs from '+b)

test('the level interval defines a ratio of one and uses weightless quantities',()=>{
 const level=rows.filter(p=>p.utc_s>=file.level[0]&&p.utc_s<=file.level[1])
 near(level.reduce((n,p)=>n+p.lift_ratio,0)/level.length,1,.01)
 const base=level.reduce((n,p)=>n+p.load_g/p.q_kpa,0)/level.length
 for(const p of rows.filter(p=>p.utc_s>=64100))near(p.load_g/p.q_kpa/base,p.lift_ratio,.03)
})
test('independent dashboard airspeeds agree with the smoothed path',()=>{
 for(const t of [64095,64110,64120,64140,64150]){
  const a=performanceAt(data,t),b=liftAt(rows,t)
  near(b.q_kpa/a.q,1,.06);near(b.mach,a.mach,.03)
 }
})
test('the normal load is the resultant of its two components',()=>{
 for(const p of rows){
  near(Math.hypot(p.right_g,p.up_g),p.load_g,.05)
  assert.ok(p.low_5<=p.lift_ratio&&p.lift_ratio<=p.high_95)
 }
})
test('the summary states the low, the recovery and the second loss in order',()=>{
 const {minimum,recovered,second_minimum,steepest_second_loss}=file.summary
 for(const [t,v] of [minimum,recovered,second_minimum])near(liftAt(rows,t).lift_ratio,v,1e-9)
 assert.ok(minimum[0]<recovered[0]&&recovered[0]<steepest_second_loss[0][1]&&steepest_second_loss[0][1]<second_minimum[0])
 // The first loss started below the published Mach limit for this level.
 assert.ok(liftAt(rows,file.summary.below_90_percent).mach<.77)
})
test('smoothing alone cannot stretch an instant loss to the observed length',()=>{
 assert.ok(file.resolution.step.seconds_90_to_40<5)
 assert.ok(file.observed_seconds_90_to_40>2*file.resolution.step.seconds_90_to_40)
})
test('a slow response to a sudden failure remains close to the best model',()=>{
 const models=Object.fromEntries(upsetModels(file).map(p=>[p.name,p]))
 const best=Math.min(...file.scenarios.map(p=>p.score))
 assert.equal(models.progressive.score,best)
 assert.ok(models.lagged.score<1.6*best)
 assert.ok(models.sudden.score>2.5*best&&models['stall-2'].score>5*best&&models['downdraft-20'].score>10*best)
 assert.equal(new Set(Object.values(models).map(p=>p.label)).size,file.scenarios.length)
})
test('identification changes are bracketed by direct records',()=>{
 const changes=identChanges(data.rows,64000)
 assert.deepEqual(changes.map(c=>[c.after,c.by,c.on]),[[64127.97,64129.82,true],[64149.4,64151.47,false],[64153.52,64155.53,true]])
 for(const c of changes.filter(c=>c.on))assert.ok(events.some(e=>e[0]===c.by&&/IDENT/.test(e[2])))
})
test('a shared link keeps the selected time and rejects bad values',()=>{
 const s=readView('#view=analysis&section=lift&liftTime=64119.5')
 assert.equal(s.liftTime,64119.5)
 assert.match(writeView(s),/liftTime=64119.5/)
 for(const bad of ['','x',liftStart-1,liftEnd+1])assert.equal(readView('#view=analysis&liftTime='+bad).liftTime,64111)
})
