import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url)))
const {weights,sequence,alone}=read('elevator-mass.json')
const published=read('shared-glide.json').elevators
const fall=(label,t)=>{const {score}=alone.cases[label];return score[alone.times.indexOf(t)]-Math.max(...score)}

test('two estimates of the lead agree and the sections add up',()=>{
 const [a,b]=[weights.balance_weight,weights.block_from_photo]
 assert.ok(a[1]>b[0]&&a[1]<b[2]&&b[1]>a[0])
 const {middle,outboard,outboard_loaded}=weights.sections
 assert.ok(Math.abs(outboard_loaded.mass[1]-outboard.mass[1]-weights.balance_weight[1])<.3)
 assert.ok(middle.mass[1]+outboard_loaded.mass[1]<weights.assembly[1])
})
test('only the section with the lead tends to hold itself edge-on',()=>{
 assert.ok(weights.sections.outboard_loaded.margin[0]>0)
 assert.ok(weights.sections.middle.margin[2]<0)
})
test('the unchanged case repeats the published elevator scores',()=>{
 assert.deepEqual(alone.times,published.times)
 for(const [mine,theirs] of [['as before | no glide','no glide'],['as before | any direction','any, up to 1800 s'],['as before | ahead','ahead, up to 1800 s']])
  assert.deepEqual(alone.cases[mine].score,published.cases[theirs].score)
})
test('the weights keep the release in the dive unless the middle section flew edge-on',()=>{
 for(const [k,c] of Object.entries(sequence)){
  assert.ok(c.agree<1.05,k)
  if(k.endsWith('| sequence')&&!k.startsWith('both'))assert.ok(c.first[0]>64119&&Math.abs(c.first[1]-sequence['as before | sequence'].first[1])<4,k)
 }
 assert.ok(sequence['both edge-on | sequence'].first[1]<64136)
 for(const way of ['no glide','ahead'])assert.ok(fall('weight kept | '+way,64095)<fall('as before | '+way,64095))
 assert.ok(fall('both edge-on | ahead',64095)>fall('as before | ahead',64095))
})
test('the study page quotes the stored estimate',()=>{
 const page=readFileSync(new URL('../src/controls/analysis/ReleaseEstimate.vue',import.meta.url),'utf8')
 assert.equal(+page.match(/weighed=(\d+)/)[1],Math.round(sequence['weight kept | sequence'].first[1]))
})
