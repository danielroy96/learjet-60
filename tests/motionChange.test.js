import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'))
const d = read('motion-change'), trace = read('a9ab17').trace
const near = (x,y,tolerance=.000051) => assert.ok(Math.abs(x-y)<tolerance,x+' vs '+y)
const dot = (a,b) => a.reduce((z,v,i)=>z+v*b[i],0)
const mean = a => a.reduce((x,y)=>x+y,0)/a.length
const points = (t,w) => trace.filter(r=>Math.abs(r[0]-t)<=w)

// Independent of the Python refits. Orthonormalise the design columns and use
// the diagonal of the projection matrix to get the deleted residuals (PRESS).
function error(dt,values,position,model){
 const basis = [dt.map(()=>1),dt]
 if(position) basis.push(dt.map(t=>t*t))
 const degree = position ? 2 : 1
 if(model!=='joined') basis.push(dt.map(t=>t**(degree+1)))
 if(model!=='smooth') basis.push(dt.map(t=>Math.max(0,t)**degree))
 const q=[]
 for(let v of basis){
  for(const u of q){
   const scale=dot(v,u)
   v=v.map((x,i)=>x-u[i]*scale)
  }
  const length=Math.sqrt(dot(v,v))
  assert.ok(length>1e-9)
  q.push(v.map(x=>x/length))
 }
 const coef=q.map(b=>dot(b,values))
 const squares=values.map((v,i)=>{
  const row=q.map(b=>b[i])
  return ((v-dot(row,coef))/(1-dot(row,row)))**2
 })
 return Math.sqrt(mean(squares))
}

function recompute(center,fixes,model){
 const dt=fixes.map(r=>r[0]-center)
 const speed=error(dt,fixes.map(r=>r[4]),false,model)
 const track=error(dt,fixes.map(r=>r[5]),false,model)
 const height=error(dt,fixes.map(r=>r[10]*.3048),true,model)
 const east=error(dt,fixes.map(r=>(r[2]-fixes[0][2])*99584),true,model)
 const north=error(dt,fixes.map(r=>(r[1]-fixes[0][1])*110798),true,model)
 return [speed,track,height,Math.hypot(east,north)]
}

test('trial times come from the recovery fits and the crest lacks earlier samples',()=>{
 const separate=read('drift').scenarios.main, pair=read('elevator').pair
 assert.equal(d.times.middle,separate.find(p=>p.id===1).release)
 assert.equal(d.times.outboard,separate.find(p=>p.id===5).release)
 assert.ok(pair.latePair.every(p=>p.release===d.times.shared))
 assert.ok(pair.earlyPair.every(p=>p.release===d.times.early))
 assert.deepEqual(d.widths,[4,6,8])
 assert.equal(d.frShifts[0],read('comparison').final[3])
 for(const [key,time] of Object.entries(d.times)){
  const i=trace.findIndex(r=>r[0]>=time)
  assert.deepEqual(d.checks[key].bracket,[trace[i-1][0],trace[i][0]])
  for(const w of d.widths){
   const fixes=points(time,w), check=d.checks[key][w]
   const n=fixes.filter(r=>r[0]<time).length
   assert.deepEqual(check.counts,[n,fixes.length-n])
   for(const values of [check.frRatios,check.frCombinedRatios]){
    assert.equal(values.length,d.frShifts.length)
    assert.ok(values.every(a=>a.length===2 && a.every(v=>Number.isFinite(v) && v>0)))
   }
   if(key==='early'){
    assert.equal(n,2)
    near(trace[i-2][0]-trace[i-3][0],12.44)
    assert.ok(!('synthetic' in check))
   }else{
    assert.equal(check.repeatedPairs,fixes.filter((r,j)=>j>0 &&
     r[4]===fixes[j-1][4] && r[5]===fixes[j-1][5]).length)
    const mixed=recompute(time,fixes,'combined')
    const smooth=recompute(time,fixes,'smooth')
    mixed.forEach((value,j)=>near(value/smooth[j],check.combinedRatios[j]))
   }
  }
 }
})

test('reproduce all local slopes and both errors from raw coordinates, height, speed and track',()=>{
 assert.deepEqual(d.channels,['speed','track','height','position'])
 assert.equal(d.end-d.start,28)
 assert.equal(d.step,.25)
 assert.equal(d.columns.length,16)
 for(const w of d.widths){
  assert.equal(d.rows[w].length,1+(d.end-d.start)/d.step)
  d.rows[w].forEach((row,k)=>{
   const center=d.start+k*d.step, fixes=points(center,w)
   assert.equal(row.length,d.columns.length)
   for(const j of [0,1]){
    const side=fixes.filter(r=>j?r[0]>=center:r[0]<center)
    assert.equal(side.length,row[j])
    assert.ok(side.length>=5)
    const mt=mean(side.map(r=>r[0]))
    const dt=side.map(r=>r[0]-mt)
    const slope=f=>dot(dt,side.map(f))/dot(dt,dt)
    near(row[2+j],slope(r=>r[4]))
    near(row[4+j],slope(r=>r[5]))
    near(row[6+j],slope(r=>-r[10]*.3048))
   }
   for(const [m,name] of ['smooth','joined'].entries()){
    recompute(center,fixes,name).forEach((value,j)=>{
     near(row[8+2*j+m],value)
     assert.ok(value>0)
    })
   }
  })
 }
})

test('actual sample times recover noiseless smooth curves and known changes in slope or acceleration',()=>{
 for(const key of ['middle','shared','outboard']){
  const c=d.times[key]
  for(const w of d.widths){
   const dt=points(c,w).map(r=>r[0]-c)
   const synthetic=d.checks[key][w].synthetic
   // Remove the common background polynomial. Both fits reproduce it exactly.
   const signals=[t=>t*t/2,t=>Math.max(t,0),t=>t**3/6,t=>Math.max(t,0)**2/2]
   signals.forEach((f,j)=>{
    for(const [m,name] of ['smooth','joined'].entries()){
     const value=error(dt,dt.map(f),j>=2,name)
     near(value,synthetic[j][m],.0000051)
     if(m===j%2) assert.ok(value<1e-8)
     else assert.ok(value>.01)
    }
   })
  }
 }
})
