import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Object3D,Quaternion,Vector3} from 'three'
import {flowPose,rotateFragment,spinAxis} from '../src/partPose.js'
import {recoveryState,turnCases,turningModel} from '../src/recoveryReplay.js'
import {options,steps,liftBounds,liftPhase} from '../src/drift.js'
import {readView,writeView} from '../src/view.js'
import {derive,local,sample,rad,sceneHeight} from '../src/data.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data=read('turning-glide'),trace=read('a9ab17').trace
const rows=derive(trace)
const d={drift:read('drift'),elevator:{pair:data.replays}}
const near=(v,a,tol=1e-6)=>assert.ok(Math.abs(v-a)<=tol,`${v} outside ${a} ± ${tol}`)
const max=r=>Math.max(...r)
const norm=c=>max(c.pair.map(p=>p.miss))
const clocks=[0,60,120,165,240,360,null]

test('the equal search uses common controls and compares times without fitting an aircraft route',()=>{
 const targets=read('recovery-check').groups.filter(p=>[1,5].includes(p.id))
 assert.deepEqual(data.targets,targets.map(p=>[p.eastM,p.northM]))
 assert.equal(data.tests['high-analysis'].cases.length,clocks.length)
 assert.equal(data.tilts.length,49)
 assert.equal(data.tilts[0],-6)
 assert.equal(data.tilts.at(-1),6)
 assert.equal(data.delay,15)
 near(data.tumbleCd,3/Math.PI**2)
 assert.equal(data.helix.n,45)
 assert.ok(max(data.helix.maxError)<.003)
 assert.deepEqual(data.starts.map(p=>p[0]),[64094.95,64149.5])
 for(const [t,e,n,h] of data.starts){
  const fix=sample(rows,t),[x,z]=local(fix.lat,fix.lon)
  near(e,x*1000);near(n,-z*1000);near(h,sceneHeight(fix)*1000)
 }
 for(const group of Object.values(data.tests)){
  assert.equal(group.rows,484)
  assert.equal(group.controls,161)
  assert.equal(group.n,group.controls+6*group.rows*data.tilts.length)
  assert.ok(group.invalid>0&&group.invalid<group.n)
  assert.deepEqual(group.cases.map(p=>p.cap),clocks)
  for(const [i,c] of group.cases.entries()){
   if(i)assert.ok(norm(c)<=norm(group.cases[i-1])+.1)
   assert.ok(max(c.separate)<=norm(c)+.1&&max(c.noTilt)>=norm(c)-.1)
   const tilts=new Set()
   for(const [k,p] of c.pair.entries()){
    const [e,n]=data.targets[k]
    near(Math.hypot(p.east-e,p.north-n),p.miss,.02)
    assert.ok(p.sigma>=1&&p.sigma<=32)
    near(p.beta*data.tumbleCd,p.sigma,.00001)
    if(p.duration){
     assert.ok(p.glideBeta<=300&&p.hMin>=.25&&data.tilts.includes(p.tilt))
     assert.ok(c.cap===null||p.duration<=c.cap+.001)
     assert.ok(p.angle>0&&p.angle<=14)
     tilts.add(p.tilt)
    }else assert.equal(p.tilt,null)
   }
   assert.ok(tilts.size<=1)
  }
 }
 const hit=key=>data.tests[key].cases.find(r=>norm(r)<=500).cap
 assert.deepEqual(['analysis','radar','forecast'].map(w=>[hit('high-'+w),hit('later-'+w)]),
  [[240,60],[360,60],[240,240]])
})

test('the timing grid recovers the paired fits and discloses the effect of changing allowed lift',()=>{
 const list=data.scan
 assert.equal(list.length,29)
 assert.ok(list.every((r,i)=>!i||r.t>list[i-1].t))
 for(const [key,t] of [['high',64094.95],['later',64149.5]]){
  const r=list.find(row=>row.t===t)
  for(const [i,c] of r.cases.entries()){
   const ref=data.tests[key+'-analysis'].cases[i]
   assert.deepEqual(c.miss,ref.pair.map(p=>p.miss))
   assert.deepEqual(c.duration,ref.pair.map(p=>p.duration))
  }
 }
 for(const r of list){
  assert.deepEqual(r.cases.map(c=>c.cap),clocks)
  for(const [i,c] of r.cases.entries()){
   if(i)assert.ok(max(c.miss)<=max(r.cases[i-1].miss)+.1)
   assert.ok(max(c.noTilt)>=max(c.miss)-.1&&max(c.separate)<=max(c.miss)+.1)
  }
 }
 const within=(i,key='miss')=>list.filter(r=>max(r.cases[i][key])<=500)
 assert.deepEqual(clocks.map((_,i)=>within(i).length),[0,3,11,18,25,28,29])
 assert.deepEqual(within(1).map(r=>r.t),[64147.5,64149.5,64150])
 assert.equal(within(6,'noTilt').length,3)
 for(const q of data.vertical){
  const fix=trace.find(p=>p[0]===q.t)
  assert.equal(q.fpm,fix[11])
  assert.equal(fix[6],0)
  const base=q.reference||list.find(r=>r.t===q.t).cases.map(c=>c.miss)
  assert.deepEqual(q.miss.map(m=>max(m)<=500),base.map(m=>max(m)<=500))
 }
 assert.equal(data.vertical[0].fpm,1344)
})

test('all four 3D replays follow their independently integrated paths, including tilt zero and a late glide',()=>{
 for(const [run] of turnCases){
  assert.ok(options.find(([id])=>id===run))
  const s=readView('#view=fragments&longFall=1&piece=5&run='+run+'&t=64220',d)
  assert.equal(s.run,run)
  assert.deepEqual(readView(writeView(s,d),d),s)
  const model=turningModel(data,run)
  for(const [i,p] of model.children.entries()){
   assert.equal(p.id,[1,5][i])
   assert.ok(!('toward' in p))
   assert.ok(p.checkMetres<.01)
   const [e,n]=data.targets[i]
   near(Math.hypot(p.path.at(-1)[1]-e,p.path.at(-1)[2]-n),p.miss,.1)
   if(!p.ratio){
    assert.equal(p.id,1);assert.equal(run,'turnLater')
    assert.deepEqual(liftBounds(p),[]);continue
   }
   const [on,off]=liftBounds(p)
   assert.ok(steps(s,d).includes(on)&&steps(s,d).includes(off))
   assert.equal(liftPhase(p,on),'Gliding')
   assert.equal(liftPhase(p,off),p.touch===off?'':'Lift ended')
   assert.equal(p.flow.length,p.path.length)
   const a=rad*p.angle,f=(1-Math.tanh((p.angle-14)/6))/2
   const cl=f*5.2*Math.sin(a)+(1-f)*.95*Math.sin(2*a)
   const cd=f*.1+(5*f+(1-f)*1.9)*Math.sin(a)**2
   near(p.ratio,cl/cd)
   near(p.glideBeta,p.sigma/cd,.00001)
   if(p.cpChord)near(p.cpChord,.5-f*(.3-3.5*a*a)-(1-f)*.2*(1-2*a/Math.PI))
   if(run!=='turnLater'){
    const same=data.sensitivity.find(r=>r.wind==='analysis'&&r.tilt===p.tilt&&r.wait===15&&!r.offset)
    // Compare centimetres after rounding both independent integrations.
    near(Math.round(p.miss*100),Math.round(same.miss[i]*100),1)
    assert.deepEqual(p.path.filter(q=>q[0]<=15),data.replays.turnGlide[i].path.filter(q=>q[0]<=15))
   }
  }
  if(run==='turnLater'){
   assert.equal(recoveryState(model,64095).phase,'On aircraft')
   assert.equal(recoveryState(model,64165).phase,'Group 5 gliding')
   assert.equal(recoveryState(model,64225).phase,'Both tumbling')
  }
 }
})

test('the rendered plate and the acceleration reconstructed from positions have the same lift direction',()=>{
 for(const p of Object.values(data.replays).flat().filter(p=>p.ratio)){
  const up=new Vector3(0,1,0)
  const tilts=[],ratios=[]
  for(let j=1;j<p.path.length-1;j++){
   const [dt]=p.path[j]
   const [t0,...before]=p.path[j-1],[t1,...after]=p.path[j+1]
   if(dt<p.delay+8||dt>p.delay+p.duration-3||dt-t0!==2||t1-dt!==2)continue
   const [e,n,u]=p.flow[j]
   const forward=new Vector3(e,u,-n).normalize()
   const right=new Vector3().crossVectors(forward,up).normalize()
   const normal=new Vector3().crossVectors(right,forward)
   const expected=normal.clone().multiplyScalar(Math.cos(p.tilt*rad)).addScaledVector(right,Math.sin(p.tilt*rad))
   const q=flowPose(p,dt,0)
   near(new Vector3(0,1,0).applyQuaternion(q).dot(expected),1)
   near(new Vector3(0,0,-1).applyQuaternion(q).dot(forward),1)
   const obj=new Object3D()
   rotateFragment(obj,p,new Quaternion(),null,spinAxis(p.id),dt)
   near(new Vector3(0,0,-1).applyQuaternion(obj.quaternion).dot(expected),Math.sin(p.angle*rad))
   const [x,y,z]=before.map((v,k)=>(v+after[k]-2*p.path[j][k+1])/4)
   const force=new Vector3(x,z+9.80665,-y)
   tilts.push(Math.atan2(force.dot(right),force.dot(normal))/rad)
   ratios.push(force.dot(expected)/-force.dot(forward))
  }
  assert.ok(tilts.length>12)
  const mean=xs=>xs.reduce((x,y)=>x+y,0)/xs.length
  near(mean(tilts),p.tilt,.12)
  near(mean(ratios),p.ratio,.03)
 }
})
