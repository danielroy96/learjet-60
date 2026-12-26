import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {releaseChecks,estimateFor} from '../src/newStudies.js'

const read=(p,plain)=>{const s=readFileSync(new URL('../'+p,import.meta.url),'utf8');return plain?s:JSON.parse(s)}
const file=read('public/data/combined-release.json')
const {check,cases,pins,known,early}=file
const shared=read('public/data/shared-release.json').cases
const DOUBTS=['wind','height','side','place','drag','apart','glide','stall']
const near=(a,b,d,m)=>assert.ok(Math.abs(a-b)<=d,`${m}: ${a} and ${b}`)

test('the fast score matches the published model',()=>{
 for(const [k,v] of Object.entries(check))assert.ok(v<0.3,k)
 shared.main.first.forEach((v,i)=>near(cases.none.first[i],v,1.5,`first ${i}`))
 near(cases.none.last[1],shared.main.last[1],1,'last')
})
test('every doubt is added and removed once',()=>{
 for(const d of DOUBTS)for(const k of [`only ${d}`,`without ${d}`])assert.ok(cases[k],k)
 assert.ok(cases.all&&cases['all, separate times'])
})
test('separate chains agree',()=>{
 for(const [k,c] of Object.entries(cases))for(const a of c.agree)assert.ok(a<1.1,`${k} ${a}`)
 for(const [k,p] of Object.entries(pins))if(k!=='times')p.each[0].forEach((v,i)=>near(v,p.each[1][i],1,`${k} ${pins.times[i]}`))
})
test('the elevator is pinned to each time asked for',()=>{
 for(const t of [64095,64109,64119,64124,64129,64134,64143])assert.ok(pins.times.includes(t))
 for(const [k,p] of Object.entries(pins))if(k!=='times')assert.equal(p.score.length,pins.times.length,k)
})
test('counts of made-up sets are consistent',()=>{
 assert.equal(Object.values(early).reduce((n,v)=>n+v.sets,0),216)
 for(const [t,v] of Object.entries(early)){
  assert.equal(v.gains.length,v.fitted,t)
  assert.equal(v.gains.filter(g=>g<=0.4).length,v.looks,t)
 }
 for(const k of ['first','elevator','last'])assert.ok(known.apart.inside[k]<=known.sets-known.failed)
})
test('the estimated weights stay close to the main estimate and count against an early release',()=>{
 const {cases:c,pins:p}=file.weights
 for(const [k,v] of Object.entries(c)){
  assert.ok(v.first[1]>=cases.all.first[1]&&v.first[1]-cases.all.first[1]<6,k)
  for(const a of v.agree)assert.ok(a<1.1,k)
 }
 const below=v=>v.score.map(s=>s-Math.max(...v.score)),all=below(pins.all)
 for(const k of ['weights','weights, fewer glides'])below(p[k]).slice(0,8).forEach((v,i)=>assert.ok(v<all[i],`${k} ${pins.times[i]}`))
})
test('the site shows the stored result with the estimated weights',()=>{
 assert.deepEqual(releaseChecks.heavy({'combined-release':file}),file.weights.cases.weights.first.map(t=>Math.ceil(t-.5)))
})

test('the file holds aggregates only',()=>assert.ok(JSON.stringify(file).length<40000))
test('the site shows the stored result with every doubt allowed',()=>{
 const whole=v=>v.map(a=>Math.ceil(a-.5)),{first,last,pieces}=cases.all
 const summary=estimateFor('doubts',{'combined-release':file})
 assert.deepEqual(summary.first,whole(first))
 assert.deepEqual(summary.last,whole(last))
 for(const {id,low,mid,high} of summary.pieces)assert.deepEqual([low,mid,high],whole(pieces[id]),String(id))
})
