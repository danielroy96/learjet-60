import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {groupChoices,groupRun,minimumTimes,overlap} from '../src/grouping.js'
import {casesFor} from '../src/drift.js'
import {initialView,readView,writeView} from '../src/view.js'
import {geoJSON} from '../src/mapExport.js'
import {derive} from '../src/data.js'

const json=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const study=json('group-releases')
const d={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':study}
const criteria=['near','windows','wide']
test('common release ranges keep isolated grid hits, disjoint intervals and empty sets',()=>{
 const input=[[[0,1],[3,6],[7,10]],[[1,4],[6,9]]]
 assert.deepEqual(overlap(input),[[1,1],[3,4],[6,6],[7,9]])
 assert.deepEqual(overlap([...input,[]]),[])
 assert.deepEqual(overlap([...input,[[8,11]]]),[[8,9]])
})
test('all 4,140 partitions counted independently from individual intervals in 18 weather and force cases',()=>{
 // Enumerate subsets containing the first unassigned marker. This needs no
 // solver data except the separate landing windows and preserves ties.
 const count=tracks=>{
  const results=Array.from({length:8},()=>[0,0,0])
  const checks=Array.from({length:256},(_,mask)=>mask?criteria.map(key=>overlap(
    tracks.filter(a=>mask&(1<<(a.id-1))).map(a=>a[key])
  ).length>0):[])
  function visit(mask,depth,valid){
   if(!mask){
    valid.forEach((ok,i)=>{if(ok)results[depth-1][i]++})
    return
   }
   for(let g=mask;g;g=(g-1)&mask)if(g&(mask&-mask)){
    visit(mask^g,depth+1,valid.map((v,i)=>v&&checks[g][i]))
   }
  }
  visit(255,0,[true,true,true])
  return results
 }
 assert.equal(study.partitions.reduce((a,b)=>a+b),4140)
 assert.equal(Object.keys(study.models).length,18)
 for(const [run,curve] of Object.entries(study.models)){
  const tracks=casesFor({run},d)
  assert.deepEqual(count(tracks),curve.map(c=>c.fits),run)
  assert.ok(curve.every((c,k)=>!k||c.miss<=curve[k-1].miss))
 }
})
test('weather, spacing and landing cutoff alter the minimum and the assignment',()=>{
 for(const base of ['main','forecast']){
  const old=study.models[base],dense=study.dense[base]
  assert.equal(minimumTimes(old,1),3)
  assert.equal(minimumTimes(dense,1),3)
  assert.ok(dense.every((c,k)=>c.miss<=old[k].miss))
  assert.equal(old[2].fits[1],1)
 }
 assert.deepEqual(study.models.main[2].blocks.map(b=>b.ids),[[1,5],[2,3,4],[6,7,8]])
 assert.deepEqual(study.models.forecast[2].blocks.map(b=>b.ids),[[1],[2,3,4,5],[6,7,8]])
 assert.equal(minimumTimes(study.models.main,0),4)
 assert.equal(minimumTimes(study.dense.main,0),3)
 assert.equal(minimumTimes(study.models.east,1),null)
})
test('each shared replay uses the chosen time, re-integrated path and common tolerance ranges',()=>{
 assert.equal(groupChoices.length,14)
 for(const [run,,weather,k] of groupChoices){
  const trials=casesFor({run},d),ref=casesFor({run:weather},d)
  assert.equal(new Set(trials.map(a=>a.release)).size,k)
  assert.equal(run,groupRun(weather,k))
  const result=study.models[weather][k-1]
  for(const b of result.blocks)for(const id of b.ids){
   const a=trials[id-1]
   assert.equal(a.release,b.t)
   assert.equal(a.limit,k)
   assert.deepEqual(a.shared,b.ids)
   assert.deepEqual(a.windows,overlap(b.ids.map(i=>ref[i-1].windows)))
   assert.ok(a.miss<=b.miss+1)
   assert.equal(readView('#view=flight&release='+id+'&run='+run,d).t,b.t)
  }
  assert.ok(Math.abs(Math.max(...trials.map(a=>a.miss))-result.miss)<1)
 }
})
test('sharing and export preserve simultaneous releases as distinct group records',()=>{
 const s={...initialView(),page:'analysis',section:'groups',groupWeather:'forecast',groupCount:5,groupRadius:1000}
 assert.deepEqual(readView(writeView(s)),s)
 const bad=readView('#view=analysis&section=groups&groupWeather=bad&groupCount=-1&groupRadius=-20')
 assert.deepEqual([bad.groupWeather,bad.groupCount,bad.groupRadius],['main',3,500])
 const data={...d,a9ab17:json('a9ab17')}
 data.rows=derive(data.a9ab17.trace)
 const f=geoJSON(data,'baseGroup3',3,['model']).features.filter(a=>a.properties.kind==='release')
 assert.equal(f.length,8)
 assert.equal(new Set(f.map(a=>a.properties.release_sec_utc)).size,3)
 assert.deepEqual(f[4].properties.together,[1,5])
 assert.equal(f[4].properties.weather,'main')
})
