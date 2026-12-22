import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parts} from '../src/data.js'

const load = name => JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const d = load('plate-glide')
const near = (a,b,tol) => assert.ok(Math.abs(a-b)<tol,String(a)+' vs '+b)
const find = (launch,model,cap,rule='original') =>
 d.cases.find(q=>q.launch===launch && q.model===model && q.cap===cap && q.rule===rule)
const radians = Math.PI/180

// Rebuild the polars independently, including the two branches when present.
function polar(model,angle,floor=.015) {
 const x=angle*radians, s=Math.sin(x), c=Math.cos(x)
 if(model==='li'){
  assert.ok(angle>=0 && angle<=90)
  const blend=1/(1+Math.exp((angle-14)/3))
  const cl=s*(5.2*blend+1.9*c*(1-blend))
  const cd=.1*blend+(1.9+3.1*blend)*s*s
  const cp=blend*(.3-3.5*x*x)+(1-blend)*.2*(1-angle/90)
  return {cl,cd,cp}
 }
 const [kp,k,max]=model==='square' ? [1.59,.53,28] : [2.59,.374,13]
 assert.ok(angle>=0 && angle<=max)
 const cl=s*c*(kp*c+Math.PI*s)
 return {cl,cd:floor+k*cl*cl}
}

function checkPhysics(model,q,outside=d.tumbleCd,floor=.015) {
 near(q.otherBeta*outside,q.sigma,.00015)
 if(q.ratio===0){
  assert.equal(q.angle,null)
  assert.equal(q.otherBeta,q.beta)
  assert.equal(q.toward,null)
  assert.equal(q.duration,0)
  return
 }
 const {cl,cd}=polar(model,q.angle,floor)
 near(cl/cd,q.ratio,.000004)
 near(q.beta*cd,q.sigma,.00016)
 if(q.cpSlope!=null){
  const step=.0001
  const derivative=(polar(model,q.angle+step).cp-polar(model,q.angle-step).cp)/(2*step*radians)
  near(q.cpSlope,derivative,.000002)
 }
}

function checkTarget(q,id=q.id) {
 const {x,z}=parts[id-1]
 near(q.miss,Math.hypot(q.east-1000*x,q.north+1000*z),.014)
}

function checkPair(row,outside=d.tumbleCd) {
 const release=d.times[row.launch??'crest']
 assert.deepEqual(row.pair.map(q=>q.id),d.groups)
 for(const q of row.pair){
  checkTarget(q)
  checkPhysics(row.model,q,outside)
  assert.ok(q.touch>release && q.touch<=19*3600)
  if(q.ratio){
   assert.ok(q.toward>=0 && q.toward<360)
   assert.ok(q.duration>0 && q.duration<=d.limit)
   const end=release+d.wait+q.duration
   assert.ok(end<=q.touch+.0011)
   if(q.heightAtEnd===0) near(end,q.touch,.0011)
   else assert.ok(d.durations.includes(q.duration) && q.heightAtEnd>0)
  }
 }
}

test('both sites and release times have the same plate choices',()=>{
 assert.deepEqual(d.times,{crest:64094.95,later:64149.5})
 assert.deepEqual(d.groups,[1,5])
 assert.deepEqual([d.wait,d.limit,d.radius,d.wind],[15,165,500,'analysis'])
 near(d.tumbleCd,.75*4/(Math.PI**2),1e-14)
 assert.deepEqual(d.caps,[5,15,32,100])
 assert.deepEqual(d.models,['li','square','rectangle'])
 assert.deepEqual(d.rules,{original:[300,2],higherRatio:[300,5],higherBeta:[null,2],both:[null,5]})
 assert.equal(d.cases.length,96)
 assert.equal(d.quality.length,6)
 for(const launch of Object.keys(d.times)){
  for(const c of d.drag[launch]){
   checkPair({...c,launch})
   assert.ok(c.pair.every(q=>q.ratio===0 && q.sigma<=c.cap && q.beta<=300))
  }
  for(const model of d.models){
   const quality=d.quality.find(a=>a.launch===launch && a.model===model)
   assert.equal(quality.trials,quality.configurations*(d.durations.length-1)*(24+10))
   assert.ok(quality.invalid>=0 && quality.invalid<.01*quality.trials)
   assert.ok(quality.verified>20000 && quality.maximumShift<.1)
   assert.equal(quality.crossings,0)
   assert.equal(quality.excluded,0)
   for(const cap of d.caps)for(const [rule,[ceiling,ratio]] of Object.entries(d.rules)){
    const row=find(launch,model,cap,rule)
    checkPair(row)
    for(const [i,q] of row.pair.entries()){
     assert.ok(q.sigma>=1 && q.sigma<=cap && q.ratio<=ratio)
     if(ceiling) assert.ok(q.beta<=ceiling && q.otherBeta<=ceiling)
     if(q.ratio)assert.ok(d.ratios.includes(q.ratio))
     assert.equal(q.miss<=d.radius,(row.first[i]??Infinity)<=d.limit)
     if(q.miss<=d.radius)assert.ok(row.first[i]<=q.duration)
    }
   }
  }
 }
})

test('larger search limits never worsen the best distance or first passing lift time',()=>{
 for(const row of d.cases){
  const [ceiling,ratio]=d.rules[row.rule]
  for(const rule of Object.keys(d.rules))for(const cap of d.caps){
   const [newCeiling,newRatio]=d.rules[rule]
   if(cap<row.cap || (newCeiling??Infinity)<(ceiling??Infinity) || newRatio<ratio)continue
   const next=find(row.launch,row.model,cap,rule)
   for(const [i,q] of row.pair.entries()){
    assert.ok(next.pair[i].miss<=q.miss)
    assert.ok((next.first[i]??Infinity)<=(row.first[i]??Infinity))
   }
  }
 }
})

test('the earlier 165 s solution has distinct aligned and tumbling continuations',()=>{
 const prior=load('glide-duration').rows.find(q=>q.launch==='crest' && q.wind==='analysis' &&
                                            q.wait===15 && q.cap===300).example
 assert.equal(d.inverse.length,9)
 for(const q of d.inverse){
  const old=prior.find(entry=>entry.id===q.id)
  assert.equal(q.ratio,old.ratio)
  assert.equal(q.beta,old.beta)
  checkPhysics(q.model,q)
  checkTarget(q)
  const {cl,cd,cp}=polar(q.model,q.angle)
  near(q.cl,cl,1e-7)
  near(q.cd,cd,1e-7)
  near(q.alignedBeta*polar(q.model,0).cd,q.sigma,.00013)
  if(q.model==='li'){
   near(q.centre,.5-cp,.000001)
   near((1-q.leadFraction)/2,q.centre,.000001)
   assert.ok(q.cpSlope<0)
  }else assert.equal(q.centre,null)
  if(q.id===1)near(q.postOnly,old.miss,.02)
  if(q.angle<3)assert.ok(q.aligned<d.radius && q.miss>1500)
 }
 for(const row of d.aligned){
  checkPair(row,row.cd0)
  near(row.cd0,polar(row.model,0).cd,1e-9)
  assert.equal(row.pair[0].sigma,row.pair[1].sigma)
  assert.ok(row.pair.every(q=>q.beta<=300 && q.otherBeta===300 && q.ratio<=2))
 }
 const rectangle=d.aligned.find(row=>row.model==='rectangle').pair
 assert.ok(rectangle[0].miss<20 && rectangle[1].miss>490 && rectangle[1].miss<500)
})

test('the outboard group drives the duration difference under the original beta ceiling',()=>{
 for(const model of d.models){
  const early=find('crest',model,32)
  const later=find('later',model,32)
  assert.ok(early.pair[0].miss<50 && early.pair[1].miss>2000)
  assert.ok(early.first[1]>=210 && early.first[1]<251)
  assert.equal(later.first[0],0)
  assert.ok(later.first[1]>=30 && later.first[1]<=60)
  assert.ok(find('crest',model,100,'higherRatio').pair[1].miss>500)
 }
 assert.deepEqual(d.drag.later.at(-1).pair.map(q=>q.miss),[142.45,137.93])
 assert.equal(d.offGrid.length,8)
 for(const q of d.offGrid){
  checkTarget(q,5)
  checkPhysics(q.model,q,d.tumbleCd,q.floor)
  const [ceiling,ratio]=d.rules[q.rule]
  assert.ok(q.trials>0 && q.duration<=165 && q.sigma<=q.cap && q.ratio<=ratio)
  if(ceiling)assert.ok(q.beta<=ceiling && q.otherBeta<=ceiling)
  assert.ok(q.miss>500)
 }
})

test('a coupled low-drag 120 s example survives independent integration and is sensitive to drag',()=>{
 const pair=find('crest','square',32,'higherBeta').pair
 assert.deepEqual(pair.map(q=>q.sigma),[8,20])
 assert.deepEqual(pair.map(q=>q.ratio),[1,1.75])
 assert.ok(pair.every(q=>q.duration===120 && q.miss<10 && q.heightAtEnd>1700 && q.beta>500))
 assert.ok(d.reference.every(q=>q.distance<.002 && q.seconds<.00002))
 assert.deepEqual(d.sensitivity[0].miss,pair.map(q=>q.miss))
 assert.ok(d.sensitivity.find(q=>q.dragAdded===.005).miss.every(x=>x>1500))
 assert.ok(d.sensitivity.find(q=>q.angleOffset===-.25).miss.every(x=>x>1500))
 assert.ok(d.sensitivity.find(q=>q.wind==='forecast').miss.every(x=>x<500))
 assert.ok(d.sensitivity.find(q=>q.wind==='radar').miss.every(x=>x>500))
 for(const state of d.reynolds.states){
  const mu=1.716e-5*(state.kelvin/273)**1.5*384/(state.kelvin+111)
  near(state.Re,d.reynolds.chord*state.speed*state.rho/mu,3)
  assert.ok(state.Re>3.5e5 && state.Re<1.2e6)
 }
})

test('refitting compensates for some added drag at both mass limits',()=>{
 assert.deepEqual(d.floorCaps,[15,32])
 for(const [launch,rows] of Object.entries(d.floor)){
  assert.deepEqual(rows.map(q=>q.floor),[.015,.02,.03,.05,.075,.1])
  for(const [i,cap] of d.floorCaps.entries()){
   const reference=find(launch,'square',cap,'higherBeta')
   // The extra-drag sweep checks its finalists at one finer step.
   reference.pair.forEach((q,j)=>near(rows[0].misses[i][j],q.miss,.1))
   for(const row of rows){
    assert.ok(row.trials>100000)
    assert.ok(row.misses[1].every((value,j)=>value<=row.misses[0][j]))
    if(launch==='later')assert.ok(row.misses[i].every(miss=>miss<7))
   }
  }
 }
 const rows=d.floor.crest
 assert.ok(rows[1].misses[0][1]<500 && rows[2].misses[0][1]>1300)
 assert.ok(rows[3].misses[1][1]<100 && rows[4].misses[1][1]>1300)
})
