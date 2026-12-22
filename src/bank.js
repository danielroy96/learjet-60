import {modelOrientationAt} from './performance.js'
import {rad} from './data.js'

// Rotation about the air path is equal to body roll only with alignment
// assumptions. No recorded roll or control position enters this study.
const g=9.80665
export const bankStart=64128,bankEnd=64150,bankCall=64143
export function bankValues(data,t,assumed){
 const m=modelOrientationAt(data,t)
 if(!m||!Number.isFinite(assumed))return null
 const angle=assumed*rad
 const right=m.right/g,up=m.normal/g
 const residual=right*Math.cos(angle)-up*Math.sin(angle)
 const normal=right*Math.sin(angle)+up*Math.cos(angle)
 return {t,tilt:m.bank,right,up,residual,normal}
}

export function bankProfile(data){
 const samples=Array.from({length:(bankEnd-bankStart)*10+1},(_,i)=>bankValues(data,bankStart+i/10,60))
 if(samples.some(x=>!x))throw RangeError('Missing bank model estimate')
 return {samples,crossing:samples.find(p=>p.tilt>=60)?.t}
}

// A steady-wind, constant normal force direction test. This comparison uses
// the published most favorable timing/rate errors at 60 degrees. A possible
// change in speed between samples is allowed. It is never an observed load.
export function requiredChange(row,stress=false,tolerance=.05){
 const bound=stress?row.stress:row
 const gap=row.maxGap+(stress?2*tolerance:0)
 const deficit=Math.max(0,bound.sampleMin-bound.harmonicMax)
 return {gap,deficit,minRate:2*deficit/gap}
}
