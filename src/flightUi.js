import {radioPosition} from './radioTimeline.js'
import {flightPose} from './performance.js'
import {deckCues,onDeck,seated} from './cockpit.js'
import {deckPhase,phases} from './deckState.js'

import {mountControls} from './controls/mount.js'

// Pass display values and commands across the boundary. Track samples
// and the Three.js object tree stay outside Vue's reactive graph.
let client,reading
export function setFlightCommands(commands){client=mountControls(commands)}
export function openRadioDialog(caller,t,modal){client.showRadio(caller,t,modal)}
export const notify=(title,description,icon,color)=>client.notify({title,description,icon,color})
export function radioLoading(loading){client.setRadio(loading?{loading:true}:null)}
export function syncControls(s){
 const cockpit=onDeck(s),parked=seated(s)
 client.setTargets({
  panel:cockpit?document.getElementById(parked?'seat-controls':'pilot-controls'):null,
  legend:cockpit?document.getElementById('pilot-views'):null,
  settings:{flight:s.page==='flight',parked,utc:s.utc,deckView:s.deckView,deckRight:s.deckRight,deckRoll:s.deckRoll,
   deckClouds:s.deckClouds,deckScreens:s.deckScreens}
 })
}
export function updateDeckPanel(s,d){
 const pose=flightPose(d,s.t,s.deckRoll,false,s.wingFit)
 const cue=deckCues.findLast(([time])=>time<=s.t)?.[0]??null
 const bank=pose.estimated?Math.round(pose.bank*10)/10:null
 const slope=Math.round(pose.slope*10)/10
 const phase=phases[deckPhase(s.t)]
 if(reading?.cue===cue&&reading?.slope===slope&&reading?.bank===bank&&reading.phase===phase)return
 reading={slope,bank,cue,phase}
 client?.setReading(reading)
}

let previous
export function radioDisplay(s,enabled,after=null){
 if(!client)return
 if(!enabled){
  if(previous)client.setRadio(null)
  previous=null
  return
 }
 const {index,within,queued,remaining}=radioPosition(after??s.t),playing=s.playing||after!=null
 if(previous&&index===previous.index&&within===previous.within&&queued===previous.queued&&remaining===previous.remaining&&
    playing===previous.playing&&s.speed===previous.speed)return
 previous={index,within,queued,remaining,playing,speed:s.speed}
 client.setRadio(previous)
}
