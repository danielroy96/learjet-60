import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {partialFields,cutGeometry,directionChecks} from '../src/partialLoss.js'
import {tailOutline} from '../src/tailPlan.js'
import {readView,writeView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d=Object.fromEntries(['partial-plan','cut-reference','roll-track','roll-plan'].map(k=>[k,read(k)]))
const fits=read('assembly-paths').draws.selected
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol,String(a)+' vs '+b)
const s=readView('#view=analysis&section=partial')

test('the span and area mappings use the same three paired construction draws',()=>{
 const area=polygon=>Math.abs(polygon.reduce((sum,[x,y],i)=>{
  const [u,v]=polygon[(i+1)%polygon.length]
  return sum+x*v-y*u
 },0)*.5)*(2.24/276)**2
 for(const [profile,v] of Object.entries(fits)){
  const one=d['partial-plan'][profile+'Span'],two=d['partial-plan'][profile+'Area']
  near(one.station,.05+.95*one.cut)
  near(one.face,v.areas[0]+v.areas[1])
  assert.equal(one.sample,v.index)
  assert.equal(two.sample,v.index)
  near(two.face,two.grids[1].area)
  for(const a of [one,two]){
   const diagram=tailOutline('outer',a.station)
   for(const g of a.grids){
    near(area(diagram.piece),g.area)
    assert.ok(g.dCma>0&&g.dCma<d['partial-plan'].complete.grids[1].dCma)
    assert.ok(g.dCla<0&&g.dCmq>0)
   }
  }
 }
 const ref=read('tail-load').nominal
 for(const k of ['dCla','dCma','dCmq'])near(d['partial-plan'].complete.grids[1][k],ref[k])
})

test('mass, center and pitch inertia obey their conservation equations under every setting',()=>{
 for(const [cutProfile,v] of Object.entries(fits))
  for(const cutMatch of ['Area','Span'])for(const cutWeight of ['loaded','bare'])for(const cutMass of ['8000','8750','9500']){
   const r=cutGeometry(d,{cutProfile,cutMatch,cutWeight,cutMass})
   const {body:b}=r
   near(b.mass,v.masses[0]+v.masses[cutWeight==='loaded'?1:2])
   near(r.loading,cutWeight==='loaded'?v.values[3]:v.values[4])
   for(const [x,y] of [[r.forward,b.aft],[r.right,b.left],[r.down,b.high]]){
    near(x/1000*(+cutMass-b.mass),b.mass*y)
   }
   near(r.macPercent,100*r.forward/1000/d['cut-reference'].mac)
   assert.ok(b.relative>r.plan.station&&b.relative<1)
   assert.ok(r.areaShare>0&&r.areaShare<1&&r.momentShare<r.areaShare)
   if(cutMass==='8750'){
    const a=d['cut-reference'].cuts[cutProfile+cutMatch][cutWeight]
    near(a.inertia,b.mass*(b.aft**2+b.high**2)+(+cutMass-b.mass)*(r.forward**2+r.down**2)/1e6)
   }
  }
})

test('both track summaries preserve time base, meridian convergence, endpoint sensitivity and relative scale',()=>{
 const f=d['roll-track']
 near(f.t1-f.t0,18.03)
 assert.equal(f.window,3)
 assert.equal(f.starts.length*f.ends.length,12)
 for(const feed of ['archive','granular']){
  for(const lag of ['0','1']){
   const {row,dots,integrated}=directionChecks(f,{cutFeed:feed,cutDelay:lag})
   assert.ok(row.local>.20&&row.local<.23)
   near(row.last-row.first,row.delta)
   assert.ok(row.delta>row.local&&row.delta-row.local<row.convergence)
   near(row.velocity,lag==='0'?0:feed==='archive'?.56:.21)
   assert.ok(row.span>4200&&row.span<4250)
   assert.ok(integrated[2]<-2&&integrated[2]>-4)
   for(const curve of [dots,integrated]){
    assert.equal(curve[0],0)
    assert.equal(curve.at(-1),0)
    assert.ok(curve.every(v=>Math.abs(v)<4))
   }
  }
  const bounds=f.ranges[feed]
  assert.ok(bounds.mid[0]<0&&bounds.mid[2]>0)
  assert.ok(bounds.velocity[2]<0)
 }
})

test('lateral damping has the expected sign and the high aspect ratio reference tends to lifting-line theory',()=>{
 const plan=d['roll-plan']
 const err=plan.ellipse.map(v=>Math.abs(v.lp/v.lineLp-1))
 assert.ok(err.every((v,i)=>!i||v<err[i-1]))
 assert.ok(err.at(-1)<.01)
 for(const [key,cases] of Object.entries(plan.cases)){
  for(const [i,r] of cases.entries()){
   assert.ok(r.intact<0&&r.damaged<0)
   if(i<3)near(r.pitch,d['partial-plan'][key].grids[i].dCma)
   assert.ok(r.alpha<0&&r.q<0&&r.transfer[1]<0)
  }
 }
})
test('partial-loss links restore each option and ignore unknown values',()=>{
 assert.equal(s.section,'partial')
 for(const [key,list] of Object.entries(partialFields)){
  assert.ok(list.some(([id])=>s[key]===id))
  for(const [value] of list){
   const w={...s,[key]:value}
   assert.deepEqual(readView(writeView(w)),w)
  }
  assert.deepEqual(readView('#view=analysis&section=partial&'+key+'=constructor'),s)
 }
})
