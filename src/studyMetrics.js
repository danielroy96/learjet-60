import {sample,END,PEAK,FREEZE,rad,clamp,parts,sceneHeight} from './data.js'
import {groundVector,performanceAt} from './performance.js'
import {sightline} from './observer.js'

export const highPoint=64094.95
export const studyPages=12
export const earlyEnd=64116
export const energyEnds=[highPoint,earlyEnd,64143,64158.10]
export const energyWidths=[3,5,8]
export const calculationStart=END-90
export const calculationTime=t=>clamp(Math.round(t*100)/100,calculationStart,END)
export const calculationSpans=[3,5,8,10,15]
export const tipCaps=[10,30,100,300,1000,3000,10000]
// FAA Flight Safety Analysis Handbook, §6.4.3. Thin plate, width / length
// greater than 0.2. This comparison does not assign a shape to either group.
export const plateMassPerArea=(beta,cd=.75)=>beta*cd*4/Math.PI**2

// Angles refer to ground track clockwise from true north. Sum the signed
// shorter increments in sequence, since the full right turn exceeds 180°.
export function interval(rows,a,b){
 const first=sample(rows,a),last=sample(rows,b)
 const points=[first,...rows.filter(p=>p.t>first.t&&p.t<last.t),last]
 const dt=last.t-first.t
 if(!(dt>0)||points.some(p=>p.track==null||p.geo==null))throw new RangeError('Incomplete geometric interval')
 let change=0
 for(let i=1;i<points.length;i++)change+=((points[i].track-points[i-1].track+540)%360)-180
 const dh=last.geo-first.geo
 return {first,last,dt,dh,change,rate:60*dh/dt,samples:points.filter(p=>p.exact).length,
  low:Math.min(...points.map(p=>p.track)),high:Math.max(...points.map(p=>p.track))}
}

export function studyMetrics(d){
 const rows=d.rows,pair=d.elevator.pair
 const early=interval(rows,highPoint,earlyEnd)
 const full=interval(rows,PEAK,END),final=interval(rows,FREEZE,END)
 const later=pair.latePair[0].release
 const q1=performanceAt(d,early.first.t).q,q2=performanceAt(d,later).q
 const north=sightline({south:false},full.last),south=sightline({south:true},full.last)
 const height=sceneHeight(full.last)*1000
 return {early,full,final,later,pair,q1,q2,ratio:q2/q1,north,south,height}
}

// The same finite difference and three-axis wind sample as the air-load
// study. Carry full precision until formatting. No airspeed bias is applied.
export function worksheet(d,t,span){
 const at=calculationTime(t),p=sample(d.rows,at)
 const a=sample(d.rows,at-span/2),b=sample(d.rows,at+span/2)
 const velocity=groundVector(d.rows,at,span)
 const air=performanceAt(d,at,span),wind=[air.east,air.north,air.up]
 const relative=velocity.map((v,i)=>v-wind[i])
 const horizontal=p.gs*1852/3600
 const sound=Math.sqrt(1.4*287.05*air.temp)
 return {at,p,a,b,dt:b.t-a.t,dh:b.geo-a.geo,span,rate:(b.geo-a.geo)*60/(b.t-a.t),
  velocity,wind,relative,horizontal,angle:Math.atan2(velocity[2],horizontal)/rad,
  speed:Math.hypot(...velocity),air,sound,short:b.t-a.t<span-1e-6}
}

export function endpointResidual(trajectory){
 const [,e,n]=trajectory.path.at(-1),target=parts[trajectory.id-1]
 const east=e-1000*target.x,north=n+1000*target.z
 return {east,north,distance:Math.hypot(east,north)}
}
