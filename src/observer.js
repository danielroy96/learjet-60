import {local,sceneHeight,rad,END,clamp} from './data.js'
import {IMPACT} from './impact.js'
import {dashcam,dashcamEye,dashcamFov} from './dashcam.js'

export const fromRoad=s=>s.page==='site'&&s.cam==='ground'
export const roadStart=END-8
export const roadTicks=Math.round(100*(IMPACT-roadStart))
export const roadSpeeds=[.1,.25,.5,1]
export const eyeHeight=1.7

// Positions on the western footpath, east + .036 * south = -4 metres.
// Ground offsets in metres from the site's reference elevation. Sampled
// from road.bin with the same interpolator used to build the terrain.
export const observers=[
 {key:'north',x:.0014,z:-.150,ground:.005524,aim:142},
 {key:'south',x:-.00976,z:.160,ground:-.168453,aim:38}
]
export const observer=s=>observers[s.south?1:0]
// The dashcam's place at a time on the replay clock, in kilometres. Its speed
// comes from the frames after contact. Before them it keeps the speed at contact.
export function dashcamAt(t){
 const {east,south}=dashcamEye(t-IMPACT)
 return {key:'dash',x:east/1000,z:south/1000,ground:0}
}
export const viewpoint=(s,t)=>s.dash?dashcamAt(t):observer(s)
export function sightline(s,p){
 const o=viewpoint(s,p.t+(p.t>=IMPACT&&s.after?s.after.t:0))
 const [x,z]=local(p.lat,p.lon)
 const y=sceneHeight(p)
 const eye=[o.x,(o.ground+(s.dash?dashcam.height:eyeHeight))/1000,o.z]
 const [dx,dy,dz]=[x-eye[0],y-eye[1],z-eye[2]]
 const range=Math.hypot(dx,dy,dz)
 const bearing=(Math.atan2(dx,-dz)/rad+360)%360
 const elevation=Math.atan2(dy,Math.hypot(dx,dz))/rad
 return {eye,x,y,z,range,bearing,elevation}
}

// A change of focal length never changes the observer's position. The
// wide lens keeps a fixed optical axis even when the aircraft is distant.
export function roadFrame(s,p,aspect,zoom=1,yaw=0,pitch=0,height=600){
 const line=sightline(s,p)
 const {eye,bearing,elevation}=line
 if(s.dash){
  const fov=dashcamFov(aspect)
  return {eye,az:(180+dashcam.yaw)*rad+Math.atan(.036)+yaw,el:clamp(dashcam.pitch*rad+pitch,-.65,1.568),
   fov:2*Math.atan(Math.tan(fov*rad/2)/zoom)/rad}
 }
 const fov=s.trackJet?14:Math.max(99,2*Math.atan(.70/aspect)/rad)
 // Leave room above the highest ray for controls on a small screen.
 const aim=clamp(38+(530-height)/96,37,41)
 // Fixed horizontal optical axis parallel to the surveyed curb. Use
 // the same lens and observer position to isolate the effect of aim.
 const along=(s.south?0:180)+Math.atan(.036)/rad
 const az=(s.trackJet?bearing:s.levelRoad?along:observer(s).aim)*rad+yaw
 const el=clamp((s.trackJet?elevation:s.levelRoad?0:aim)*rad+pitch,-.65,1.568)
 return {eye,az,el,fov:2*Math.atan(Math.tan(fov*rad/2)/zoom)/rad}
}
export function roadFix(rows,t,dir){
 if(dir<0)return Math.max(roadStart,rows.findLast(p=>p.t<t-.001)?.t??roadStart)
 return rows.find(p=>p.t>t+.001)?.t??IMPACT
}
export function openRoad(s,t,speed){
 s.page='site'
 s.cam='ground'
 s.area=false
 s.close=true
 s.range=3
 s.partSpan=''
 s.t=Number.isFinite(t)?clamp(t,roadStart,IMPACT):roadStart
 s.speed=roadSpeeds.includes(speed)?speed:.25
 s.playing=false
}
