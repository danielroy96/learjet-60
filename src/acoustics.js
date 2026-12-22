// A direct sound ray in a homogeneous moving medium, conditional on a
// ground source at the published site. See docs/airport-replay.md.
import {END,local,rad} from './data.js'
import {gapModel} from './gap.js'

export const acousticWinds=['calm','mean','gust']
export const stationIds=['NMS01','NMS04','NMS05','NMS07','NMS10','P2','P1B','NMS12','NMS22','NMS11']

export function monitorOffset(map,marker){
 const [x,y]=marker.map((p,i)=>(256*map.tile[i]+p-map.tileOrigin[i])/(256*2**map.zoom))
 const lon=x*360-180,lat=Math.atan(Math.sinh(Math.PI*(1-2*y)))/rad
 const [east,south]=local(lat,lon)
 return {east:east*1000,north:-south*1000}
}

export function soundPath({east,north},tempC,fromDeg,knots){
 if(![east,north,tempC,fromDeg,knots].every(Number.isFinite)||tempC<=-273.15||knots<0)throw RangeError('Invalid acoustic inputs')
 const distance=Math.hypot(east,north)
 const c=Math.sqrt(1.4*287.05*(tempC+273.15))
 const speed=knots*1852/3600
 if(!distance||speed>=c)throw RangeError('No unique direct path')
 const along=-speed*(east*Math.sin(fromDeg*rad)+north*Math.cos(fromDeg*rad))/distance
 const cross=speed*(east*Math.cos(fromDeg*rad)-north*Math.sin(fromDeg*rad))/distance
 const effective=along+Math.sqrt(c*c-cross*cross)
 return {distance,c,along,cross,effective,delay:distance/effective}
}

export function arrivalStudy(data,wind,observation='asos'){
 const source=data['airport-replay']
 const minute=data.observations.minutes.find(s=>s.station==='KDJT'&&s.t===source.reference)
 const metar=data.observations.observations.find(s=>s.station==='KDJT'&&s.t===64380)
 const record=observation==='asos'?minute:observation==='metar'?metar:null
 if(!record||!acousticWinds.includes(wind))throw RangeError('Unknown wind reference')
 const speed={calm:0,mean:record.windKt,gust:record.gustKt}[wind]
 const temperature=record.tempC??(record.tempF-32)*5/9
 const direction=wind==='gust'?record.gustDeg??record.windDeg:record.windDeg
 const duration=gapModel(data.rows,+data['site-height'].result.t_z).duration
 const track=END+duration,report=64182+duration
 const sites=source.sites.map(station=>{
  const offset=monitorOffset(source.map,station.marker)
  const path=soundPath(offset,temperature,direction,speed)
  return {...station,...path,track:track+path.delay,report:report+path.delay}
 }).sort((a,b)=>a.distance-b.distance)
 return {sites,record,speed,temperature,direction,duration,track,report}
}
