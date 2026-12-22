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

// Direction of the net specific force in a plane normal to the estimated
// air-relative velocity. This is a conditional pose for illustration only.
export function orientationAt(d,t,seconds=8){
 const air=airAt(d.air,t)
 if(!air||!(seconds>0))return null
 const lo=Math.max(t-seconds/2,d.rows[0].t)
 const hi=Math.min(t+seconds/2,d.rows.at(-1).t)
 if(hi<=lo)return null
 const first=groundVector(d.rows,lo,seconds)
 const last=groundVector(d.rows,hi,seconds)
 const [e,n,u]=groundVector(d.rows,t,seconds)
 if(u==null||first[2]==null||last[2]==null)return null
 const [x,y,z]=[e-air.east,n-air.north,u-air.up]
 const h=Math.hypot(x,y)
 if(h<1)return null
 const gamma=Math.atan2(z,h)
 // Gravity is removed from inertial acceleration, not from the rate
 // of change of velocity relative to a moving air mass.
 const [ax,ay,az]=last.map((v,i)=>(v-first[i])/(hi-lo)+(i===2?9.80665:0))
 const right=(ax*y-ay*x)/h
 const normal=az*Math.cos(gamma)-(ax*x+ay*y)*Math.sin(gamma)/h
 const magnitude=Math.hypot(normal,right)
 return {slope:gamma/rad,track:(Math.atan2(x,y)/rad+360)%360,
  bank:Math.atan2(right,normal)/rad,normal,right,magnitude,
  shortened:lo-seconds/2<d.rows[0].t||hi+seconds/2>d.rows.at(-1).t}
}
export const useRoll=s=>s.page==='fragments'?s.fragmentRoll:s.cam==='cockpit'?s.deckRoll:s.roll
export function flightPose(d,t,enabled,flat=false){
 const p=sample(d.rows,t)
 if(enabled&&!flat){
  const pose=orientationAt(d,p.t)
  if(pose&&pose.magnitude>1)return {...pose,estimated:true}
 }
 return {track:p.track,slope:flat?0:motion(d.rows,p.t).slope??0,bank:0,estimated:false}
}
