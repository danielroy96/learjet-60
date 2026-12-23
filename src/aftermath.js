import {clamp} from './data.js'

// Seconds since modelled contact for the debris. The replay clock has ended
// at IMPACT, so this is a separate, modelled time. Nearly every piece is down
// by the end of it. A missing clock means that everything has come to rest.
export const aftermathEnd=40
export const startAftermath=(rate=1,t=0)=>({t:clamp(t,0,aftermathEnd),rate,playing:true})

// An impact replayed slowly carries on at that rate for the first moments,
// then eases to real time.
export const slowUntil=.6
export function advanceAftermath(a,seconds){
 if(!a.playing)return true
 if(a.t>=slowUntil)a.rate+=(1-a.rate)*(1-Math.exp(-seconds/.8))
 a.t=Math.min(aftermathEnd,a.t+seconds*a.rate)
 return a.t<aftermathEnd
}
export const sinceContact=s=>s.after?s.after.t:aftermathEnd
