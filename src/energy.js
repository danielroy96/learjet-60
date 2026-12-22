// Geometric height and three-dimensional speed expressed as an energy
// height. Use the same datum at both ends. No aircraft mass is assumed.
import {motion,rad} from './data.js'
import {airAt} from './performance.js'
import {energyEnds,energyWidths} from './studyMetrics.js'

export const gravity=9.80665
const ft=.3048
const knot=1852/3600
const threshold=32608 // ft/min, magnitude above which the field saturates

export function energyState(p,vz,wind){
 if(!Number.isFinite(p.geo)||!Number.isFinite(p.gs)||!Number.isFinite(p.track)||!Number.isFinite(vz))return null
 const e=p.gs*knot*Math.sin(p.track*rad)-(wind?.east??0)
 const n=p.gs*knot*Math.cos(p.track*rad)-(wind?.north??0)
 const u=vz-(wind?.up??0)
 const speed=Math.hypot(e,n,u)
 const horizontal=(e*e+n*n)/(2*gravity)
 const vertical=u*u/(2*gravity)
 const height=p.geo*ft
 return {t:p.t,height,speed,horizontal,vertical,kinetic:horizontal+vertical,total:height+horizontal+vertical}
}

export function energyChange(a,b){
 if(!a||!b)return null
 const dt=b.t-a.t
 const dh=b.height-a.height
 const horizontal=b.horizontal-a.horizontal,vertical=b.vertical-a.vertical
 const dk=horizontal+vertical
 const change=dh+dk
 return {dt,dh,dk,horizontal,vertical,change,perMass:change*gravity/1000}
}

export function energySeries(data,width,frame){
 if(!energyWidths.includes(width)||!['earth','air'].includes(frame))throw RangeError('Unknown energy comparison')
 // Carry one extra fix at either end for the nine boundary combinations.
 const indices=energyEnds.map(t=>data.rows.findIndex(r=>r.t===t))
 if(indices.some(i=>i<1||i+1>=data.rows.length))throw RangeError('Missing interval boundary or adjacent fix')
 const start=indices[0]-1
 const extended=data.rows.slice(start,indices.at(-1)+2).map(p=>{
  const wind=frame==='air'?airAt(data.air,p.t):null
  if(frame==='air'&&!wind)throw RangeError('Missing wind')
  const {vz}=motion(data.rows,p.t,width)
  const state=energyState(p,vz,wind)
  if(!state)throw RangeError('Incomplete trajectory')
  // The reported geometric vertical rate is a cross-check only. A
  // saturated downward rate cannot be integrated as a constant speed.
  const measured=p.grate!=null&&Math.abs(p.grate)<=threshold?energyState(p,p.grate*ft/60,wind):null
  return {...state,measured}
 })
 const bounds=indices.map(i=>extended.slice(i-start-1,i-start+2))
 const intervals=bounds.slice(1).map((ends,i)=>{
  const starts=bounds[i],a=starts[1],b=ends[1]
  const changes=starts.flatMap(x=>ends.map(y=>energyChange(x,y).change))
  const sensitivity={count:changes.length,low:Math.min(...changes),high:Math.max(...changes)}
  return {a,b,...energyChange(a,b),sensitivity,reported:energyChange(a.measured,b.measured)}
 })
 return {states:extended.slice(1,-1),intervals}
}
