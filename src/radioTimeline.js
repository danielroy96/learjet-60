// NTSB ERA27MA026 preliminary report, pp. 3–4. The second time in each
// entry is a caption cue in an edited recording (Commons oldid 1295347587).
// These times are independent of the clock in the public ADS-B archive.
export const cues=[
 [64080,38.4,'Precipitation'],[64109,54.8,'Mayday'],[64119,66.2,'Overspeed'],[64143,85,'60° bank']
]
// The Commons clip is one continuous recording with five passages removed.
// Each entry gives the limits on the clip and the seconds to add to reach
// the same sound in the uncut recording. See docs/radio.md, section 2.
const cuts=[
 [0,54.35,-.224],[54.35,75,12.201],[75,80.8,16.041],
 // The edit repeats 0.17 s of silence at 80.8 s.
 [80.97,105.6,15.874],[105.6,108.6,20.271],[108.6,112.95,25.446],[112.95,116.24,30.834]
]
// Zero of the uncut recording on the NTSB clock, 17:47:22.3 UTC. One value
// places all of the audio. It fits the published calls to about a second.
export const recordingStart=64042.3
export const segments=cuts.map(([from,to,shift])=>({from,to,shift,start:recordingStart+from+shift,end:recordingStart+to+shift}))
export const audioEnd=segments.at(-1).end
const segmentAt=u=>segments.find(x=>u<x.to)??segments.at(-1)
export const uncutTime=u=>u+segmentAt(u).shift
export const replayTime=u=>recordingStart+uncutTime(u)

// Named passages for the controls and chart, in clip seconds. A published
// time is shown where the report gives one. Audio placement never uses it.
export const exchanges=[
 ['Ice and turbulence',.6,37.6],['Precipitation',38.25,54.3,64080],['Mayday',54.4,63,64109],
 ['Overspeed',63,74.8,64119],['Emergency call',75.55,84.5],['60° bank',84.5,97.6,64143],
 ['Final call',99.3,105.4,64162],['Controller calls',106.55,115.4]
].map(([label,from,to,time],index)=>{
 const start=replayTime(from)
 return {index,label,from,to,start,end:replayTime(to),time:time??start}
})
export const playbackStart=exchange=>exchange.start-1

// Intersect half-open intervals on the replay clock. Seeking into a segment
// advances its source offset by the exact same interval. No time stretching.
export function audioPlan(t,until=Infinity){
 const parts=[]
 for(const [index,{from,start,end}] of segments.entries()){
  const a=Math.max(start,t),b=Math.min(end,until)
  if(b-a>1e-5)parts.push({index,delay:a-t,offset:from+(a-start),duration:b-a})
 }
 return parts
}
export function radioPosition(t){
 const i=exchanges.findIndex(x=>x.end>t)
 if(i===-1)return {index:-1,remaining:0,within:false,queued:false}
 const {start,end}=exchanges[i],within=t>=start
 return {index:i,within,queued:!within&&t>=playbackStart(exchanges[i]),remaining:Math.ceil((within?end:start)-t)}
}
