import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,rad} from '../src/data.js'
import {modelOrientationAt} from '../src/performance.js'
import {bankCall,bankProfile,bankValues,requiredChange} from '../src/bank.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const data={rows:derive(read('a9ab17').trace),air:read('air')}
const {lateral,steady,messageMatch}=read('bank-check')
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,a+' differs from '+b)

test('the fitted force at the bank report agrees with the separate weighted regression',()=>{
 const p=bankValues(data,bankCall,60)
 const {app}=lateral
 for(const [key,k] of Object.entries({tilt:'tiltDeg',right:'rightG',up:'upG',normal:'normalG',residual:'residualG'}))near(p[key],app[k])
 near(p.tilt,82.2633,.0001)
 near(p.residual,.538,.0001)
 assert.ok(lateral.fitRange.tiltDeg[0]>74&&lateral.fitRange.tiltDeg[1]<90)
 assert.equal(lateral.fitRange.count,135)
 assert.equal(lateral.bodyRange.count,121)
 assert.equal(messageMatch.geometric,messageMatch.unsaturated)
 assert.equal(messageMatch.unsaturated,8)
})
test('rotation preserves net force and only fixes the lateral component when assumptions are imposed',()=>{
 const {samples,crossing}=bankProfile(data)
 assert.equal(samples.length,221)
 near(crossing,64131.4)
 for(const p of samples){
  assert.equal(modelOrientationAt(data,p.t).fitWeight,1)
  near(p.tilt,Math.atan2(p.right,p.up)/rad)
  const force=Math.hypot(p.right,p.up)
  const aligned=bankValues(data,p.t,p.tilt)
  near(aligned.residual,0)
  near(aligned.normal,force)
  for(const a of [-90,-60,0,60,110]){
   const q=bankValues(data,p.t,a)
   near(Math.hypot(q.normal,q.residual),force)
   near(q.residual,force*Math.sin((p.tilt-a)*rad))
  }
 }
 assert.equal(bankValues(data,0,60),null)
 assert.equal(bankValues(data,bankCall,NaN),null)
})
test('the speed bound uses the longest possible gap, including two independent timing errors',()=>{
 const trial={sampleMin:300,harmonicMax:240,maxGap:.5,stress:{sampleMin:290,harmonicMax:260}}
 near(requiredChange(trial).minRate,240)
 near(requiredChange(trial,true).minRate,100)
 near(requiredChange({...trial,harmonicMax:310}).minRate,0)
 assert.equal(steady.windows.length,4)
 for(const row of steady.windows){
  assert.equal(row.n,5)
  near(row.end-row.start,row.duration,2e-6)
  const den=row.turnDeg*rad/Math.tan(60*rad)-row.zChangeMax
  near(row.harmonicMax,9.80665*row.duration/den,.002)
  assert.ok(row.horizontalMin>row.harmonicMax)
  const five=requiredChange(row,true,steady.stressInputs.timeEach)
  assert.ok(five.minRate>75&&five.minRate<requiredChange(row).minRate)
  assert.equal(row.stress.count,435)
  assert.equal(row.stress.overlap,0)
 }
 const first=steady.windows.find(x=>x.source==='fr24'&&x.saturated)
 assert.equal(first.singleGapStress.overlap,404)
 near(requiredChange(first).minRate,370.15,.01)
 near(requiredChange(first,true).minRate,93.54,.01)
})
test('shared bank comparisons retain time, angle, archive and vertical rate choice',()=>{
 const v=readView('#view=analysis&section=bank&bankArchive=open&bankLimit=0&bankTime=64131.38&bankAngle=-60.3')
 assert.equal(v.bankTime,64131.4)
 assert.equal(v.bankAngle,-60.3)
 const round=readView(writeView(v))
 for(const key of ['section','bankArchive','bankLimit','bankTime','bankAngle'])assert.equal(round[key],v[key])
 const defaults=readView('#view=analysis&section=bank&bankArchive=bad&bankLimit=2&bankAngle=111&bankTime=64100')
 assert.deepEqual([defaults.bankTime,defaults.bankAngle,defaults.bankArchive,defaults.bankLimit],[bankCall,60,'fr24',1])
})
