import {performanceAt} from './performance.js'
import {sample,FREEZE} from './data.js'

// Operating schedule, in indicated knots or Mach. Standard configuration.
// See docs/control-surfaces.md. No inference about Mach trim or AP status.
export function operatingLimit(ft){
 if(!Number.isFinite(ft)||ft<0||ft>51000)return null
 if(ft<=8000)return {kias:300}
 if(ft<=20000)return {kias:340}
 if(ft<23000)return {kias:340-(ft-20000)/300}
 if(ft<26750)return {kias:330}
 if(ft<=37000)return {mach:.81}
 if(ft<43000)return {mach:.81-(ft-37000)*.03/6000}
 return {mach:.78}
}

// Standard static pressure associated with pressure altitude. This interval
// ends below 11 km. Unlike ADS-B groundspeed, the model uses all three axes.
const p0=101325,a0=Math.sqrt(1.4*287.05*288.15)*3600/1852
export function pressurePa(ft){
 if(!Number.isFinite(ft)||ft<0||ft*.3048>11000)return null
 return p0*(1-.0065/288.15*ft*.3048)**5.25588
}
// Invert the subsonic isentropic total-to-static pressure relation.
// Pitot impact pressure is distinct from the dynamic pressure in performanceAt.
const pitot=m=>Math.expm1(3.5*Math.log1p(.2*m*m))
const speed=x=>Math.sqrt(5*Math.expm1(2/7*Math.log1p(x)))
export const calibratedFrom=(mach,pa)=>a0*speed(pa/p0*pitot(mach))
export function calibratedKnots(mach,ft){
 const p=pressurePa(ft)
 if(p==null||!(mach>=0&&mach<1))return null
 return calibratedFrom(mach,p)
}
export function machForCalibrated(knots,ft){
 const p=pressurePa(ft)
 if(p==null||!Number.isFinite(knots)||knots<0)return null
 const m=speed(p0/p*pitot(knots/a0))
 return m<1?m:null
}
export const loadStart=64094.95,loadEnd=64163
export function airComparison(d,t,bias=0,seconds=5){
 if(t<loadStart||t>loadEnd||t>=FREEZE)return null
 const a=performanceAt(d,t,seconds,bias)
 const ft=sample(d.rows,t).baro,limit=operatingLimit(ft)
 if(!a||!limit)return null
 const reference=limit.mach??machForCalibrated(limit.kias,ft)
 return {...a,t,ft,limit,reference,calibrated:calibratedKnots(a.mach,ft),knots:a.tas*3600/1852}
}
export function loadProfile(d,bias=0,seconds=5){
 const profile=[airComparison(d,loadStart,bias,seconds)]
 for(let t=64095;t<=loadEnd;t+=.25)profile.push(airComparison(d,t,bias,seconds))
 return profile
}
