import {fmt} from './data.js'

export const onsetInputs=[['gap','Through the gap'],['rows','Archive rows'],['gap_advanced','Earlier velocities']]
export const onsetEffects=[['full','Thrust, drag and wind'],['thrust','Thrust only'],['base','No extra change']]
export const onsetChannels=[['grate','Vertical rate'],['geo','Height'],['gs','Groundspeed']]
const ways={full:'full help',thrust:'thrust change',base:'alone'}
const cases=[
 ['gradual','Gradual trim','trim run, slow rate','A steady stabilizer movement at an assumed slow rate. The public records do not show the trim position.'],
 ['step','One step','one sudden change, any size','One change in pitching moment over 0.5 s. The model retains the original pitch stability.'],
 ['neutral','Neutral elevator','left elevator lost from neutral','Loss of an initially undeflected left elevator. The assumed balance shift was limited to 0.9° with pitch stability retained.'],
 ['two','Two steps','two stages, any size','Two distinct changes in pitching moment. Their sizes were allowed to exceed the estimated effect of losing a neutral left elevator.'],
 ['three','Three steps','three stages, any size','Three changes of adjustable magnitude and timing. The additional freedom improves the fit and provides no count of physical events.'],
 ['loss','Stability loss','sudden loss of pitch stability','An abrupt change in pitch stability and a small pitching moment. A positive final slope indicates static instability.'],
 ['weak','Loss from −0.40','left elevator lost, stability -0.40 before','A weakly stable starting condition and a large reduction in stability inferred by scaling tail area. The reduction was limited to 0.46 per radian.'],
 ['strong','Loss from −0.64','left elevator lost, stability -0.64 before','The same assumed elevator loss from a more stable starting condition. Neither starting slope was measured on N722BD.'],
 ['analog','Transport proxy','wind-tunnel elevator loss, stability -0.40 before','A stability reduction limited to 0.23 per radian, informed by a conventional transport wind tunnel test. Transfer to this aircraft is uncertain.']
]
export const onsetIds=cases.map(r=>r[0])
export function onsetRows(file,mode,effect){
 return cases.map(([id,label,key,detail])=>({id,label,key,detail,...file.modes[mode][key][ways[effect]]}))
}
export function onsetPlot(data,rows,id,field){
 const times=data['pitch-adaptive'].archive_s
 const observed=new Map(data.rows.map(p=>[p.t,p[field]]))
 const active=rows.find(r=>r.id===id),compare=rows[0]
 const points=values=>times.map((t,i)=>[t,values[i]])
 const series=[
  {name:'Archive',points:times.map(t=>[t,observed.get(t)]),color:'#e5efff',dots:true},
  {name:compare.label,color:'var(--cyan)',points:points(compare.predicted[field])}
 ]
 if(active!==compare)series.push({name:active.label,color:'var(--amber)',dash:true,points:points(active.predicted[field])})
 const values=series.flatMap(s=>s.points.map(p=>p[1]))
 const unit={grate:'ft/min',geo:'ft',gs:'kt'}[field]
 const step={grate:4000,geo:750,gs:10}[field]
 const floor=Math.floor(Math.min(...values)/step),ceiling=Math.ceil(Math.max(...values)/step)
 const ticks=Array.from({length:ceiling-floor+1},(_,i)=>(floor+i)*step)
 const format=v=>field==='gs'?fmt(v):Math.abs(v)>=1000?+(v/1000).toFixed(2)+'k':fmt(v)
 const read=v=>fmt(v,field==='gs'?1:0)+' '+unit
 const y={format,read,min:floor*step-step*.1,max:ceiling*step+step*.1,ticks}
 return {active,series,y,unit,range:[times[0]-.35,times.at(-1)+.45]}
}
