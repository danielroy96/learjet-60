// The 872 MB master exceeds the 25 MiB Pages file limit, so it is served from
// R2. The poster and captions ship with the site.
export const film={
 title:'The Last Climb',length:1188,
 src:'https://media.danroy.uk/N722BD-The-Last-Climb.mp4',
 poster:'./film/poster.jpg',captions:'./film/captions.vtt'
}
// Same times as video/YouTube-description.txt.
export const warningAt=210,resumeAt=348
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
export const stamp=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
export const chapterAt=t=>chapters.findLastIndex(([start])=>t>=start)
export const toVTT=srt=>'WEBVTT\n\n'+srt.replace(/^\uFEFF/,'').replace(/\r/g,'').trim().replace(/(\d\d:\d\d:\d\d),(\d{3})/g,'$1.$2')+'\n'
