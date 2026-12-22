import {shallowReactive} from 'vue'
import {atmosphere,clock,fmt,wxValue} from '../../data.js'

// Share only scalar readouts with Vue. A 640 × 512 image stays with the map.
export const reading=shallowReactive({layer:'',status:'',stamp:'',value:null,flashes:null,temperature:null})
export function scanReading(s,data,p,count){
 const {scan}=data
 reading.layer=s.layer
 reading.status=!scan?'absent':scan.failed?'failed':!scan.values?'pending':'ready'
 reading.stamp=scan?clock(scan.time,true):''
 if(s.page!=='weather'||!scan?.values)return
 const model=atmosphere(data.profile,p.geo+93,p.gs,p.track)
 reading.value=wxValue(scan.values,p.lat,p.lon)
 reading.flashes=s.t<63660?'Partial interval':count
 reading.temperature=model?fmt(model.temp,1)+' °C':'—'
}
