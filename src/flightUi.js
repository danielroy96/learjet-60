import {radioPosition} from './radioTimeline.js'
import {flightPose} from './performance.js'
import {deckCues,inCockpit} from './cockpit.js'

// A one-way bridge. Three.js objects and track samples stay outside Vue's
// reactive graph. The module is fetched only when a control is first used.
let client,loading,dispatch,current,reading
export function setFlightCommands(commands){dispatch=commands}
export function ensureFlightUI(){
 if(!loading)loading=import('./controls/mount.js').then(({mountControls})=>{
  client=mountControls((key,value)=>dispatch(key,value))
  client.setTargets(current)
  if(reading)client.setReading(reading)
  return client
 }).catch(e=>{
  loading=undefined
  const target=current?.panel
  if(target)target.textContent='Unable to load cockpit controls. Reload to try again.'
  console.warn('Flight controls unavailable',e)
  return null
 })
 return loading
}
export function syncControls(s){
 const cockpit=inCockpit(s)
 current={
  panel:cockpit?document.getElementById('pilot-controls'):null,
  legend:cockpit?document.getElementById('pilot-views'):null,
  settings:{flight:s.page==='flight',utc:s.utc,deckView:s.deckView,deckRight:s.deckRight,deckRoll:s.deckRoll,
   deckClouds:s.deckClouds,deckScreens:s.deckScreens}
 }
 if(client)client.setTargets(current)
 else if(current.panel)ensureFlightUI()
}
export function updateDeckPanel(s,d){
 const pose=flightPose(d,s.t,s.deckRoll)
 const cue=deckCues.findLast(([time])=>time<=s.t)?.[0]??null
 const bank=pose.estimated?Math.round(pose.bank*10)/10:null
 const slope=Math.round(pose.slope*10)/10
 if(reading?.cue===cue&&reading?.slope===slope&&reading?.bank===bank)return
 reading={slope,bank,cue}
 client?.setReading(reading)
}

let previous
export function radioDisplay(s,enabled){
 if(!client)return
 if(!enabled){
  if(previous)client.setRadio(null)
  previous=null
  return
 }
 const {index,within,queued,remaining}=radioPosition(s.t)
 if(previous&&index===previous.index&&within===previous.within&&queued===previous.queued&&remaining===previous.remaining&&
    s.playing===previous.playing&&s.speed===previous.speed)return
 previous={index,within,queued,remaining,playing:s.playing,speed:s.speed}
 client.setRadio(previous)
}
