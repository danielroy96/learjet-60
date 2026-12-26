import {clamp,clock,fmt,END} from './data.js'
import {IMPACT,contactPhase,replayPoint} from './impact.js'
import {roadStart,roadTicks,sightline} from './observer.js'
import {$,icon} from './ui.js'

const when=(s,t)=>clock(t,s.utc,true)
const zone=s=>s.utc?'UTC':'EST'
export function roadTelemetry(s,d){
 const p=replayPoint(d.rows,s.t)
 const {x,z,y,bearing,range,elevation}=sightline(s,p)
 const stamp=when(s,s.t)
 const slider=$('#road-time')
 const tick=clamp(Math.round((s.t-roadStart)*100),0,roadTicks)
 if(slider.valueAsNumber!==tick)slider.value=tick
 slider.style.setProperty('--played',tick*100/roadTicks+'%')
 slider.setAttribute('aria-valuetext',stamp+' '+zone(s)+(p.projected?' modelled '+contactPhase(s.t):''))
 const set=(key,value)=>{
  const el=$('#road-'+key)
  if(el.textContent!==value)el.textContent=value
 }
 set('clock',stamp)
 set('phase',p.projected?s.t>=IMPACT?'Impact · model':'Modelled':s.t>=END?'Last fix':p.source?'Site model':p.exact?'ADS-B fix':'Interpolated')
 set('distance',fmt(range*1000)+' m')
 set('bearing',fmt(bearing,1)+'°')
 set('elevation',fmt(elevation,1)+'°')
 set('height',fmt(y*1000)+' m · '+fmt(y/.0003048)+' ft')
 set('accuracy',p.projected?'Model · +'+fmt(p.elapsed,2)+' s after last fix. Range, angles and height refer to the aircraft centre. Nose clearance ≈ '+fmt(p.clearance)+' m.':(p.source?'Model offset '+fmt(p.offset,1)+' m from archive path':p.exact?'Archived position':'Interpolated between fixes '+fmt(p.gap,2)+' s apart')+' · '+(p.nic===0?'NIC 0, containment unknown':'NIC '+p.nic))
 $('#road-sight').setAttribute('x2',x*1000)
 $('#road-sight').setAttribute('y2',z*1000)
 $('#road-aircraft').setAttribute('transform',`translate(${x*1000} ${z*1000}) rotate(${p.track})`)
 const play=$('#road-play'),mode=s.playing?'Pause':s.t>=IMPACT?'Replay':'Play'
 if(play.dataset.mode!==mode){
  play.dataset.mode=mode
  play.innerHTML=icon(s.playing?'Pause':mode==='Replay'?'RotateCcw':'Play',17)
  play.setAttribute('aria-label',mode+' roadside view')
  play.title=mode+' roadside view'
 }
 $('#roadbar [data-action="roadBack"]').disabled=s.t<=roadStart
 $('#roadbar [data-action="roadNext"]').disabled=s.t>=IMPACT
}
