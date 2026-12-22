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
 splitCase:'staged',splitAt:null,splitView:'map',
 scanCap:1,scanRule:'miss',scanIndex:1
}

export function readRecovery(s,h,data){
 if(s.page!=='analysis')return
 const options={turnCase:turnCases,splitCase:splitCases,turningView:recoveryModes,splitView:recoveryModes}
 for(const [key,items] of Object.entries(options)){
  if(items.some(([v])=>v===h.get(key)))s[key]=h.get(key)
 }
 if(['analysis','radar','forecast'].includes(h.get('turnWind')))s.turnWind=h.get('turnWind')
 if(['miss','noTilt','separate'].includes(h.get('scanRule')))s.scanRule=h.get('scanRule')
 const turning=data?.['turning-glide']
 for(const [key,size] of [['scanIndex',turning?.scan?.length??29],['scanCap',turning?.scan?.[0].cases.length??7]]){
  const v=h.get(key)
  if(/^\d+$/.test(v)&&+v<size)s[key]=+v
 }
 const tilt=h.get('turnTilt')
 if(tilt?.trim()&&Number.isInteger(4*+tilt)&&Math.abs(+tilt)<=6)s.turnTilt=+tilt
 for(const key of ['splitAt','turningAt']){
  const t=h.get(key)
  if(!t?.trim()||!Number.isFinite(+t))continue
  const split=data?.['elevator-split'],isSplit=key==='splitAt'
  const paths=isSplit?splitCases.flatMap(([id])=>split?.cases?.[id]?.children??[]):Object.values(turning?.replays??{}).flat()
  const start=(isSplit?split?.early:turning?.starts?.[0][0])??64094.95
  const end=paths.length?Math.max(...paths.map(c=>c.touch)):68400
  // Round the common clock up at the endpoint so both ground contacts are retained.
  s[key]=clamp(Math.round(1000*+t),Math.round(1000*start),Math.ceil(1000*end))/1000
 }
}
