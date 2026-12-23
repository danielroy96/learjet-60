import {clamp} from './data.js'

// One continuous shot from nose contact to the crater inspection. This is
// presentation time only. The replay clock stays at IMPACT, and neither the
// opening of the crater nor the camera path represents measured dynamics.
// See docs/final-gap.md.
//
// `wall` is elapsed time on screen. `model` follows the replay speed, so the
// aircraft leaves the frame at the closing speed it had on the last frame.
export const entryTime=.08
export const openingTime=.16
const slowest=.1

const unit=x=>clamp(x,0,1)
export const smoother=x=>{x=unit(x);return x*x*x*(x*(6*x-15)+10)}
export const mix=(a,b,u)=>a+(b-a)*u

// Start with the part of the last playback step that ran past contact.
export function startArrival(speed,over=0){
 const rate=clamp(speed,slowest,1)
 return {rate,wall:Math.max(0,over)/rate,model:Math.max(0,over),duration:1.4+.1/rate}
}
export function advanceArrival(a,seconds){
 a.wall+=seconds
 a.model+=seconds*a.rate
 return a.wall<a.duration
}

export function arrivalFrame({wall,model,duration}){
 // Leave promptly as the following camera comes to rest, then settle slowly.
 const u=smoother(unit(wall/duration)**.7)
 // The last of the earlier scene leaves before the camera comes to rest.
 const spread=unit((u-.12)/.68)
 return {
  u,
  open:1-(1-unit(model/openingTime))**3,
  // Outer radius in metres of the surface that replaces the earlier road.
  reveal:spread?6*Math.pow(70,spread):0,
  entering:model<entryTime,
  veil:1-smoother(wall/.45)
 }
}

const nearest=a=>Math.atan2(Math.sin(a),Math.cos(a))
const polar=(aim,az,el,d)=>[aim[0]+Math.sin(az)*Math.cos(el)*d,aim[1]+Math.sin(el)*d,aim[2]+Math.cos(az)*Math.cos(el)*d]

// Both poses use kilometres and a level horizon. An orbit pose gives an aim
// point and distance. A free pose is an observer at a fixed eye position.
export function glidePose(from,to,{u,model},speed){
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
 const gap=Math.hypot(...from.aim.map((v,i)=>v-to.aim[i]))
 // A following camera has the aircraft's velocity at contact. Let it carry
 // on and come to rest at the crater. A distant camera closes on the site.
 let left=1-u
 if(from.moving)left=gap?Math.exp(-speed*model/gap)*(1-u):0
 else if(Math.abs(from.distance/to.distance-1)>.02)left=(distance-to.distance)/(from.distance-to.distance)
 const aim=from.aim.map((v,i)=>to.aim[i]+(v-to.aim[i])*left)
 return {eye:polar(aim,az,el,distance),az,el,fov,offset,distance}
}
