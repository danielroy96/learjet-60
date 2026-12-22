import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive, local, motion, parts, sample, sceneHeight} from '../src/data.js'

const load=name=>JSON.parse(readFileSync('public/data/'+name+'.json','utf8'))
const d=load('elevator-split')
const {cases:c,noLift}=d
const {staged,early,late}=c
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,String(a)+' vs '+b)
const misses=row=>row.children.map(q=>q.miss)
const splitPoint=row=>[row.split-row.release,row.eastAtSplit,row.northAtSplit,row.heightAtSplit]
const plotted=['staged','early','late','bothTumble','dragOnly']

test('direct releases agree with the recorded aircraft state and the existing paired fit',()=>{
 const rows=derive(load('a9ab17').trace)
 const {latePair}=load('elevator').pair
 near(d.late-d.early,54.55)
 for(const row of [early,late]){
  const fix=sample(rows,row.release)
  const [x,z]=local(fix.lat,fix.lon)
  const track=fix.track*Math.PI/180, speed=fix.gs*1852/3600
  near(row.eastAtSplit,x*1000)
  near(row.northAtSplit,-z*1000)
  near(row.heightAtSplit,sceneHeight(fix)*1000)
  near(row.velocityAtSplit[0],speed*Math.sin(track))
  near(row.velocityAtSplit[1],speed*Math.cos(track))
  near(row.velocityAtSplit[2],motion(rows,row.release).vz)
  near(row.qSplit,row.qRelease)
  assert.equal(row.split,row.release)
  assert.deepEqual(row.parent,[])
 }
 for(const [i,piece] of latePair.entries()){
  const q=late.children[i]
  assert.equal(q.id,piece.id)
  near(late.release,piece.release)
  near(q.beta,piece.beta,.0005)
  near(q.touch,piece.touch,.01)
  near(q.miss,piece.miss,.1)
  near(d.beta[i],q.beta)
  near(early.children[i].beta,q.beta)
  near(staged.children[i].beta,q.beta)
 }
})

test('mass, reference area, lift polar and dynamic pressure use consistent SI units',()=>{
 near(d.sigmaParent,(1-d.fraction)*d.sigma[0]+d.fraction*d.sigma[1])
 near(d.tumbleCd,3/Math.PI**2)
 for(const row of [...Object.values(c),noLift]){
  if(row.delay){
   near(row.initialBeta*d.tumbleCd,d.sigmaParent)
   near(row.glideBeta*row.cd,d.sigmaParent)
   near(row.ratio,row.cl/row.cd)
   if(row.cl>0){
    const a=row.angle*Math.PI/180
    const cl=Math.sin(a)*Math.cos(a)*(1.59*Math.cos(a)+Math.PI*Math.sin(a))
    near(row.cl,cl)
    near(row.cd,(row===c.rougher ? .020 : .015)+.53*cl**2)
   }
  }
  if(row===noLift)continue
  near(row.qSplit,.5*row.densityAtSplit*Math.hypot(...row.relativeAtSplit)**2/1000)
  near(row.split,row.release+row.delay+row.duration)
  assert.deepEqual(row.children.map(p=>p.id),[1,5])
  for(const [i,piece] of row.children.entries()){
   const {x,z}=parts[piece.id-1]
   near(d.targets[i][0],1000*x)
   near(d.targets[i][1],-1000*z)
   near(piece.miss,Math.hypot(piece.east-1000*x,piece.north+1000*z))
   near(piece.sigma,d.sigma[i])
   near(piece.beta*piece.cd,piece.sigma)
   assert.ok(piece.touch>row.split&&piece.touch<=19*3600)
  }
 }
 near(staged.qSplit/staged.qRelease,.0553,.0001)
})

test('the prescribed division occurs during nearly steady flight of the parent',()=>{
 const q=1000*staged.qSplit
 near(q*Math.hypot(staged.cl,staged.cd),51.50,.005)
 near(d.sigmaParent*9.80665,51.44,.005)
 const bearing=staged.bearing*Math.PI/180
 const [e,n,h]=staged.relativeAtSplit
 const east=Math.sin(bearing), north=Math.cos(bearing)
 const normal=[-h*east,-h*north,e*east+n*north]
 const force=normal.map((v,i)=>staged.cl*v/Math.hypot(...normal)-
                          staged.cd*staged.relativeAtSplit[i]/Math.hypot(e,n,h))
 const acceleration=force.map((v,i)=>q*v/d.sigmaParent-(i===2 ? 9.80665 : 0))
 near(Math.hypot(...acceleration),.0515,.0001)
})

function checkTrace(path,start,end){
 assert.ok(path.length>2)
 near(path[0][0],start)
 near(path.at(-1)[0],end,.00051)
 for(const [i,point] of path.entries()){
  assert.equal(point.length,4)
  assert.ok(point.every(Number.isFinite))
  assert.ok(point[3]>=0)
  if(!i)continue
  const dt=point[0]-path[i-1][0]
  assert.ok(dt>0)
  if(path[i-1][0]-start<20)assert.ok(dt<=1)
 }
}

test('the plotted tracks share one clock and position at each branch, through first ground contact',()=>{
 for(const name of plotted){
  const row=c[name], [first,second]=row.children
  if(row.delay){
   checkTrace(row.parent,0,row.split-row.release)
   assert.deepEqual(row.parent[0],early.children[0].path[0])
   assert.ok(row.parent.some(p=>p[0]===row.delay))
   assert.deepEqual(row.parent.at(-1),first.path[0])
  }
  assert.deepEqual(first.path[0],second.path[0])
  first.path[0].forEach((v,i)=>near(v,splitPoint(row)[i],.051))
  for(const piece of row.children){
   checkTrace(piece.path,row.split-row.release,piece.touch-row.release)
   const [,east,north,h]=piece.path.at(-1)
   near(east,piece.east,.051)
   near(north,piece.north,.051)
   assert.equal(h,0)
  }
 }
 assert.deepEqual(staged.parent,c.bothTumble.parent)
 checkTrace(noLift.parent,0,noLift.touch-noLift.release)
 assert.equal(noLift.parent.at(-1)[3],0)
 const onset=r=>r.parent.filter(p=>p[0]<=staged.delay)
 assert.deepEqual(onset(staged),onset(noLift))
 assert.deepEqual(onset(staged),onset(c.dragOnly))
})

test('fixed settings distinguish sustained lift, drag and wind effects without retuning',()=>{
 assert.ok(misses(early).every(v=>v>10000))
 assert.ok(misses(late).every(v=>v<150))
 assert.ok(misses(staged).every(v=>v>300&&v<350))
 assert.ok(misses(c.dragOnly).every(v=>v>12000))
 near(c.dragOnly.initialBeta,c.dragOnly.glideBeta)
 near(noLift.glideBeta,staged.glideBeta)
 near(noLift.ratio,0)
 assert.equal(noLift.split,null)
 assert.deepEqual(noLift.children,[])
 near(staged.split-noLift.touch,129.19,.01)
 for(const row of [c.bothTumble,c.lateBothTumble]){
  assert.ok(misses(row).every(v=>v>2500))
  row.children.forEach(p=>near(p.cd,d.tumbleCd))
 }
 for(const [i,row] of [c.middleTumbles,c.outboardTumbles].entries()){
  near(misses(row)[i],misses(c.bothTumble)[i])
  near(misses(row)[1-i],misses(staged)[1-i])
 }
 for(const [base,less,turn1,turn5] of [[staged,c.lessAligned,c.turn1,c.turn5],
                                      [late,c.lateLessAligned,c.lateTurn1,c.lateTurn5]]){
  near(less.children[1].cd,2*base.children[1].cd)
  near(misses(less)[0],misses(base)[0])
  assert.ok(misses(less)[1]>500)
  for(const row of [turn1,turn5]){
   near(row.turnStartCd,staged.cd)
   near(misses(row)[1],misses(base)[1])
   assert.notEqual(misses(row)[0],misses(base)[0])
  }
 }
 for(const row of [c.left,c.right,c.sooner,c.later,c.rougher,c.forecast,c.radar,c.lateForecast,c.lateRadar]){
  assert.ok(Math.max(...misses(row))>500)
  row.children.forEach((p,i)=>near(p.beta,d.beta[i]))
 }
})

test('RK4 and a shorter maximum DOP853 step reproduce the split and both contacts',()=>{
 for(const key of ['rk4','refined']){
  const v=d.validation[key]
  assert.equal(v.contactM.length,2)
  assert.equal(v.contactS.length,2)
  for(const m of [v.splitM,...v.contactM])assert.ok(m>=0&&m<.001)
  for(const s of v.contactS)assert.ok(s>=0&&s<.00001)
 }
})
