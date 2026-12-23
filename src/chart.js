import {replayEnd,replayPoint,contactPhase} from './impact.js'
import {exchanges} from './radioTimeline.js'
import {clock,fmt,rangeStart,sample,clamp,END,events,colors,sectionStart} from './data.js'
import {$} from './ui.js'
import {simRange,positionAt,casesFor,simStart} from './drift.js'
import {isMRMS,cellAt,readCell,layerBounds,NO_COVERAGE} from './mrms.js'
import {releases} from './controls/releases/index.js'
import {fragmentChart} from './fragmentPanel.js'
export function chart(data,state,seek,request,highlight,withAudio=()=>false){
 const canvas=$('#chart'),ctx=canvas.getContext('2d'),tip=$('.tip')
 const releaseStrip=releases(data,state,highlight)
 let left=48,right=45,w,h,top=13,base,start,drag=false
 const X=t=>left+(t-start)/(limit()-start)*(w-left-right)
 const Y=a=>base-(base-top)*a/(state.range>1||state.page==='weather'?40000:50000)
 const G=a=>base-(base-top)*a/600
 const limit=()=>state.page==='fragments'?simRange(state,data):replayEnd(state)
 const getT=e=>clamp(start+(limit()-start)*(e.clientX-canvas.getBoundingClientRect().left-left)/(w-left-right),start,limit())
 function showTip(e){
  if(!drag&&$('.release-strip:not([hidden]) .release-tip:not([hidden])')){tip.hidden=true;return}
  const t=getT(e),p=replayPoint(data.rows,t)
  const ev=events.find(a=>Math.abs(X(a[0])-X(t))<5&&a[0]>=start)
  tip.innerHTML=p.projected?
   '<b>'+contactPhase(t)+'</b> · Model<br>+'+fmt(p.elapsed,2)+' s from last fix · '+fmt(p.clearance)+' m nose clearance':
   '<b>'+clock(t,state.utc,true)+'</b> '+(p.exact?'Fix':'Interpolated')+'<br>'+fmt(p.geo)+' ft GNSS · '+fmt(p.gs)+' kt'+(ev?'<br>'+ev[2]:'')
  if(withAudio()&&state.range>=2){
   const clip=exchanges.find(c=>t>=c.start&&t<c.end)
   if(clip)tip.innerHTML+='<br>ATC audio · '+clip.label
  }
  if(state.page==='fragments'){
   const a=casesFor(state,data)[state.piece-1],q=positionAt(a,t)
   tip.innerHTML='<b>'+clock(t,state.utc,true)+'</b> Model · '+a.id+'<br>'+(q?fmt(q[3]/.3048)+' ft above site':'Before release')
  }
  tip.style.left=clamp(e.clientX-canvas.getBoundingClientRect().left,100,w-100)+'px';tip.hidden=false
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=true;seek(getT(e));showTip(e)}
 canvas.onpointermove=e=>{if(drag)seek(getT(e));showTip(e)}
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>{drag=false;tip.hidden=true}
 canvas.onpointerleave=()=>{if(!drag)tip.hidden=true}
 canvas.onkeydown=e=>{
  if(e.key==='Home')seek(start)
  else if(e.key==='End')seek(limit())
  else return
  e.preventDefault()
 }
 new ResizeObserver(request).observe(canvas)
 function draw(){
  w=canvas.clientWidth;h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.min(window.devicePixelRatio,2)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  left=w<530?36:55;right=w<530?33:46
  base=h-25;top=14;start=rangeStart(state)
  canvas.setAttribute('aria-valuemin',start);canvas.setAttribute('aria-valuemax',limit())
  canvas.setAttribute('aria-valuenow',state.t);canvas.setAttribute('aria-valuetext',clock(state.t,state.utc,true)+(state.t>END?(state.page==='fragments'?' modelled drift':' modelled '+contactPhase(state.t)):''))
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h)
  releaseStrip({w,h,top,base,left,right})
  if(!drag&&!tip.hidden&&$('.release-strip:not([hidden]) .release-tip:not([hidden])'))tip.hidden=true
  if(state.page==='fragments')return fragmentChart(ctx,data,state,{w,h,top,base,left,right})
  const {range,t}=state,wx=state.page==='weather'
  const stroke=(x,y,a,b,c,l=1)=>{ctx.strokeStyle=c;ctx.lineWidth=l;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke()}
  function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()}
  if(wx){
   ctx.save();ctx.beginPath();ctx.rect(left,top,w-left-right,base-top);ctx.clip()
   if(isMRMS(state)){
    const m=data.mrms,grid=data.mosaic?.grid
    const spans=m.levels.map((_,i)=>layerBounds(m,i).map(h=>Y(h/.0003048-93)))
    if(grid)for(let sec=Math.round(start);sec<=END;sec++){
     const cell=cellAt(m,sample(data.rows,sec)),x=X(sec-.5),to=X(sec===Math.floor(END)?END:sec+.5)
     for(let i=0;i<spans.length;i++){
      const z=readCell(m,grid,cell,i),[lo,hi]=spans[i]
      if(hi>base||lo<top||(z!==NO_COVERAGE&&z<100))continue
      ctx.fillStyle=z===NO_COVERAGE?'#50627b80':colors[clamp(Math.floor((z-100)/80),0,7)]+'aa'
      ctx.fillRect(x,hi,to-x+.35,lo-hi+.2)
     }
    }
   }else for(let j=Math.max(0,Math.round(start)-sectionStart);j<data.section.length;j++){
    const col=data.section[j],x=X(sectionStart+j-.5)
    col.forEach(([alt,v],i)=>{
     const high=Y((i===col.length-1?alt:(alt+col[i+1][0])/2)-93),low=Y((i===0?alt:(alt+col[i-1][0])/2)-93)
     if(v>=20){
      ctx.fillStyle=colors[clamp(Math.floor((v/2-10)/8),0,7)]+'94'
      ctx.fillRect(x,high,X(j===data.section.length-1?END:sectionStart+j+.5)-x+.5,low-high+.5)
     }
    })
   }
   ctx.restore()
  }
  ctx.font='10px "IBM Plex Mono",monospace'
  ctx.textBaseline='middle'
  ctx.setLineDash([3,4])
  for(let i=0;i<=4;i++){
   let y=base-(base-top)*i/4
   stroke(left,y,w-right,y,'#293543')
   ctx.fillStyle='#96a6b8';ctx.textAlign='right'
   if(i%2===0||h>125)ctx.fillText(i?(i*(range>1||wx?10:12.5))+'k':'0',left-10,y)
   ctx.textAlign='left'
   if(!wx&&i%2===0)ctx.fillText(i*150,w-right+8,y)
  }
  const step=[900,wx?60:300,60,15][range]*(w<670?2:1)
  for(let sec=Math.ceil(start/step)*step;sec<END;sec+=step){
   const x=X(sec)
   if(w-right-x<12||x<left+4)continue
   stroke(x,top,x,base,'#28313c')
   ctx.textAlign='center';ctx.fillStyle='#899bad';ctx.fillText(clock(sec,state.utc).slice(0,range<2&&!wx?5:8),x,base+15)
  }
  ctx.setLineDash([])
  const rs=[sample(data.rows,start),...data.rows.filter(p=>p.t>start)]
  function line(ys,color,fill=false){
   ctx.beginPath();rs.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](X(p.t),ys(p)))
   ctx.lineWidth=fill?2.3:1.65;ctx.strokeStyle=color;ctx.lineJoin='round';ctx.stroke()
   if(fill&&!wx){
    let grad=ctx.createLinearGradient(0,top,0,base);grad.addColorStop(0,color+'30');grad.addColorStop(1,color+'02')
    ctx.lineTo(X(END),base);ctx.lineTo(left,base);ctx.closePath();ctx.fillStyle=grad;ctx.fill()
   }
  }
  if(withAudio()&&range>=2){
   // Draw the named passages of the recording. The dots below continue
   // to mark the NTSB report times, independently of audio alignment.
   for(const call of exchanges){
    if(call.end<=start||call.start>=limit())continue
    const x=X(Math.max(start,call.start)),width=X(Math.min(limit(),call.end))-x
    const active=t>=call.start&&t<call.end
    ctx.fillStyle=active?'#8dcaf029':'#8dcaf00f'
    ctx.fillRect(x,top,width,base-top)
    ctx.fillStyle=active?'#aeeaff':'#6193b6'
    ctx.fillRect(x,base-2,width,3)
   }
  }
  if(!wx&&state.speedLine)line(p=>G(p.gs),'#55cbd1')
  if(state.altLine||wx)line(p=>Y(p.geo??p.baro),'#ffb657',true)
  if(state.pressure)line(p=>Y(p.baro),'#bd9cff')
  if(state.altLine||wx)for(let [time,type] of events){
   if(time<start||type!=='ATC')continue
   const x=X(time),y=Y(sample(data.rows,time).geo)
   dot(x,y,3.7,'#f7be73');dot(x,y,2.2,'#111b24')
  }
  if(limit()>END){
   ctx.fillStyle='#79e2eb50'
   ctx.fillRect(X(END),top,X(limit())-X(END),base-top)
   stroke(X(END),top,X(END),base,'#83d9df',1)
  }
  const x=X(t),p=sample(data.rows,t)
  stroke(x,top-8,x,base+1,'#f4f7fa',1.3)
  for(let [ok,y,c] of [[state.altLine||wx,Y(p.geo??p.baro),'#ffb657'],[state.speedLine&&!wx,G(p.gs),'#55cbd1'],[state.pressure,Y(p.baro),'#bd9cff']]){
   if(ok&&t<=END){dot(x,y,5,'#0e1721');dot(x,y,3.4,c)}
  }
  ctx.fillStyle='#fafbff';ctx.beginPath();ctx.roundRect(x-5,1,10,8,2);ctx.fill();ctx.beginPath();ctx.moveTo(x-5,8);ctx.lineTo(x+5,8);ctx.lineTo(x,13);ctx.fill()
 }
 draw.clearMarkers=()=>releaseStrip.clear()
 return draw
}
