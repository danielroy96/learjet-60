import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,sample,clock,END,START,PEAK,NIC,FREEZE,MAXRATE,parts,turn,events,motion,atmosphere,local} from '../src/data.js'
const json=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const raw=json('a9ab17'),rows=derive(raw.trace)
test('flight identity, boundaries and archive clock',()=>{
 assert.equal(raw.r,'N722BD')
 assert.equal(new Date(raw.timestamp*1000).toISOString(),'2026-11-01T00:00:00.000Z')
 assert.equal(rows.length,833)
 assert.equal(rows[0].t,START)
 assert.equal(rows.at(-1).t,END)
 assert.equal(clock(END,false,true),'12:49:32.75')
 assert.equal(clock(END,true,true),'17:49:32.75')
 assert.ok(events.every((e,i)=>!i||events[i-1][0]<e[0]))
 assert.ok(rows.every((e,i)=>!i||rows[i-1].t<e.t))
})
test('all received fixes exactly recoverable, midpoints marked interpolated',()=>{
 rows.forEach((p,i)=>{
  assert.equal(sample(rows,p.t),p)
  if(i>0){
   const q=sample(rows,(rows[i-1].t+p.t)/2)
   assert.equal(q.exact,false)
   assert.ok(Math.abs(q.lat-(p.lat+rows[i-1].lat)/2)<1e-9)
  }
 })
})
test('azimuth interpolation crosses north by the short arc',()=>{
 assert.equal(sample([{t:0,track:358},{t:2,track:2}],1).track,0)
})
test('distinct altitude channels and clipping',()=>{
 assert.equal(sample(rows,PEAK).baro,35450)
 assert.equal(sample(rows,PEAK).geo,37300)
 assert.equal(rows.at(-1).geo,325)
 assert.ok(rows.filter(p=>p.t>=FREEZE).every(p=>p.baro===8750))
 assert.ok(rows.filter(p=>p.t>=MAXRATE).every(p=>p.rate===-32640))
 assert.equal(rows.find(p=>p.t>64080&&p.nic===0).t,NIC)
 assert.ok(motion(rows,END,10).vr < -50000)
 assert.equal(motion(rows,START).vr,null)
})
test('site distances and model sanity',()=>{
 const [x,z]=local(rows.at(-1).lat,rows.at(-1).lon)
 assert.ok(Math.abs(Math.hypot(x,z)*1000-44)<1)
 assert.equal(parts.length,8)
 assert.ok(Math.abs(parts[1].mi-4.2)<.1)
 assert.ok(Math.abs(turn(60).load-2)<1e-6)
 assert.ok(atmosphere(json('profile'),37300,447.8,99.2).temp<-47)
})
test('weather samples cover the final interval',()=>{
 assert.equal(json('section').length,573)
 assert.equal(json('section')[477][1][1],112)
 assert.equal(json('lightning').length,68)
 for(let name of ['extra','early','prior','radar','ir0','ir1'])
 assert.equal(readFileSync('public/data/'+name+'.bin').length,640*512)
})
test('true map scale, ground datum and aircraft length',async()=>{
 const {sceneHeight}=await import('../src/data.js')
 assert.ok(Math.abs(sceneHeight(rows.at(-1))*1000-122.2248)<.001)
 const {readFileSync}=await import('node:fs')
 assert.match(readFileSync('src/scene.js','utf8'),/jet.scale.setScalar\(\.001\)/)
})
