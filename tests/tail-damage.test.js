import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'))
const d=read('tail-damage.json'),slow=read('slow-change.json'),spring=read('elevator-spring.json')
const misfit=name=>['alone','thrust change','full help'].map(w=>slow.mechanisms.find(r=>r.name===`${name} | ${w}`).misfit)

test('the markers read from Figure 4 agree with the margins printed in Figure 5',()=>{
 for(const [k,v] of Object.entries(d.figure_5))assert.ok(Math.abs(d.margin[k][1]-v)<1,k)
 assert.ok(d.margin['both stabilizers off'][2]<0)
})
test('the left elevator is a small part of the tail’s effect',()=>{
 assert.ok(d.lost['left elevator off'][2]<.08&&d.lost['left elevator off'][0]>0)
 assert.ok(Math.abs(d.lost['left stabilizer off'][1]-.5)<.05)
})
test('no single event reaches the loss needed from the Learjet 24 value',()=>{
 for(const [k,e] of Object.entries(d.events))assert.ok(e.share[2]<d.need['-0.64, Learjet 24'][0],k)
 // From the weakest start, some can at the top of their ranges. The left elevator cannot.
 const weak=d.need['-0.40, the weakest allowed'][0]
 for(const k of ['both delta fins gone','both elevators floating freely'])assert.ok(d.events[k].share[2]>weak,k)
 for(const k of ['left elevator gone','both elevators gone','one delta fin gone'])assert.ok(d.events[k].share[2]<weak,k)
})
test('one freed elevator is too little even from the weakest start',()=>{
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
