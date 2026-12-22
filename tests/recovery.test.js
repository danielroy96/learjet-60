import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ORIGIN,parts,field,local} from '../src/data.js'
import {options,casesFor,withGlides} from '../src/drift.js'
import {readView,writeView} from '../src/view.js'

const json=key=>JSON.parse(readFileSync('public/data/'+key+'.json'))
const registered=json('recovery-check')
const data={drift:json('drift'),'forecast-check':json('forecast-check'),'group-releases':json('group-releases'),elevator:withGlides(json('elevator'),json('glide-check'),json('changing-drag'),json('glide-duration'),json('plate-replay'),json('turning-glide'))}
test('the site map and solver use the same registered Figure 4 markers and inset',()=>{
 assert.deepEqual(ORIGIN,registered.origin)
 assert.equal(registered.groups.length,8)
 assert.equal(registered.field.length,18)
 for(const [i,p] of parts.entries()){
  const g=registered.groups[i]
  assert.equal(p.id,g.id)
  assert.deepEqual([p.x,p.z],[g.eastM/1000,-g.northM/1000])
  const [x,z]=local(p.lat,p.lon)
  assert.ok(Math.hypot(p.x-x,p.z-z)<1e-8)
  assert.ok(Math.abs(p.mi-g.miles)<.005)
 }
 assert.deepEqual(field,registered.field.map(([e,n])=>[e/1000,-n/1000]))
 for(const {withheld,p95M,impactM} of [registered.overview,registered.inset]){
  assert.ok(withheld>=75&&p95M.affine<=5&&p95M.affine<p95M.similarity)
  assert.ok(Math.hypot(...impactM)<6)
 }
 const a=parts[0],b=parts[4]
 assert.ok(Math.abs(Math.hypot(a.x-b.x,a.z-b.z)-5.55)<.01)
})
test('links resolve against the selected model, including simultaneous releases and both time scales',()=>{
 for(const [run] of options)for(const page of ['flight','fragments'])for(const range of [2,3]){
  const list=casesFor({run},data)
  for(const trial of list){
   const s=readView('#view='+page+'&release='+trial.id+'&run='+run+'&range='+range+'&utc=1',data)
   assert.equal(s.t,trial.release)
   assert.equal(s.piece,trial.id)
   assert.equal(s.run,run)
   assert.equal(s.range,page==='flight'?range:3)
   const out=writeView(s,data)
   assert.ok(out.includes('release='+trial.id)&&!out.includes('&t='))
   assert.deepEqual(readView(out,data),s)
   assert.ok(!writeView({...s,t:s.t+.2},data).includes('release='))
  }
 }
 assert.equal(readView('#view=fragments&run=latePair&release=5',data).t,64149.50)
 assert.equal(readView('#view=flight&release=1',data).t,64148.50)
 assert.equal(readView('#view=flight&release=5',data).t,64150.25)
 assert.equal(readView('#view=flight&t=64100&release=9',data).t,64100)
})
