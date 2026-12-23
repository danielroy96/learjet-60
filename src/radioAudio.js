import {audioEnd,audioPlan} from './radioTimeline.js'

// Commons original and its MPEG audio transcode. Only the two reviewed
// versions may be cut at these offsets. No network access on import.
const base='https://upload.wikimedia.org/wikipedia/commons/'
const file='N722BD_crash_ATC_traffic.oga'
export const media=[
 {href:base+'5/5e/'+file,hash:'2e6a131dc2f5a34045756461e364e7f61b84bcfa2f719b1c5ca0cd98f9d8ffbe'},
 {href:base+'transcoded/5/5e/'+file+'/'+file+'.mp3',hash:'c4dce73cd38e0d5daed11a3f9ef6491f956f7ef7a5350b526677014f3d6d0a06'}
]
export async function reviewedSource(context,signal){
 for(const {href,hash} of media){
  try{
   signal.throwIfAborted()
   const res=await fetch(href,{signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!res.ok)continue
   const bytes=await res.arrayBuffer()
   const check=await crypto.subtle.digest('SHA-256',bytes)
   if(Array.from(new Uint8Array(check),x=>x.toString(16).padStart(2,'0')).join('')!==hash)continue
   signal.throwIfAborted()
   const buffer=await context.decodeAudioData(bytes)
   if(Math.abs(buffer.duration-116.246)<.1)return buffer
  }catch{signal.throwIfAborted()}
 }
 throw Error('The reviewed recording is unavailable or could not be verified. You can still use the silent replay.')
}

// On 1× playback the browser audio clock drives the displayed time, even
// when a frame is missed. Every interruption invalidates the entire queue.
export function radioPlayer(context,buffer,initialVolume){
 const master=context.createGain()
 master.gain.value=initialVolume/100
 master.connect(context.destination)
 const nodes=[]
 let origin=null,closed=false,after=null
 function stop(){
  origin=after=null
  for(const [source,gain] of nodes.splice(0)){
   source.stop()
   source.disconnect()
   gain.disconnect()
  }
 }
 function close(){
  if(closed)return
  stop()
  closed=true
  master.disconnect()
  context.close().catch(()=>{})
 }
 function start(t,end,tail){
  stop()
  const now=context.currentTime+.025
  origin={t,last:t,now,end,tail}
  for(const {delay,offset,duration} of audioPlan(t,tail?audioEnd:end)){
   const source=context.createBufferSource()
   source.buffer=buffer
   const gain=context.createGain()
   source.connect(gain)
   gain.connect(master)
   const when=now+delay,fade=Math.min(.008,duration/3)
   gain.gain.setValueAtTime(0,when)
   gain.gain.linearRampToValueAtTime(1,when+fade)
   gain.gain.setValueAtTime(1,when+duration-fade)
   gain.gain.linearRampToValueAtTime(0,when+duration)
   source.start(when,offset,duration)
   nodes.push([source,gain])
  }
 }
 return {
  stop,close,
  volume(value){
   if(!closed)master.gain.setTargetAtTime(value/100,context.currentTime,.015)
  },
  resume(){
   if(!closed&&context.state!=='running')context.resume().catch(()=>{})
  },
  // Let the recording run on after the flight clock has ended. The caller
  // keeps the display at the end and reads the audio position from after().
  finish(){
   if(origin?.tail&&context.state==='running')after=origin
   else stop()
   origin=null
  },
  after(){
   if(!after)return null
   const t=after.t+Math.max(0,context.currentTime-after.now)
   if(closed||context.state!=='running'||t>=audioEnd){stop();return null}
   return t
  },
  time(t,speed,end,tail=false){
   if(closed||speed!==1||context.state!=='running'){
    if(origin)stop()
    return null
   }
   if(!origin||Math.abs(t-origin.last)>1e-6||end!==origin.end||tail!==origin.tail)start(t,end,tail)
   origin.last=Math.min(end,origin.t+Math.max(0,context.currentTime-origin.now))
   return origin.last
  }
 }
}

// Run only from an explicit activation. Resume in the same user gesture
// as AudioContext creation, before awaiting the remote file (Safari).
export async function prepareRadio(volume,signal){
 if(!globalThis.AudioContext||!globalThis.crypto?.subtle)throw Error('Radio playback requires Web Audio and a secure connection.')
 const context=new AudioContext({latencyHint:'interactive'})
 const abort=()=>context.close().catch(()=>{})
 signal.addEventListener('abort',abort,{once:true})
 try{
  const [,buffer]=await Promise.all([context.resume(),reviewedSource(context,signal)])
  signal.throwIfAborted()
  return radioPlayer(context,buffer,volume)
 }catch(e){
  if(!signal.aborted)abort()
  throw e
 }finally{signal.removeEventListener('abort',abort)}
}
