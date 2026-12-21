import {clamp,rad,motion,sample,END} from './data.js'

// The supplied samples already include interpolation in the 3-D hourly model.
// Each value refers to the local position and height at its timestamp.
export function airAt(air,t){
 if(t<air[0][0]||t>air.at(-1)[0])return null
 const k=clamp(Math.floor(t-air[0][0]),0,air.length-2)
 const a=air[k],b=air[k+1],f=(t-a[0])/(b[0]-a[0])
 const [,east,north,up,density,temp,rh]=a.map((v,i)=>v+f*(b[i]-v))
 return {east,north,up,density,temp,rh}
}
export function groundVector(rows,t,seconds=5){
 const p=sample(rows,t)
 const speed=p.gs*1852/3600
 return [speed*Math.sin(p.track*rad),speed*Math.cos(p.track*rad),motion(rows,t,seconds).vz]
}
export function performanceAt(d,t,seconds=5,extraWind=0){
 const f=airAt(d.air,t)
 if(!f)return null
 const [e,n,u]=groundVector(d.rows,t,seconds)
 const horizontal=Math.hypot(e-f.east,n-f.north)
 const tas=Math.hypot(horizontal,u-f.up)-extraWind
 return {...f,horizontal,tas,mach:tas/Math.sqrt(1.4*287.05*f.temp),q:.5*f.density*tas**2/1000}
}
