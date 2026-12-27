import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inputFor} from '../src/inputs.js'
import {readView,writeView} from '../src/view.js'
import {tailCuts,tailFields,tailFit,tailRow,tailOutline} from '../src/tailPlan.js'

const load=name=>JSON.parse(readFileSync('./public/data/'+name+'.json'))
const plan=load('tail-plan'),fits=load('tail-profile')
const close=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)

test('rectangular reference, grid variation and signed moment change',()=>{
 for(const [i,[cl,x]] of plan.rect.entries()){
  close(cl,[4.4904,4.1267,3.9629][i],.00005)
  close(x,.25)
 }
 for(const [n,, ,loss,share] of plan.grid){
  if(n>=80){close(loss,.236,.003);close(share,.103,.001)}
 }
 for(const model of plan.cases){
  for(const c of Object.values(model.cases))for(const [i,t] of model.tail.entries()){
   close(t*c.share[i],c.loss[i])
   assert.ok(c.offset[i].every(v=>v<0))
  }
 }
})

test('plotted cuts reproduce the area removed in the numerical grid',()=>{
 const area=a=>Math.abs(a.reduce((v,[x,y],i)=>{
  const [b,c]=a[(i+1)%a.length]
  return v+x*c-b*y
 },0))*.5*(4.48/552)**2
 for(const [key] of tailCuts){
  const {piece, intact}=tailOutline(key)
  close(2*area(intact),plan.cases[0].tail_area)
  close(area(piece),plan.cases[0].cases[key].area)
 }
})

test('dashboard uses the physical change in slope, with valid state across share links',()=>{
 const base=readView('#view=analysis&section=stability')
 const compact=inputFor('tail-plan',plan)
 const r=tailRow(compact,base)
 close(r.loss,.2409767)
 close(r.after,-.1590233)
 for(const [k,opts] of Object.entries(tailFields)){
  assert.equal(readView('#view=analysis&section=stability&'+k+'=invalid')[k],base[k])
  for(const [id] of opts){
   const s=readView(writeView({...base,[k]:id}))
   assert.equal(s[k],id)
   assert.deepEqual(tailRow(plan,s),tailRow(compact,s))
  }
 }
 const values=plan.cases.filter(c=>c.mach===.74).flatMap(c=>['short','elevator','deep'].flatMap(k=>c.cases[k].loss))
 close(Math.min(...values),plan.corners.loss[0])
 close(Math.max(...values),plan.corners.loss[1])
})

test('near-neutral probes compare separate fits at a common initial slope',()=>{
 const compact=inputFor('tail-profile',fits)
 assert.equal(fits.length,38)
 for(const v of fits){
  close(v.params[4],-.4)
  close(v.params[4]*v.params[47],v.delta)
  close(v.parts.reduce((a,b)=>a+b),v.adaptive,.00016)
  assert.equal(v.params[13],.5)
 }
 for(const mode of ['gap','gap_advanced']){
  const {fixed,example,best}=tailFit(compact,mode)
  assert.equal(fixed.length,18)
  close(example.adaptive,mode==='gap'?25.59066:30.86837)
  close(best.delta,.32)
  assert.ok(best.adaptive<example.adaptive)
  const score=d=>fixed.find(v=>v.test===d).adaptive
  assert.ok(score(.4)<score(.39)&&score(.39)<score(.36)&&score(.36)<best.adaptive)
 }
})
