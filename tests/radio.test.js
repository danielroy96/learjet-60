import test from 'node:test'
import assert from 'node:assert/strict'
import {END,clock} from '../src/data.js'
import {cues,cueOffsets} from '../src/timeCheck.js'
import {exchanges,audioPlan,playbackStart,radioPosition} from '../src/radioTimeline.js'
import {radioPlayer,reviewedSource} from '../src/radioAudio.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' differs from '+y)
test('four radio alignments retain the report times, caption cues and silent intervals',()=>{
 assert.deepEqual(exchanges.map(x=>clock(x.time,true)),['17:48:00','17:48:29','17:48:39','17:49:03'])
 assert.deepEqual(cues.map(a=>a[1]),[38.4,54.8,66.2,85])
 assert.deepEqual(cueOffsets(0),[0,-12.6,-11.2,-16.4])
 const plan=audioPlan(64000)
 for(const [index,x] of exchanges.entries()){
  const p=plan[index],prev=exchanges[index-1]
  near(p.offset,x.from)
  near(p.duration,x.to-x.from)
  near(64000+p.delay+(x.cue-p.offset),x.time)
  near(x.time-playbackStart(x),1)
  assert.ok(x.start<x.time&&x.time<x.end)
  if(prev){
   assert.ok(p.offset>=prev.to&&x.start>prev.end)
   assert.deepEqual(audioPlan(prev.end,x.start),[])
   assert.equal(radioPosition(prev.end).within,false)
  }
  assert.equal(radioPosition(x.start).within,true)
  assert.equal(radioPosition(playbackStart(x)).queued,true)
  assert.equal(radioPosition(playbackStart(x)-.01).queued,false)
  assert.equal(radioPosition(x.time).queued,false)
 }
 assert.equal(radioPosition(64162).index,-1)
 assert.deepEqual(audioPlan(64162,END),[])
})
test('scrubbing can start and stop inside any call without changing speed or its time origin',()=>{
 for(const x of exchanges){
  const r=audioPlan(x.time,x.end)
  assert.equal(r.length,1)
  near(r[0].offset,x.cue)
  near(r[0].delay,0)
  for(let t=x.start;t<x.end-.1;t+=.09){
   const [row]=audioPlan(t,t+.1)
   assert.equal(row.index,x.index)
   near(row.delay,0)
   near(row.duration,.1)
   near(row.offset-x.cue,t-x.time)
   assert.equal(radioPosition(t).index,x.index)
  }
 }
})
function context(){
 const actions=[],master=[]
 function gain(){
  const param={
   setValueAtTime(){},linearRampToValueAtTime(){},
   setTargetAtTime(value){master.push(value)}
  }
  return {gain:param,connect(){},disconnect(){}}
 }
 return {
  state:'running',currentTime:100,actions,master,
  createGain:gain,createBufferSource:()=>({
   start(...args){actions.push(args)},stop(){actions.push('stop')},connect(){},disconnect(){}
  }),
  close(){this.state='closed';return Promise.resolve()},
  resume(){this.state='running';return Promise.resolve()}
 }
}
test('audio clock survives slow rendering, seeking, pausing, muting and rate changes',()=>{
 const ctx=context(),player=radioPlayer(ctx,{},50)
 const at=(t,speed=1,end=END)=>player.time(t,speed,end)
 near(at(64108),64108)
 assert.equal(ctx.actions.length,3)
 near(ctx.actions[0][0]-100.025,exchanges[1].start-64108)
 ctx.currentTime=102.525
 near(at(64108),64110.5)
 assert.equal(ctx.actions.length,3)
 player.volume(0)
 assert.deepEqual(ctx.master,[0])
 ctx.currentTime=103.525
 near(at(64110.5),64111.5)
 assert.equal(at(64111.5,.5),null)
 assert.deepEqual(ctx.actions.slice(-3),['stop','stop','stop'])
 near(at(64111.5),64111.5)
 near(ctx.actions.at(-3)[1],54.8+2.5)
 near(at(64145),64145)
 near(ctx.actions.at(-1)[1],87)
 assert.equal(ctx.actions.filter(x=>x==='stop').length,6)
 player.stop()
 assert.equal(ctx.actions.at(-1),'stop')
 ctx.currentTime=122.4
 near(at(64145,1,64146),64145)
 near(ctx.actions.at(-1)[2],1)
 ctx.currentTime=125.4
 near(at(64145,1,64146),64146)
 ctx.state='suspended'
 assert.equal(at(64146),null)
 player.resume()
 near(at(64146),64146)
 player.close();player.close()
 assert.equal(ctx.state,'closed')
 assert.equal(at(64146),null)
})
test('unverified files are never decoded, and cancelling the selection prevents a retry',async t=>{
 let calls=0,decoded=false
 const context={decodeAudioData(){decoded=true;return {duration:116.246}}}
 const controller=new AbortController()
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.ok(url.startsWith('https://upload.wikimedia.org/'))
  assert.equal(options.credentials,'omit')
  assert.equal(options.referrerPolicy,'no-referrer')
  calls++
  if(calls===3)controller.abort()
  return new Response('unreviewed substitute')
 })
 await assert.rejects(reviewedSource(context,controller.signal),/reviewed recording/)
 assert.equal(calls,2)
 await assert.rejects(reviewedSource(context,controller.signal),{name:'AbortError'})
 assert.equal(calls,3)
 assert.equal(decoded,false)
})
