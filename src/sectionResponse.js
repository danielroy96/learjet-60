import {fmt} from './data.js'
import {loadChannels,tiltCases} from './tailLoad.js'
import {trimSchedules} from './trimSignal.js'

export const cutShapes=[['centralSpan','Match span'],['centralArea','Match area'],['complete','Whole effect']]
export const cutLevels=[['anchor','−0.40'],['weak','−0.22'],['positive','Vary by cut'],['adjusted','Vary by mass']]
export const cutLoads=[['nominal','−0.10 to −0.02'],['light','−0.10 to 0']]
export const cutModels=[['fixed','Mass fixed'],['bare','Weight absent'],['loaded','Weight retained']]
export const cutRolls=[['100','Unopposed'],['50','50% opposed'],['25','75% opposed'],['10','90% opposed'],
 ['0','Fully opposed'],['left5','5° left'],['left2','2° left'],['right2','2° right'],['right5','5° right']]
export const sectionFields={cutShape:cutShapes,cutLevel:cutLevels,cutLoad:cutLoads,cutModel:cutModels,
 cutSchedule:trimSchedules,cutChannel:loadChannels,cutTilt:tiltCases,cutRoll:cutRolls}
export const responseMenus=[
 ['cutShape','cut-shape','Aerodynamic loss',cutShapes],
 ['cutLevel','cut-level','Initial slope (rad⁻¹)',cutLevels],
 ['cutLoad','cut-load','Tail lift coefficient',cutLoads],
 ['cutSchedule','cut-schedule','Velocity timing',trimSchedules]
]

const id=(mode,shape,level,variant)=>[mode,shape,level,variant].join(':')
const rowId=r=>id(r.mode,r.case,r.level,r.variant)
const optId=(s,model)=>id(s.cutSchedule,s.cutShape+(model==='fixed'?'':'-'+model),
 s.cutLevel==='adjusted'&&model==='fixed'?'positive':s.cutLevel,s.cutLoad)
const rounded=(n,i=5)=>Number(n.toFixed(i))
const short=a=>a.map(x=>rounded(x,3))
export function sectionInput(file){
 const entries=file.fits.map(r=>{
  const p=r.params
  return [rowId(r),{initial:rounded(r.start),final:rounded(r.ref?.total??r.final),score:r.adaptive,tail:rounded(r.tail,6),
   trigger:rounded(p[11],3),mass:rounded(p[0],1),wind:[p[24],p[28]].map(x=>rounded(x,2)),
   moment:rounded(r.ref?.moment??r.change_m,7),shift:rounded(r.ref?.shift[0]??0,2),
   later:r.later?.map(v=>({predicted:v.predicted.map(short),rms:short(v.rms)}))??null}]
 })
 return Object.fromEntries(entries)
}

export function speedInput(data){
 const axes=[['free','Unchanged'],['air','Air path'],['body','Thrust axis'],['horizontal','Horizontal']]
 const order=axes.map(([axis])=>data.options.findIndex(([profile,id])=>id===axis&&(profile==='cubic'||profile==='free')))
 const rows=Object.entries(data.cases).filter(([key])=>key.split(':').length===4)
 const cases=Object.fromEntries(rows.map(([key,{values}])=>[key,values.map(v=>order.map((i,j)=>{
  const [,speed,rate,,,rms,accel]=v[i]
  return {axis:axes[j][1],speed:rounded(speed,3),rate:rounded(rate,3),rms:rounded(rms,3),accel:rounded(accel,4)}
 }))]))
 const modes=Object.fromEntries(Object.entries(data.profiles).map(([k,{cubic}])=>[k,{n:cubic.n,gain:rounded(cubic.gain,3)}]))
 return {cases,modes,count:rows.length}
}

export function sectionTrial(d,s){
 const values=d['section-response']
 const rows=cutModels.map(([model,label])=>({model,label,...values[optId(s,model)]}))
 const active=rows.find(r=>r.model===s.cutModel)
 const actual=d['cut-reference'].cuts[s.cutShape==='complete'?'centralSpan':s.cutShape]
 const mass=s.cutModel==='fixed'?0:actual[s.cutModel].body.mass
 const item=d['tail-continue']
 const after=active.later?.[+s.cutTilt]
 if(!after)return {rows,active,mass}
 const channels={vertical:[2,'Vertical rate','m/s',25],height:[0,'Geometric height','m',250],speed:[1,'Groundspeed','m/s',10]}
 const [i,label,unit,step]=channels[s.cutChannel]
 const line=(name,values,color,extra={})=>({name,points:values.map((v,j)=>[item.time[j],v[i]]),color,...extra})
 const trim=item.fits.find(r=>r.key==='trim'&&r.mode===s.cutSchedule&&r.bank===+s.cutTilt)
 const series=[line('Archive',item.observed,'#e5efff',{dots:true}),line('Selected case',after.predicted,'var(--amber)'),
  line('Gradual trim',trim.predicted,'var(--cyan)',{dash:true})]
 const valuesY=series.flatMap(r=>r.points.map(a=>a[1]))
 const lo=Math.floor(Math.min(...valuesY)/step),hi=Math.ceil(Math.max(...valuesY)/step)
 const stride=Math.max(1,Math.ceil((hi-lo)/6))
 const ticks=Array.from({length:Math.floor((hi-lo)/stride)+1},(_,k)=>(lo+stride*k)*step)
 const y={format:v=>fmt(v),read:v=>fmt(v,1)+' '+unit,ticks,min:(lo-.1)*step,max:(hi+.1)*step}
 const lastError=after.predicted.at(-1).map((x,j)=>x-item.observed.at(-1)[j])
 const speed=d['speed-check']
 const corrected=speed?.cases[optId(s,s.cutModel)][+s.cutTilt]
 return {rows,active,mass,corrected,plot:{series,y,label,unit,range:[item.cut+.7,item.cut+10.3],stop:item.time.at(-1),
  lastError,rms:after.rms,at:item.observed.at(-1)[i],predicted:after.predicted.at(-1)[i]}}
}

export function rollInput(file){
 const {banks,residuals,straight}=file
 const entries=file.trials.map(r=>{
  const delta=r.sweep.flatMap(row=>row.map(v=>v.delta))
  const pack=v=>v==null?null:rounded(v)
  return [rowId(r),{
   delta:rounded(r.nominal.delta),unitBank:rounded(r.unitBank),unitCross:short(r.unitCross),cross:short(r.nominal.cross),
   air:rounded(r.air.delta),shift:rounded(r.reference.delta),adjusted:rounded(r.kinematic.delta),vertical:rounded(r.nominal.vertical),
   last:rounded(r.nominal.lastBank),peak:rounded(r.nominal.peakBank),mean:rounded(r.meanTorque,2),torque:rounded(r.peakTorque,2),
   span:short([Math.min(...delta),Math.max(...delta)]),withBank:r.cells.bank.map(pack),opposed:r.cells.residual.map(pack)
  }]
 })
 return {banks,residuals,straight,rows:Object.fromEntries(entries)}
}

export function rollTrial(d,s){
 const file=d['roll-response']
 const r=file.rows[optId(s,s.cutModel)]
 const turn={left5:-5,left2:-2,right2:2,right5:5}[s.cutRoll]??0
 const scale=turn?1:Number(s.cutRoll)/100
 const allowance=turn?r.withBank[file.banks.indexOf(turn)]:scale?r.opposed[file.residuals.indexOf(scale)]:file.straight
 const observed=d['roll-track'].feeds.archive[0]
 const points=[0,...r.cross.map((x,j)=>(x*scale+turn*r.unitCross[j])||0),0]
 const reference=[0,...observed.byVelocity,0]
 const bound=Math.max(...[...points,...reference].map(Math.abs))
 const interval=[1,2,5,10,20,50,100,200].find(i=>i*2>=bound)??Math.ceil(bound/2)
 return {r,scale,turn,allowance,observed,points,reference,interval,delta:r.delta*scale+r.unitBank*turn,
  bank:r.last*scale+turn,linearWarning:r.peak*scale+Math.abs(turn)>20}
}
