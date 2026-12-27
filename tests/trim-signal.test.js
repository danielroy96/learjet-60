import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {trimHistory,trimRows,trimSchedules} from '../src/trimSignal.js'
import {inputFor} from '../src/inputs.js'
import {readView,writeView} from '../src/view.js'
import {segments,cues} from '../src/radioTimeline.js'

const read=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const reference=read('trim-signal'),file=inputFor('trim-signal',reference)
const extra=read('trim-startup')
const near=(v,x,t=1e-5)=>assert.ok(Math.abs(v-x)<=t,v+' vs '+x)

test('all thirty movement histories agree with independent Python intervals at both delays',()=>{
 const mapping={base:'alone',thrust:'thrust change',full:'full help'}
 let n=0
 for(const [mode] of trimSchedules)for(const [eff,key] of Object.entries(mapping)){
  for(const delay of ['0.25','1.0']){
   const rows=trimRows(file,mode,eff,delay)
   for(const v of rows){
    const src=reference.modes[mode][v.id][key]
    const t=src.timing
    near(src.adaptive,src.fixed,.097)
    assert.equal(v.runs.length,t.count)
    near(v.motion,t.motion_s)
    near(v.runs.at(-1)[1],t.end)
    assert.equal(v.partial,t.truncated)
    assert.equal(v.cues.length===0,v.signal===0)
    near(v.signal,t[delay].seconds)
    assert.deepEqual(v.atCall,t[delay].at_call)
    assert.ok(v.signal<=v.motion&&v.overlap<=v.signal+1e-7)
    assert.ok(v.travel[0]<=v.travel[1]+1e-7&&v.travel[1]<=4.7000001)
    assert.ok(v.limit<=1.000001)
    if(v.id==='continuous')assert.deepEqual(v.atCall,[true,true,true])
    if(v.id==='brief'||v.id==='closely_spaced')assert.equal(v.cues.length,0)
    n++
   }
  }
 }
 assert.equal(n,60)
})

test('apply delay separately to each motion and discard any movement after the cutoff',()=>{
 const f={start:64100,seconds:1.5,product:.02,on:.75,off:.5}
 const h=trimHistory(f,64101.5,64100.5,.25)
 assert.deepEqual(h.runs,[[64100,64100.75],[64101.25,64101.5]])
 assert.deepEqual(h.cues,[[64100.25,64100.75]])
 assert.ok(h.partial)
 near(h.motion,1)
 near(h.signal,.5)
 near(h.overlap,0)
 assert.equal(trimHistory(f,64103,64100.5,1).signal,0)
})

test('the complete shared continuous interval includes the call and spans a gap in the edited clip',()=>{
 const examples=trimSchedules.flatMap(([m])=>['base','thrust','full'].map(e=>trimRows(file,m,e,1)[0]))
 const start=Math.max(...examples.map(x=>x.cues[0][0]))
 const end=Math.min(...examples.map(x=>x.cues[0][1]))
 near(start-64080,10.4746,.0001)
 near(end-64080,31.0588,.0001)
 assert.equal(file.call,cues.find(r=>r[2]==='Mayday')[0])
 assert.ok(start<segments[0].end&&end>segments[1].start)
 near(segments[1].start-segments[0].end,12.425)
})

test('motor response fits conserve each command period and re-evaluate in a second solver',()=>{
 assert.equal(extra.length,12)
 for(const x of extra){
  const [on,off]=file.limits[x.case]
  const inRange=(v,[a,b])=>v>=a-1e-7&&v<=b+1e-7
  assert.ok(inRange(x.params[20]+x.loss,on))
  assert.ok(inRange(x.params[21]-x.loss,off))
  assert.equal(x.timing['0.25'].seconds,0)
  near(x.adaptive,x.fixed,.17)
 }
 for(const [m] of trimSchedules){
  const group=extra.filter(r=>r.mode===m&&r.loss===.075)
  assert.ok(group.find(v=>v.case==='brief').adaptive>28)
  assert.ok(group.find(v=>v.case==='closely_spaced').adaptive<7)
 }
})

test('trim settings keep their own share links and reject unknown patterns',()=>{
 const s=readView('#view=analysis&section=trim&trimSchedule=gap_advanced&trimEffect=thrust&trimPattern=brief&trimDelay=1.0')
 const copy=readView(writeView(s))
 assert.deepEqual([copy.section,copy.trimSchedule,copy.trimEffect,copy.trimPattern,copy.trimDelay],['trim','gap_advanced','thrust','brief','1.0'])
 assert.equal(readView('#trimPattern=observed').trimPattern,'continuous')
})
