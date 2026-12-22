import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive, END, local, motion, parts, rad, sample} from '../src/data.js'

const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json','utf8'))
const rows=derive(json('a9ab17').trace)
const {bound,switch:scan}=json('changing-drag')
const m=parts[4]
const hit=[1000*m.x,-1000*m.z]
const dot=([x,y],[a,b])=>x*a+y*b
const neg=([x,y])=>[-x,-y]
const sub=([x,y],[a,b])=>[x-a,y-b]
const axis=d=>[Math.sin(d*rad),Math.cos(d*rad)]
const support=(points,u)=>Math.max(...points.map(p=>dot(u,p)))
const near=(x,y,tol=.001)=>assert.ok(Math.abs(x-y)<tol,[x,y].join(' vs '))
const rectangle=(points,extra)=>{
 const at=(i,f,sign)=>f(...points.map(p=>p[i]))+extra*sign
 return [at(0,Math.min,-1),at(0,Math.max,1)].flatMap(x=>[
  [x,at(1,Math.min,-1)],[x,at(1,Math.max,1)]
 ])
}

// Recompute every published restriction from the actual track and the
// supplied extremal wind vertices. The Python verifier also checks every
// vertex of each unreduced wind grid without an optimiser.
function check(cert){
 const {low,high,up,time,budget,radius,kick}=cert
 assert.equal(time,19*3600-low)
 assert.ok(cert.airStart<=low)
 assert.equal(up,bound.upLimit)
 const times=[low,high,...rows.flatMap(q=>[q.t-2.5,q.t,q.t+2.5]).filter(t=>t>=low&&t<=high)]
 const fixes=times.map(t=>sample(rows,t))
 const xy=fixes.map(q=>{
  const [x,z]=local(q.lat,q.lon)
  return [1000*x,-1000*z]
 })
 const pos=rectangle(xy,.01)
 const height=(Math.max(...fixes.map(p=>p.geo))+76)*.3048+.01
 const vertical=Math.max(...times.map(t=>motion(rows,t).vz))+.0001+kick
 const u=vertical-up,g=9.80665
 const inherited=(u+Math.sqrt(u*u+2*g*(height+up*time)))/g
 assert.ok(inherited<=budget&&budget-inherited<=.00101)
 assert.ok(height+Math.max(0,u)**2/(2*g)+up*time<=cert.top)
 const tracks=fixes.map(p=>p.track),speeds=fixes.map(p=>p.gs*1852/3600)
 const azimuth=[...tracks,...[0,90,180,270,360].filter(d=>d>=Math.min(...tracks)&&d<=Math.max(...tracks))]
 const vel=rectangle(azimuth.flatMap(d=>[Math.min(...speeds),Math.max(...speeds)].map(v=>axis(d).map(q=>q*v))),.0001+kick)
 let box=[-90000,39000,-48000,57000]
 function vertices(item){
  const a=bound.air[item.air]
  assert.deepEqual(item.box,box)
  assert.deepEqual(a.box,box)
  assert.equal(a.start,cert.airStart)
  assert.equal(a.top,cert.top)
  assert.ok(a.vectors.length>=3)
  return a.vectors
 }
 for(const step of cert.steps){
  const wind=vertices(step)
  const sides=[[1,0],[-1,0],[0,1],[0,-1]]
  const [e,w,n,s]=sides.map((d,i)=>{
   const lambda=step.lambdas[i]
   const before=sub(d,lambda),after=neg(lambda)
   const mu=Math.max(0,support(wind,before),support(wind,after))
   const speed=Math.max(support(vel,before),support(vel,after))
   const upper=support(pos,before)+dot(hit,lambda)+Math.hypot(...lambda)*radius+
      time*mu+budget*Math.max(0,speed-mu)
   return Math.ceil((upper+1)/3000)*3000
  })
  box=[Math.max(box[0],-w),Math.min(box[1],e),Math.max(box[2],-s),Math.min(box[3],n)].map(v=>v||0)
 }
 const wind=vertices(cert)
 const d=axis(cert.bearing)
 const mu=Math.max(0,support(wind,d))
 const maximum=support(pos,d)+time*mu+budget*Math.max(0,support(vel,d)-mu)
 near(mu,cert.wind,.000001)
 near(support(vel,d),cert.speed,.00001)
 near(support(pos,d),cert.start)
 near(maximum,cert.maximum)
 near(dot(hit,d),cert.projection)
 near(dot(hit,d)-maximum,cert.gap)
 assert.ok(cert.gap>radius+1)
}
test('time-varying drag exclusions cover contiguous intervals including both altitude peaks',()=>{
 assert.equal(bound.target,5)
 const runs=[{low:END-300,high:64119,radius:500,spans:bound.spans},...bound.milestones]
 assert.deepEqual(runs.slice(1).map(q=>[q.low,q.high,q.radius]),[[64080,64096.99,2000],[64080,64109,1500]])
 for(const {low,high,radius,spans} of runs){
  let last=low
  for(const interval of spans){
   assert.equal(interval.low,last)
   assert.ok(interval.high>last)
   assert.equal(interval.radius,radius)
   assert.equal(interval.kick,0)
   check(interval)
   last=interval.high
  }
  assert.equal(last,high)
 }
 assert.equal(bound.crest.low,64094.95)
 assert.equal(bound.crest.radius,2000)
 assert.equal(bound.kick.kick,30)
 assert.equal(bound.kick.radius,500)
 check(bound.crest)
 check(bound.kick)
})
test('the ten-minute projection and separate weather tests preserve the limits on each conclusion',()=>{
 const a=bound.quick
 near(a.maximum,Math.max(a.wind,a.speed)*a.limit)
 assert.ok(a.required-a.maximum>500)
 assert.deepEqual(bound.stress.map(r=>r.checks.findLast(q=>q.excluded).up),[20,20,10,.5,.006,20,10,5,.006,.006])
 assert.deepEqual(bound.horizontal.map(r=>r.checks.findLast(q=>q.excluded).gust),[10,5,2,2,1])
 for(const row of [...bound.stress,...bound.horizontal]){
  const n=row.checks.findIndex(c=>!c.excluded)
  if(n>=0)assert.ok(row.checks.slice(n).every(c=>!c.excluded))
 }
})
const find=(cap,mode)=>scan.cases.find(c=>c.cap===cap&&c.mode===mode)
test('independent drag switches can only improve each sampled fit, including unchanged controls',()=>{
 assert.equal(scan.cases.length,12)
 assert.ok(scan.trials>0&&scan.checks>0&&scan.stepChangeM<1)
 const caps=[100,300,10000]
 for(const q of scan.cases){
  assert.equal(q.worst.length,scan.times.length)
  assert.equal(q.best.worst,Math.min(...q.worst))
  const prior=caps.indexOf(q.cap)
  const baseline=find(q.cap,'constant')
  for(const [i,t] of scan.times.entries()){
   if(i)assert.ok(t>scan.times[i-1])
   if(prior)assert.ok(q.worst[i]<=find(caps[prior-1],q.mode).worst[i])
   assert.ok(q.worst[i]<=baseline.worst[i])
   assert.ok(q.worst[i]>=find(q.cap,'either').worst[i])
   const allowed=q.within.some(([a,b])=>a<=t&&t<=b)
   if(Math.abs(q.worst[i]-500)>.0051)assert.equal(q.worst[i]<=500,allowed)
  }
  for(const row of [q.best,...q.examples]){
   assert.equal(row.worst,Math.max(...row.group.map(g=>g.miss)))
   assert.equal(row.worst,q.worst[scan.times.indexOf(row.time)])
   assert.deepEqual(row.group.map(g=>g.id),[1,5])
   for(const g of row.group){
    const p=parts[g.id-1]
    near(Math.hypot(g.east-1000*p.x,g.north+1000*p.z),g.miss,.014)
    for(const b of [g.before,g.after]){
     assert.ok(b<=q.cap&&b>=1)
     assert.ok(scan.betas.some(v=>Math.abs(v-b)<.00001))
    }
    assert.equal(g.before===g.after,g.delay===null)
    if(g.delay!==null)assert.ok(scan.delays.includes(g.delay)&&g.delay<g.fall)
    if(q.mode==='constant')assert.equal(g.before,g.after)
    if(q.mode==='lowerDrag')assert.ok(g.after>=g.before)
    if(q.mode==='higherDrag')assert.ok(g.after<=g.before)
   }
  }
 }
})
test('all switches preserve the large crest miss while the unchanged control reproduces the base fit',()=>{
 assert.equal(scan.times.length,153)
 assert.equal(scan.betas.length,125)
 assert.equal(scan.delays.length,24)
 const constant=find(300,'constant')
 const original=json('drift').joint.main.leftElevator
 assert.deepEqual(constant.within,original.windows)
 assert.equal(constant.best.time,original.release)
 near(constant.best.worst,original.minimax,1)
 for(const c of scan.cases){
  const crest=c.examples.find(a=>a.time===64094.95)
  assert.ok(crest.group[1].miss>5000)
  if(c.cap<=300)assert.ok(crest.group[1].miss>10000)
 }
})
test('the replay follows refined trajectories with continuous switch states and unaltered landing positions',()=>{
 const spec=scan.trialSpec
 assert.equal(spec.minimum,1)
 assert.equal(spec.cap,300)
 assert.deepEqual(spec.changed,[1,5])
 assert.ok(['lowerDrag','higherDrag'].includes(spec.mode))
 const fitted=scan.plates.find(v=>v.shape===spec.shape&&v.mode===spec.mode).best
 assert.equal(spec.time,fitted.time)
 assert.equal(fitted.worst,Math.min(...scan.plates.filter(v=>v.mode!=='either').map(v=>v.best.worst)))
 assert.equal(scan.trialCap,300)
 assert.deepEqual(scan.trial.map(p=>p.id),[1,5])
 assert.ok(scan.trial.some(p=>p.switchDelay!=null))
 for(const [i,q] of scan.trial.entries()){
  const g=fitted.group[i]
  assert.equal(q.release,fitted.time)
  assert.equal(q.beta,g.before)
  assert.equal(q.betaAfter,g.after)
  assert.equal(q.switchDelay,g.delay)
  if(g.delay!=null)assert.ok(q.path.some(v=>v[0]===g.delay))
  const p=sample(rows,q.release),[x,z]=local(p.lat,p.lon)
  assert.equal(q.relative.length,q.path.length)
  for(const unit of q.relative){
   assert.equal(unit.length,3)
   near(Math.hypot(...unit),1,.000009)
  }
  const [,we,wn,wu]=json('air').find(row=>row[0]===q.release)
  const vel=[...axis(p.track).map(a=>p.gs*1852/3600*a),motion(rows,q.release).vz]
  const rel=vel.map((v,j)=>v-[we,wn,wu][j])
  for(const [i,v] of rel.entries())near(q.relative[0][i],v/Math.hypot(...rel),.000006)
  const [dt,east,north,height]=q.path[0]
  assert.equal(dt,0)
  near(east,1000*x,.06)
  near(north,-1000*z,.06)
  near(height,(p.geo+76)*.3048,.06)
  assert.ok(q.forced&&!q.timeEdge&&q.windows.length===0)
  for(const [j,v] of q.path.entries()){
   assert.ok(v.every(Number.isFinite)&&v[3]>=0)
   if(!j)continue
   const prev=q.path[j-1],dt=v[0]-prev[0]
   const distance=Math.hypot(v[1]-prev[1],v[2]-prev[2],v[3]-prev[3])
   assert.ok(dt>0&&distance<dt*700+.3)
  }
  const end=q.path.at(-1),target=parts[q.id-1]
  near(q.touch-q.release,end[0],.001)
  assert.equal(end[3],0)
  near(Math.hypot(end[1]-target.x*1000,end[2]+target.z*1000),q.miss,.13)
  near(q.miss,g.miss,1.1)
  assert.ok(q.stepChangeM<.5)
 }
})
test('plate changes link broadside and tumbling beta and require both groups to switch before touchdown',()=>{
 assert.equal(scan.plates.length,6)
 assert.ok(scan.plateTrials>0&&scan.plateChecks>0&&scan.plateStepChangeM<1)
 assert.equal(scan.timing.length,8)
 for(const q of [...scan.plates,...scan.timing]){
  const cd={plate:.75,thinPlate:.95}[q.shape]
  near(q.ratio,1.28*Math.PI**2/(4*cd),.00000001)
  assert.equal(q.cap,300)
  assert.equal(q.worst.length,scan.times.length)
  assert.equal(q.best.worst,Math.min(...q.worst))
  const either=scan.plates.find(v=>v.shape===q.shape&&v.mode==='either')
  const unrestricted=scan.plates.find(v=>v.shape===q.shape&&v.mode===q.mode)
  for(const [i,t] of scan.times.entries()){
   assert.ok(q.worst[i]>=unrestricted.worst[i])
   assert.ok(q.worst[i]>=either.worst[i])
   const allowed=q.within.some(([a,b])=>a<=t&&t<=b)
   if(Math.abs(q.worst[i]-500)>.0051)assert.equal(q.worst[i]<=500,allowed)
  }
  for(const row of [q.best,...q.examples]){
   assert.equal(row.worst,Math.max(...row.group.map(g=>g.miss)))
   assert.equal(row.worst,q.worst[scan.times.indexOf(row.time)])
   assert.deepEqual(row.group.map(g=>g.id),[1,5])
   if(q.timing==='sameDelay')assert.equal(row.group[0].delay,row.group[1].delay)
   if(q.timing==='first15')assert.ok(row.group.every(g=>g.delay<=15))
   for(const g of row.group){
    const p=parts[g.id-1]
    near(Math.hypot(g.east-1000*p.x,g.north+1000*p.z),g.miss,.014)
    const [lo,hi]=[g.before,g.after].sort((a,b)=>a-b)
    assert.ok(lo>=1&&hi<=300)
    near(hi/lo,q.ratio,.00003)
    assert.ok(scan.delays.includes(g.delay)&&g.delay<g.fall)
    if(q.mode==='lowerDrag')assert.ok(g.after>g.before)
    if(q.mode==='higherDrag')assert.ok(g.after<g.before)
   }
  }
 }
})
test('two speed-dependent plate laws preserve the sampled timing window in an independent solver',()=>{
 const {mach}=json('changing-drag')
 const control=find(300,'constant')
 assert.deepEqual(mach.models.map(m=>m.law),['constant','plate','thinPlate'])
 assert.equal(mach.trials,77*scan.times.length*mach.models.length)
 assert.equal(mach.cap,300)
 for(const m of mach.models){
  assert.ok(m.checks>=scan.times.length&&m.stepChangeM<.25)
  assert.ok(m.peakMach<1&&m.peakMach>.9)
  assert.deepEqual(m.within,control.within)
  assert.equal(m.best.time,control.best.time)
  assert.equal(m.best.worst,Math.min(...m.worst))
  assert.equal(m.worst.length,scan.times.length)
  if(m.law==='constant')assert.equal(m.maxShiftFromFixedM,0)
  else assert.ok(m.maxShiftFromFixedM>25&&m.maxShiftFromFixedM<28)
  for(const [i,d] of m.worst.entries()){
   const stepError=scan.stepChangeM+mach.models[0].stepChangeM+.25
   assert.ok(Math.abs(d-control.worst[i])<=m.maxShiftFromFixedM+stepError)
  }
  for(const row of [m.best,...m.examples]){
   assert.equal(row.worst,Math.max(...row.group.map(g=>g.miss)))
   assert.equal(row.worst,m.worst[scan.times.indexOf(row.time)])
   for(const g of row.group){
    const p=parts[g.id-1]
    assert.ok(g.peakMach<=m.peakMach&&g.beta<=300)
    near(Math.hypot(g.east-1000*p.x,g.north+1000*p.z),g.miss,.014)
   }
  }
 }
})
test('gradual initial drag reduces the calculated fragment spikes without moving either landing outside 500 m',()=>{
 const {pressureRamp:r}=json('changing-drag')
 assert.equal(r.time,scan.trialSpec.time)
 assert.equal(r.horizon,8)
 assert.ok(r.stepChangeM<.025)
 assert.deepEqual(r.rows.map(s=>s.duration),[0,.05,.2,.5,1,2])
 const p=sample(rows,r.time)
 const [,e,n,u,rho]=json('air').find(a=>a[0]===r.time)
 const [ve,vn]=axis(p.track).map(x=>x*p.gs*1852/3600)
 near(r.speed,Math.hypot(ve-e,vn-n,motion(rows,r.time).vz-u),.0002)
 near(r.density,rho,.00006)
 near(r.pressurePa,.5*r.speed**2*r.density,.05)
 for(const [i,entry] of r.rows.entries()){
  for(const [j,q] of entry.group.entries()){
   const fit=scan.trial[j]
   assert.equal(q.id,fit.id)
   assert.ok(q.peakAt>=0&&q.peakAt<=r.horizon)
   assert.ok(q.miss<500)
   const target=parts[q.id-1]
   near(q.miss,Math.hypot(q.east-target.x*1000,q.north+target.z*1000),.01)
   if(i)assert.ok(q.peakG<r.rows[i-1].group[j].peakG)
   else{
    near(q.peakG,r.pressurePa/(9.80665*fit.beta),.01)
    near(q.miss,fit.miss,.1)
    near(q.fall,fit.touch-fit.release,.01)
   }
  }
 }
})
