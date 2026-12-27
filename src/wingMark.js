import stations from './wingStations.json' with {type:'json'}
import {rad} from './data.js'
import {contactAttitude,contactCentre,contactPath} from './impact.js'

// Shared with the 3D wing loft. Right, up and aft from the aircraft reference
// point in metres. Index 3 here is at 6.076 m from the aircraft centerline.
export const wingFront=stations.slice(3).map(([x,y,z])=>[x,y,z])
export const wingRear=stations.slice(3).map(([x,y,,z])=>[x,y,z])
export const bend=3

// Positive east, up and south. Extrapolate a rigid point along the approach
// velocity to the elevation plane. Physical breakup at the ground is unknown.
export function wingPoint([x,y,z],pose=contactAttitude,path=contactPath,down=path.down,centre=contactCentre){
 const {sin,cos}=Math
 const a=pose.track*rad,b=pose.slope*rad,c=pose.bank*rad
 const across=x*cos(c)+y*sin(c),up=-x*sin(c)+y*cos(c)
 const back=z*cos(b)+up*sin(b)
 const h=centre.height+up*cos(b)-z*sin(b)
 const e=centre.east+across*cos(a)-back*sin(a),s=centre.south+across*sin(a)+back*cos(a)
 const run=-h/Math.tan(path.slope*rad)
 return {e,s,h,east:e+run*sin(path.track*rad),south:s-run*cos(path.track*rad),delay:h/down}
}
export const wingMark=wingFront.map(p=>{
 const {east,south}=wingPoint(p)
 return [east,south]
})

export const wingMethods=[['plan','Overhead span'],['span','Moving span'],['front','Leading edge'],['rear','Trailing edge'],['tip','To winglet tip']]
export const markInputs=[['new','Second reading'],['old','First reading']]
export const markScans=[['0.02','20 ms'],['0','Instant']]
export const markFields={markMethod:wingMethods,markInput:markInputs,markScan:markScans}

export function wingLine(method,pose=contactAttitude,path=contactPath){
 const front=wingFront.map(v=>wingPoint(v,pose,path)),rear=wingRear.map(v=>wingPoint(v,pose,path))
 const span=wingFront.map(([x])=>wingPoint([x,0,0],pose,path))
 const isPlan=method==='plan'
 const row=method==='front'||method==='tip'?front:method==='rear'?rear:span
 const coord=v=>isPlan?[v.e,v.s]:[v.east,v.south]
 const a=coord(row[0]),b=coord(row[method==='tip'?row.length-1:bend])
 const normal=(Math.atan2(b[1]-a[1],b[0]-a[0])/rad+360)%360
 return {a,b,normal,front,rear,span}
}
export function wingCases(raw,s){
 const rows=raw.filter(r=>r.readout===+s.markScan&&r.readings===s.markInput)
 const get=m=>rows.find(r=>r.method===m)
 return {chosen:get(s.markMethod),plan:get('plan'),without:get('none'),literal:get('exact'),
  unbounded:get('cameras'),literalFree:get('exact_free'),looser:get(s.markMethod+'10')}
}
