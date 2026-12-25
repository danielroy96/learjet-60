import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../public/data/'+p,import.meta.url),'utf8'))
const data=read('stall-drag.json'),spread=read('release-spread.json')
const LATER=[64124,64129,64134]
const gain=(r,k='ahead')=>r.longer?(r.longer[0].gain+r.longer[1].gain)/2:r[k].gain
const hid=(sets,k,limit=.4)=>sets.filter(r=>gain(r,k)<=limit)
const count=(sets,k)=>LATER.map(t=>hid(sets,k).filter(r=>r.when===t).length)

test('the changing-drag solver agrees with a separate integration and with the earlier solver',()=>{
 const c=data.check
 assert.ok(c.separate_m[2]<.3)
 assert.equal(c.same_as_changing_lift,true)
 assert.ok(c.wind_shortcut_m['changing drag'][0]<=c.wind_shortcut_m['steady drag'][0])
})
test('a stalled plate has the most drag, and a shallow glide the least',()=>{
 const {shallow,steep,none}=data.polar
 assert.equal(none,1.9)
 steep.forEach((v,i)=>assert.ok(v<none&&v>shallow[i]*3))
 assert.ok(none/shallow[1]>18&&none/shallow[1]<20)
})
test('the sets are new',()=>{
 const used=new Set([spread.near,spread.curving,spread.changing].flatMap(v=>v.sets.map(r=>r.seed)))
 assert.equal(data.main.sets.length,168)
 assert.ok(data.main.sets.every(r=>!used.has(r.seed)&&r.held.every(s=>s>=120)))
})
test('only the low-drag rule hides an early release more often',()=>{
 const counts={steady:[1,1,10],centered:[1,1,9],steep:[2,1,11],main:[5,4,17]}
 for(const [k,v] of Object.entries(counts))assert.deepEqual(count(data[k].sets),v,k)
 for(const k of ['steady','centered','steep'])assert.equal(data[k].sets.length,120)
 assert.ok(data.main.sets.filter(r=>r.when<64110).every(r=>gain(r)>1))
 const steady=new Set(hid(data.steady.sets).map(r=>r.seed)),main=hid(data.main.sets).map(r=>r.seed)
 assert.equal(main.filter(s=>steady.has(s)).length,9)
 assert.equal(hid(data.main.sets,'ahead',.8).length,33)
 assert.equal(hid(data.steady.sets,'ahead',.8).length,15)
})
test('the main estimate still held the true time in most hidden sets',()=>{
 const start=r=>(r.longer[0].one[0]+r.longer[1].one[0])/2
 assert.equal(hid(data.main.sets).filter(r=>start(r)<=r.when+3).length,18)
})
test('the real sites still favor a late release when drag may change',()=>{
 const {times,score,real,sets}=data.allowed
 assert.deepEqual(count(sets,'stall'),[2,0,7])
 for(const r of real)assert.ok(r.gain>.4&&r.gain<.7)
 const at=t=>{const v=score.stall[times.indexOf(t)];return (v[0]+v[1])/2},best=Math.max(...times.map(at))
 for(const [t,fall] of [[64095,9.6],[64109,7.5],[64119,6.4],[64129,4.05],[64143,.3],[64152,.4]])assert.ok(Math.abs(best-at(t)-fall)<.08,`${t}`)
})
