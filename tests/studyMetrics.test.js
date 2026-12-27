import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END,FREEZE,PEAK,motion,rad} from '../src/data.js'
import {interval,studyMetrics,studyPages,highPoint,earlyEnd,calculationSpans,calculationStart,worksheet,endpointResidual} from '../src/studyMetrics.js'
import {readView,writeView} from '../src/view.js'
import {withGlides} from '../src/drift.js'
import {independentStudy} from '../src/report.js'
import {inputFor} from '../src/inputs.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const rows=derive(read('a9ab17').trace)
const d={rows,'first-elevator':read('first-elevator'),'combined-release':read('combined-release'),'elevator-order':read('elevator-order'),'elevator-validation':read('elevator-validation'),'elevator-limits':read('elevator-limits'),'elevator-image':read('elevator-image'),'lift-history':read('lift-history'),'pitch-model':read('pitch-model'),'pitch-recovery':read('pitch-recovery'),'shared-release':read('shared-release'),'shared-glide':read('shared-glide'),'video-screen':read('video-screen'),'recovery-check':read('recovery-check'),'wind-envelope':read('wind-envelope'),air:read('air'),'turning-glide':read('turning-glide'),'descent-profile':read('descent-profile'),'elevator-split':read('elevator-split'),elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}
for(const key of ['tail-load','tail-continue','tail-wind','tail-sites','elevator-sites','assembly-replay','roll-response','section-response','speed-check','cut-reference','roll-track'])d[key]=inputFor(key,read(key))
const m=studyMetrics(d)
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)
test('the geometric crest, last pressure maximum and repeated pressure field define different intervals',()=>{
 assert.equal(m.early.first.t,highPoint)
 assert.equal(m.early.last.t,earlyEnd)
 assert.equal(m.early.samples,18)
 assert.deepEqual([m.early.low,m.early.high],[99.2,99.9])
 near(m.early.dt,21.05)
 near(m.early.change,.6)
 assert.equal(m.early.dh,-2925)
 near(m.early.rate,-2925*60/21.05)
 assert.equal(m.full.first.t,PEAK)
 near(m.full.change,190.7)
 near(m.full.rate,-36975*60/75.76)
 assert.equal(m.final.first.t,FREEZE)
 near(m.final.rate,-9150*60/9.69)
 assert.equal(m.final.last.t,END)
 const wrap=[350,100,210,5].map((track,t)=>({t,track,geo:100,exact:true}))
 near(interval(wrap,0,3).change,375)
 assert.throws(()=>interval(rows,END,END),RangeError)
})
test('linear velocity, Mach number, and pressure agree with independent scalar evaluations across all windows',()=>{
 for(const span of calculationSpans)for(const t of [calculationStart,highPoint,64119,64149.5,FREEZE,END]){
  const o=worksheet(d,t,span),p=o.p
  const h=p.gs*1852/3600,w=(o.b.geo-o.a.geo)*.3048/(o.b.t-o.a.t)
  const v=Math.hypot(h*Math.sin(p.track*rad)-o.air.east,h*Math.cos(p.track*rad)-o.air.north,w-o.air.up)
  near(o.speed,Math.sqrt(h*h+w*w))
  near(o.rate,motion(rows,t,span).vr)
  near(o.air.tas,v)
  near(o.air.mach,v/Math.sqrt(1.4*287.05*o.air.temp))
  near(o.air.q,o.air.density*v*v/2000)
  near(o.dt,t+span/2>END?END-t+span/2:span)
  assert.equal(o.short,t+span/2>END)
 }
 near(m.q1,8.868060349)
 near(m.q2,28.422321303)
 near(m.ratio,3.205021187)
 near(m.height,401*.3048)
 near(m.north.range*1000,209.96,.01)
 near(m.south.range*1000,193.29,.01)
})
test('mapped residuals are reproducible to the rounding precision of the plotted endpoints',()=>{
 for(const name of ['earlyPair','latePair','glide165','glide15']){
  const pair=m.pair[name]
  assert.deepEqual(pair.map(x=>x.id),[1,5])
  for(const x of pair)near(endpointResidual(x).distance,x.miss,.17)
 }
})
test('the full record is indexed, shareable, and identifies the time base and uncertainty',()=>{
 const view=readView('#view=analysis&section=methods&calcTime=64172.75&calcSpan=15&utc=1')
 assert.deepEqual(readView(writeView(view)),view)
 assert.equal(view.calcSpan,15)
 assert.equal(view.calcTime,END)
 const html=independentStudy(view,d)
 assert.equal(html.match(/<math /g).length,33)
 assert.ok(html.includes('J is the sum over the three channels'))
 assert.equal(html.match(/class="paper-sheet"/g).length,studyPages)
 for(const entry of ['17:49:32.75 UTC','17:49:33.15 UTC','65.7° to 67.3°','66.7°','WPEC','67.9°','0.29 to 0.92%','5.1 to 7.6 percentage points','19 by 15 ft','truncated','7.50 s','9.25 s','Separation during the descent best fit the recovery locations','17:49:02.5 UTC','17:48:30.5','−3.49','−5.21','0.47613','0.98326','4.17','5.49','Individual releases','10,778','21.05 s','−22.9°','17:49:07.50','17:49:10.00','3/29','29/29','277.5 s','216 and 302 s','218 and 345 m','5.245 kg/m²','338 and 327 m','9.20 km','871 m','498 m','579 m'])assert.ok(html.includes(entry),entry)
 assert.doesNotMatch(html,/undefined|NaN|Infinity/)
 assert.equal(readView('#calcTime=1&calcSpan=12').calcTime,calculationStart)
 assert.equal(readView('#calcTime=1&calcSpan=12').calcSpan,5)
 assert.equal(readView('#calcTime=NaN').calcTime,m.later)
})

test('the study gives both time bases for the same drag grid and labels geometric and recorder evidence',()=>{
 for(const utc of [false,true]){
  const html=independentStudy(readView('#view=analysis&section=report&utc='+Number(utc)),d)
  const start=html.indexOf('<caption>Table 3.')
  assert.ok(start>0)
  const table=html.slice(start,html.indexOf('</table>',start))
  assert.ok(table.includes('Release ('+(utc?'UTC':'EST')+')'))
  for(const [cap,at,a,b] of [[300,'09.50',142,138],[100,'12.75',774,755],[30,'16.25','1,491','1,474'],['1,000','09.25',101,99]]){
   const time=(utc?'17':'12')+':49:'+at
   assert.ok(table.includes('>'+cap+'</th><td>'+time+'</td><td>'+a+'</td><td>'+b+'</td>'),time)
  }
  for(const word of ['91.2','709,578','742 and 749 m','1,458 and 1,462 m','59.2° right bank','60° right bank','349.3°','14.1°','305° true','58° from the reported heading','5.1° true','Chapman','t=531s','LAX07TA051','shudder','does not establish whether recovery was possible'])assert.ok(html.includes(word),word)
  assert.deepEqual([...html.matchAll(/<caption>Table (\d+)\./g)].map(m=>m[1]),['1','2','3','4','5','6','7','8'])
  for(const v of ['−104.4 m/s','−171.7 m/s','−147.8 m/s','3.64 and 5.28','6.63','6.35',utc?'17:48:42.96 UTC':'12:48:42.96 EST'])assert.ok(html.includes(v),v)
  for(const v of ['7.64 millimeters','All 96 continuations','132 unopposed estimates','0.78° to 2.99°','0.31° right','−45.4','+36.2','8.14','0.21° right'])assert.ok(html.includes(v),v)
  const comparison=html.slice(html.indexOf('<caption>Table 5.'),html.indexOf('<h3>2.9 '))
  for(const at of [':48:14.95',':48:15',':48:29',':48:39',':49:03',':49:02.5'])assert.ok(comparison.includes((utc?'17':'12')+at),at)
  assert.match(comparison,/−8\.25<\/td><td>−3\.49<\/td><td>−5\.21/)
  assert.match(comparison,/4\.17<\/td><td>5\.49/)
 }
})
