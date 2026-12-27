import {fmt} from './data.js'
import {trimSchedules} from './trimSignal.js'

export const loadChoices=[['-0.40','−0.40'],['-0.24','−0.24'],['-0.22','−0.22']]
export const loadPages=[['motion','Initial descent'],['wind','Wind limits'],['later','Next 10 seconds'],['sites','Recovery sites']]
export const loadChannels=[['vertical','Vertical rate'],['height','Height'],['speed','Groundspeed']]
export const tiltCases=[['1','Inferred bank'],['0','Wings level']]
export const siteMixes=[['0','50% / 50%'],['1','10% / 5%'],['2','Both glide']]
export const loadFields={loadChoice:loadChoices,loadPage:loadPages,loadMode:trimSchedules,loadChannel:loadChannels,
 loadTilt:tiltCases,loadMix:siteMixes}
export const forceKeys=[['base','No added changes'],['T','Thrust'],['W','Wind'],['D','Drag law'],
 ['TW','Thrust and wind'],['TD','Thrust and drag'],['WD','Wind and drag'],['TWD','All three']]

export const gustTrials=[['calm','Background only'],['half','2.5 m/s'],['usual','5 m/s'],['double','10 m/s'],
 ['lower','5 m/s, lower thrust'],['after','5 m/s, onset or later']]
export function gustInput(d){
 return Object.fromEntries(trimSchedules.map(([mode])=>[mode,gustTrials.map(([key])=>
  [-.24,-.22,'trim'].map(id=>d.find(v=>v.mode===mode&&v.key===id).cases[key].adaptive))]))
}

export function forceInput(d){
 return d.map(({mode,start,cases})=>({mode,start,points:Object.fromEntries(Object.entries(cases).map(([k,v])=>[k,v.adaptive])),
  thrust:cases.TWD.params[6],change:cases.TWD.params[36],final:cases.TWD.final}))
}
export function loadInput(d){
 return d.fits.filter(v=>v.case==='nominal').map(({mode,start,params,final,adaptive,tail})=>({mode,start,onset:params[11],final,adaptive,tail}))
}
export function continuationInput(d){
 return {time:d.time,cut:d.cut,observed:d.observed,fits:d.fits.map(({mode,case:key,bank,predicted})=>({mode,key,bank,predicted}))}
}
export function tailSitesInput(d){
 return Object.fromEntries(Object.entries(d.models.original.figure).map(([k,a])=>[k,a.values]))
}

export function loadCase(data,s){
 const mode=s.loadMode,k=+s.loadChoice
 const match=v=>v.mode===mode&&k===v.start
 const row=data['tail-load'].find(match),all=data['tail-forces'].find(match)
 const scores=forceKeys.map(([id,label])=>({id,label,score:all.points[id]}))
 const max=Math.max(...scores.map(r=>r.score))
 return {row,scores,max,thrust:all.thrust,change:all.change}
}
export function laterCurve(d,s){
 const names={vertical:[2,'Vertical rate','m/s',25],height:[0,'Geometric height','m',250],speed:[1,'Groundspeed','m/s',10]}
 const [i,label,unit,step]=names[s.loadChannel]
 const line=(name,values,color,style={})=>({name,points:values.map((v,j)=>[d.time[j],v[i]]),color,...style})
 const get=key=>d.fits.find(v=>v.mode===s.loadMode&&v.bank===+s.loadTilt&&v.key===key).predicted
 const fitted=get(+s.loadChoice),trim=get('trim')
 const series=[line('Archive',d.observed,'#e5efff',{dots:true}),line('Elevator loss',fitted,'var(--amber)'),
  line('Gradual trim',trim,'var(--cyan)',{dash:true})]
 const values=series.flatMap(v=>v.points.map(a=>a[1]))
 const lo=Math.floor(Math.min(...values)/step),hi=Math.ceil(Math.max(...values)/step)
 const ticks=Array.from({length:hi-lo+1},(_,j)=>(lo+j)*step)
 const y={format:v=>fmt(v),read:v=>fmt(v,1)+' '+unit,ticks,min:(lo-.07)*step,max:(hi+.07)*step}
 const at=d.observed.at(-1)[i]
 return {series,y,label,unit,range:[d.cut+.7,d.cut+10.3],last:d.time.at(-1),at,fit:fitted.at(-1)[i],trim:trim.at(-1)[i]}
}
