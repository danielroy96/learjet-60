import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor} from '../src/inputs.js'
import {readView,writeView} from '../src/view.js'
import {siteTrial,siteEvents,siteCases,siteDistributions,contrast,shares} from '../src/elevatorSites.js'
import {parts} from '../src/data.js'

const raw=JSON.parse(readFileSync('public/data/elevator-sites.json'))
const compact=inputFor('elevator-sites',raw)
const close=(a,b,t=5.2e-6)=>assert.ok(Math.abs(a-b)<t,a+' vs '+b)

test('two sites are recovery markers 1 and 5 and the alternate readings preserve statute miles',()=>{
 assert.deepEqual(raw.figure.goals,[parts[0],parts[4]].map(({x,z})=>[Math.round(1000*x),Math.round(-1000*z)]))
 assert.deepEqual(raw.outboard.goals[0],raw.figure.goals[0])
 assert.deepEqual(raw.outboard.goals[1],raw.both.goals[1])
 for(const [i,[x,y]] of raw.both.goals.entries()){
  close(Math.hypot(x,y),[3.8,1.3][i]*1609.344)
  close(Math.atan2(x,y)*180/Math.PI,[-22.5,22.5][i])
 }
 const [x,y]=raw.both.goals[1]
 close(Math.hypot(1300-x,1594-y),604,1)
})

test('a flat surface gives no preference, and a direct time-area integral reproduces each log ratio',()=>{
 for(const p of [.02,.5,.97])close(contrast([4,4,4,4],p),0)
 for(const [s] of siteCases)for(const mode of ['baseline','adjusted'])for(const [dist] of siteDistributions){
  const file=raw[s],calc=file[mode][dist]
  assert.equal(file.points,1024)
  for(const [config,prob] of Object.entries(file.shares)){
   assert.equal(calc[config].runs.length,4)
   assert.ok(Math.max(...calc[config].spread.flat())<.031)
   for(const [i,[a,b]] of file.limits.entries())for(const [j,t] of file.landmarks.entries()){
    const y=[0,0,0,0],areas=[(t-a)**2,(b-t)*(t-a),(b-t)*(t-a),(b-t)**2]
    for(const [k,[mid,tip]] of file.corners.entries()){
     const weight=(mid?prob[0]:1-prob[0])*(tip?prob[1]:1-prob[1])
     for(const [trial,val] of calc.cells[i*4+j][k].entries())y[trial]+=val*weight
    }
    const joint=[0,1,2].reduce((s,k)=>s+y[k]*areas[k],0)
    close(Math.log(y[3]*((b-a)**2-areas[3])/joint),calc[config].logs[i][j])
    assert.ok(calc[config].alone.flat(2).every(x=>x>0))
   }
  }
 }
})

test('enumerate all 256 independent timing-region choices and compare the lower envelope',()=>{
 let lowest=Infinity
 for(const [s] of siteCases)for(const mode of ['baseline','adjusted'])for(const [dist] of siteDistributions){
  const file=raw[s],model=file[mode][dist]
  for(const [i,[a,b]] of file.limits.entries())for(const [j,t] of file.landmarks.entries()){
   const c=model.cells[i*4+j],q=(t-a)/(b-a)
   const list=Array.from({length:256},(_,x)=>contrast([0,1,2,3].map(k=>c[(x>>(2*k))&3][k]),q))
   const floor=Math.min(...list)
   close(floor,model.floor[i][j])
   lowest=Math.min(lowest,floor)
   for(let k=0;k<4;k++)close(contrast(c[k],q),model.corners[k][i][j])
  }
 }
 close(lowest,1.66549)
})

test('dashboard uses raw likelihoods before mixing and retains the full range across clocks and timing limits',()=>{
 for(const [s] of siteCases)for(const [dist] of siteDistributions)for(const [i,[event]] of siteEvents.entries()){
  for(const key of ['equal','limited']){
   const trial=siteTrial(compact[s],dist,event,...shares[key])
   const scores=['baseline','adjusted'].flatMap(m=>raw[s][m][dist][key].logs.map(v=>v[i]))
   close(trial.ratio,scores[0])
   close(trial.low,Math.min(...scores))
   close(trial.high,Math.max(...scores))
   assert.ok(trial.penalty[1]<trial.penalty[2])
   assert.ok(trial.penalty[2]<trial.penalty[0])
   assert.ok(trial.minimum<trial.low&&trial.minimum>0)
  }
 }
 const p=siteTrial(compact.figure,'broad','lift',50,50)
 close(p.ratio,3.63714)
 close(p.penalty[1],2.85459)
 close(p.penalty[2],5.22691)
})

test('both glide percentages and coordinate choices survive a shared view',()=>{
 const v=readView('#view=analysis&section=sites&pairSite=both&pairDist=weighted&pairEvent=high&pairMiddle=0&pairOutboard=88')
 const u=readView(writeView(v))
 assert.deepEqual([u.section,u.pairSite,u.pairDist,u.pairEvent,u.pairMiddle,u.pairOutboard],['sites','both','weighted','high',0,88])
 const w=readView('#pairSite=fake&pairMiddle=-1&pairOutboard=101')
 assert.deepEqual([w.pairSite,w.pairMiddle,w.pairOutboard],['figure',50,50])
})
