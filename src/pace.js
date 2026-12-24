// Keeps playback smooth on any screen. When frames arrive late, draw fewer
// pixels while the picture moves. A still picture always has full resolution.
// Pass null while something loads, to keep the resolution and measure nothing.
export const steps=[1,.85,.7,.55]
const late=21,sample=16
export function createPace(){
 let at=0,last=0,gaps=[],changed=0,before=false,wait=6000,worst=0,trying=false,held=0,floor=0,sure=0
 const move=(to,now)=>{at=to;changed=now}
 return (now,moving)=>{
  // A rest gives no information about the speed of drawing.
  if(!moving){last=0;gaps=[];before=false;return moving===null?steps[at]:1}
  const gap=now-last
  // A single long pause comes from loading, which resolution cannot help.
  if(last&&gap>0&&gap<150)gaps.push(gap)
  last=now
  if(gaps.length<sample)return steps[at]
  const slow=gaps.filter(g=>g>late).length,mean=gaps.reduce((a,b)=>a+b)/gaps.length
  gaps=[]
  // One slow spell can come from loading. Act on the second in a row.
  const again=before
  before=slow>=5
  // Giving up on fewer pixels was a mistake if full resolution is slower still.
  // The scene may have become heavier since the first measurement.
  if(before&&floor&&!at&&now<held&&mean>floor*1.15){
   floor=held=0;sure=now+30000;before=false
   move(steps.length-1,now)
   return steps[at]
  }
  if(before&&again&&now>=held){
   before=false
   if(!at)worst=mean
   if(trying&&now-changed<2500)wait=Math.min(60000,wait*2)
   trying=false
   if(at<steps.length-1)move(Math.min(steps.length-1,at+(mean>30?2:1)),now)
   else if(mean>worst*.9&&now>sure){
    // Fewer pixels made no difference, so something else is slow.
    held=now+20000;floor=mean;move(0,now)
   }
  }else if(slow<=1&&at&&now-changed>wait){trying=true;move(at-1,now)}
  return steps[at]
 }
}
