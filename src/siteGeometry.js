import {END,local,sample,rad} from './data.js'
import {flightPose} from './performance.js'

// Magnetic heading from the preliminary report and signed WMM2025 declination
// on 1 November 2026, at the reported site, 0 km altitude.
export const trueHeading=11-7.534
export function siteGeometry(rows,seconds){
 const a=sample(rows,END-seconds),b=sample(rows,END)
 const [x1,z1]=local(a.lat,a.lon),[x2,z2]=local(b.lat,b.lon)
 const drop=(a.geo-b.geo)*.3048
 const distance=Math.hypot(x2-x1,z2-z1)*1000
 return {drop,distance,angle:Math.atan2(drop,distance)/rad,track:b.track,
  fixDistance:Math.hypot(x2,z2)*1000,delta:(trueHeading-b.track+360)%360}
}
export const wmm='https://geomag.bgs.ac.uk/web_service/GMModels/wmm/2025/?latitude=26.632833&longitude=-80.113077&altitude=0&date=2026-11-01&format=json'

// Orthographic projection of the aircraft's lateral axis (+X) at the pose
// held from END to contact. Components are in a heading-aligned frame.
// The perpendicular in plan is a constructed line, not a recovered heading.
export function wingProjection({track,slope,bank}){
 const theta=slope*rad,phi=bank*rad
 const right=Math.cos(phi),aft=-Math.sin(theta)*Math.sin(phi)
 if(Math.hypot(right,aft)<1e-10)return null // vertical span
 const normal=(track+Math.atan2(aft,right)/rad+360)%360
 return {normal,span:(normal+90)%360,offset:Math.abs((trueHeading-normal+540)%360-180)}
}

export function contactOrientation(data,roll){
 const pose=flightPose(data,END,roll)
 return {...pose,...wingProjection(pose)}
}
