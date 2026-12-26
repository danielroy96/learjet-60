import {clock,fmt,FREEZE,motion} from '../../data.js'
import {replayPoint,contactPhase} from '../../impact.js'
import {accuracyFields} from '../../quality.js'

const measure=(n,unit,digits=0)=>n==null?'—':fmt(n,digits)+unit
function fieldValue(key,value){
 if(value==null)return '—'
 if(key==='rc')return value===0?'0 · unknown':value+' m'
 return value
}

export function positionDetails({t,utc},{rows}){
 const shown=replayPoint(rows,t),p=shown.source??shown
 const stamp=time=>clock(time,utc,true),zone=utc?'UTC':'EST'
 if(p.projected)return {
  when:'≈ '+stamp(t)+' '+zone,record:contactPhase(t)+' · model',projected:true,quality:null,
  values:[
   ['From last ADS-B fix','+'+measure(p.elapsed,' s',2)],
   ['Centre height above site',measure(p.height,' m',1)],
   ['Nose clearance',measure(p.clearance,' m',1)],
   ['Modeled groundspeed',measure(p.gs,' kt')],
   ['Track · true',measure(p.track,'°')],
   ['Mean vertical speed',measure(Math.round(p.vr/100)*100,' ft/min')],
   ['Ground-path angle',measure(p.slope,'°',1)]
  ]
 }
 const m=motion(rows,t)
 const record=p.exact?'Archived ADS-B fix':'Interpolated between '+stamp(rows[p.i].t)+' and '+stamp(rows[p.i+1].t)
 const lastRate=p.rate==null?'—':measure(p.rate,' ft/min')+' · '+(p.flags&4?'GNSS':'baro')
 const values=[
  ['Latitude',p.lat.toFixed(6)+'° N'],
  ['Longitude',(-p.lon).toFixed(6)+'° W'],
  ['GNSS height · WGS84',measure(p.geo,' ft')],
  ['Pressure altitude',measure(p.baro,' ft')+(p.t>=FREEZE?' · held':'')],
  ['Groundspeed',measure(p.gs,' kt',1)],
  ['Track · true',measure(p.track,'°',1)],
  ['Derived vertical speed',measure(m.vr,' ft/min')],
  ['Ground-path angle',measure(m.slope,'°',1)],
  ['Last rate field',lastRate],
  ['Last reported NIC',p.nic??'—'],
  ['Last squawk',p.squawk??'—']
 ]
 const quality=p.quality?{
  when:stamp(p.qualityTime)+' '+zone,
  age:fmt(p.t-p.qualityTime,2)+' s',
  values:accuracyFields.map(([key,label])=>[label,fieldValue(key,p.quality[key])])
 }:null
 return {when:stamp(t)+' '+zone,record,values,quality,offset:shown.offset&&measure(shown.offset,' m',1)}
}
