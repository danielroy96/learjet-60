import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const file=JSON.parse(readFileSync('public/data/slow-change.json'))
const {gap,rough,mechanisms,later,later_range:reach,later_apart:back,apart,range}=file
const score=(rows,name)=>{const r=rows.find(r=>r.name===name);assert.ok(r,name);return r.misfit}
const ways=['alone','thrust change','full help'],of=k=>ways.map(w=>score(mechanisms,`${k} | ${w}`))

test('the solver matches the earlier study and the wind correction raises both misfits',()=>{
 assert.ok(file.solver_gap<1e-9)
 assert.equal(range,9.1)
 for(const [k,was,now] of [['steady',20.6,27.1],['sudden',86.1,100]]){
  assert.ok(Math.abs(score(gap,`earlier equations, ${k} change`)-was)<.1)
  assert.ok(Math.abs(score(gap,`${k} change`)-now)<.1)
 }
})
test('losing forward push closes the gap and modest wind does not',()=>{
 for(const k of ['thrust','thrust below 0.11'])assert.ok(score(gap,`${k} | steady`)<range,k)
 for(const k of ['drag law','tailwind -5','tailwind +5','rising air -5','rising air +5','side wind 20','Mach trim change','stability with Mach'])assert.ok(score(gap,`${k} | steady`)>19,k)
 const steady=gap.filter(r=>r.name.endsWith('| steady'))
 assert.ok(steady.every(r=>r.balance_deg<-2.2&&r.balance_deg>-4.4&&r.seconds_10_to_90>15.9&&r.seconds_10_to_90<20))
 assert.ok(gap.filter(r=>r.name.endsWith('| alone')).every(r=>r.misfit>54))
})
test('no single sudden change fits while the aircraft keeps its pitch stability',()=>{
 for(const k of ['one sudden change, any size','left elevator lost from neutral','left elevator, three stages from neutral','trim run, fast rate','tail ice shed at once',
  'wing loses lift, up to 10%','center of gravity, up to 4%','thrust change','two stages, any size','small sudden change, then tuck a certified airplane may have'])
  assert.ok(Math.min(...of(k))>range,k)
})
test('a sudden loss of all pitch stability fits, and losing one elevator does so only from a weak start',()=>{
 const [a,b,c]=of('sudden loss of pitch stability')
 assert.ok(a>range&&a<of('trim run, slow rate')[0]&&b<7&&c<7)
 for(const w of ways){const r=mechanisms.find(r=>r.name===`sudden loss of pitch stability | ${w}`);assert.ok(r.fit.firm<-1&&r.fit.firm>-1.2&&r.fit.size>-.2,w)}
 assert.ok(Math.min(...of('left elevator lost, stability -0.40 before'))<range)
 for(const v of ['-0.50','-0.64'])assert.ok(Math.min(...of(`left elevator lost, stability ${v} before`))>range,v)
})
test('the survivors all need help',()=>{
 for(const k of ['trim run, slow rate','trim in short bursts','elevator drifting','elevator settling','three stages, any size']){
  const [a,b]=of(k);assert.ok(a>20&&b<range,k)
 }
 for(const k of ['elevator under a constant force','tail ice, slow']){
  const [a,b,c]=of(k);assert.ok(a>range&&b>range&&c<range,k)
 }
})
test('the return needs something more and is not fully explained',()=>{
 const pick=k=>later.filter(r=>r.name.includes(`| ${k} |`)).map(r=>r.misfit)
 assert.equal(pick('nothing more').length,8)
 assert.ok(Math.min(...pick('nothing more'))>95&&Math.max(...pick('second change'))<51)
 const top=Math.max(...reach.flatMap(r=>r.misfit))
 assert.ok(top<30&&Math.min(...later.map(r=>r.misfit))>44)
 const mach=back.filter(r=>r.truth==='trim run, slow rate, slow return')
 assert.ok(mach.length===6&&mach.every(r=>r.misfit['trim run, slow rate, nose-up with Mach']-r.misfit[r.truth]<1))
})
test('made-up flights do not separate the survivors',()=>{
 assert.equal(apart.length,48)
 const all=apart.map(r=>Object.values(r.misfit))
 const credit=apart.map((r,i)=>{
  const best=Math.min(...all[i])
  return r.misfit[r.truth]===best?1/all[i].filter(n=>n===best).length:0
 })
 assert.equal(credit.filter(x=>x===1).length,7)
 assert.equal(credit.filter(x=>x===.5).length,2)
 assert.equal(credit.reduce((a,b)=>a+b,0),8)
 assert.ok(all.every(v=>v.length===8&&v.filter(x=>x<=Math.min(...v)+4).length>=6))
 const slow=rough.filter(r=>r.truth==='steady'),worst=s=>Math.max(...slow.find(r=>r.sigma===s).steady_sudden.map(v=>v[0]))
 assert.ok(worst(0)<7.5&&worst(1.5)<7.5&&worst(3)>range)
})
