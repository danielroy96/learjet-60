// Subsonic calculations from scripts/tail_plan.py. Values for the motion
// comparison are refits at fixed changes of slope, never interpolated.
export const tailCuts=[['elevator','Left elevator'],['outer','Outer portion'],['short','15% shallower'],['deep','15% deeper']]
export const tailSpeeds=[['0.74','Mach 0.74'],['0.5','Mach 0.50'],['0','Incompressible']]
export const tailBalance=[['0.05','5%'],['0.15','15%'],['0.25','25%']]
export const tailSpacing=[['2.6','2.6 m'],['3.1','3.1 m'],['3.6','3.6 m']]
export const tailFields={tailCut:tailCuts,tailSpeed:tailSpeeds,tailBalance,tailSpacing}

// Original raster coordinates relative to the centreline, rotated nose up.
// Return a single side, signed positive to starboard.
export function tailOutline(cut,station=null){
 const scale=({short:.85,deep:1.15})[cut]??1
 const root=station??(cut==='outer'?.30:.05)
 const front=t=>52+167*t,rear=t=>267+59*t
 const hinge=(t,tip=false)=>rear(t)-scale*(rear(t)-(tip?259+70*(t-.90):202+98*t))
 const wing=[[0,front(0)],[1,front(1)],[1,rear(1)],[0,rear(0)]]
 const seam=r=>[[r,hinge(r)],[.9,hinge(.9)],[.9,hinge(.9,true)],[1,hinge(1,true)]]
 const piece=[...seam(root),[1,rear(1)],[root,rear(root)]]
 const factor=17.9/2316*276/2.24
 const points=(arr,s)=>arr.map(([t,v])=>[s*t*276,(v-front(0))*factor])
 const intact=points(wing,1)
 return {intact,left:points(wing,-1),piece:points(piece,-1),
  original:points([[.05,202+98*.05],[.9,202+98*.90],[.9,259],[1,266]],1)}
}
export function tailRow(data,s){
 const i=data.cg.indexOf(+s.tailBalance)
 const a=data.cases.find(v=>v.gap===+s.tailSpacing&&v.mach===+s.tailSpeed)
 const cut=a.cases[s.tailCut]
 const loss=cut.loss[i],offset=cut.offset[i]
 return {loss,share:cut.share[i],after:loss-.4,area:cut.area,tail:a.tail[i],areaShare:cut.area/a.tail_area,
  offset:[Math.min(...offset),Math.max(...offset)]}
}
export function tailFit(data,mode){
 const rows=data.filter(v=>v.mode===mode)
 return {fixed:rows.filter(v=>typeof v.test==='number'),best:rows.find(v=>v.test==='range'),
  example:rows.find(v=>v.test===.24)}
}
