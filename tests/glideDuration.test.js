import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,local,parts,sample} from '../src/data.js'

const load=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const data=load('glide-duration')
const {rows,ratios,durations,radius}=data
const find=(launch='crest',wind='analysis',wait=15,cap=300)=>
 rows.find(r=>r.launch===launch&&r.wind===wind&&r.wait===wait&&r.cap===cap)
const at=t=>durations.indexOf(t)
const near=(a,b,tol=.01)=>assert.ok(Math.abs(a-b)<tol,`${a} vs ${b}`)
const effort=r=>r??Infinity

function checkLanding(p){
 const target=parts[p.id-1]
 near(p.miss,Math.hypot(p.east-1000*target.x,p.north+1000*target.z),.014)
 near(p.touch-p.release,p.fall,.0011)
 assert.ok(p.touch<=19*3600&&p.fall>0)
 assert.ok(ratios.includes(p.ratio))
 if(p.ratio){
  assert.ok(p.toward>=0&&p.toward<360)
  assert.ok(p.duration>0&&p.delay+p.duration<=p.fall+.0011)
  if(p.heightAtEnd===0)near(p.delay+p.duration,p.fall,.0011)
 }else{
  assert.equal(p.duration,0)
  assert.equal(p.toward,null)
 }
}

test('the two release times have the same wind, waiting, lift and drag choices',()=>{
 assert.deepEqual(data.times,{crest:64094.95,later:64149.5})
 assert.deepEqual(data.groups,[1,5])
 assert.deepEqual(data.caps,[100,300])
 assert.deepEqual(data.waits,[0,15])
 assert.deepEqual(data.winds,['analysis','radar','forecast'])
 assert.equal(rows.length,24)
 assert.equal(radius,500)
 assert.equal(durations[0],0)
 assert.equal(durations.at(-1),null)
 assert.ok(durations.slice(1,-1).every((d,j)=>d>durations[j]))
 assert.deepEqual(ratios,Array.from({length:41},(_,i)=>i/20))
 for(const launch of Object.keys(data.times))for(const wind of data.winds){
  for(const cap of data.caps){
   const a=find(launch,wind,0,cap),b=find(launch,wind,15,cap)
   assert.deepEqual(a.miss[0],b.miss[0])
   assert.deepEqual(a.first[0],b.first[0])
  }
 }
})
test('additional glide time and a larger beta ceiling can only improve each cumulative fit',()=>{
 for(const row of rows){
  const larger=find(row.launch,row.wind,row.wait,300)
  assert.equal(row.first.length,durations.length)
  assert.equal(row.miss.length,durations.length)
  for(const [i,distances] of row.miss.entries()){
   assert.equal(distances.length,2)
   assert.equal(row.first[i].length,2)
   for(const [k,d] of distances.entries()){
    const ratio=row.first[i][k]
    assert.ok(Number.isFinite(d)&&d>=0)
    assert.ok(ratio===null||ratios.includes(ratio))
    assert.equal(ratio!==null,d<=radius)
    assert.equal(ratio===0,row.miss[0][k]<=radius)
    assert.ok(larger.miss[i][k]<=d)
    assert.ok(effort(larger.first[i][k])<=effort(ratio))
    if(i){
     assert.ok(d<=row.miss[i-1][k])
     assert.ok(effort(ratio)<=effort(row.first[i-1][k]))
    }
   }
  }
  assert.equal(row.firstIndex,row.miss.findIndex(d=>Math.max(...d)<=radius))
  assert.deepEqual(row.example.map(p=>p.id),data.groups)
  for(const [k,p] of row.example.entries()){
   checkLanding(p)
   assert.equal(p.release,data.times[row.launch])
   assert.equal(p.delay,row.wait)
   assert.ok(p.beta>=1&&p.beta<=row.cap)
   assert.equal(p.edge,p.beta===1||p.beta===row.cap)
   assert.equal(p.ratio,row.first[row.firstIndex][k])
   assert.ok(p.duration<=(durations[row.firstIndex]??Infinity))
   assert.ok(p.miss>=row.miss[row.firstIndex][k]&&p.miss<=radius)
  }
 }
})
test('independent refitting preserves a difference between the high and the later shared release',()=>{
 const first=(launch,wind,wait,cap)=>durations[find(launch,wind,wait,cap).firstIndex]
 for(const [cap,high,late] of [[300,[165,195,180],[0,0,60]],[100,[360,480,390],[30,60,60]]]){
  assert.deepEqual(data.winds.map(w=>first('crest',w,15,cap)),high)
  assert.deepEqual(data.winds.map(w=>first('later',w,15,cap)),late)
 }
 const r=find()
 near(r.miss[at(120)][1],2855,1)
 assert.ok(r.miss[at(120)][0]<20)
 assert.deepEqual(r.first[at(165)],[.5,1.75])
 assert.deepEqual(r.first[at(210)],[.5,1.1])
 const original=load('drift').joint.main.leftElevator
 assert.equal(original.release,data.times.later)
 near(Math.max(...find('later').miss[0]),original.minimax,.5)
})
test('the illustrated limited glide has common release and delay, independent bearings and exact stop samples',()=>{
 const pair=find().example
 assert.equal(rows.filter(r=>r.example.some(p=>p.path)).length,1)
 const launch=sample(derive(load('a9ab17').trace),data.times.crest)
 const [x,z]=local(launch.lat,launch.lon)
 assert.deepEqual(pair.map(p=>p.toward),[126,134])
 assert.deepEqual(pair[0].path.filter(p=>p[0]<=15),pair[1].path.filter(p=>p[0]<=15))
 for(const p of pair){
  assert.ok(p.forced&&!p.timeEdge&&p.windows.length===0)
  const [t,e,n,h]=p.path[0]
  assert.equal(t,0)
  near(e,1000*x,.06)
  near(n,-1000*z,.06)
  near(h,(launch.geo+76)*.3048,.06)
  assert.ok(p.path.some(q=>q[0]===p.delay))
  const stop=p.path.find(q=>Math.abs(q[0]-p.delay-p.duration)<.001)
  near(stop[3],p.heightAtEnd,.11)
  for(const [i,q] of p.path.entries()){
   assert.ok(q.every(Number.isFinite)&&q[3]>=0)
   if(!i)continue
   const prev=p.path[i-1],dt=q[0]-prev[0]
   assert.ok(dt>0&&Math.hypot(q[1]-prev[1],q[2]-prev[2],q[3]-prev[3])<dt*400+.2)
  }
  const end=p.path.at(-1)
  assert.equal(end[3],0)
  near(end[0],p.fall,.0011)
  near(end[1],p.east,.065)
  near(end[2],p.north,.065)
 }
 assert.equal(pair[0].heightAtEnd,0)
 near(pair[1].heightAtEnd,4671,.2)
})
test('the same-bearing control reproduces the original cutoff before refitting',()=>{
 const old=load('glide-sensitivity').find(row=>row.delay===15)
 const m=data.matched
 for(const [i,value] of old.ref.entries()){
  near(m.originalAll[i],value,.1)
  near(m.original120[i],old.cut.find(row=>row.seconds===120).miss[i],.1)
 }
 assert.equal(m.trials,4*16*11*111)
 assert.ok(m.previousChangeM<.1&&m.stepChangeM<.05)
 for(const row of m.cases){
  const [a,b]=row.pair
  assert.equal(a.toward,b.toward)
  assert.equal(a.ratio,b.ratio)
  for(const p of row.pair){
   checkLanding(p)
   assert.equal(p.delay,15)
   assert.equal(p.duration,row.duration)
   assert.ok(p.heightAtEnd>0)
  }
  assert.equal(Math.max(a.miss,b.miss)<=radius,row.duration>=165)
 }
 for(const [i,r] of data.perturbations.entries()){
  if(i)assert.ok(Math.max(...r.miss)>radius)
  else assert.deepEqual(r.miss,find().example.map(q=>q.miss))
 }
})
test('numerical checks separate rejected candidates from the converged examples',()=>{
 const {quality:q,reference,steady}=data
 assert.ok(q.trials>2e6&&q.invalid>0&&q.selected>30000)
 assert.ok(q.rejected>0&&q.rejected<q.further&&q.further<q.selected)
 assert.ok(q.stepChangeM<.1&&q.beforeRefinementM>10)
 assert.equal(q.passChanges,0)
 assert.equal(steady.trials,240)
 assert.ok(steady.errorM<.00001)
 assert.deepEqual(reference.map(q=>q.id),data.groups)
 for(const v of reference)assert.ok(v.endM<.01&&v.pathM<.1&&v.fallS<.001)
})
