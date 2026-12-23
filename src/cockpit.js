import {END,clamp,rad} from './data.js'
import {IMPACT} from './impact.js'
export const inCockpit=s=>s.page==='flight'&&s.cam==='cockpit'
// The aircraft page shows the same deck at rest, apart from the recorded flight.
export const seated=s=>s.page==='aircraft'&&s.cam==='cockpit'
export const onDeck=s=>inCockpit(s)||seated(s)
export const deckViews=['forward','wide','panel']
export const deckCues=[
 [64068,'Before climb'],[64080,'Precipitation'],[64094.95,'Geometric high'],[64109,'Mayday'],
 [64119,'Overspeed'],[64143,'Bank report'],[END-8,'Last 8 s of data'],[END,'Last fix'],[IMPACT,'Impact · model']
]
// Meters relative to the external model's reference point, x to starboard,
// y up and z aft. This is an assumed eye point, not a measured crew position.
export const pilotEye=right=>[right?.388:-.388,.44,-5.50]
export function headView(s,aspect,zoom=1,yaw=0,pitch=0){
 const sign=s.deckRight?-1:1
 const panel=s.deckView==='panel',forward=s.deckView==='forward'
 const vertical=forward?47:panel?81:74
 const nominal=clamp(2*Math.atan(Math.tan(vertical*rad/2)*1.8/aspect)/rad,vertical*.8,vertical*(aspect<1?1.12:1.04))
 const fov=2*Math.atan(Math.tan(nominal*rad/2)/zoom)/rad
 return {fov,eye:pilotEye(s.deckRight),yaw:clamp((forward?0:panel?23:7)*sign*rad+yaw,-1.46,1.46),
  pitch:clamp((forward?0:panel?-26:-9)*rad+pitch,-1.05,.44)}
}
export function takeSeat(s){
 s.page='aircraft'
 s.cam='cockpit'
 s.component=''
 s.cut=s.cutMs=0
}
export function openCockpit(s,t){
 s.cam='cockpit'
 s.page='flight'
 s.partSpan=''
 s.compare=false
 s.shedding=false
 s.daylight=true
 s.layer='none'
 s.flashes=false
 if(t!=null){
  s.t=clamp(t,64000,IMPACT)
  s.range=s.t<END-90?2:3
  s.speed=1
 }
}
