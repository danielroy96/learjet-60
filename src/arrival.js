import {clamp} from './data.js'

// One continuous shot from nose contact, through the fire, to the crater
// inspection. The replay clock stays at IMPACT. The camera path is a display
// choice. See docs/final-gap.md and docs/light-and-fire.md.
//
// `wall` is elapsed time on screen. `model` is the time since contact, shared
// with the debris and the fire. It starts at the replay speed, so the aircraft
// leaves the frame at the closing speed it had on the last frame.
export const entryTime=.08
export const openingTime=.16
// The camera draws back to watch the fire, then moves in when the flames have
// mostly gone.
export const watchUntil=8.4
const drawBack=2.2,moveIn=3.4,slowest=.1

const unit=x=>clamp(x,0,1)
export const smoother=x=>{x=unit(x);return x*x*x*(x*(6*x-15)+10)}
export const mix=(a,b,u)=>a+(b-a)*u

// Start with the part of the last playback step that ran past contact.
// A plan view has no fire to wait for.
export function startArrival(speed,over=0,watch=watchUntil){
 const rate=clamp(speed,slowest,1)
 return {rate,watch,wall:Math.max(0,over)/rate,model:Math.max(0,over),closing:0}
}
// `model` is the time since contact on the shared clock.
export function advanceArrival(a,seconds,model=a.model+seconds*a.rate){
 a.wall+=seconds
 a.model=model
 if(model>=a.watch)a.closing+=seconds
 return a.closing<moveIn
}

export function arrivalFrame({wall,model,closing}){
 const u=smoother(closing/moveIn)
 return {
  u,
  back:smoother(unit(wall/drawBack)**.62),
  open:1-(1-unit(model/openingTime))**3,
  // Widens the detailed ground around the opening and raises its grass.
  reveal:smoother((u-.12)/.68),
  entering:model<entryTime,
  veil:1-smoother(wall/.45)
 }
}
export const settledFrame=Object.freeze({u:1,back:1,open:1,reveal:1,entering:false,veil:0})

const nearest=a=>Math.atan2(Math.sin(a),Math.cos(a))
const polar=(aim,az,el,d)=>[aim[0]+Math.sin(az)*Math.cos(el)*d,aim[1]+Math.sin(el)*d,aim[2]+Math.cos(az)*Math.cos(el)*d]

// Where the camera waits while the fire burns. Kilometres, about the middle
// of the measured fire.
export const vantage=Object.freeze({aim:[-.018,.017,-.004],el:.17,distance:.165,fov:41})

// The first part of the move. All poses use kilometres and a level horizon. An
// orbit pose gives an aim point and distance. A free pose is an observer at a
// fixed eye position, who turns towards the fire.
export function watchPose(from,{back,model},speed,ground=[0,0,0]){
 // The dashcam goes on along the road.
 if(from.held)return from
 const fov=mix(from.fov,from.eye?Math.min(from.fov,64):vantage.fov,back)
 if(from.eye){
  const [x,y,z]=from.eye.map((v,i)=>v-vantage.aim[i]),turn=smoother(back/.7)
  return {eye:from.eye,fov,az:from.az+nearest(Math.atan2(x,z)-from.az)*turn,el:mix(from.el,Math.asin(y/Math.hypot(x,y,z)),turn)}
 }
 const distance=from.distance*Math.pow(vantage.distance/from.distance,back)
 // A following camera has the aircraft's velocity at contact. Let it carry on
 // and come to rest at the crater, while the aim rises to the fire.
 const gap=Math.hypot(...from.aim.map((v,i)=>v-ground[i]))
 const left=from.moving?gap?Math.exp(-speed*model/gap):0:1
 const aim=from.aim.map((v,i)=>mix(ground[i]+(v-ground[i])*left,vantage.aim[i],back))
 return {aim,az:from.az,el:mix(from.el,vantage.el,back),distance,fov}
}
// The second part, from there to the inspection pose.
export function glidePose(from,to,{u}){
 const fov=mix(from.fov,to.fov,u),offset=mix(0,to.offset,u)
 if(from.eye){
  const end=polar(to.aim,to.az,to.el,to.distance)
  const eye=from.eye.map((v,i)=>mix(v,end[i],u))
  // Turn towards the crater first, then keep it in view on the way in.
  const [x,y,z]=eye.map((v,i)=>v-to.aim[i]),distance=Math.hypot(x,y,z),turn=smoother(u/.45)
  const az=from.az+nearest(Math.atan2(x,z)-from.az)*turn,el=mix(from.el,Math.asin(y/distance),turn)
  return {eye,az,el,fov,offset,distance}
 }
 const az=from.az+nearest(to.az-from.az)*u,el=mix(from.el,to.el,u)
 const distance=from.distance*Math.pow(to.distance/from.distance,u)
 let left=1-u
 if(Math.abs(from.distance/to.distance-1)>.02)left=(distance-to.distance)/(from.distance-to.distance)
 const aim=from.aim.map((v,i)=>to.aim[i]+(v-to.aim[i])*left)
 return {eye:polar(aim,az,el,distance),az,el,fov,offset,distance}
}
