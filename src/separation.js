import {clamp,fmt} from './data.js'
import {$,icon,link} from './ui.js'

export const surfaces=[1,5,2,7]
export const cutActive=s=>s.page==='aircraft'&&surfaces.includes(s.cut)
export const cutTag=id=>[1,5].includes(id)?'elevator':'fin'
export const startMs=-40,endMs=100
export function displacement(d,run,id,ms){
 const file=d.separation,seq=file.relativeMm[file.runs[run][id]]
 const t=clamp(ms,0,file.endMs)/file.stepMs
 const i=Math.min(seq.length-2,Math.floor(t))
 return seq[i].map((a,j)=>(a+(seq[i+1][j]-a)*(t-i))*.001)
}
export const measures=(d,s,t=s.cutMs)=>Math.hypot(...displacement(d,s.run,s.cut,t))
export const metres=v=>v<1?fmt(v*100,1)+' cm':fmt(v,2)+' m'
const stamp=ms=>(ms>0?'+':'')+Math.round(ms)+' ms'
export function cutLink(id,short=false){
 return surfaces.includes(id)?`<button class="text-link inspect-cut" data-cut-part="${id}">${icon('Focus',14)} ${short?'Slow motion · 0.01×':'Inspect the first 0.1 s'} ${icon('ArrowRight',13)}</button>`:''
}

export function cutTelemetry(s,d){
 const input=$('#cut-time')
 const rounded=Math.round(s.cutMs)
 if(input.valueAsNumber!==rounded)input.value=rounded
 const name=stamp(rounded)+(rounded<0?' · Attached':rounded===0?' · Release':'')
 $('#cut-elapsed').textContent=name
 input.setAttribute('aria-valuetext',name)
 const f=(s.cutMs-startMs)*100/(endMs-startMs)
 input.style.setProperty('--elapsed',f+'%')
 $('#cut-shift').textContent=metres(measures(d,s))
 const play=$('#cut-play')
 if(play.dataset.active!==String(s.playing)){
  play.dataset.active=s.playing
  play.setAttribute('aria-label',s.playing?'Pause slow motion':'Play slow motion')
  play.innerHTML=icon(s.playing?'Pause':'Play',18)
 }
}

// For browsers without WebGL, display the same calculated displacement
// as a curve. The original plan drawing does not resolve the fin skins.
export function cutPlot(ctx,d,s,w,h){
 const top=143,left=51,right=w-30,bottom=h-64
 const peak=measures(d,s,endMs)||1
 const x=t=>left+(right-left)*(t-startMs)/(endMs-startMs)
 const y=v=>bottom-(bottom-top)*v/peak
 ctx.fillStyle='#111e2b';ctx.fillRect(0,0,w,h)
 ctx.font='11px "IBM Plex Mono",monospace'
 for(let j=0;j<5;j++){
  const a=peak*j/4
  ctx.fillStyle='#324357';ctx.fillRect(left,y(a),right-left,1)
  ctx.fillStyle='#bfd5eb';ctx.textAlign='right'
  ctx.fillText(fmt(a,peak<1?2:1),left-8,y(a)+3)
 }
 ctx.textAlign='left';ctx.fillText('metres',left,top-11)
 ctx.fillStyle='#ffb656';ctx.fillRect(x(0),top,1,bottom-top)
 ctx.textAlign='center'
 for(const t of [-40,0,50,100])ctx.fillText(t===0?'Release':t+' ms',x(t),bottom+18)
 ctx.beginPath()
 for(let t=startMs;t<=endMs;t++)ctx.lineTo(x(t),y(measures(d,s,t)))
 ctx.strokeStyle='#80dfe9';ctx.lineWidth=2;ctx.stroke()
 ctx.beginPath();ctx.arc(x(s.cutMs),y(measures(d,s)),5,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill()
}
