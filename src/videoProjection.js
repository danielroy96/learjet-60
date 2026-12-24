import {END,rad} from './data.js'
import {contactDelay,IMPACT,replayPoint} from './impact.js'
import {roadFrame,sightline} from './observer.js'

// Pixel origin at the upper left. A magnitude relative to image horizontal,
// accompanied by the signed components so opposite views are distinguishable.
export function imageMotion(points){
 const start=points[0],stop=points.at(-1)
 const dx=stop.x-start.x,dy=stop.y-start.y
 return {points,dx,dy,angle:Math.atan2(dy,Math.abs(dx))/rad}
}
export function measuredMotion(record,cut){
 const points=record.samples.map(sample=>sample.masks[cut])
 const distinct=points.filter((p,i)=>!i||p.x!==points[i-1].x||p.y!==points[i-1].y)
 return imageMotion(distinct)
}

// Sensitivity test on the endpoint vector only. The local background
// matches provide no registration of the intervening images.
export function relativeAngle({dx,dy},patch){
 return Math.atan2(dy-patch.dy,Math.abs(dx-patch.dx))/rad
}

// Pinhole projection matching the fixed roadside camera, at a reproducible
// viewport, before any orbit or zoom. Do not calibrate it to a video frame.
export function projectRoad(p,s,width=1920,height=1080){
 const {eye,az,el,fov}=roadFrame(s,p,width/height,1,0,0,height)
 const {x,y,z}=sightline(s,p)
 const east=x-eye[0],up=y-eye[1],north=eye[2]-z
 const right=east*Math.cos(az)-north*Math.sin(az)
 const ahead=east*Math.sin(az)+north*Math.cos(az)
 const depth=ahead*Math.cos(el)+up*Math.sin(el)
 if(depth<=0)return null
 const pixels=height/2/Math.tan(fov*rad/2)/depth
 return {x:width/2+pixels*right,y:height/2-pixels*(up*Math.cos(el)-ahead*Math.sin(el))}
}

export function observerMotion(rows,south,levelRoad){
 const times=[END,END+contactDelay/3,END+contactDelay*2/3,IMPACT]
 return imageMotion(times.map(t=>projectRoad(replayPoint(rows,t),{south,levelRoad})))
}
