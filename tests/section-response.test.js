import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {names,inputFor} from '../src/inputs.js'
import {cutModels,cutLevels,cutShapes,cutLoads,cutRolls,sectionTrial,rollTrial} from '../src/sectionResponse.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const p=read('partial-loss'),m=read('retained-mass'),s=read('section-response'),roll=read('roll-response')
const prior=[...p.fits,...m.fits]
const equal=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,String(a)+' and '+b)
const key=v=>[v.mode,v.case,v.level,v.variant].join('/')
const settings=readView('#view=analysis&section=partial&cutPage=motion')
const d=Object.fromEntries(['section-response','speed-check','roll-response','tail-continue','cut-reference','roll-track'].map(k=>{
 assert.ok(names.includes(k))
 return [k,inputFor(k,read(k))]
}))

test('the four sets of section estimates agree on keys, extent of loss, reference terms and timing',()=>{
 assert.deepEqual([p.fits.length,m.fits.length,s.fits.length,roll.trials.length],[136,96,132,132])
 assert.equal(new Set(prior.map(key)).size,232)
 assert.deepEqual(p.obs,s.observed)
 assert.deepEqual(s.observed,d['tail-continue'].observed)
 assert.deepEqual(s.seconds,d['tail-continue'].time)
 assert.equal(s.fits.filter(v=>v.later).length,96)
 const plans=read('partial-plan')
 for(const v of s.fits){
  const q=prior.find(r=>key(r)===key(v))
  assert.equal(q.adaptive,v.prior)
  equal(v.adaptive,Math.min(v.prior,v.restart,v.restricted??Infinity))
  if(v.variant==='light'){
   const narrow=s.fits.find(r=>key(r)===key({...v,variant:'nominal'}))
   assert.equal(v.restricted,narrow.adaptive)
   assert.ok(v.adaptive<=narrow.adaptive)
   if(v.restricted<Math.min(v.prior,v.restart))assert.deepEqual(v.params,narrow.params)
  }
  equal(v.adaptive,v.parts.reduce((a,b)=>a+b),.00016)
  const [which,mass]=v.case.split('-')
  equal(v.final,v.start+plans[which].grids[1].dCma)
  assert.ok(v.start<0&&v.params[11]<=64113)
  assert.ok(v.tail>=-.10&&v.tail<=(v.variant==='light'?0:-.02))
  assert.equal(v.later==null,v.level==='anchor')
  if(!mass){assert.equal(v.ref,undefined);continue}
  const b=m.bodies[v.case],f=b.mass/(v.params[0]-b.mass)
  assert.deepEqual(v.ref.shift.map(x=>Math.round(x*1e6)),[b.aft,b.left,b.high].map(x=>Math.round(x*f*1e9)))
  equal(v.ref.inertia,f*(b.aft**2+b.high**2)/v.params[2]**2)
  equal(v.ref.total,v.final+v.ref.slope)
  equal(v.ref.moment,v.change_m+v.ref.change)
  assert.ok(v.ref.slope<0&&v.ref.change<0)
  if(v.held)equal(v.held[4],v.adaptive,.01)
 }
})

test('continuation statistics reproduce the 12 later reports for both force projections',()=>{
 for(const v of s.fits.filter(r=>r.later)){
  assert.equal(v.later.length,2)
  for(let b=0;b<2;b++){
   const f=v.later[b]
   assert.equal(f.bank,b)
   assert.equal(f.predicted.length,12)
   for(let j=0;j<3;j++){
    const errors=s.observed.map((a,i)=>f.predicted[i][j]-a[j])
    const rms=Math.sqrt(errors.reduce((x,e)=>x+e*e,0)/errors.length)
    equal(f.rms[j],rms,1.2e-5)
    equal(f.last[j],errors.at(-1),1.2e-5)
   }
  }
 }
})

test('lateral response separates moment contributions and retains sensitivity to bank and damping',()=>{
 assert.equal(roll.checked,18)
 assert.ok(Math.max(...roll.comparison)<.003)
 const straight=read('position-cells').feeds.exchange.cases.later.line
 equal(roll.straight,straight)
 for(const [i,v] of roll.trials.entries()){
  assert.equal(key(v),key(s.fits[i]))
  equal(v.score,s.fits[i].adaptive)
  equal(v.nominal.delta,v.air.delta+v.reference.delta)
  equal(v.nominal.delta,v.sweep[1][1].delta)
  equal(v.nominal.cross[1],v.sweep[1][1].cross[1])
  assert.ok(v.nominal.peakBank>=Math.abs(v.nominal.lastBank))
  assert.equal(v.cells.bank[2],v.cells.residual[0])
  if(!v.case.includes('-'))equal(v.reference.delta,0)
  assert.ok(v.unitBank>0)
 }
})

test('all motion controls return a compatible pitch, track, chart and shareable selection',()=>{
 for(const cutSchedule of ['gap','gap_advanced'])for(const [cutShape] of cutShapes)for(const [cutLevel] of cutLevels)
 for(const [cutLoad] of cutLoads)for(const [cutModel] of cutModels){
  const s={...settings,cutSchedule,cutShape,cutLevel,cutLoad,cutModel}
  assert.deepEqual(readView(writeView(s)),s)
  const model=sectionTrial(d,s)
  assert.ok(Number.isFinite(model.active.score))
  assert.equal(model.rows.length,3)
  assert.equal(model.mass===0,cutModel==='fixed')
  assert.equal(!model.plot,cutLevel==='anchor')
  if(model.plot)for(const cutChannel of ['vertical','height','speed'])for(const cutTilt of ['0','1']){
   const {plot}=sectionTrial(d,{...s,cutChannel,cutTilt})
   assert.equal(plot.series.length,3)
   for(const series of plot.series){
    assert.equal(series.points.length,12)
    assert.ok(series.points.every(([x,y])=>x>=plot.range[0]&&x<=plot.range[1]&&y>plot.y.min&&y<plot.y.max))
   }
  }
  for(const [cutRoll] of cutRolls){
   const roll=rollTrial(d,{...s,cutRoll})
   assert.ok(roll.points.every(x=>Math.abs(x)<=2*roll.interval))
   assert.ok(roll.allowance===null||Number.isFinite(roll.allowance))
   if(cutRoll==='0'){
    assert.equal(roll.delta,0)
    assert.equal(roll.points[2],0)
    equal(roll.allowance,.49049,.0001)
   }
  }
 }
})

test('speed histories reproduce the same unmodified cases and leave the early state unchanged',()=>{
 const result=read('speed-check')
 assert.deepEqual(result.time,s.seconds)
 assert.deepEqual(result.observations,s.observed)
 assert.equal(Object.keys(result.cases).length,102)
 assert.equal(d['speed-check'].count,96)
 assert.equal(result.options.length,16)
 assert.equal(result.profiles.gap.cubic.n,22)
 assert.equal(result.profiles.gap_advanced.cubic.n,21)
 assert.ok(result.checks.gain<1e-7)
 assert.ok(Math.max(...result.checks.adaptive)<.001&&Math.max(...result.checks.halving)<.01)
 for(const row of s.fits.filter(r=>r.later)){
  const id=key(row).replaceAll('/',':')
  const {values,air}=result.cases[id]
  for(const b of [0,1]){
   const [base,matched]=values[b]
   const ref=row.later[b]
   for(let j=0;j<3;j++){
    equal(base[j],ref.last[j],.001)
    equal(base[j+3],ref.rms[j],.001)
    const err=air[b].map((point,k)=>point[j]-result.observations[k][j])
    equal(matched[j],err.at(-1),.000002)
    equal(matched[j+3],Math.sqrt(err.reduce((n,x)=>n+x*x,0)/12),.000002)
   }
   assert.ok(Math.abs(matched[1])<Math.abs(base[1])&&matched[5]>base[5])
   for(const v of values[b].slice(1)){
    assert.ok(v[2]<base[2]&&base[2]<0)
    assert.ok(v[7]>=Math.abs(v[6]))
   }
   for(const i of [1,6,11])for(let k=i+1;k<i+5;k++)equal(values[b][k][1],values[b][i][1],.000002)
  }
 }
 const {corrected}=sectionTrial(d,settings)
 assert.deepEqual(corrected.map(r=>r.rate),[-16.874,-19.074,-19.219,-17.623])
 equal(corrected[1].accel,.7213)
})
