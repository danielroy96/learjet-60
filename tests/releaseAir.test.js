import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END} from '../src/data.js'
import {options,withGlides} from '../src/drift.js'
import {estimateAir,releaseAir} from '../src/releaseAir.js'
import {readView,writeView} from '../src/view.js'
import {airComparison} from '../src/operating.js'
const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(read('a9ab17').trace),air:read('air'),drift:read('drift'),'group-releases':read('group-releases'),
 'forecast-check':read('forecast-check'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}
import {directTrend} from '../src/releaseAir.js'
import {lateReports,nearestLate} from '../src/heightMessages.js'
import {fixMarkers} from '../src/releaseFixes.js'
d['height-mode']=read('height-mode')

const r2=n=>+n.toFixed(2)
const conditions=(run='main',airRange='timing')=>releaseAir({run,airRange},d)
test('exposure uses the selected times of all 49 models and ends with the last archived fix',()=>{
 const rows=options.flatMap(([run])=>conditions(run))
 assert.equal(rows.length,392)
 assert.deepEqual(['pressureHeld','unknown','usesUnknown','shortened'].map(k=>rows.filter(a=>a.base[k]).length),[138,121,143,7])
 assert.equal(rows.filter(a=>a.alternative).length,120)
 for(const {t,n,base:b,mach,q} of rows){
  assert.equal(t,b.t)
  assert.ok(b.finalReport<=END&&b.finalReport>=t)
  assert.ok(b.tas>0&&b.mach>0&&b.q>0)
  assert.ok(Math.abs(b.q-.0005*b.density*b.tas*b.tas)<1e-10)
  if(n){
   assert.ok(mach[0]<=b.mach&&b.mach<=mach[1])
   assert.ok(q[0]<=b.q&&b.q<=q[1])
  }else assert.equal(q,null)
 }
 const last=estimateAir(d,END)
 assert.equal(last.shortened,true)
 assert.equal(last.span,2.5)
 assert.equal(estimateAir(d,END+.1),null)
})
test('sensitivity ranges sample each qualifying quarter-second and keep the same pressure scale',()=>{
 const rows=conditions()
 assert.deepEqual(rows.map(a=>a.id),[1,5,2,4,3,8,6,7])
 assert.deepEqual(rows.map(a=>a.n),[22,30,18,21,20,40,15,15])
 assert.deepEqual(rows.map(a=>r2(a.base.q)),[28.49,29.09,35.79,38.18,38.12,50.65,50.82,50.17])
 assert.deepEqual(rows.map(a=>a.q.map(r2)),[[26.86,30.51],[27.31,34.7],[33.24,38.18],[34.87,40.89],[35.79,40.89],[41.47,55.08],[44.28,54.4],[47.66,54.4]])
 assert.deepEqual(rows.filter(a=>a.base.unknown).map(a=>a.id),[8,6,7])
 for(const row of conditions('main','slope')){
  assert.equal(row.n,5)
  assert.ok(row.base.q>=row.q[0]&&row.base.q<=row.q[1])
 }
 for(const [key,q] of [['earlyPair',8.87],['latePair',28.42]]){
  for(const a of conditions(key).filter(a=>[1,5].includes(a.id))){
   assert.equal(a.n,0)
   assert.equal(a.q,null)
   assert.equal(r2(a.base.q),q)
  }
 }
})
test('the five direct heights support a separate trend only during their own time span',()=>{
 for(const t of [64165.172,64169.006])assert.equal(directTrend(d,t),null)
 for(const t of [64165.173,64169.005])assert.equal(directTrend(d,t).downward,280.98)
 const rows=conditions().filter(a=>a.alternative)
 assert.deepEqual(rows.map(a=>a.id),[8,6,7])
 assert.deepEqual(rows.map(a=>r2(a.alternative.q)),[46.18,46.30,46.45])
 assert.ok(rows.every(a=>a.alternative.q<a.base.q))
 assert.notDeepEqual(rows.toSorted((a,b)=>a.base.q-b.base.q).map(a=>a.id),
  rows.toSorted((a,b)=>a.alternative.q-b.alternative.q).map(a=>a.id))
})
test('the geometric estimate remains independent of repeated pressure altitude, with separate integrity checks',()=>{
 const t=64166.25
 const a=estimateAir(d,t)
 assert.deepEqual(estimateAir({...d,rows:d.rows.map(p=>({...p,baro:null}))},t),a)
 assert.equal(airComparison(d,t),null)
 assert.equal(a.pressureHeld,true)
 assert.equal(a.unknown,true)
 assert.equal(a.usesUnknown,true)
 // An interpolated endpoint at :24.75 also uses the :25.18 fix. The
 // RealTraffic match already has NIC zero at this first direct height.
 const earlier=estimateAir(d,64162.25)
 assert.equal(earlier.finalReport,64165.18)
 assert.equal(earlier.unknown,false)
 assert.equal(earlier.usesUnknown,true)
 assert.equal(estimateAir(d,64162).usesUnknown,false)
})
test('direct markers and jump times stay attached to their own archive fixes',()=>{
 const late=lateReports(d)
 assert.equal(late.length,20)
 assert.equal(late.filter(a=>a.kind==='Pressure').length,4)
 assert.equal(late.filter(a=>a.fr&&!a.fr.held).length,14)
 assert.equal(late.filter(a=>a.rt).length,9)
 assert.equal(late.filter(a=>a.kind==='GNSS').length,5)
 assert.equal(late[nearestLate(late,64166.25)].p.t,64166.14)
 assert.equal(late[nearestLate(late,END)].rt,undefined)
 const s=readView('#view=flight&partSpan=focus&release=6',d)
 const direct=fixMarkers(s,d,64164.25,64168.25).filter(m=>m.direct)
 const matches=direct.map(m=>m.t)
 assert.deepEqual(matches,[64165.18,64166.14,64166.99,64167.94])
 assert.ok(direct.every(m=>m.title.includes('matches a direct GNSS height in RealTraffic')))
})
test('analysis links carry replay model, pressure range mode, selected group and report',()=>{
 const s=readView('#view=analysis&section=exposure&run=latePair&piece=5&airRange=slope&heightFix=64169')
 const {run,piece,airRange,heightFix,section}=readView(writeView(s))
 assert.deepEqual([section,run,piece,airRange,heightFix],['exposure','latePair',5,'slope',64169])
 const blank=readView('#view=analysis&section=heights&heightFix=1&airRange=bad')
 assert.deepEqual([blank.section,blank.heightFix,blank.airRange],['heights',64166.14,'timing'])
})
