import {IMPACT,contactCentre,replayPoint} from './impact.js'
import {clock,END,fmt,sample} from './data.js'
import {casesFor,liftPhase,liftBounds,simRange,seconds,shortNames,positionAt,simStart} from './drift.js'
import {$,$$} from './ui.js'

export function fragmentTelemetry(s,data){
 const paths=casesFor(s,data)
 const a=paths[s.piece-1]
 const vec=positionAt(a,s.t)
 const title=!vec?'Release in '+seconds(a.release-s.t):s.t>=a.touch?'Model landing':fmt(vec[3]/.3048)+' ft above site'
 const stage=liftPhase(a,s.t)
 $('#part-readout').textContent=title+(stage?' · '+stage:'')+(a.switchDelay!=null&&vec&&s.t<a.touch?(s.t>=a.release+a.switchDelay?' · Tumbling':' · Broadside'):'')
 const caption=$('#follow-caption')
 if(caption){
  const elapsed=s.t-a.release
  caption.textContent=a.id+' · '+shortNames[s.piece-1]+' · '+(elapsed<0?'Release in '+seconds(-elapsed):s.t>=a.touch?'Model landing':seconds(elapsed)+' since release')+(stage?' · '+stage:'')
 }
 $$('.piece-row').forEach(el=>{
  const q=paths[+el.dataset.piece-1]
  el.classList.toggle('released',s.t>=q.release)
  el.classList.toggle('landed',s.t>=q.touch)
 })
 const m=$('#drift-phase')
 const n=paths.filter(a=>s.t>=a.release).length
 const down=paths.filter(a=>s.t>=a.touch).length
 m.textContent=s.t<=END?'Simulated releases · '+n+' of 8':'Track ended · '+(8-down)+' groups aloft'
}
// Same time and vertical datum for the eight falls and the final aircraft segment.
export function fragmentChart(ctx,data,s,{w,h,top,base,left,right}){
 const end=simRange(s,data)
 const X=t=>left+(t-simStart)/(end-simStart)*(w-left-right)
 const Y=m=>base-m/(40000*.3048)*(base-top)
 ctx.font='10px "IBM Plex Mono",monospace'
 ctx.textBaseline='middle'
 function stroke(x,y,a,b,c,width=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()
 }
 ctx.setLineDash([3,4])
 ctx.textAlign='right'
 for(let ft=0;ft<=40000;ft+=h<120?20000:10000){
  const y=Y(ft*.3048)
  stroke(left,y,w-right,y,'#293543')
  ctx.fillStyle='#96a6b8';ctx.fillText(ft?ft/1000+'k':'0',left-7,y)
 }
 const step=[10,15,30,60,120,180,300,600].find(d=>(end-simStart)/d<(w-left-right)/68)||600
 ctx.textAlign='center'
 for(let t=Math.ceil(simStart/step)*step;t<=end;t+=step){
  const x=X(t)
  if(x>w-right-6)continue
  stroke(x,top,x,base,'#243041')
  ctx.fillStyle='#98a9bc';ctx.fillText(clock(t,s.utc),x,base+15)
 }
 ctx.setLineDash([])
 if(s.longFall){
  stroke(X(END),top,X(END),base,'#ffcc79a3')
  ctx.textAlign='left';ctx.fillStyle='#ffca7c';ctx.fillText('Last fix',X(END)+5,top+3)
 }
 const path=(points,color,width)=>{
  ctx.beginPath()
  points.forEach(([t,z],i)=>ctx[i?'lineTo':'moveTo'](X(t),Y(z)))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 const dot=(t,z,c,r=3.5)=>{
  ctx.beginPath();ctx.arc(X(t),Y(z),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 }
 ctx.save();ctx.beginPath();ctx.rect(left-4,top-8,w-left-right+8,base-top+12);ctx.clip()
 const tracks=casesFor(s,data)
 path([sample(data.rows,simStart),...data.rows.filter(p=>p.t>simStart)].map(p=>[p.t,(p.geo+76)*.3048]),'#ffb656',2)
 for(const a of [...tracks.filter(a=>a.id!==s.piece),tracks[s.piece-1]]){
  const focus=a.id===s.piece
  if(!focus&&!s.showAll&&!a.forced)continue
  path(a.path.map(q=>[a.release+q[0],q[3]]),focus?'#68f1f4':'#728da7a3',focus?2.2:1)
  dot(a.release,a.path[0][3],focus?'#78faff':'#9ebbd6',focus?4:2)
  if(focus&&a.ratio){
   const [start,stop]=liftBounds(a)
   const from=positionAt(a,start),to=positionAt(a,stop)
   const samples=a.path.filter(q=>a.release+q[0]>start&&a.release+q[0]<stop)
   path([[start,from[3]],...samples.map(q=>[a.release+q[0],q[3]]),[stop,to[3]]],'#b7f68e',2.8)
   for(const [t,q] of [[start,from],[stop,to]])if(t<=end){
    dot(t,q[3],'#101c29',5)
    dot(t,q[3],'#b7f68e',3.4)
   }
  }
  if(focus&&a.switchDelay!=null&&a.release+a.switchDelay<=end){
   const t=a.release+a.switchDelay,q=positionAt(a,t)
   const cx=X(t),cy=Y(q[3])
   ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.fillStyle='#d7b4ff';ctx.fillRect(-3,-3,6,6);ctx.restore()
  }
  const pos=positionAt(a,s.t)
  if(pos)dot(s.t,pos[3],focus?'#78faff':'#b3cbe1',focus?4:2)
 }
 ctx.restore()
 const x=X(s.t)
 stroke(x,top-9,x,base+1,'#f6f8ff',1.4)
 ctx.fillStyle='#f6f8ff';ctx.fillRect(x-4,2,8,8)
 path([[END,(data.rows.at(-1).geo+76)*.3048],[IMPACT,contactCentre.height]],'#84dbe8',1.5)
 if(s.t<=END)dot(s.t,(sample(data.rows,s.t).geo+76)*.3048,'#ffb656')
 else if(s.t<=IMPACT)dot(s.t,replayPoint(data.rows,s.t).height,'#84dbe8')
}
