// The 872 MB master exceeds the 25 MiB Pages file limit, so it is served from
// R2. The poster and captions ship with the site.
export const film={
 title:'The Last Climb',length:1188,
 src:'https://media.danroy.uk/N722BD-The-Last-Climb.mp4?v=43b43ddccf8c',
 poster:'./film/poster.jpg',captions:'./film/captions.vtt'
}
// Same times as video/YouTube-description.txt.
export const warningAt=210,radioAt=230,resumeAt=348
// WebVTT cue 154. This is elapsed film time, independent of the flight clock.
export const lastFixCue=593.335
export const filmTime=(seconds,skip)=>skip&&seconds>=warningAt&&seconds<resumeAt?resumeAt:seconds
// Read the clock once. In Safari it advances between two reads, and comparing
// them would seek on every update and hold playback in place. The tolerance
// also stops a seek that lands just short of the target from repeating.
export function skipRadio(player,skip){
 const at=player.currentTime,next=filmTime(at,skip)
 if(next-at>.25)player.currentTime=next
 return next
}
export const chapters=[
 [0,'Three pieces, two sites'],
 [67,'From Austin to the Florida coast'],
 [170,'Ice, turbulence and a climb request'],
 [warningAt,'Content warning and complete public ATC clip'],
 [resumeAt,'Weather at flight altitude'],
 [381,'The first 21 seconds of the descent'],
 [504,'The final turn and the last altitude reports'],
 [630,'The recovery map and the three elevator pieces'],
 [713,'Simulating drag, drift and release time'],
 [880,'Eight fragment groups, wind and air loads'],
 [982,'How a glide changes the answer'],
 [1081,'What the evidence supports'],
 [1176,'Sources and credits']
]
// Links point to the current analysis. The film describes the December 22 study.
export const chapterStudies=[
 ['elevator','Compare the two recovery locations'],
 ['capability','Compare the two climbs'],
 ['crest','Examine the climb request'],
 ['offset','Check the radio timing'],
 ['rays','Review the radar scans'],
 ['energy','Compare the height loss and acceleration'],
 ['heights','Check the final altitude reports'],
 ['split','Examine the three elevator pieces'],
 ['drag','Vary the drag assumptions'],
 ['groups','Compare all eight recovery groups'],
 ['turning','Explore the effect of a glide'],
 ['report','Read the current study'],
 ['methods','See the calculations']
]
export const stamp=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
export const chapterAt=t=>chapters.findLastIndex(([start])=>t>=start)
export const toVTT=srt=>'WEBVTT\n\n'+srt.replace(/^\uFEFF/,'').replace(/\r/g,'').trim().replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2')+'\n'
