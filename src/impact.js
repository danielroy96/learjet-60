import {clamp,END,local,ORIGIN,rad,sample,sceneHeight} from './data.js'

// END is the last observation. The replay alone has a short continuation.
// The timing is rounded to the clock resolution from the last 1 s of height
// change. The two alternative poses have the same reference path and clock.
// See docs/final-gap.md and the mesh-to-road check in tests/impact.test.js.
export const contactDelay=.36
export const IMPACT=END+contactDelay
// The inspection slider uses hundredths on the replay clock. Index the
// ticks from the last observation so that it is exactly reachable.
export const reviewTicks=200
export const lastFixTick=reviewTicks-Math.round(contactDelay*100)
export const reviewTime=tick=>END+(clamp(tick,0,reviewTicks)-lastFixTick)/100
export const reviewTick=t=>clamp(Math.round((t-END)*100)+lastFixTick,0,reviewTicks)
export const reviewStart=reviewTime(0)
// Metres east, south and above site elevation at radome contact. The
// airframe's reference point is aft of the nose and still above the road. The
// place comes from the wing mark in aerial video. See docs/debris-field.md.
// Magnetic heading from the preliminary report and signed WMM2025 declination
// on 1 November 2026, at the reported site, 0 km altitude.
export const trueHeading=11-7.534
// The attitude the replay reaches at contact, in degrees. The nose follows the
// projected path. The bank then puts the wings square to the heading that the
// NTSB inferred from the right wing impression. The report gives no bank.
export const contactAttitude=Object.freeze({track:298.7,slope:-70,bank:66.1})
export const contactCentre=Object.freeze({east:3.87,south:-2.36,height:8.55})

export const replayEnd=s=>s.page==='flight'||s.page==='fragments'||(s.page==='site'&&s.cam==='ground')?IMPACT:END
export const contactPhase=t=>t>END?t>=IMPACT?'Ground impact':'Projected descent':''
export const canEndAtSite=s=>s.page==='flight'||s.page==='site'&&s.cam==='ground'
export const atImpact=s=>canEndAtSite(s)&&s.t>=IMPACT
export const showCrater=s=>atImpact(s)&&!s.contact
export function limitImpactView(s){
 if(!atImpact(s)){
  s.measureCrater=s.debrisView=false
  if(s.after)s.after=null
  if(s.page!=='flight'||s.t<reviewStart||s.playing)s.contact=false
 }
}

export function approach(rows){
 const last=rows.at(-1)
 const [east,south]=local(last.lat,last.lon).map(k=>k*1000)
 const height=sceneHeight(last)*1000
 const down=(sample(rows,END-1).geo-last.geo)*.3048
 const dx=contactCentre.east-east,dz=contactCentre.south-south
 const drop=height-contactCentre.height,run=Math.hypot(dx,dz)
 const speed=run/contactDelay
 return {last,east,south,height,dx,dz,down,drop,run,speed,duration:drop/down,
  slope:-Math.atan2(drop,run)/rad,track:(Math.atan2(dx,-dz)/rad+360)%360}
}

// Velocity over the projected interval in metres per second east, up and
// south. The replay carries it through contact to keep the motion continuous.
export function contactVelocity(rows){
 const p=approach(rows)
 return [p.dx,-p.drop,p.dz].map(k=>k/contactDelay)
}

// Deliberately construct a separate position without receiver, pressure or
// GNSS values. Never append it to the source trace or the release solver.
export function replayPoint(rows,t){
 if(t<=END)return sample(rows,t)
 const p=approach(rows)
 const elapsed=clamp(t-END,0,contactDelay)
 const u=t>=IMPACT?1:elapsed/contactDelay
 const height=p.height-u*p.drop
 return {t:Math.min(t,IMPACT),i:p.last.i,exact:false,projected:true,elapsed,
  lat:ORIGIN[0]-(p.south+u*p.dz)/110798,lon:ORIGIN[1]+(p.east+u*p.dx)/99584,
  height,clearance:p.drop*(1-u),geo:null,baro:null,
  track:p.track,gs:p.speed*3600/1852,slope:p.slope,vr:-p.drop/contactDelay*60/.3048}
}
