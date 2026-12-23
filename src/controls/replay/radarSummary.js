import {clock,fmt,sample} from '../../data.js'
import {beamColor,coverage,dbz,offset,rayAt,stations} from '../../radar.js'

// One nearest sampled time for both the profile and the replay link.
export function radarSummary(archive,rows,time){
 const rays=stations.map(([id,name],i)=>{
  const ray=rayAt(archive,id,time)
  const volume=archive[id].volumes[ray.volumeIndex]
  const values=[
   ['Ray · UTC',clock(ray.rayUtc,true,true)],
   ['Beam centre',fmt(ray.centerFt)+' ft'],
   ['Height band',fmt(ray.lowFt)+'–'+fmt(ray.highFt)+' ft'],
   ['Nearest gate',dbz(ray.dbz)],
   ['Within 3 km',ray.minDbz==null?'—':ray.minDbz+' to '+dbz(ray.maxDbz)]
  ]
  if(ray.angularOffsetDeg!=null)values.push(['Angular offset',ray.angularOffsetDeg.toFixed(3)+'°'])
  return {
   id,name,ray,volume,values,x:90+256*i,color:ray.dbz==null?'#93a2af':beamColor(ray.dbz),
   summary:coverage[ray.coverage]+' · '+offset(ray.dtSeconds)
  }
 })
 const t=rays[0].ray.t
 return {rays,t,altitude:sample(rows,t).geo+archive.geoidFt}
}
