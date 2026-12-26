import {releaseChecks} from '../src/newStudies.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const read=p=>JSON.parse(text('public/data/'+p))
const fall=read('section-fall.json'),late=read('late-pieces.json'),mass=read('elevator-mass.json')

test('only the section with the lead holds itself edge-on',()=>{
 assert.equal(fall.main.middle.edge,0)
 assert.equal(fall.main.outboard.edge,0)
 assert.ok(fall.main.outboard_loaded.edge>.5)
 for(const [name,c] of Object.entries(fall.tests)){
  assert.ok(c.middle.edge<.01,name)
  assert.ok(c.outboard_loaded.edge>.4,name)
 }
})
test('the middle section would need its balance point much farther forward',()=>{
 const rows=Object.entries(fall.balance).map(([k,share])=>[+k,share]).sort((a,b)=>a[0]-b[0])
 const i=rows.findIndex(([,share])=>share>=.5),[[x,a],[y,b]]=[rows[i-1],rows[i]]
 const need=x+(y-x)*(.5-a)/(b-a)
 assert.ok(need>.23&&need<.27,`${need}`)
 assert.ok(fall.main.middle.ahead[2]<.15)
})
test('halving the time step leaves the result alone',()=>{
 const [a,b]=['half time step','same sample'].map(k=>fall.tests[k])
 assert.ok(Math.abs(a.outboard_loaded.edge-b.outboard_loaded.edge)<.03)
 for(const k of ['middle','outboard_loaded'])assert.ok(Math.abs(Math.log(a[k].beta[1]/b[k].beta[1]))<.05,k)
})
test('simulated falls keep the release in the dive',()=>{
 for(const [k,c] of Object.entries(fall.sequence)){
  assert.ok(c.agree<1.05,k)
  assert.ok(c.first[0]>64119,k)
 }
 const main=fall.sequence['simulated, lead kept | sequence'].first
 assert.ok(Math.abs(main[1]-mass.sequence['weight kept | sequence'].first[1])<5)
 assert.ok(main[0]>mass.sequence['both edge-on | sequence'].first[1])
})
test('the study page quotes the simulated release',()=>{
 assert.equal(releaseChecks.weighed({'section-fall':fall}),Math.round(fall.sequence['simulated, lead kept | sequence'].first[1]))

})
test('a slower final descent moves the last three pieces by a quarter second at most',()=>{
 const {'as published':old,...others}=late.cases
 for(const c of Object.values(others))for(const i of ['6','7','8'])assert.ok(Math.abs(c.pieces[i][1]-old.pieces[i][1])<=.25)
 for(const p of Object.values(late.pressure)){
  assert.ok(p.five_second[1][0]>50)
  assert.ok(p.slower[1].every(([q])=>q>45.5&&q<50.1))
 }
})
