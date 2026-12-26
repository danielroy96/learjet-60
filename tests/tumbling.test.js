import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url)))
const tumble=read('tumbling.json'),fall=read('section-fall.json'),shared=read('shared-release.json')
const {before,tuned}=tumble.fits

test('tuning improves drops that were held back',()=>{
 assert.ok(tuned['held out'].miss<before['held out'].miss/3)
 assert.ok(tuned['held out'].miss<2)
})
test('tuned cards keep tumbling through the published drop height, but not much farther',()=>{
 for(const k of ['2','4']){
  assert.ok(before.three_meters[k]<.1,k)
  assert.ok(tuned.three_meters[k]>.9,k)
  assert.ok(tuned.twelve_meters[k]<.1,k)
 }
})
test('steady tumbling has far more drag than the handbook figures, and about half the wobbling speed',()=>{
 const speed=Math.sqrt(fall.steady.middle.beta[1]/fall.main.middle.beta[1])
 assert.ok(speed>.4&&speed<.6)
 for(const [ratio,drag] of tumble.sinking.points)assert.ok(drag>3*.47,`${ratio}`)
 assert.ok(fall.steady.middle.beta[1]<fall.main.middle.beta[1]/3)
})
test('slower falls give a later release, and scores do not choose between them',()=>{
 const get=k=>fall.sequence[`simulated, lead kept${k} | sequence`]
 const cases=[get(', wobbling'),get(''),get(', steady')]
 for(let i=1;i<3;i++)assert.ok(cases[i].first[1]>cases[i-1].first[1])
 const best=cases.map(c=>c.best)
 assert.ok(Math.max(...best)-Math.min(...best)<1)
 for(const [k,c] of Object.entries(tumble.release)){
  assert.ok(c.agree<1.05,k)
  assert.ok(c.first[1]>shared.cases.main.first[1],k)
 }
})

test('the plate calibration and release-time refit have separate entry points',()=>{
 const code=readFileSync(new URL('../scripts/tumbling.py',import.meta.url),'utf8')
 const names=[...code.matchAll(/^def (\w+)\(/gm)].map(m=>m[1])
 assert.equal(names.length,new Set(names).size)
 assert.ok(names.includes('fit_release_times'))
})
