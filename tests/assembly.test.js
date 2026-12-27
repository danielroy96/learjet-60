import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor} from '../src/inputs.js'
import {assemblyTrial,assemblyCases} from '../src/assembly.js'
import {assemblyModel,extentFor,recoveryState,replayMillisecond} from '../src/recoveryReplay.js'
import {recoveryDefaults} from '../src/recoveryView.js'
import {readView,writeView} from '../src/view.js'
import {mapFrame} from '../src/comparePaths.js'
import {clock} from '../src/data.js'

const read=k=>JSON.parse(readFileSync('public/data/assembly-'+k+'.json'))
const paths=read('paths'),free=read('free'),limits=read('limits'),matched=read('matched'),replay=read('replay')
const d=Object.fromEntries(Object.entries({paths,free,limits,replay}).map(([k,v])=>['assembly-'+k,inputFor('assembly-'+k,v)]))
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,[a,b,tol])
const max=r=>Math.max(...r.miss)
const pair=r=>Math.max(...r.children.map(v=>v.miss))

test('the assembly and both groups preserve mass, area, loading and post-division drag',()=>{
 assert.equal(paths.rows.length,240)
 assert.equal(paths.later.length,48)
 assert.equal(paths.draws.size,200000)
 assert.equal(paths.draws.below_prior[3],0)
 assert.equal(paths.draws.below_prior[1],0)
 const sets=paths.draws.selected
 for(const r of paths.rows){
  const {parent,child,profile,release}=r.config
  const {masses:[a,b,c],areas:[x,y]}=sets[profile]
  const outer=parent==='loaded'?b:c
  const beta=paths.options[child]
  for(const leg of [r.best,r.transfer,r.direct,r.fixed].filter(Boolean)){
   near(leg.mass[0],(a+outer)/(x+y))
   near(leg.mass[1],a/x)
   near(leg.mass[2],outer/y)
   near(leg.beta[0]*beta[0],a/x)
   near(leg.beta[1]*beta[1],outer/y)
   near(leg.split[0],release+(leg.setting[2]?15:0)+leg.setting[2])
   if(leg.setting[2]){
    near(leg.ratio,leg.lift/leg.drag)
    near(leg.force_ratio,leg.q*Math.hypot(leg.drag,leg.lift)/leg.mass[0]/9.80665)
   }else assert.equal(leg.force_ratio,null)
   if(!['directions','moved'].includes(r.name))leg.end.forEach(([e,n],i)=>{
    const [u,v]=paths.targets[i]
    near(leg.miss[i],Math.hypot(e-u,n-v))
   })
  }
 }
 assert.ok(paths.later.every(v=>v.trials===324&&v.best.split[0]>=64092&&v.best.split[0]<=64172.75))
})

test('close prescribed glides survive the independent integration and the lower lift limit',()=>{
 assert.deepEqual(paths.control.map(Math.round),[338,327])
 assert.equal(paths.rows.filter(r=>r.repeat).length,22)
 const ids=new Set(paths.checks.map(r=>r.index))
 paths.rows.forEach((r,i)=>{if(max(r.best)<=500)assert.ok(ids.has(i))})
 for(const r of [...paths.checks,...limits.checks]){
  assert.ok(r.split<.001&&Math.max(...r.touch)<.001&&Math.max(...r.seconds)<.00001)
 }
 const cases=paths.rows.slice(0,16).flatMap((r,i)=>max(r.best)<=500?[i]:[])
 assert.deepEqual(cases,[0,1,8])
 assert.equal(limits.bounded.length,16)
 assert.ok(limits.bounded.every(v=>v.branches.every(r=>r.ratio<=5.000001)))
 assert.deepEqual(limits.bounded.filter(v=>v.branches.some(r=>max(r)<=500)).map(v=>v.index),cases)
 assert.deepEqual(limits.duration.map(v=>v.index),cases)
 for(const {index,short} of limits.duration){
  assert.ok(max(short)<=500&&short.setting[2]<paths.rows[index].best.setting[2])
 }
 const fit=paths.rows[1].best
 near(fit.setting[2],217.007,.001)
 assert.ok(limits.duration[1].changes.every(v=>Math.max(...v)>500))
 near(replay.cases.fit.air,Math.hypot(...paths.checks.find(v=>v.index===1).air.slice(0,2)))
 assert.ok(replay.cases.fit.force.every(z=>Math.abs(z-1)<.003))
 assert.ok(replay.cases.fit.peak[2]>2)
})

test('free rotation preserves the comparison across finer steps, offsets, and matching construction',()=>{
 const rows=free.runs.filter(v=>v.fine===1)
 assert.equal(rows.length,8)
 assert.equal(rows.reduce((n,v)=>n+v.rotating.count,0),2048)
 assert.equal(Math.round(Math.min(...rows.map(v=>v.rotating.all.best))),7183)
 for(const r of free.runs){
  for(const a of [r.rotating,r.common]){
   assert.deepEqual(a.all.near,[0,0,0])
   assert.equal(a.states,r.common.states)
   assert.equal(a.all.best,Math.min(...a.cases.flat().map(c=>c.best)))
  }
  if(r.fine===.5){
   const other=rows.find(v=>v.release===r.release&&v.mass===r.mass&&v.attitude===r.attitude)
   near(other.rotating.first64.distance[1],r.rotating.first64.distance[1],14)
  }
 }
 assert.equal(matched.runs.reduce((m,v)=>m+v.fine.count,0),512)
 for(const r of matched.runs){
  assert.ok(r.fine.all.best<=r.coarse.all.best)
  assert.equal(r.fine.cases[0][1].near[2],0)
  r.selected.beta.forEach((b,i)=>near(b,paths.rows[1].best.beta[i]))
 }
 const best=Math.min(...matched.runs.map(r=>r.fine.cases[0][1].best))
 near(best,pair(replay.cases.free),.2)
 near(pair(replay.cases.free),7318.11,.01)
})

test('the five trajectories share a clock and a map and retain the correct phase at event bookmarks',()=>{
 const models=assemblyCases.map(([k])=>assemblyModel(replay,k))
 const map=mapFrame(1,false,JSON.parse(readFileSync('public/maps/bounds.json')).area,extentFor(models))
 assert.equal(new Set(models.map(m=>m.stop)).size,1)
 for(const m of models){
  assert.equal(m.start,64089.71)
  assert.equal(m.end,Math.max(...m.children.map(c=>c.touch)))
  for(const [,x,y] of [...m.parent,...m.children.flatMap(c=>c.path)]){
   assert.ok(map.x(x)>20&&map.x(x)<680&&map.y(y)>20&&map.y(y)<510)
  }
  for(const event of [m.release,m.lift,m.split,...m.children.map(c=>c.touch)].filter(Boolean)){
   for(const dt of [-.0001,0,.0001]){
    const t=event+dt
    const saved=replayMillisecond(m,t)
    assert.equal(recoveryState(m,t).phase,recoveryState(m,saved).phase)
    assert.equal(clock(replayMillisecond(m,saved),true,true),clock(saved,true,true))
   }
  }
  m.children.forEach(({path,touch,miss},i)=>{
   near(path.at(-1)[0]+m.release,touch,.00051)
   near(path[0][0]+m.release,m.split,.00051)
   const [,x,y,h]=path.at(-1)
   near(h,0)
   const [u,v]=m.targets[i]
   near(Math.hypot(x-u,y-v),miss,.08)
   assert.ok(path.every((p,j)=>!j||p[0]>path[j-1][0]))
  })
 }
 assert.equal(recoveryState(models[1],64100).phase,'One section · rotating')
 assert.equal(recoveryState(models[0],64150).phase,'One section · gliding')
 assert.equal(recoveryState(models[4],64100).phase,'On aircraft')
})

test('each control combination selects its own release, mass and drag in the compact data',()=>{
 for(const assemblyTime of ['onset','high'])for(const assemblyWeight of ['bare','loaded'])
 for(const assemblyMiddle of ['0','1'])for(const assemblyTip of ['0','1','2','3']){
  const trial=assemblyTrial(d,{assemblyTime,assemblyWeight,assemblyMiddle,assemblyTip})
  const i=Number(assemblyTip)+4*Number(assemblyMiddle)
  assert.equal(trial.main.release,assemblyTime==='onset'?64089.71:64094.95)
  assert.equal(trial.main.child,i)
  assert.equal(trial.late.child,i)
  assert.equal(trial.main.parent,assemblyWeight)
  assert.equal(trial.late.parent,assemblyWeight)
  assert.equal(trial.count,512)
  assert.equal(trial.variants.length,assemblyTime==='onset'?11:2)
  assert.equal(!!trial.limit,assemblyTime==='onset')
  assert.equal(trial.main.distance,max(paths.rows[trial.main.id].best))
  for(const x of [trial.main.distance,trial.free,trial.main.direct,trial.main.transfer,trial.late.distance,trial.limit?.limited??0]){
   assert.ok(Number.isFinite(x)&&x<=16000)
  }
 }
 const trial=assemblyTrial(d,recoveryDefaults)
 assert.equal(trial.underway,15)
 near(trial.late.distance,pair(replay.cases.late))
 near(trial.main.distance,pair(replay.cases.fit))
 near(trial.main.transfer,pair(replay.cases.transfer))
 near(trial.main.direct,pair(replay.cases.early))
})

test('links preserve map, clock, controls and scenario and reject unknown parameters',()=>{
 const base='#view=analysis&section=assembly&utc=1'
 const v=readView(base+'&assemblyTime=high&assemblyView=height&assemblyTip=3&assemblyWeight=bare&assemblyMiddle=1&assemblyCase=free&assemblyAt=64196.14',d)
 assert.equal(v.assemblyCase,'free')
 assert.equal(v.assemblyTime,'high')
 assert.equal(v.assemblyTip,'3')
 assert.equal(v.assemblyAt,64196.14)
 assert.deepEqual(readView(writeView(v,d),d),v)
 assert.deepEqual(readView(base+'&assemblyTime=all&assemblyView=0&assemblyTip=-1&assemblyWeight=no&assemblyMiddle=9&assemblyCase=constructor&assemblyAt=NaN',d),readView(base,d))
 assert.equal(readView(base+'&assemblyAt=4',d).assemblyAt,64089.71)
})
