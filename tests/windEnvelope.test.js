import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {checkWindPaths,windTrails,trailAt,windFrame,windPath,windEvents,worst,missAt,earlierMarkers} from '../src/windComparison.js'
import {readView,writeView} from '../src/view.js'

const read=path=>JSON.parse(readFileSync('public/'+path))
const study=read('data/wind-envelope.json'),raw=read('data/wind-trials.json')
const alt=earlierMarkers(read('data/recovery-check.json').groups)
const bounds=read('maps/bounds.json').area
const top=a=>Math.max(...a)
const event=name=>study.records.find(r=>r.name===name)
const close=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,a+' differs from '+b)
test('the same trial parameters are scored against all six landing offsets',()=>{
 assert.deepEqual(study.groups,[1,5])
 assert.deepEqual(study.records.map(r=>r.name),Object.keys(windEvents))
 assert.deepEqual(study.caps,[60,165,4500])
 assert.equal(study.trials,7*7*3*(161+484*49*10))
 assert.equal(study.excluded,raw.records.flatMap(r=>r.rows.flatMap(s=>s.excluded)).reduce((x,y)=>x+y,0))
 assert.deepEqual(study.targets,read('data/turning-glide.json').targets)
 for(const r of study.records){
  const row=raw.records.find(a=>a.name===r.name)
  assert.equal(row.t,r.t)
  assert.deepEqual(row.rows.map(d=>d.delay),study.delays)
  for(const [i,cases] of r.cases.entries()){
   for(const [j,c] of cases.entries()){
    const column=raw.caps.indexOf(study.caps[j])
    assert.deepEqual(c.grid,row.rows.map(d=>top(d.results[i][column].map(p=>p.error))))
    assert.ok(worst(c)<=Math.min(...c.grid))
    assert.ok(c.delay>=0&&c.delay<=30&&Math.abs(c.tilt)<=6)
    if(j)assert.ok(worst(c)<=worst(cases[j-1]))
    if(i)assert.ok(worst(c)>=worst(r.cases[0][j]))
    for(const [g,p] of c.pair.entries()){
     assert.ok(p.sigma>=1&&p.sigma<=32)
     const [x,y]=study.targets[g]
     assert.equal(p.points.length,3)
     close(top(p.points.map(([e,n])=>Math.hypot(e-x,n-y))),p.error,.008)
     assert.ok(p.duration>=0&&p.duration<=study.caps[j]+1e-6)
     if(p.duration){
      assert.ok(p.hMin>=study.floors[i])
      const a=p.angle*Math.PI/180,s=Math.sin(a)
      const f=.5*(1-Math.tanh((p.angle-14)/6))
      const cd=f*(.1+5*s*s)+(1-f)*1.9*s*s
      const cl=f*5.2*s+(1-f)*.95*Math.sin(2*a)
      close(p.ratio,cl/cd,1e-7)
      assert.ok(p.sigma/cd<=300.00001)
     }
     for(let w=0;w<3;w++)close(p.lift[w],Math.max(0,Math.min(p.duration,p.fall[w]-c.delay)),.002)
    }
   }
  }
 }
})

test('the same tracks give different answers under the two readings of Figure 4',()=>{
 const ranked=study.records.map(r=>r.cases[0].map(c=>Math.round(missAt(c,study.targets))))
 assert.deepEqual(ranked,[[12095,6124,652],[9203,3269,550],[6701,911,498],[5242,549,549],[871,523,523],[1026,766,679],[3169,1489,1355]])
 assert.deepEqual(study.records.map(r=>Math.round(missAt(r.cases[0][2],alt))).slice(0,6),[654,550,579,634,616,679])
 assert.ok(study.records.every(r=>missAt(r.cases[0][2],alt)>500))
 assert.equal(study.records.filter(r=>missAt(r.cases[0][2],study.targets)<=500).length,1)
 assert.ok(event('mayday').cases[0][2].pair[1].lift.some(v=>v>180))
 assert.ok(event('bank').cases[0][0].pair.every(p=>p.lift.every(v=>v<=60)))
})

test('full and magnified views contain the same recomputed endpoints, including after scrubbing back',()=>{
 for(const record of study.records){
  const paths=checkWindPaths(record,read(windPath(record.name)))
  assert.ok(record.quality.endpoint<.01)
  assert.ok(record.quality.peak<=2)
  assert.throws(()=>checkWindPaths(record,paths.slice(1)))
  assert.throws(()=>checkWindPaths(record,paths.toReversed()))
  for(const p of paths){
   assert.ok(p.every(([t,x,y,z],i)=>Number.isFinite(t+x+y+z)&&z>=0&&(!i||t>p[i-1][0])))
   assert.equal(p.at(-1)[3],0)
   assert.deepEqual(p[0],paths[0][0])
  }
  for(const c of record.cases.flat()){
   const trails=windTrails(c,paths)
   assert.equal(trails.length,6)
   for(const tr of trails){
    assert.ok(trailAt(tr,tr.touch).down)
    assert.deepEqual(trailAt(tr,0).pos,tr.path[0])
    const rewind=trailAt(tr,tr.touch/2)
    assert.ok(!rewind.down)
    assert.deepEqual(rewind.trail.at(-1),rewind.pos)
   }
   for(const view of ['map','1','5']){
    const f=windFrame(bounds,study.targets,trails,view,alt)
    assert.equal(f.group.length,view==='map'?6:3)
    assert.ok(f.scale*f.px>6)
    const inside=(e,n)=>assert.ok(f.x(e)>0&&f.x(e)<700&&f.y(n)>0&&f.y(n)<530)
    for(const tr of f.group){
     const data=view==='map'?tr.path:[tr.path.at(-1)]
     for(const [,e,n] of data)inside(e,n)
     for(const points of [alt,study.targets])inside(...points[tr.g])
    }
   }
  }
 }
})

test('the time, wind comparison, speed screen and map reading round-trip in shared URLs',()=>{
 const data={'wind-envelope':study}
 const s=readView('#view=analysis&section=windfit&windLimit=4500&windMinimum=10&windCase=mayday&windView=5&windElapsed=27.125&windMarkers=fixed',data)
 assert.equal(s.windView,'5')
 assert.equal(s.windCase,'mayday')
 assert.equal(s.windElapsed,27.125)
 assert.equal(s.windLimit,4500)
 assert.equal(s.windMinimum,10)
 assert.equal(s.windMarkers,'fixed')
 assert.deepEqual(readView(writeView(s,data),data),s)
 assert.deepEqual(readView('#view=analysis&windCase=constructor&windView=2&windLimit=1&windMinimum=0&windElapsed=1e6&windMarkers=path',data),readView('#view=analysis',data))
})
