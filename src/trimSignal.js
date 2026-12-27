import {segments} from './radioTimeline.js'

export const trimSchedules=[['gap','Position-aligned'],['gap_advanced','0.21 s earlier']]
export const trimDelays=[['0.25','0.25 s'],['1.0','1 s']]
export const trimPatterns=[
 ['continuous','Continuous'],
 ['intermittent','0.3–3 s on'],
 ['short','0.3–0.9 s on'],
 ['brief','0.1–0.2 s on'],
 ['closely_spaced','Brief, closer spacing']
]
const way={full:'full help',thrust:'thrust change',base:'alone'}
const duration=intervals=>intervals.reduce((s,[a,b])=>s+b-a,0)
const intersect=(intervals,first,last)=>intervals.map(([a,b])=>[Math.max(a,first),Math.min(b,last)]).filter(([a,b])=>b>a)

// Retain the model times, with no audio samples or position interpolation.
// The fit identifies the product of trim rate and trim effectiveness.
// At fixed parameters, all rate/effect pairs with that product are equivalent.
export function trimInput(raw){
 const modes={}
 for(const [m] of trimSchedules){
  modes[m]={}
  for(const [id] of trimPatterns){
   const cases=modes[m][id]={}
   for(const [k,source] of Object.entries(way)){
    const {params:p,adaptive}=raw.modes[m][id][source]
    const get=name=>p[raw.index[name]]
    const seconds=get('seconds'),product=-get('size')*Math.PI/180*get('slope')/seconds
    cases[k]={adaptive,seconds,product,start:get('onset'),on:get('on'),off:get('off')}
   }
  }
 }
 const {start,stop,call,limits}=raw
 return {start,stop,call,limits,modes}
}

export function trimHistory(fit,stop,call,delay){
 const runs=[],cues=[]
 const {on,off,seconds,start}=fit
 let left=seconds
 for(let j=0;left>1e-8&&j<500;j++){
  const a=start+j*(on+off)
  if(a>=stop)break
  const length=off>0?Math.min(on,left):left
  const b=Math.min(stop,a+length)
  runs.push([a,b])
  if(a+(+delay)<b)cues.push([a+(+delay),b])
  left-=length
 }
 const clip=segments.flatMap(s=>intersect([[s.start,s.end]],64080,stop))
 const overlap=clip.flatMap(([a,b])=>intersect(cues,a,b))
 const motion=duration(runs)
 // Charge the travel limit only for movement within the modeled interval.
 const rates=[Math.max(.109,fit.product/.22),Math.min(.169,fit.product/.09,4.7/motion)]
 return {...fit,runs,cues,clip,motion,signal:duration(cues),overlap:duration(overlap),
  travel:rates.map(v=>motion*v),limit:fit.product/(.169*.22),partial:motion<seconds-1e-7,
  atCall:[-1,0,1].map(d=>cues.some(([a,b])=>a<=call+d&&call+d<b))}
}
export function trimRows(input,schedule,effect,delay){
 return trimPatterns.map(([id,label])=>({id,label,...trimHistory(input.modes[schedule][id][effect],input.stop,input.call,delay)}))
}
