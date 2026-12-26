import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ratings} from '../src/confidence.js'

const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const d=JSON.parse(file('public/data/debris-radar.json')),c=JSON.parse(file('public/data/combined-release.json'))

test('the accident scans do not stand out from the controls',()=>{
 assert.equal(d.none.length,d.controls)
 assert.ok(d.real.total<d.limit&&d.real.beats<.95)
 assert.ok(Math.abs(d.none.filter(r=>r[2]<d.real.total).length/d.controls-d.real.beats)<.01)
 d.real.each.forEach((v,i)=>assert.ok(v<d.each[i]))
})
test('no control uses the real place within 12 minutes of the accident',()=>{
 for(const [shift,turn] of d.none)assert.ok(Math.abs(shift)>2||Math.abs(turn)>=15)
})
test('the search would rarely have worked, even in the kindest case',()=>{
 assert.ok(d.hidden['1.0'].seen<.05&&d.hidden['100.0'].seen<.1)
 for(const v of Object.values(d.without))assert.ok(v<.3)
})
test('the radar cuts off spikes at 10 dB but not dips',()=>{
 const {from,spikes,dips}=d.filter,i=from.indexOf(10.25)
 assert.ok(spikes[i]<spikes[i-1]/20&&dips[i]>dips[i-1]/3)
})
test('the ratings follow from the main estimate',()=>{
 assert.deepEqual(ratings.map(r=>r.level),['Moderate','Low','Not established'])
 const {times,all}=c.pins,best=Math.max(...all.score),below=t=>best-all.score[times.indexOf(t)]
 assert.ok(below(64095)>5&&below(64109)>5)
 assert.equal(c.early[64095].looks,0)
 assert.ok(c.early[64109].looks<=1)
 const [low,,high]=c.cases.all.first
 assert.ok(high-low>=30)
})
test('the note quotes the results',()=>{
 const note=file('docs/debris-radar.md')
 for(const v of [d.hidden['1.0'].seen,d.hidden['10.0'].seen,d.hidden['100.0'].seen])assert.ok(note.includes((100*v).toFixed(1)+'%'))
 for(const i of [7,8,9,10,11])assert.ok(note.includes(d.filter.spikes[i].toLocaleString('en-US'))&&note.includes(d.filter.dips[i].toLocaleString('en-US')))
})
