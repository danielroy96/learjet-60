import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spaceMarkers} from '../src/releases.js'
import {casesFor,options,simRange,simStart} from '../src/drift.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const data={drift:read('drift'),'forecast-check':read('forecast-check'),'group-releases':read('group-releases'),elevator:read('elevator')}
test('separate release labels while retaining the time and order of simultaneous releases',()=>{
 assert.deepEqual(spaceMarkers([100,160,220],0,300,26),[100,160,220])
 assert.deepEqual(spaceMarkers([110,110],0,300,26),[97,123])
 for(const [run] of options)for(const longFall of [true,false]){
  const state={run,longFall}
  const xs=casesFor(state,data).map(p=>p.release).sort((a,b)=>a-b)
  for(const w of [314,480,690,980,1660]){
   const anchor=xs.map(x=>36+(w-69)*(x-simStart)/(simRange(state,data)-simStart))
   const left=anchor[3]<w/2?15:93,right=anchor[3]<w/2?w-93:w-15
   const labels=spaceMarkers(anchor,left,right,26)
   assert.ok(labels[0]>=left&&labels.at(-1)<=right+1e-8)
   assert.ok(labels.every((x,i)=>i===0||x-labels[i-1]>=25.99))
   assert.ok(anchor.every(x=>x>=36&&x<=w-33+1e-8))
  }
 }
})
