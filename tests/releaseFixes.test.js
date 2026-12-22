import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {derive,END} from '../src/data.js'
import {options,withGlides} from '../src/drift.js'
import {bracket,checkReleases,fixMarkers} from '../src/releaseFixes.js'
import {readView} from '../src/view.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const d={rows:derive(read('a9ab17').trace),drift:read('drift'),'group-releases':read('group-releases'),
 'forecast-check':read('forecast-check'),'release-fixes':read('release-fixes'),
 elevator:withGlides(read('elevator'),read('glide-check'),read('changing-drag'),read('glide-duration'),read('plate-replay'),read('turning-glide'))}

test('every separation time has one aircraft comparison or an explicit absence of coverage',()=>{
 const stats=d['release-fixes']
 const comparison=read('comparison')
 const unique=new Set()
 assert.equal(stats.trials,options.length*8)
 assert.equal(stats.matches,comparison.final[2])
 assert.deepEqual(stats.delay_s,[0,.072,comparison.final[3],.146])
 for(const [run] of options){
  const rows=checkReleases({run},d)
  assert.equal(rows.length,8)
  for(const {center:p,left:a,right:b,distances} of rows){
   unique.add(p.t)
   assert.ok(a.t<p.t)
   if(p.t!==END)assert.ok(b.t>p.t)
   if(!p.exact)assert.ok(Math.abs(p.gap-(b.t-a.t))<1e-7)
   assert.equal(distances.length,4)
   distances.forEach((m,i)=>{
    if(p.t-stats.delay_s[i]>comparison.last.latitude)assert.equal(m,null)
    else assert.ok(m>=0&&m<40)
   })
  }
 }
 assert.equal(unique.size,89)
 assert.equal(unique.size,Object.keys(stats.distances_m).length)
 const aligned=Object.values(stats.distances_m).map(a=>a[2]).filter(x=>x!=null)
 assert.equal(aligned.length,86)
 assert.equal(Math.max(...aligned),15.6)
 assert.equal(bracket(d.rows,END).right,undefined)
 assert.equal(bracket(d.rows,64094.95).center.exact,true)
})

test('matching late model times to aircraft fixes never snaps a release to its nearest report',()=>{
 const s=readView('#view=flight&release=6&partSpan=focus',d)
 const v=checkReleases(s,d)
 assert.deepEqual(v.map(p=>p.id),[1,5,2,4,3,8,6,7])
 assert.deepEqual(v.map(p=>p.distances[2]),[1.4,4.3,.1,3.7,1.7,6.7,5.2,2.7])
 assert.ok(v.every(p=>!p.center.exact))
 const [a,b]=v.slice(-2)
 assert.equal(a.left,b.left)
 assert.equal(a.right,b.right)
 assert.equal(a.left.t,64166.14)
 assert.equal(a.right.t,64166.57)
 assert.equal(a.center.t,64166.25)
 assert.equal(b.center.t,64166.5)
 assert.equal(Math.round(a.across),47)
 assert.equal(a.left.geo-a.right.geo,350)
 assert.equal(a.center.nic,0)
 const ticks=fixMarkers(s,d,64164.25,64168.25)
 const times=ticks.map(m=>m.t)
 assert.deepEqual(times,d.rows.filter(p=>p.t>=64164.25&&p.t<=64168.25).map(p=>p.t))
 assert.ok(!times.includes(a.center.t)&&!times.includes(b.center.t))
 for(const tick of ticks){
  assert.equal(tick.at,(tick.t-64164.25)*25)
  assert.match(tick.title,/^Fix \d+ · 12:49:\d\d\.\d\d EST · [\d,]+ ft GNSS$/)
  assert.equal(tick.direct,false)
 }
 assert.equal(fixMarkers({...s,partSpan:'fit'},d,64146,64169),null)
})
