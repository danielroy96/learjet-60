import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,radarSection,END,PEAK,sample,ORIGIN,motion} from '../src/data.js'
import {mapError,markers} from '../src/timeCheck.js'
import {conditionsAt} from '../src/observations.js'
const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const rows=derive(json('a9ab17').trace)

test('all published time and position comparisons reproduce the fitted NTSB maps',()=>{
 const table=readFileSync('docs/time-check.md','utf8').split('\n').filter(l=>/^\| [123] \| 17:/.test(l))
 assert.equal(table.length,markers.length)
 markers.forEach((mark,index)=>{
   const ref=table[index].split('|').slice(4,7).map(Number)
   assert.deepEqual([0,-9.25,9.25].map(delta=>+mapError(rows,mark,delta).toFixed(1)),ref)
 })
 assert.ok(markers.slice(5).every(m=>mapError(rows,m)<2.1&&mapError(rows,m,-9.25)>38.8))
 assert.ok(Math.abs(motion(rows,64109).vr+10863)<1)
})
test('17:48:17 position uses its own radar section, nearest height, ray times and lightning',()=>{
 const section=json('section')
 assert.equal(radarSection(section,63599),null)
 assert.equal(radarSection(section,END),section.at(-1))
 const near=radarSection(section,PEAK)
 assert.equal(near,section[497])
 assert.deepEqual(near[7],[39189,57,641691])
 assert.deepEqual(near.reduce((a,b)=>a[1]>=b[1]?a:b),[11681,94,640298])
 assert.equal(radarSection(section,64077)[1][1],112)
 const p=sample(rows,Math.round(PEAK))
 assert.equal(json('lightning').filter(([t,x,y])=>t>=63840&&t<64140&&Math.hypot((x-p.lat)*110.8,(y-p.lon)*99.6)<=10).length,14)
})
test('minute weather records are sequential and SIGMET 45E contains the final segment',()=>{
 const d=json('observations')
 assert.deepEqual([d.observations,d.minutes,d.reports,d.advisories,d.forecasts].map(v=>v.length),[20,150,16,4,2])
 assert.ok(d.minutes.every((r,i)=>r.t===57600+i*60&&r.station==='KDJT'))
 assert.equal(conditionsAt(d,64140).windDeg,86)
 assert.equal(conditionsAt(d,END).gustKt,20)
 assert.equal(conditionsAt(d,63000).gustKt,33)
 assert.equal(d.reports.find(r=>r.aircraft==='LJ60').t,63900)
 const ad=d.advisories.find(a=>a.t<=END&&a.end>END)
 assert.equal(ad.label,'Convective SIGMET 45E')
 const inside=(x,y)=>ad.polygon.slice(1).filter(([a,b],i)=>{
  const [c,d]=ad.polygon[i]
  return (y>b)!==(y>d)&&x<(c-a)*(y-b)/(d-b)+a
 }).length%2===1
 assert.ok(inside(ORIGIN[1],ORIGIN[0]))
 assert.ok(rows.filter(p=>p.t>=63849).every(p=>inside(p.lon,p.lat)))
})
