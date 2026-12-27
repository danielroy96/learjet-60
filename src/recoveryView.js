import {assemblyFields} from './assembly.js'
import {clamp} from './data.js'

export const splitCases=[
 ['staged','Early · later split','A single section glides after 15 s, then divides.'],
 ['early','Early · direct','Both groups leave the aircraft at the high point.'],
 ['late','Later · direct','Both groups leave during the rapid descent.'],
 ['dragOnly','Early · no glide','One section tumbles until the same division time.'],
 ['bothTumble','Both tumble','After the glide, both groups tumble following division.']
]
export const turnCases=[
 ['turnGlide','1.75° · fitted'],['turnZero','0° · no tilt'],['turnPlus','2° · more tilt'],['turnLater','Later · 60 s']
]

export const recoveryModes=[['map','Map'],['height','Height'],['1','Site 1'],['5','Site 5']]
export const recoveryDefaults={
 turnCase:'turnGlide',turnWind:'analysis',turnTilt:1.75,turningAt:null,turningView:'map',
 assemblyCase:'fit',assemblyAt:null,assemblyView:'map',assemblyTime:'onset',assemblyWeight:'loaded',assemblyMiddle:'0',assemblyTip:'1',
 splitCase:'staged',splitAt:null,splitView:'map',
 windMarkers:'registered',windCase:'later',windLimit:60,windMinimum:.25,windView:'map',windElapsed:null,
 scanCap:1,scanRule:'miss',scanIndex:1
}

export function readRecovery(s,h,data){
 if(s.page!=='analysis')return
 const options={...assemblyFields,assemblyView:recoveryModes,turnCase:turnCases,splitCase:splitCases,turningView:recoveryModes,splitView:recoveryModes}
 for(const [key,items] of Object.entries(options)){
  if(items.some(([v])=>v===h.get(key)))s[key]=h.get(key)
 }
 if(['analysis','radar','forecast'].includes(h.get('turnWind')))s.turnWind=h.get('turnWind')
 if(['miss','noTilt','separate'].includes(h.get('scanRule')))s.scanRule=h.get('scanRule')
 if(h.get('windMarkers')==='fixed')s.windMarkers='fixed'
 const event=h.get('windCase')
 if(['climb','high','mayday','overspeed','bank','later','last'].includes(event)&&
    (!data?.['wind-envelope']||data['wind-envelope'].records.some(v=>v.name===event)))s.windCase=event
 if([60,165,4500].includes(+h.get('windLimit')))s.windLimit=+h.get('windLimit')
 if(+h.get('windMinimum')===10)s.windMinimum=10
 if(['map','1','5'].includes(h.get('windView')))s.windView=h.get('windView')
 if(h.get('windElapsed')?.trim()&&Number.isFinite(+h.get('windElapsed'))){
  const f=data?.['wind-envelope'],r=f?.records.find(v=>v.name===s.windCase)
  const p=r?.cases[f.floors.indexOf(s.windMinimum)][f.caps.indexOf(s.windLimit)]
  const end=p?Math.max(...p.pair.flatMap(q=>q.fall)):4500
  const t=Math.max(0,Math.round(+h.get('windElapsed')*1000)/1000)
  s.windElapsed=t>=end?null:t
 }
 const turning=data?.['turning-glide']
 for(const [key,size] of [['scanIndex',turning?.scan?.length??29],['scanCap',turning?.scan?.[0].cases.length??7]]){
  const v=h.get(key)
  if(/^\d+$/.test(v)&&+v<size)s[key]=+v
 }
 const tilt=h.get('turnTilt')
 if(tilt?.trim()&&Number.isInteger(4*+tilt)&&Math.abs(+tilt)<=6)s.turnTilt=+tilt
 for(const key of ['splitAt','turningAt','assemblyAt']){
  const t=h.get(key)
  if(!t?.trim()||!Number.isFinite(+t))continue
  const assembly=key==='assemblyAt'
  const split=data?.[assembly?'assembly-replay':'elevator-split']
  const entries=assembly?assemblyFields.assemblyCase:splitCases
  const paths=key==='turningAt'?Object.values(turning?.replays??{}).flat():entries.flatMap(([id])=>split?.cases?.[id]?.children??[])
  const start=(key==='turningAt'?turning?.starts?.[0][0]:split?.early)??(assembly?64089.71:64094.95)
  const end=paths.length?Math.max(...paths.map(c=>c.touch)):68400
  // Round the common clock up at the endpoint so both ground contacts are retained.
  s[key]=clamp(Math.round(1000*+t),Math.round(1000*start),Math.ceil(1000*end))/1000
 }
}
