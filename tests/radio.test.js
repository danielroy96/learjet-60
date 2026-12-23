import test from 'node:test'
import assert from 'node:assert/strict'
import {END,clock} from '../src/data.js'
import {cues,cueOffsets} from '../src/timeCheck.js'
import {IMPACT} from '../src/impact.js'
import {audioEnd,audioPlan,exchanges,playbackStart,radioPosition,recordingStart,replayTime,segments,uncutTime} from '../src/radioTimeline.js'
import {radioPlayer,reviewedSource} from '../src/radioAudio.js'
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' differs from '+y)
test('one offset places the whole clip and agrees with the published call times',()=>{
 assert.equal(segments[0].from,0)
 assert.ok(116.246-segments.at(-1).to<.01)
 const plan=audioPlan(64000)
 assert.equal(plan.length,7)
 let removed=0
 for(const [i,x] of segments.entries()){
  near(plan[i].offset,x.from)
  near(plan[i].duration,x.to-x.from)
  near(64000+plan[i].delay,x.start)
  near(x.start-x.from-x.shift,recordingStart)
  const prev=segments[i-1]
  if(!prev)continue
  // Only the repeated 0.17 s of silence is left out.
  assert.ok(x.from-prev.to<.171&&x.start>=prev.end)
  removed+=x.start-prev.end
  assert.deepEqual(audioPlan(prev.end,x.start),[])
 }
 assert.ok(Math.abs(removed-31.2)<.1)
 // Each published time falls inside its passage. A passage can open earlier,
 // for example with the first of the crew's last two transmissions.
 const reported=exchanges.filter(x=>x.time!==x.start)
 assert.deepEqual(reported.map(x=>clock(x.time,true)),['17:48:00','17:48:29','17:48:39','17:49:03','17:49:22'])
 for(const x of reported)assert.ok(x.start<x.time+.6&&x.time<x.end,x.label)
 for(const [time,cue] of cues)assert.ok(Math.abs(replayTime(cue)-time)<1.75)
 assert.ok(Math.abs(replayTime(103.78)-64162)<.5)
 for(let i=0;i<cues.length;i++)assert.ok(cueOffsets(i,uncutTime).every(d=>Math.abs(d)<=1.5))
 assert.deepEqual(cueOffsets(0),[0,-12.6,-11.2,-16.4])
})
test('named passages follow in order and the last calls run past the end of the flight',()=>{
 for(const [index,x] of exchanges.entries()){
  const prev=exchanges[index-1]
  near(x.start-playbackStart(x),1)
  if(prev)assert.ok(x.start>=prev.end&&x.from>=prev.to)
  assert.equal(radioPosition(x.start).index,index)
  assert.equal(radioPosition(x.start).within,true)
  if(!prev||prev.end<playbackStart(x)){
   assert.equal(radioPosition(playbackStart(x)).queued,true)
   assert.equal(radioPosition(playbackStart(x)-.01).queued,false)
  }
 }
 assert.ok(exchanges.at(-1).start<END&&exchanges.at(-1).end>IMPACT)
 assert.equal(radioPosition(audioEnd).index,-1)
 assert.deepEqual(audioPlan(audioEnd),[])
})
test('scrubbing can start and stop inside any segment without changing speed or its time origin',()=>{
 for(const [index,x] of segments.entries()){
  for(let t=x.start;t<x.end-.1;t+=.09){
   const [row]=audioPlan(t,t+.1)
   assert.equal(row.index,index)
   near(row.delay,0)
   near(row.duration,.1)
   near(replayTime(row.offset+1e-9)-1e-9,t)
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
 const scheduled=audioPlan(64108,END).length
 near(at(64108),64108)
 assert.equal(ctx.actions.length,scheduled)
 near(ctx.actions[0][0]-100.025,segments[1].start-64108)
 ctx.currentTime=102.525
 near(at(64108),64110.5)
 assert.equal(ctx.actions.length,scheduled)
 player.volume(0)
 assert.deepEqual(ctx.master,[0])
 ctx.currentTime=103.525
 near(at(64110.5),64111.5)
 assert.equal(at(64111.5,.5),null)
 assert.deepEqual(ctx.actions.slice(-scheduled),Array(scheduled).fill('stop'))
 near(at(64111.5),64111.5)
 near(replayTime(ctx.actions.at(-scheduled)[1]),64111.5)
 near(at(64145),64145)
 const late=audioPlan(64145,END).length
 near(replayTime(ctx.actions.at(-late)[1]),64145)
 assert.equal(ctx.actions.filter(x=>x==='stop').length,2*scheduled)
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
test('the last controller calls continue after contact until stopped',()=>{
 const ctx=context(),player=radioPlayer(ctx,{},50),from=IMPACT-1
 const starts=()=>ctx.actions.filter(x=>x!=='stop').length
 near(player.time(from,1,IMPACT,true),from)
 assert.equal(starts(),2)
 ctx.currentTime+=1.1
 near(player.time(from,1,IMPACT,true),IMPACT)
 player.finish()
 assert.ok(!ctx.actions.includes('stop'))
 near(player.after(),from+1.075)
 ctx.currentTime+=5
 near(player.after(),from+6.075)
 player.stop()
 assert.equal(player.after(),null)
 assert.equal(ctx.actions.filter(x=>x==='stop').length,2)
 // It ends by itself, and a shorter window never continues.
 player.time(from,1,IMPACT,true);player.finish()
 ctx.currentTime+=30
 assert.equal(player.after(),null)
 player.time(from,1,IMPACT);player.finish()
 assert.equal(player.after(),null)
 player.close()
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
