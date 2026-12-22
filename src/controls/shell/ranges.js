import {clock,END,fmt} from '../../data.js'
import {trialSpread} from '../../drift.js'
import {rangeRows} from '../../releaseRanges.js'

export const tolerances=[['near','250 m'],['windows','500 m'],['wide','1,000 m']]
const shortLabel=label=>label.replace('Variable drag · local winds','Base winds')
 .replace('Side force toward ','Force ').replace(' · ≤15% of drag','')
 .replace('Freeze weather at ','Weather ').replace('Fixed β · ','β ')

export function rangeChart(data,id,threshold,utc){
 const rows=rangeRows(data,id)
 const zone=utc?'UTC':'EST'
 const time=t=>clock(t,utc,true)
 // A common horizontal scale includes every interval and the closest trial
 // even when none of the modeled impacts satisfied the distance criterion.
 const earliest=Math.min(...rows.flatMap(({trial})=>[trial.release,...trial[threshold].map(([a])=>a)]))
 const start=Math.floor(Math.min(earliest-1,END-35)/10)*10
 const end=Math.ceil(END/10)*10
 const x=t=>100*(t-start)/(end-start)
 const step=end-start>90?30:10
 const ticks=[]
 for(let t=start;t<=END;t+=step)ticks.push({label:time(t).slice(3,8),left:x(t)+'%'})

 const {count,total,first,last}=trialSpread(data,id-1,threshold)
 const note=count
  ?count+' of '+total+' standard cases met the distance criterion. Earliest and latest qualifying release times were '+time(first)+' and '+time(last)+' '+zone+'.'
  :'No standard case met the distance criterion.'
 const runs=rows.map(({key,label,trial})=>{
  const windows=trial[threshold]
  const spans=windows.map(([a,b])=>time(a)+' to '+time(b)).join(' or ')
  const detail=(spans||'No qualifying time')+' · closest '+time(trial.release)+' '+zone+' · '+fmt(trial.miss)+' m'
  const bars=windows.map(([a,b])=>({left:x(a)+'%',width:Math.max(.3,x(b)-x(a))+'%'}))
  return {key,label,name:shortLabel(label),detail,bars,left:x(trial.release)+'%',closest:time(trial.release).slice(3)}
 })
 return {note,ticks,runs,hour:zone+' · '+time(start).slice(0,2)+' h'}
}
