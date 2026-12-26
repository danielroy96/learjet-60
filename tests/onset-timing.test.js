import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive} from '../src/data.js'
import {onsetRows,onsetPlot,onsetInputs,onsetChannels,onsetEffects,onsetIds} from '../src/onset.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync(new URL('../public/data/'+k+'.json',import.meta.url)))
const coarse=read('slow-change'),record=read('onset-timing'),early=read('initial-state')
const check=read('pitch-adaptive'),refit=read('pitch-resolution')
const data={'pitch-adaptive':check,rows:derive(read('a9ab17').trace)}
const close=(a,b,tol=1e-4)=>assert.ok(Math.abs(a-b)<tol,a+' vs '+b)

test('retiming preserves all 27 controls and 93 stored parameters reproduce their original scores',()=>{
 assert.deepEqual(record.bounds,[64090,64113])
 assert.equal(Object.keys(record.modes).length,5)
 const all=Object.values(record.modes).flatMap(d=>Object.values(d).flatMap(v=>Object.values(v)))
 assert.equal(all.length,135)
 assert.deepEqual(record.checks.messages.count,[17,54,47])
 for(const entry of Object.values(record.checks))assert.ok(entry.max_cost_difference<1e-6)
 for(const [k,v] of Object.entries(record.modes.rows))for(const [way,fit] of Object.entries(v)){
  const name=k+' | '+way
  assert.deepEqual({...fit,name},coarse.mechanisms.find(r=>r.name===name))
 }
 assert.equal(Object.keys(early.reference).length,93)
 for(const {name,misfit} of coarse.mechanisms)close(early.reference[name][0],misfit,.0501)
})

test('the earlier initialization uses the last pre-gap observation before any fitted onset',()=>{
 const first=data.rows.find(r=>r.t===early.start),next=data.rows[first.i+1]
 close(next.t-first.t,12.44)
 close(first.gs*1852/3600,early.state[0])
 close(first.geo*.3048,early.state[1])
 close(first.grate*.3048/60,early.state[2])
 assert.deepEqual(early.channels.gap,[17,75,64])
 assert.deepEqual(early.channels.gap_advanced,[17,76,65])
 assert.deepEqual(check.archive_s,data.rows.filter(r=>r.t>=64090&&r.t<=64113).map(r=>r.t))
 const all=Object.values(early.modes).flatMap(v=>Object.values(v).flatMap(r=>Object.values(r)))
 assert.equal(all.length,108)
 for(const r of all){
  assert.ok(early.start<r.fit.onset)
  assert.equal(r.scores.length,early.steps.length)
  close(r.misfit,r.scores[0],.0501)
 }
})

test('adaptive integration checks fixed and refitted parameters at three sampling schedules',()=>{
 let total=0
 for(const [mode,cases] of Object.entries(refit.modes))for(const [k,fits] of Object.entries(cases)){
  for(const [way,f] of Object.entries(fits)){
   total++
   const v=check.modes[mode][k][way]
   close(v.refined,f.new_at_step)
   close(v.initial,f.params[4])
   close(v.final,f.params[4]*(1+f.params[47]))
   assert.ok(f.new_at_step<=f.original_at_step+.01)
   close(v.adaptive,v.parts.reduce((a,b)=>a+b),.0002)
   close(v.adaptive,v.refined,.35)
   if(way==='full help')close(v.adaptive,v.tight,.0003)
   for(const values of Object.values(v.predicted)){
    assert.equal(values.length,17)
    assert.ok(values.every(Number.isFinite))
   }
  }
 }
 assert.equal(total,81)
 for(const [m] of onsetInputs){
  const byId=Object.fromEntries(onsetRows(check,m,'full').map(v=>[v.id,v]))
  assert.ok(byId.step.adaptive>5*byId.gradual.adaptive)
  assert.ok(byId.neutral.adaptive>400)
  assert.ok(byId.analog.adaptive>25&&byId.strong.adaptive>25)
  close(byId.gradual.adaptive,byId.loss.adaptive,.21)
  assert.ok(byId.loss.initial<0&&byId.loss.final>0&&byId.weak.final>0)
 }
})

test('plots show only the common observation times and retain the selected comparison in a shared URL',()=>{
 for(const [m] of onsetInputs)for(const [e] of onsetEffects){
  const rows=onsetRows(check,m,e)
  for(const id of onsetIds)for(const [key] of onsetChannels){
   const p=onsetPlot(data,rows,id,key)
   assert.equal(p.series.length,id==='gradual'?2:3)
   assert.deepEqual(p.series[0].points.map(([t])=>t),check.archive_s)
   for(const series of p.series)for(const [,v] of series.points)assert.ok(v>=p.y.min&&v<=p.y.max)
  }
 }
 const a=readView('#view=analysis&section=onset&onsetMode=rows&onsetCase=loss&onsetField=gs&onsetEffect=base')
 const b=readView(writeView(a))
 assert.deepEqual([b.section,b.onsetMode,b.onsetCase,b.onsetField,b.onsetEffect],['onset','rows','loss','gs','base'])
 const c=readView('#onsetCase=oops&onsetField=oops&onsetMode=x&onsetEffect=x')
 assert.deepEqual([c.onsetCase,c.onsetField,c.onsetMode,c.onsetEffect],['step','grate','gap','full'])
})
