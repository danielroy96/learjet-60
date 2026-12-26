import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'))
const d=read('tail-damage.json'),slow=read('slow-change.json'),spring=read('elevator-spring.json')
const misfit=name=>['alone','thrust change','full help'].map(w=>slow.mechanisms.find(r=>r.name===`${name} | ${w}`).misfit)

test('the static margin estimates agree with the separately plotted stabilizer losses',()=>{
 for(const [k,v] of Object.entries(d.figure_5))assert.ok(Math.abs(d.margin[k][1]-v)<1,k)
 assert.ok(d.margin['both stabilizers off'][2]<0)
})
test('the fitted NASA elevator margin proxy spans the original marker perturbations',()=>{
 assert.ok(d.lost['left elevator off'][2]<.08&&d.lost['left elevator off'][0]>0)
 assert.ok(Math.abs(d.lost['left stabilizer off'][1]-.5)<.05)
})
test('individual modeled upper percentiles are below the lower percentile needed from the Learjet 24 starting value',()=>{
 for(const [k,e] of Object.entries(d.events))assert.ok(e.share[2]<d.need['-0.64, Learjet 24'][0],k)
 // From the weakest start, some can at the top of their ranges. The left elevator cannot.
 const weak=d.need['-0.40, the weakest allowed'][0]
 for(const k of ['both delta fins gone','both elevators floating freely'])assert.ok(d.events[k].share[2]>weak,k)
 for(const k of ['left elevator gone','both elevators gone','one delta fin gone'])assert.ok(d.events[k].share[2]<weak,k)
})
test('one free elevator under the assumed linkage model has half the effect of two',()=>{
 const one=d.events['one elevator floating freely'].share,both=d.events['both elevators floating freely'].share
 one.forEach((v,i)=>assert.ok(Math.abs(v-both[i]/2)<=.0101))
 assert.ok(one[2]<d.need['-0.40, the weakest allowed'][0])
})
test('losing the elevator at wind-tunnel figures does not fit, and less damping changes little',()=>{
 assert.ok(Math.min(...misfit('wind-tunnel elevator loss, stability -0.40 before'))>2*slow.range)
 misfit('tail loss, with half the damping').forEach((v,i)=>assert.ok(Math.abs(v-misfit('sudden loss of pitch stability')[i])<3))
})
test('a failed spring is too weak and does not fit',()=>{
 assert.ok(spring.share_lost[2]<d.need['-0.40, the weakest allowed'][0]/3)
 assert.ok(spring.share_lost[2]<spring.limit_share[2]&&spring.push_balance_deg[2]<1)
 for(const k of ['failed elevator spring, stability -0.40 before','failed elevator spring, any push, stability -0.40 before','both elevators freed, any push, stability -0.64 before'])
  assert.ok(Math.min(...misfit(k))>3*slow.range,k)
})
test('the limits fitted for a failed spring cover the estimate',()=>{
 const p=slow.mechanisms.find(r=>r.name==='failed elevator spring, stability -0.40 before | alone').fit
 assert.ok(-p.size>=spring.push_balance_deg[2]-.01&&-p.firm*.4>=spring.per_rad[2]-.001)
})

test('the second figure reading distinguishes static margin, derivative and illustrative incidence',()=>{
 const {windows,lift_slope_ratio:ratios,fraction_per_rad:loss,both_off_ratio:r}=d.crosscheck
 for(const {margin_pct:[m,e,b],fraction} of Object.values(windows))
  assert.ok(Math.abs(fraction-(m-e)/(m-b))<.00003)
 const native=windows['2-6'].fraction
 assert.ok(Math.abs(native-.048)<.001)
 assert.ok(windows['2-5'].fraction<native&&windows['2-7'].fraction>native)
 const m=d.margin['no damage'][1],e=d.margin['left elevator off'][1],b=d.margin['both stabilizers off'][1]
 ratios.forEach((x,i)=>assert.ok(Math.abs(loss[i]-(m-e*x)/(m-b*r))<.00001))
 assert.ok(loss[0]>.08&&loss[2]<.02)
 const a=d.angle_example
 assert.equal(+(a.marker_shift*a.assumed_deg_per_marker).toFixed(1),a.shift_deg)
})
