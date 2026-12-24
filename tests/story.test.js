import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END,FREEZE} from '../src/data.js'
import {withGlides} from '../src/drift.js'
import {names,sourcePath} from '../src/inputs.js'
import {isChapter,studies} from '../src/questions.js'
import {causes,flightMarks,highPoint,separationTests,storyFacts,storySeries,strongestEcho,faaRecords} from '../src/story.js'

const read=path=>JSON.parse(readFileSync(new URL('../public/'+path,import.meta.url)))
const d=Object.fromEntries(names.map(k=>[k,read(sourcePath(k))]))
d.rows=derive(d.a9ab17.trace)
d.elevator=withGlides(d.elevator,d['glide-check'],d['changing-drag'],d['glide-duration'],d['plate-replay'],d['turning-glide'])
const f=storyFacts(d)
const near=(a,b,tol)=>assert.ok(Math.abs(a-b)<=tol,a+' differs from '+b)

test('the headline figures follow the archived positions',()=>{
 assert.deepEqual([f.high.geo,f.high.baro,f.last.geo,f.last.baro],[37325,35450,325,8750])
 assert.equal(f.fall.dh,-37000);near(f.fall.dt,77.8,.001)
 assert.equal(f.early.dh,-2925);near(f.early.dt,21.05,.001);near(f.early.change,.6,.001)
 assert.equal(f.final.dh,-9150);near(f.final.dt,9.69,.001)
 assert.equal(f.shortfall,1550)
 assert.equal(37000-f.high.baro,f.shortfall)
})
test('the speed, load and weather figures keep their published values',()=>{
 near(f.mach.high,.74,.005);near(f.mach.call,.876,.001);assert.equal(f.mach.crossed,64111)
 near(f.pressure.ratio,3.2,.01)
 near(f.load.range[0],.48,.005);near(f.load.range[1],.52,.005)
 near(f.flash.km,4.67,.005);near(f.flash.before,2.82,.005)
 assert.equal(f.echo,27)
 near(f.nose.down,19.2,.05);assert.equal(f.nose.seconds,17);near(f.nose.trim,2.17,.005)
 assert.deepEqual(f.ident,[64129.82,64155.53])
 // The text says that neither a gust alone nor a deep stall fits.
 const score=k=>d['pitch-model'].cases.find(p=>p.name===k).score
 assert.ok(score('gust')>100*score('ramp'))
 const upset=k=>d['lift-history'].scenarios.find(p=>p.name===k).score
 assert.ok(upset('stall-2')>10*upset('progressive'))
 assert.deepEqual(f.climb,[1200,496])
 assert.deepEqual(f.swings.map(p=>[p.rate.lo,p.rate.hi]),[[-320,448],[-640,768],[-1088,1280]])
 assert.equal(f.altitudeRange,150)
 // Each interval swings further than the one before, which the text states.
 for(let i=1;i<f.swings.length;i++)assert.ok(f.swings[i].rate.hi-f.swings[i].rate.lo>f.swings[i-1].rate.hi-f.swings[i-1].rate.lo)
})
test('the separation result and its counterexamples are both present',()=>{
 assert.equal(f.release,64149.5)
 assert.ok(f.misses.later.every(m=>m<150));assert.ok(f.misses.high.every(m=>m>5000))
 const rows=separationTests(f)
 assert.deepEqual(rows.map(r=>r.later),[true,true,true,true,false,false])
 assert.equal(f.tests.short.count,3);assert.equal(f.tests.short.total,29);assert.ok(f.tests.short.first>64145)
 assert.equal(f.tests.long,165)
 assert.ok(f.tests.split.every(m=>m<500))
 assert.equal(causes(f).length,3)
 for(const row of rows)assert.ok(studies.has(row.study)||isChapter(row.study),row.study)
})
test('the constants quoted from other records match them',()=>{
 const doc=readFileSync(new URL('../docs/mrms.md',import.meta.url),'utf8')
 assert.ok(doc.includes(String(strongestEcho.dbz)))
 // The record gives this level in kilometres.
 const feet=[3500,4500].map(m=>(Math.round(m/.3048/100)*100).toLocaleString('en-US')).join(' to ')
 assert.equal(strongestEcho.feet,feet)
 const records=readFileSync(new URL('../docs/elevator-records.md',import.meta.url),'utf8')
 for(const n of Object.values(faaRecords))assert.ok(records.includes(String(n)),String(n))
})
test('charts run in time order and marks fall inside them',()=>{
 const series=storySeries(d,f)
 for(const [name,points] of Object.entries(series)){
  assert.ok(points.length>10,name)
  assert.ok(points.every((p,i)=>p.every(Number.isFinite)&&(!i||p[0]>points[i-1][0])),name)
 }
 const marks=flightMarks(f,false)
 assert.deepEqual(marks.map(m=>m.t),marks.map(m=>m.t).toSorted((a,b)=>a-b))
 assert.equal(marks[1].t,highPoint);assert.equal(marks.at(-1).t,END)
 // The held field starts at the freeze and never changes again.
 assert.ok(series.finalBaro.filter(p=>p[0]>=FREEZE).every(p=>p[1]===8750))
})
