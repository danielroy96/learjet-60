import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,FREEZE,NIC,END} from '../src/data.js'
import {performanceAt} from '../src/performance.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json','utf8'))
const h=read('height-mode')
const rows=derive(read('a9ab17').trace)
const at=t=>rows.find(p=>p.t===t)
const near=(x,y,tol)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y)

test('the pressure tail and blank positions match consecutive archive coordinates',()=>{
 assert.equal(h.report,'https://www.flyrealtraffic.com/analysis/?p=efff00115952b572d7409033')
 const {plateau,last}=read('comparison')
 const {pressure,derived,fr24}=h
 assert.equal(fr24.length,18)
 assert.equal(pressure.count,plateau.count)
 assert.equal(pressure.ft,plateau.altitude)
 assert.equal(pressure.ft,8750)
 const held=fr24.slice(0,plateau.count),blank=fr24.slice(plateau.count)
 assert.ok(held.every(p=>p.held))
 assert.equal(blank.length,14)
 assert.ok(blank.every(p=>!p.held))
 near(held[0].t,plateau.first,.00051)
 near(held.at(-1).t,plateau.last,.00051)
 near(blank.at(-1).t,last.latitude,.00051)
 assert.deepEqual(fr24.map(p=>p.archive),rows.filter(p=>p.t>=FREEZE && p.t<=64171.64).map(p=>p.t))
 assert.deepEqual(pressure.matches.map(p=>p.archive),held.map(p=>p.archive))
 assert.equal(pressure.first,pressure.matches[0].t)
 assert.equal(pressure.last,pressure.matches.at(-1).t)
 assert.ok(pressure.matches.every(p=>p.nic===9))
 assert.equal(pressure.lastNic,9)
 assert.equal(derived.ft,7825)
 assert.equal(derived.ft,pressure.ft+derived.offsetFt)
 assert.ok(pressure.last<derived.last && derived.last<h.direct[0].t)
 assert.ok(fr24.every(p=>at(p.archive).baro===pressure.ft))
 assert.ok(fr24.at(-1).archive<END)
})

test('five direct geometric positions match the archive, including the first blank pressure row',()=>{
 const {direct,fr24,pressure,quality}=h
 assert.equal(direct.length,5)
 assert.equal(direct[0].archive,fr24.find(p=>!p.held).archive)
 assert.deepEqual(direct.map(p=>at(p.archive).geo),[7450,6525,5800,4850,3925])
 assert.equal(at(direct[0].archive).qualityTime,64163.66)
 assert.ok(direct[0].archive<NIC && at(direct[0].archive).nic===9)
 assert.ok(direct.at(-1).archive<END)
 for(const list of [pressure.matches,direct,fr24]){
  for(const [i,p] of list.entries()){
   assert.ok(i===0 || (p.t>list[i-1].t && p.archive>list[i-1].archive))
   assert.ok(Math.abs(p.archive-p.t)<1)
   assert.equal(p.separationM,0)
   assert.ok(Object.keys(p).every(k=>['t','archive','separationM','held','heightDeltaFt','nic'].includes(k)))
  }
 }
 for(const p of direct){
  assert.ok(fr24.some(q=>q.archive===p.archive && !q.held))
  assert.ok(Math.abs(p.archive-p.t)<.022)
  assert.equal(p.heightDeltaFt,0)
  assert.equal(p.nic,0)
 }
 assert.equal(quality.positiveRadiusRows,2)
 assert.ok(quality.t>direct[1].t && quality.t<direct[2].t)
 assert.deepEqual([quality.nacp,quality.gva],[10,2])
})

test('paired height loss and fitted slopes reproduce independently on both clocks',()=>{
 const z=h.direct.map(p=>at(p.archive).geo)
 assert.equal(h.descent.lossFt,z[0]-z.at(-1))
 assert.equal(h.descent.lossFt,3525)
 for(const [key,name] of [['t','report'],['archive','archive']]){
  const times=h.direct.map(p=>p[key])
  const stats=h.descent[name]
  near(stats.elapsed,times.at(-1)-times[0],1e-9)
  near(stats.downMps,h.descent.lossFt*.3048/stats.elapsed,.0051)
  // An equivalent slope uses pairwise differences and no time origin.
  let cross=0,square=0
  for(const [i,t] of times.entries())for(const [j,u] of times.entries()){
   cross+=(t-u)*(z[i]-z[j])
   square+=(t-u)**2
  }
  near(stats.fitMps,-.3048*cross/square,.0051)
  assert.ok(stats.fitMps>279 && stats.fitMps<283)
 }
})

test('a constant descent speed fitted to the five direct heights changes the late exposure estimates',()=>{
 const d={rows,air:read('air')}
 const releases=read('drift').scenarios.main.filter(q=>q.release>=h.direct[0].archive &&
                                                         q.release<=h.direct.at(-1).archive)
 releases.sort((a,b)=>a.release-b.release)
 assert.deepEqual(releases.map(q=>q.id),[8,6,7])
 for(const [i,q] of releases.entries()){
  const a=performanceAt(d,q.release)
  const tas=Math.hypot(a.horizontal,-h.descent.report.fitMps-a.up)
  near(a.q,[50.65,50.82,50.17][i],.006)
  near(.5*a.density*tas**2/1000,[46.18,46.30,46.45][i],.006)
  near(tas/Math.sqrt(1.4*287.05*a.temp),[.910,.907,.905][i],.0006)
 }
})

test('the separate rate sources and saturation times are not conflated',()=>{
 const {baroRate:b,geometricRate:g,firstLimit:f}=h.fields
 assert.equal(f.archiveGeometric,rows.find(p=>p.grate===-32640).t)
 assert.equal(f.archiveBaro,rows.find(p=>p.rate===-32640 && !(p.flags&4)).t)
 assert.ok(f.fr24<f.report && f.report<f.archiveGeometric && f.archiveGeometric<f.archiveBaro)
 assert.equal(f.report,g.firstLimit)
 assert.ok(g.lastUnsaturated<g.firstLimit)
 assert.deepEqual([b.late,b.df17,b.df18,b.atLimit,b.firstLimit],[54,0,54,0,null])
 assert.deepEqual([g.late,g.df17,g.df18,g.atLimit],[130,130,0,35])
 assert.deepEqual(g.crest.map(p=>p.count),[3,4])
 assert.ok(g.crest[0].mean>g.crest[1].mean && g.crest[1].mean>0)
 assert.ok(b.last<g.firstLimit && g.last>h.direct.at(-1).t)
})

test('the field audit distinguishes a blank instrument field from a recorded zero',()=>{
 const {fields:f}=h
 assert.deepEqual([f.messages,f.positions,f.aggregates,f.derived],[5211,1542,587,2334])
 assert.equal(f.commB,4)
 assert.equal(f.advisories,0)
 for(const set of [f.raw,f.merged]){
  for(const key of ['ias','tas','mach','roll','trr','mhdg','amcp','afms','nqnh','nhdg','nmod'])
   assert.equal(set[key],0)
 }
 for(const key of ['gs_cb','trk_cb','vs_baro60','vs_inert60','ra','ra_ara','ra_threat','metsrc'])
  assert.equal(f.raw[key],0)
})
