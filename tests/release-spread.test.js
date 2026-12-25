import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const text=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
const read=p=>JSON.parse(text('public/data/'+p))
const file=read('release-spread.json'),{cases,glides,invented}=file
const shared=read('shared-release.json').cases
const OVERSPEED=64119

test('repeat runs match the published cases',()=>{
 for(const k of ['main','separate times'])for(const end of ['first','last'])
  assert.ok(Math.abs(cases[k][end][1]-shared[k][end][1])<=.5,k)
 for(const [k,c] of Object.entries({...cases,...glides})){
  assert.ok(c.agree<1.02,k)
  if(c.against)assert.ok(Math.abs(c.against[0]-c.against[1])<.3,k)
 }
})
test('the 60 s limit does not matter between 30 and 110 s',()=>{
 for(const k of ['up to 30 s','up to 40 s','up to 110 s'])assert.ok(Math.abs(cases[k].first[1]-cases.main.first[1])<=.5,k)
})
test('a long even spread fits worse than a short one',()=>{
 const s=['exactly 20 s','exactly 40 s','exactly 60 s','exactly 100 s'].map(k=>cases[k].against[0])
 for(let i=1;i<s.length;i++)assert.ok(s[i]<s[i-1]-1)
})
test('without gliding every range starts after the overspeed call',()=>{
 for(const [k,c] of Object.entries(cases))assert.ok(c.first[0]>OVERSPEED,k)
})
test('the sites do not call for a separate elevator release',()=>{
 for(const [k,c] of Object.entries(cases))if(k.startsWith('elevator apart'))assert.ok(c.against.every(v=>v<=0),k)
 const shift=cases.main.first[1]-cases['elevator apart'].first[1]
 assert.ok(shift>1&&shift<4)
 const glide=glides['ahead, one sequence'].first[1]-glides['ahead, elevator apart'].first[1]
 assert.ok(glide>3&&glide<6)
})
test('made-up early elevator releases show up in the score, and the real sites do not look like them',()=>{
 assert.equal(invented[64095].main.inside,0)
 for(const t of [64095,64109,64119,64129]){
  const r=invented[t]
  assert.equal(r['elevator apart'].inside,r.sets)
  assert.ok(Math.min(...r.against)>1.5&&Math.min(...r.against)>cases['elevator apart'].against[0]+2,t)
 }
})
test('at the real sites an early elevator release scores worse, even with long glides',()=>{
 const {times,score}=file.early,at=(m,t)=>{const v=score[m][times.indexOf(t)];return v.includes(null)?-Infinity:(v[0]+v[1])/2}
 for(const m of Object.keys(score)){
  const best=Math.max(...times.map(t=>at(m,t)))
  assert.ok(at(m,64095)-best<-7&&at(m,64109)-best<-6&&at(m,64119)-best<-5,m)
  assert.ok(best-Math.max(at(m,64148),at(m,64152))<.3,m)
 }
})
test('the first 48 made-up long glides are noticed when the fit allows gliding, but not always when it does not',()=>{
 const real=file.hidden.filter(r=>r.when===null),made=file.hidden.filter(r=>r.when!==null)
 assert.equal(made.length,48)
 const most=m=>Math.max(...real.map(r=>r[m].gain))
 assert.ok(made.every(r=>r.held.every(s=>s>=120)&&r.ahead.gain>most('ahead')+.8))
 assert.equal(made.filter(r=>r['no glide'].gain!==null&&r['no glide'].gain<most('no glide')).length,1)
 const high=made.filter(r=>r.when===64095)
 assert.ok(high.every(r=>r.ahead.one[0]>64098&&r.ahead.apart[0]<=64098))
})
test('a few of the later long glides look like the real sites',()=>{
 const {real,sets}=file.near
 for(const r of real)assert.ok(r.gain>0&&r.gain<.3)
 const gain=r=>r.longer?(r.longer[0].gain+r.longer[1].gain)/2:r.ahead.gain
 for(const [t,count] of [[64124,1],[64129,1],[64134,4]]){
  const v=sets.filter(r=>r.when===t)
  assert.equal(v.length,40)
  assert.equal(v.filter(r=>gain(r)<=.4).length,count,`${t}`)
 }
 for(const r of sets)if(r.longer)assert.ok(Math.abs(r.longer[0].gain-r.longer[1].gain)<=.11)
})
test('turning glides do not hide an early release more often',()=>{
 const {real,sets}=file.curving,{allowed}=file
 const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
 const straight=r=>(r.longer??r).ahead.gain,turning=r=>r.longer?mean(r.longer.map(v=>v.gain)):r.turning.gain
 assert.equal(sets.length,168)
 for(const r of real)assert.ok(r.ahead.gain>0&&r.ahead.gain<.3)
 assert.ok(sets.every(r=>straight(r)>.4&&r.held.every(s=>s>=120)&&r.bends.every(([lean])=>Math.abs(lean)>=.1&&Math.abs(lean)<=10)))
 assert.equal(sets.filter(r=>straight(r)<=.8).length,4)
 assert.equal(sets.filter(r=>r.ahead.apart[0]<=r.when+3&&r.ahead.apart[2]>=r.when).length,120)
 assert.equal(allowed.sets.length,84)
 for(const r of allowed.real)assert.ok(r.gain>-.3&&r.gain<0)
 assert.deepEqual(allowed.sets.filter(r=>turning(r)<=.4).map(r=>r.when),[64129])
 const at=t=>mean(allowed.score.turning[allowed.times.indexOf(t)]),best=Math.max(...allowed.times.map(at))
 for(const [t,fall] of [[64095,11.1],[64109,9.6],[64119,8.3],[64129,5.5],[64143,.9]])assert.ok(Math.abs(best-at(t)-fall)<.06,`${t}`)
 // Every straight set that had looked like the real sites gains more once it turns.
 for(const r of file.near.sets.filter(r=>r.longer&&mean(r.longer.map(v=>v.gain))<=.4))assert.ok(straight(sets.find(q=>q.seed===r.seed))>.4)
})
test('changing lift hides an early release no more often, and in the same sets',()=>{
 const {near,changing,changing_allowed:fit}=file
 const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
 const gain=(r,k)=>r.longer?mean(r.longer.map(v=>v.gain)):r[k].gain
 const hid=(rows,k)=>rows.filter(r=>gain(r,k)<=.4)
 assert.equal(changing.sets.length,168)
 assert.ok(changing.sets.every(r=>r.held.every(s=>s>=120)&&r.lift.every(([first,average,none])=>first>=.1&&average<=2&&none>=0&&none<1)))
 assert.deepEqual(hid(changing.sets,'ahead').map(r=>r.when),[64124,64129,64134,64134])
 const before=new Set(near.sets.filter(r=>r.longer&&mean(r.longer.map(v=>v.gain))<=.4).map(r=>r.seed))
 assert.equal(before.size,6)
 assert.ok(hid(changing.sets,'ahead').every(r=>before.has(r.seed)))
 assert.equal(changing.sets.filter(r=>gain(r,'ahead')<=.8).length,7)
 assert.equal(fit.sets.length,84)
 assert.deepEqual(hid(fit.sets,'changing').map(r=>r.when),[64124,64129,64134])
 for(const r of fit.real)assert.ok(r.gain>0&&r.gain<.3)
 const at=t=>mean(fit.score.changing[fit.times.indexOf(t)]),best=Math.max(...fit.times.map(at))
 for(const [t,fall] of [[64095,12.2],[64109,9.5],[64119,7.8],[64129,4.7],[64143,.4]])assert.ok(Math.abs(best-at(t)-fall)<.06,`${t}`)
})
test('turning and changing lift together seldom hide an early release in new sets',()=>{
 const {both,both_allowed:fit}=file
 const mean=v=>v.reduce((a,b)=>a+b,0)/v.length
 const gain=(r,k)=>r.longer?mean(r.longer.map(v=>v.gain)):r[k].gain
 const seeds=new Set([...file.near.sets,...file.curving.sets,...file.changing.sets].map(r=>r.seed))
 assert.equal(both.sets.length,168)
 assert.ok(both.sets.every(r=>!seeds.has(r.seed)&&r.held.every(s=>s>=120)&&r.lift.every(v=>Math.abs(v[3])>=.1&&Math.abs(v[3])<=10)))
 assert.equal(both.sets.filter(r=>gain(r,'ahead')<=.4).length,0)
 assert.equal(both.sets.filter(r=>gain(r,'ahead')<=.8).length,5)
 assert.equal(both.sets.filter(r=>r.ahead.apart[0]<=r.when+3&&r.ahead.apart[2]>=r.when).length,123)
 assert.equal(fit.sets.length,84)
 assert.deepEqual(fit.sets.filter(r=>gain(r,'both')<=.4).map(r=>r.when),[64134])
 assert.equal(fit.sets.filter(r=>gain(r,'both')<=.8).length,5)
 for(const r of fit.real)assert.ok(r.gain>-.3&&r.gain<0)
 const at=t=>mean(fit.score.both[fit.times.indexOf(t)]),best=Math.max(...fit.times.map(at))
 for(const [t,fall] of [[64095,15],[64109,11.7],[64119,9.7],[64129,6.3],[64143,.9]])assert.ok(Math.abs(best-at(t)-fall)<.06,`${t}`)
})
test('the study page quotes the stored result',()=>{
 const page=text('src/controls/analysis/ReleaseEstimate.vue')
 const quoted=JSON.parse(page.match(/apart=(\[[^\]]+\])/)[1])
 quoted.forEach((v,i)=>assert.ok(Math.abs(v-cases['elevator apart'].first[i])<.05))
})
