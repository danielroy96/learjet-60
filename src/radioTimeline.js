// NTSB ERA27MA026 preliminary report, pp. 3–4. The second time in each
// entry is a caption cue in an edited recording (Commons oldid 1295347587).
// These times are independent of the clock in the public ADS-B archive.
export const cues=[
 [64080,38.4,'Precipitation'],[64109,54.8,'Mayday'],[64119,66.2,'Overspeed'],[64143,85,'60° bank']
]
// Excerpt limits in seconds on the source recording. Boundaries include a
// brief lead-in to avoid clipping the first syllable at the caption cue.
const limits=[[38.18,54.3],[54.36,59.96],[66.02,75.05],[84.5,94.8]]
export const exchanges=cues.map(([time,cue,label],index)=>{
 const [from,to]=limits[index]
 const start=time+(from-cue),end=time+(to-cue)
 return {index,time,cue,label,from,to,start,end}
})
export const playbackStart=exchange=>exchange.time-1

// Intersect half-open intervals on the replay clock. Seeking into a call
// advances its source offset by the exact same interval. No time stretching.
export function audioPlan(t,until=Infinity){
 const parts=[]
 for(const {index,time,cue,start,end} of exchanges){
  const a=Math.max(start,t),b=Math.min(end,until)
  if(b-a>1e-5)parts.push({index,delay:a-t,offset:cue+(a-time),duration:b-a})
 }
 return parts
}
export function radioPosition(t){
 const i=exchanges.findIndex(x=>x.end>t)
 if(i===-1)return {index:-1,remaining:0,within:false,queued:false}
 const {start,end}=exchanges[i],within=t>=start
 return {index:i,within,queued:!within&&t>=playbackStart(exchanges[i]),remaining:Math.ceil((within?end:start)-t)}
}
