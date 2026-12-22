import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {motionResult,motionPlot,replayChange,changeWidths,changeChannels} from '../src/motionChange.js'
import {initialView,readView,writeView} from '../src/view.js'
import {casesFor} from '../src/drift.js'
const get=k=>JSON.parse(readFileSync('public/data/'+k+'.json'))
const model=get('motion-change'),d={elevator:get('elevator'),drift:get('drift')}

test('motion comparison evaluates only the test times covered by the open data',()=>{
 const s=readView('#view=analysis&section=motion')
 assert.equal(s.changeTime,model.times.shared)
 assert.deepEqual(model.channels,changeChannels)
 assert.deepEqual(model.widths,changeWidths)
 const {trial,ratios,index}=motionResult(s,model)
 assert.equal(trial,'shared')
 assert.equal(ratios[index],15.3791/15.1713)
 assert.equal(readView('#changeTime=1').changeTime,model.start)
 assert.equal(readView('#changeTime=99999').changeTime,model.end)
 assert.equal(readView('#changeTime=64150.23').changeTime,model.times.outboard)
 assert.deepEqual(readView('#changeTime=Infinity&changeChannel=constructor&changeWidth=11'),readView(''))
 for(const changeChannel of model.channels)for(const changeWidth of model.widths){
  for(let changeTime=model.start;changeTime<=model.end;changeTime+=model.step){
   Object.assign(s,{changeChannel,changeWidth,changeTime})
   const res=motionResult(s,model),error=res.errors[res.channel]
   assert.equal(error.key,s.changeChannel)
   assert.equal(res.ratios[res.index],error.joined/error.smooth)
   if(changeTime===model.start){
    const svg=motionPlot(s,model,res)
    assert.doesNotMatch(svg,/NaN|undefined|Infinity/)
    const pts=svg.match(/points="([^"]+)"/)[1].split(' ').map(pair=>pair.split(',').map(Number))
    assert.equal(pts.length,model.rows[changeWidth].length)
    assert.ok(pts.every(([x,y])=>x>=64&&x<=579&&y>=18&&y<=166))
   }
   assert.deepEqual(readView(writeView(s)),s)
  }
 }
})
test('replay uses the intended fitted time without treating the scan as a new separation',()=>{
 for(const key of ['middle','shared','outboard',null]){
  const changeTime=model.times[key]??64143.25
  const s={...initialView(),changeTime,run:'earlyPair',snap:true}
  replayChange(s,model)
  assert.equal(s.t,changeTime)
  assert.equal(s.snap,false)
  assert.ok(s.shedding&&s.releases)
  assert.equal(s.compare,key==='shared')
  const selected=casesFor(s,d).filter(p=>p.release===changeTime).map(p=>p.id)
  assert.deepEqual(selected,key==='shared'?[1,5]:key==='middle'?[1]:key==='outboard'?[5]:[])
  const saved=readView(writeView(s,d),d)
  for(const k of ['t','run','piece','shedding','releases','changeTime','compare'])assert.equal(saved[k],s[k])
 }
})
