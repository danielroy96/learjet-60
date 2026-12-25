import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=k=>JSON.parse(readFileSync(`public/data/${k}.json`))
const file=read('combined-upset'),{sweep,timed,made_up:made,profile,gusts,two_part:two}=file
const at=(model,shape,gust)=>sweep.find(r=>r.model===model&&r.shape===shape&&r.gust===gust)
const row=(model,shape)=>sweep.filter(r=>r.model===model&&r.shape===shape)

test('with no gust the fits repeat the two earlier studies',()=>{
 assert.ok(file.solver_gap<1e-9)
 const pitch=Object.fromEntries(read('pitch-model').cases.map(r=>[r.name,r.score]))
 // A better search may find a slightly lower misfit than the published one, never a higher one.
 for(const [shape,name] of [['gradual','ramp'],['sudden','step']]){
  const v=at('pitch',shape,0).misfit
  assert.ok(v<=pitch[name]+.1&&v>pitch[name]-2,`${name} ${v}`)
 }
 const lift=Object.fromEntries(read('lift-history').scenarios.map(r=>[r.name,r.score]))
 for(const [shape,name] of [['gradual','progressive'],['sudden','sudden']])assert.ok(Math.abs(at('lift',shape,0).misfit-lift[name])<.5,name)
})
test('a gust never replaces the change once the aircraft can pitch',()=>{
 for(const r of row('pitch','gradual'))assert.ok(r.change<-2.3&&r.change>-4&&r.seconds>23.5,`${r.gust}`)
 assert.ok(row('pitch','sudden').every(r=>r.misfit>30))
 assert.ok(row('pitch','gust alone').every(r=>r.misfit>8800))
 assert.ok(row('pitch','gradual').every(r=>r.gust===0||r.misfit<at('pitch','gradual',0).misfit))
 assert.ok(Math.min(...row('pitch','gradual').map(r=>r.misfit))===at('pitch','gradual',30).misfit)
})
test('the simple lift model allows a partial loss with sinking air',()=>{
 const mix=at('lift','gradual',-20),alone=at('lift','gradual',0)
 assert.ok(mix.misfit<alone.misfit-7&&mix.change>.55&&alone.change<.21)
})
test('sinking air helps only when it comes late',()=>{
 const none=at('pitch','gradual',0).misfit,slow=timed.filter(r=>r.shape==='gradual')
 for(const r of slow.filter(r=>r.start===0||r.start===5))assert.ok(r.misfit>none+1&&r.misfit<97,`${r.gust} ${r.length} ${r.start}`)
 assert.ok(slow.filter(r=>r.start===10&&r.length==='lasting').every(r=>r.misfit<22))
})
test('made-up flights show what the reports can separate',()=>{
 const slow=made.filter(r=>r.shape==='gradual'),truth=made.map(r=>r[r.shape].true)
 assert.equal(slow.length,72)
 assert.ok(slow.every(r=>r.sudden.misfit>15.9&&r.gradual.misfit<7.1))
 assert.ok(Math.min(...truth)>1.8&&Math.max(...truth)<7.8)
 assert.ok(at('pitch','gradual',0).misfit>2*Math.max(...truth)&&two.misfit>1.5*Math.max(...truth))
 assert.equal(profile.length,36)
 const close=profile.map(r=>gusts.filter((g,i)=>r.misfit[i]<=Math.min(...r.misfit)+1.0001))
 assert.equal(profile.filter((r,i)=>close[i].includes(r.gust)).length,36)
 assert.equal(close.filter(v=>Math.min(...v)<0&&Math.max(...v)>0).length,21)
 profile.forEach((r,i)=>{if(r.shape==='gradual'&&r.gust===-30)assert.ok(close[i].includes(20))})
 const extra=r=>r.misfit[gusts.indexOf(0)]-Math.min(...r.misfit)
 for(const r of profile){
  if(Math.abs(r.gust)>=20)assert.ok(extra(r)>2.4&&extra(r)<18.5)
  if(Math.abs(r.gust)===10)assert.ok(extra(r)>.7&&extra(r)<4.9)
 }
})
