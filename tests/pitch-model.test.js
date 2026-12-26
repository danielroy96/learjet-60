import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pitchAt,pitchCases,pitchCrossing,pitchDrop,pitchReference,pitchEnd,pitchRows,pitchStart} from '../src/pitchModel.js'
import {liftAt,liftRows} from '../src/liftHistory.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=read('pitch-model'),rows=pitchRows(file),lift=liftRows(read('lift-history'))
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e,a+' differs from '+b)
const score=Object.fromEntries(file.cases.map(p=>[p.name,p.score]))

test('the angle of attack follows the published lift ratio at one slope',()=>{
 const slope=t=>pitchAt(rows,t).alpha_deg/(liftAt(lift,t).lift_ratio-1)
 for(const t of [64102,64111,64119,64140])near(slope(t)/slope(64111),1,.08)
})
test('the stated control movement accounts for the largest trim change',()=>{
 const need=file.equivalents,p=pitchAt(rows,need.utc_s)
 assert.equal(p.needed_deg,need.trim_change_deg)
 assert.equal(Math.min(...rows.map(r=>r.needed_deg)),need.trim_change_deg)
 for(const k of ['stabilizer_deg','both_elevators_deg','left_elevator_lost_deg'])assert.ok(need[k][1]<=need[k][0]&&need[k][0]<=need[k][2])
 assert.ok(Math.max(...need.left_elevator_lost_deg.map(Math.abs))<.4*Math.abs(need.trim_change_deg))
})
test('gusts alone fail while steady and staged changes fit alike',()=>{
 for(const k of ['gust','gust-20','gust-10'])assert.ok(score[k]>100*score.ramp)
 near(score['two steps'],score.ramp,3)
 assert.ok(score.step>3*score.ramp)
 assert.ok(score['gust+ramp']<score.ramp)
})
test('a sudden change fits only when it leaves almost no pitch stability',()=>{
 const loose=file.cases.find(p=>p.name==='step-loose')
 assert.ok(loose.score<1.2*score.ramp&&loose.score<.4*score.step)
 assert.ok(loose.fit[2]>0&&loose.fit[2]<.08&&loose.fit[1]>-.9)
})
test('trim fits at the slow rate and fails at the autopilot rate',()=>{
 near(score['trim-0.11'],score.ramp,3)
 near(score['trim-0.15'],score.ramp,3)
 assert.ok(score['trim-0.44']>3*score.ramp&&score['trim-0.027']>20*score.ramp)
 const slow=file.cases.find(p=>p.name==='trim-0.11')
 // A steady run must stay inside the travel left before the nose-down stop.
 assert.ok(.11*slow.fit[1]<file.equivalents.travel_left_deg[2])
})
test('the Learjet 55 forces give the published trim speeds',()=>{
 // Zero pull at 5.0 deg is tabulated at 198 kt and 20,830 lb.
 const lift=kt=>20830*4.44822/(.5*1.225*(kt*1852/3600)**2*24.57)
 const perDegree=(lift(186.9)-lift(225.6))/(5.5-3.97)
 near(perDegree,file.equivalents.learjet_55.lift_per_deg,.01)
 assert.ok(file.equivalents.learjet_55.fit_error<.01)
})
test('a case with extra freedom cannot fit worse than the case it contains',()=>{
 assert.ok(score['gust+ramp']<=score.ramp+.5&&score['two steps']<=score.step&&score['step+gust-20']<=score.step)
})
test('the table names every case it shows and sorts by misfit',()=>{
 const shown=pitchCases(file)
 assert.equal(shown.length,11)
 assert.equal(new Set(shown.map(p=>p.label)).size,11)
 assert.deepEqual(shown.map(p=>p.score),shown.map(p=>p.score).toSorted((a,b)=>a-b))
})
test('a change between two times accounts for the nonzero initial pitch estimate',()=>{
 const {start,end,down}=pitchDrop(file)
 assert.deepEqual([start,end],[64094,64111])
 near(down,-.19-(-19.22),1e-8)
 const shifted={...file,series:file.series.map(r=>r.map((v,i)=>i===4?v+3:v))}
 near(pitchDrop(shifted).down,down,1e-8)
})
test('the estimated pitch change crosses the reference line between samples',()=>{
 const t=pitchCrossing(rows,pitchReference)
 assert.ok(pitchAt(rows,Math.floor(2*t)/2).pitch_deg>=-10&&pitchAt(rows,Math.ceil(2*t)/2).pitch_deg<=-10)
})
test('a shared link keeps the pitch time and rejects bad values',()=>{
 const s=readView('#view=analysis&section=pitch&pitchTime=64105.5')
 assert.equal(s.pitchTime,64105.5)
 assert.match(writeView(s),/pitchTime=64105.5/)
 for(const bad of ['','x',pitchStart-1,pitchEnd+1])assert.equal(readView('#view=analysis&pitchTime='+bad).pitchTime,64111)
})
