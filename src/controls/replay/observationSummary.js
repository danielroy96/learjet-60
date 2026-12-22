import {END,START,clamp,fmt,sample} from '../../data.js'
import {pad,wind} from '../../observations.js'

export const categories=[
 ['observations','Airports'],['minutes','1 min'],['reports','Pilots'],
 ['advisories','SIGMET'],['forecasts','TAF']
]

export function initialRecord(kind,list,replayTime){
 let index
 if(kind==='reports')index=list.findIndex(r=>r.aircraft==='LJ60')
 else if(kind==='observations')index=list.findIndex(r=>r.t===64380)
 else if(kind==='advisories')index=list.findIndex(r=>r.label.endsWith('45E'))
 else index=list.findLastIndex(r=>r.t<=replayTime)
 return Math.max(index,0)
}

export function weatherValues(kind,r){
 switch(kind){
  case 'minutes':return [
   ['Wind from',wind(r)],
   ['Gust from',r.gustDeg+'° at '+r.gustKt+' kt'],
   ['Temperature / dew point',r.tempF+' / '+r.dewF+' °F'],
   ['Precipitation',r.precipIn==null?'—':r.precipIn+' in'],
   ['Station pressure · inHg',r.pressureInHg.join(' / ')]
  ]
  case 'observations':return [
   ['From impact site',r.distanceNm+' NM'],
   ['Temperature / dew point',r.tempC+' / '+r.dewC+' °C'],
   ['Altimeter',r.altimeterInHg.toFixed(2)+' inHg']
  ]
  case 'reports':return [
   ['Reported altitude',fmt(r.altitudeFt)+' ft'],
   ['Estimated location',r.lat.toFixed(3)+'° N, '+(-r.lon).toFixed(3)+'° W']
  ]
  case 'advisories':return [['Replaced by next issue',pad(r.end)+' UTC'],['Printed expiry',pad(r.expires)+' UTC']]
  case 'forecasts':return [['Valid from',pad(r.start)+' UTC'],['Valid until',pad(r.end)+' UTC · 2 Nov']]
 }
}

// Regional plate carrée overview using the flight map's local km/degree
// scales. Report markers refer to the observation location, never to a fix.
export function mapProjection(kind,data){
 const area=kind==='advisories',pilot=kind==='reports'
 const center=area?[26.72,-81.04]:pilot?[26.68,-80.1]:[26.73,-80.15]
 const scale=area?.43:pilot?1.12:5.3
 const x=lon=>318+scale*(lon-center[1])*99.584
 const y=lat=>123-scale*(lat-center[0])*110.798
 const xy=p=>x(p.lon).toFixed(2)+','+y(p.lat).toFixed(2)
 const [w,s,e,n]=data.bounds.gulf
 return {
  x,y,scale,scaleKm:area?100:pilot?50:10,
  frame:{x:x(w),y:y(n),width:x(e)-x(w),height:y(s)-y(n)},
  description:area?'Advisory area':pilot?'Report location':'Airport location',
  track:data.rows.filter(p=>p.t>=(area?START:63600)).map(xy).join(' '),
  flightAt(t){
   if(t<START||t>END)return null
   const p=sample(data.rows,t)
   return x(p.lon)>6&&x(p.lon)<630&&y(p.lat)>6&&y(p.lat)<240?p:null
  },
  labelAt(p){
   if(area||!p)return {x:137,y:46}
   const top=y(p.lat)
   return {x:clamp(x(p.lon),34,596),y:top<36?top+28:top-17}
  }
 }
}
