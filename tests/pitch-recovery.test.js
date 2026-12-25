import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const file=read('pitch-recovery'),lift=read('lift-history')
const score=Object.fromEntries(file.cases.map(p=>[p.name,p.score]))
const leaders=['steady','sudden','two sudden','trim back 0.11','trim back 0.15','trim back 0.44','follows Mach']
const at=t=>file.measured.series.find(r=>r[0]===t)

test('the nose-down effect falls by more than half in 12 s',()=>{
 assert.ok(at(64123.5)[1]/at(64111.5)[1]<.5)
 // The two uncertainty ranges do not meet.
 assert.ok(at(64123.5)[2]>at(64111.5)[3])
})
test('an unchanged effect leaves less than half the measured load',()=>{
 const row=t=>lift.series.find(r=>r[0]===t),[a,b]=[row(64111.5),row(64123.5)]
 const load=a[1]/a[5]*b[5]
 assert.ok(load>.45&&load<.55&&load<.5*b[1])
})
test('the leading cases are closer together than wrong answers get in the trial',()=>{
 const s=leaders.map(k=>score[k]),spread=Math.max(...s)-Math.min(...s)
 const gaps=Object.entries(file.recovered).flatMap(([k,v])=>Object.values(v).flatMap(r=>r.map((x,i)=>x-v[k][i])))
 assert.ok(spread<Math.max(...gaps)&&Math.max(...gaps)<15)
 assert.ok(gaps.some(g=>g<0))
})
test('no change and a fixed force fail under every variation',()=>{
 for(const k of ['nothing changes','fixed force','rising air'])assert.ok(score[k]>2*score.sudden)
 for(const c of ['bank x0.7','bank x1.3','end 17:48:42','end 17:48:52']){
  const v=Object.fromEntries(file.varied.filter(r=>r.change===c).map(r=>[r.name,r.score]))
  const worst=Math.max(...['sudden','steady','trim back 0.15','follows Mach'].map(k=>v[k]))
  assert.ok(v['fixed force']>1.3*worst&&v['nothing changes']>1.8*worst,c)
 }
})
test('the Mach case needs a nose-up effect, opposite to Mach tuck',()=>{
 assert.ok(file.cases.find(p=>p.name==='follows Mach').fit[1]>30)
})
test('fits repeat and nested cases do not score worse',()=>{
 for(const p of file.cases.filter(p=>leaders.includes(p.name)))assert.ok(p.score_spread<4)
 assert.ok(score['two sudden']<=score.sudden)
})
