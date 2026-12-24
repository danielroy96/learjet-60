import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const {readings,poles,result}=JSON.parse(read('public/data/dashcam-descent.json'))
const {tests,ranges}=result

test('the first dashcam agrees with the second camera and not with the old figure',()=>{
 assert.equal(readings.length,11);assert.equal(poles.length,7)
 assert.ok(result.pole_error_px[0]<1.5)
 for(const r of Object.values(ranges)){assert.ok(r.down[0]<296&&r.down[2]>267&&r.down[2]<316);assert.ok(r.bank[0]<r.bank[1]&&r.bank[1]<74.6)}
 const cost=(k,s)=>tests['replay speed, '+k+', '+s].cost
 for(const s of ['instant','20 ms'])assert.ok(cost('bank 74.9',s)-cost('nose on path',s)>2&&cost('bank 74.9',s)>cost('wing mark',s))
 for(const s of ['',', instant'])assert.ok(tests['down 332'+s].cost>2*tests['down 283'+s].cost&&tests['down 316'+s].cost>tests['down 283'+s].cost)
})
test('no single landmark or lens choice sets the speed',()=>{
 const rows=Object.entries(tests).filter(([k])=>/^(without|other|published)/.test(k))
 assert.equal(rows.length,9)
 for(const [k,r] of rows)assert.ok(r.down>=279&&r.down<=287,k)
})
test('with the nose held at the crater, a scanned frame fits better and gives the lower speed',()=>{
 const at=k=>tests['place 3.3, '+k]
 assert.ok(at('instant').cost>3*at('20 ms').cost&&at('instant').down>300)
 for(const k of ['20 ms','scan free'])assert.ok(at(k).down>270&&at(k).down<295)
})
test('the pages quote the stored ranges',()=>{
 const doc=read('docs/final-gap.md'),{instant,scanned}=ranges,held=ranges['scanned, nose on path'].bank
 for(const r of [instant,scanned])assert.ok(doc.includes(`${r.down[1]} (${r.down[0]}–${r.down[2]})`))
 assert.ok(read('src/gap.js').includes(`gives ${scanned.down[1]} or ${instant.down[1]} m/s`))
 const low=Math.min(held[0],ranges['instant, nose on path'].bank[0]),high=Math.max(held[2],ranges['instant, nose on path'].bank[2])
 assert.ok(read('src/controls/site/ImpactEvidence.vue').includes(`about ${held[1]}°, with a range of ${low} to ${high}°`))
})
