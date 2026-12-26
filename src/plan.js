import {drawCraterPlan} from './craterPlan.js'
import {crater,craterScale} from './craterProfile.js'
import {IMPACT,replayPoint,recordPoint,registeredPoint,showCrater} from './impact.js'
import {arrivalFrame,mix,smoother} from './arrival.js'
import {clamp,clock,END,field,fmt,local,parts,rad,rangeStart,sample,scaleLabel} from './data.js'
import {casesFor,positionAt,showParts} from './drift.js'
import {places} from './baseMap.js'
import {focused,recoveryArea} from './recoveryArea.js'
import {comparingParts,pairOverlay} from './partMap.js'
import {planTiles} from './planTiles.js'
import {fromRoad,roadStart,observer} from './observer.js'
import {cutActive,cutPlot} from './separation.js'
import {framingPoints,framingKey} from './framing.js'
import {drawPlanJet} from './planJet.js'

const jet=p=>local(p.lat,p.lon)
const position=([,e,n])=>[e/1000,-n/1000]
const recovery=id=>[parts[id-1].x,parts[id-1].z]
const blue='#80f3ff',amber='#ffb654',gold='#ffdb72',red='#ff7866'
export function mapFit(list,w,h,padX,padY,top,minimum){
 const xs=list.map(p=>p[0]),ys=list.map(p=>p[1])
 const W=Math.min(...xs),N=Math.min(...ys),E=Math.max(...xs),S=Math.max(...ys)
 const scale=Math.min(Math.max(50,w-padX*2)/Math.max(E-W,minimum),Math.max(50,h-padY*2-top)/Math.max(S-N,minimum))
 return {cx:(W+E)/2,cy:(N+S)/2-top/(2*scale),scale}
}

export function createPlan(container,d,s,request){
 const canvas=document.createElement('canvas')
 canvas.className='plan-map'
 canvas.setAttribute('aria-label','North-up map. Drag or use arrow keys to pan. Zoom with the wheel, pinch or plus and minus keys.')
 canvas.tabIndex=0
 const ctx=canvas.getContext('2d')
 const labels=document.createElement('div')
 labels.className='plan-labels'
 container.prepend(canvas,labels)
 const scaleBar=container.querySelector('.scale')
 const credit=container.querySelector('.credit')
 const paint=planTiles(d,request)
 const controls=new Map()
 const pins=new Map()
 const pairs=pairOverlay(container,ctx,labels,controls,pins,request)
 let width,height,cx=0,cy=0,scale=1,key='',shiftX=0,shiftY=0,zoom=1
 let base,paths=[],route=[],fixes=[],modelRun=''
 const xy=([x,y])=>[width/2+(x-cx)*scale,height/2+(y-cy)*scale]
 const pointers=new Map()
 function reset(){
  // The canvas and its buttons are reused across models. Hide the previous
  // landing labels until the first draw in the newly selected view.
  key=''
  labels.hidden=true
  request()
 }
 function magnify(f,x=width/2,y=height/2){
  const prev=zoom
  zoom=clamp(zoom*f,.35,showCrater(s)?3.2:s.page==='aircraft'?6:Math.max(6,Math.min(width,height)/.024/base.scale))
  shiftX+=(x-width/2)*(1/prev-1/zoom)/base.scale
  shiftY+=(y-height/2)*(1/prev-1/zoom)/base.scale
  request()
 }
 function pan(x,y){
  shiftX-=x/scale;shiftY-=y/scale
  request()
 }
 const dist=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 canvas.onpointerdown=e=>{
  if(cutActive(s))return
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);canvas.style.cursor='grabbing'
 }
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId)
  if(!prev)return
  const l=pointers.size===2?dist():0
  pointers.set(e.pointerId,e)
  if(l)magnify(dist()/l)
  pan((e.x-prev.x)/pointers.size,(e.y-prev.y)/pointers.size)
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  pointers.delete(e.pointerId);canvas.style.cursor='grab'
 }
 canvas.addEventListener('wheel',e=>{
  if(cutActive(s))return
  e.preventDefault()
  const b=canvas.getBoundingClientRect()
  magnify(Math.exp(clamp(-e.deltaY*.00185,-.45,.45)),e.clientX-b.left,e.clientY-b.top)
 },{passive:false})
 canvas.ondblclick=reset
 canvas.onkeydown=e=>{
  if(cutActive(s))return
  const dir={ArrowUp:[0,24],ArrowDown:[0,-24],ArrowLeft:[24,0],ArrowRight:[-24,0]}[e.key]
  if(dir)pan(...dir)
  else if(e.key==='-'||e.key==='+'||e.key==='=')magnify(e.key==='-'?.8:1.25)
  else if(e.key==='Home')reset()
  else return
  e.preventDefault();e.stopPropagation()
 }
 new ResizeObserver(request).observe(container)

 function preparePaths(){
  paths=casesFor(s,d).map(p=>({p,coords:p.path.map(position),target:recovery(p.id)}))
  modelRun=s.run
 }
 function prepare(model,site,sim,single,following){
  zoom=1;shiftX=shiftY=0
  preparePaths()
  const t=fromRoad(s)?roadStart:site?64040:rangeStart(s)
  const records=[sample(d.rows,t),...d.rows.filter(p=>p.t>t)]
  fixes=records.map(jet)
  route=s.page==='flight'||sim||fromRoad(s)?records.map(p=>jet(registeredPoint(d.rows,p))):fixes
  if(model)base=mapFit([[-.00667,-.00895],[.00667,.00895]],width,height,30,48,24,.001)
  else if(focused(s)){
   const {p,show,x,z}=recoveryArea(s,d)
   base=mapFit([[p.x,p.z],...(show?[[x,z]]:[])],width,height,55,60,32,.18)
  }
  else if(fromRoad(s))base=mapFit([[-.1,-.15],[.1,.15],...route],width,height,56,75,20,.45)
  else if(site)base=s.close?mapFit(field,width,height,50,62,28,.43):mapFit([[-4.72,-7.86],[1.74,.56]],width,height,49,61,31,.24)
  else if(comparingParts(s)){
   const points=paths.flatMap(a=>[a.target,...a.coords])
   points.push([0,0])
   // Frame the route from the first release, including all fitted paths
   // even if the trial lands well away from the printed locations.
   const start=Math.min(...paths.map(a=>a.p.release))
   points.push(...d.rows.filter(p=>p.t>=start).map(jet))
   const box=container.getBoundingClientRect()
   const lower=container.querySelector('.legend').getBoundingClientRect().top-box.top
   const upper=container.querySelector('.view').getBoundingClientRect().bottom-box.top
   const top=Math.max(upper+14,Math.min(108,height*.2))
   const bottom=Math.max(height-lower+14,Math.min(74,height*.16))
   base=mapFit(points,width,height,Math.min(105,width*.22),bottom,top-bottom,.26)
   if(width<570)base.cx+=Math.min(24,width*.065)/base.scale
  }
  else if(single){
   const a=paths[s.piece-1]
   const pts=s.mapEnd?[a.coords.at(-1),a.target]:[...a.coords,a.target]
   base=mapFit(pts,width,height,Math.min(88,width*.21),height<360?67:86,width<550?89:50,s.mapEnd?.12:.26)
  }else if(following)base={cx:0,cy:0,scale:Math.min(width,height)/(sim?2.6:5)}
  else if(s.partSpan==='focus'){
   const {aircraft,pieces}=framingPoints(s,d)
   base=mapFit([...aircraft,...pieces].map(([x,,z])=>[x,z]),width,height,60,52,74,.63)
  }
  else base=mapFit([...route,[0,0],...(sim?paths.flatMap(a=>[a.target,...a.coords]):[])],width,height,47,57,32,.27)
  canvas.classList.toggle('distance-chart',cutActive(s))
  if(cutActive(s))canvas.setAttribute('aria-label','Modelled distance from the release tangent in metres over time. Use the slider below to read the curve.')
  else if(model)canvas.setAttribute('aria-label','Illustrative plan of the Learjet 60, nose up')
  else canvas.setAttribute('aria-label','Map facing north. Pan with drag or arrows. Zoom with plus, minus or pinch.')
 }
 function line(points,color,w=2,dash=[],fill=null){
  if(points.length<2)return
  ctx.beginPath()
  for(const [i,p] of points.entries())ctx[i?'lineTo':'moveTo'](...xy(p))
  if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill()}
  ctx.lineWidth=w;ctx.strokeStyle=color
  ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([])
 }
 function dot(p,r,color,border='#071726'){
  const [x,y]=xy(p)
  ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI)
  ctx.fillStyle=color;ctx.fill();ctx.lineWidth=1.6;ctx.strokeStyle=border;ctx.stroke()
 }
 function mark(id,pt,label,action,color,direction=-1,small=false){
  const [x,y]=xy(pt)
  if(x<0||y<0||x>width||y>height)return
  const el=controls.get(id)||document.createElement('button')
  if(!controls.has(id)){
   controls.set(id,el);labels.append(el)
   el.className='plan-pin'+(small?' compact':'')
   Object.assign(el.dataset,action)
  }
  if(el.textContent!==label)el.textContent=label
  el.style.setProperty('--ink',color)
  el.hidden=false
  const w=small?24:Math.max(45,Math.round(ctx.measureText(label).width+28))
  const left0=clamp(x,4+w/2,width-w/2-6)
  const safeTop=s.cam==='map'?width<550?118:98:59
  const top=clamp(y,safeTop,height-48)
  let taken
  for(const [dx,dy] of small?[[0,0],[30,0],[-30,0],[0,-29],[0,29],[-30,-29],[30,-29],[30,29],[-30,29]]:[
   [0,32*direction],[0,-32*direction],[-w*.6,0],[w*.6,0],[0,66*direction],[0,-66*direction],[-w*.62,-38],[w*.62,38]
  ]){
   const a=clamp(left0+dx,4+w/2,width-w/2-6)
   const b=clamp(top+dy,safeTop,height-48)
   const cost=Array.from(pins.values()).reduce((n,p)=>n+Number(Math.abs(a-p.a)<(w+p.w)/2+5&&Math.abs(b-p.b)<29),0)+Number(a+w/2>width-53&&b<257)
   if(!taken||cost<taken.cost)taken={a,b,w,cost}
   if(cost===0)break
  }
  const {a,b}=taken
  pins.set(id,taken)
  if(Math.hypot(x-a,y-b)>3){
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b)
   ctx.strokeStyle='#071825';ctx.lineWidth=3;ctx.stroke()
   ctx.strokeStyle=color;ctx.lineWidth=1.1;ctx.stroke()
  }
  el.style.left=a+'px';el.style.top=b+'px'
  dot(pt,small?3.2:5,color)
 }
 function mapLabels(){
  if(!s.labels)return
  ctx.textAlign='center'
  ctx.font='500 12px "Inter Variable",sans-serif'
  for(const [name,lat,lon,lo,hi,style] of places){
   if(height/scale<lo||height/scale>hi)continue
   const [x,y]=xy(local(lat,lon))
   const w=ctx.measureText(name).width
   if(x<w/2+8||y<100||y>height-50||x>width-48-w/2)continue
   if(Array.from(pins.values()).some(k=>Math.abs(k.a-x)<(w+k.w)/2+12&&Math.abs(k.b-y)<38))continue
   ctx.lineWidth=3.4;ctx.strokeStyle='#0a1525bc';ctx.strokeText(name,x,y)
   ctx.fillStyle=style==='water'?'#84b7d3':'#fff';ctx.fillText(name,x,y)
   pins.set(name,{a:x,b:y,w})
  }
 }
 function draw(focus){
  paintPlan(focus)
  if(!showCrater(s)||!s.arrival||!width)return
  ctx.save()
  ctx.globalAlpha=smoother((arrivalFrame(s.arrival).u-.1)/.6)
  drawCraterPlan(ctx,container,scaleBar,xy,scale,width,height)
  ctx.restore()
 }
 function paintPlan(focus){
  const w=container.clientWidth,h=container.clientHeight
  if(!w||!h)return
  const dpr=Math.min(2,devicePixelRatio)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  width=w;height=h
  const all=comparingParts(s)
  if(!all)pairs.clear()
  const arrival=showCrater(s)&&s.arrival
  if(showCrater(s)&&!arrival){
   if(key!=='crater'){key='crater';zoom=1;shiftX=shiftY=0}
   base={scale:1000*craterScale(w,h)}
   scale=base.scale*zoom
   cx=crater.east/1000+clamp(shiftX,-.006,.006)
   cy=crater.south/1000+clamp(shiftY,-.006,.006)-(h<410?12:16)/scale
   ctx.setTransform(dpr,0,0,dpr,0,0)
   labels.hidden=true
   credit.textContent='NTSB · illustrative road'
   drawCraterPlan(ctx,container,scaleBar,xy,scale,width,height)
   return
  }
  const sim=s.page==='fragments',single=sim&&s.cam==='map'&&!all,model=s.page==='aircraft',site=s.page==='site'
  const following=(s.cam==='follow'||s.cam==='cockpit')&&!site&&!model
  const nextKey=[w,h,s.page,s.cam,framingKey(s),s.cut,s.close,focused(s)&&s.part,focused(s)&&s.siteFit,s.range,s.compare?'comparison':s.run,all,single&&s.piece,single&&s.mapEnd].join('/')
  if(nextKey!==key){key=nextKey;prepare(model,site,sim,single,following)}
  else if(s.run!==modelRun)preparePaths()
  let center=[base.cx,base.cy]
  const aircraft=(s.page==='flight'||sim||fromRoad(s)?replayPoint:recordPoint)(d.rows,s.t)
  if(following){
   const p=sim&&positionAt(paths[s.piece-1].p,s.t)
   center=p?position(p):jet(aircraft)
  }
  cx=center[0]+shiftX;cy=center[1]+shiftY;scale=base.scale*zoom
  if(arrival){
   // Close on the site at a constant proportional rate, then dissolve.
   const {u}=arrivalFrame(arrival),end=1000*craterScale(w,h),from=scale
   scale=from*Math.pow(end/from,u)
   const left=Math.abs(end/from-1)>.02?(1/scale-1/end)/(1/from-1/end):1-u
   cx=mix(crater.east/1000,cx,left)
   cy=mix(crater.south/1000-(h<410?12:16)/end,cy,left)
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineJoin=ctx.lineCap='round'
  ctx.clearRect(0,0,w,h)
  pins.clear()
  if(labels.hidden)labels.hidden=false
  if(model)for(const el of controls.values())el.hidden=true
  const compass=container.querySelector('.north')
  if(compass)compass.style.transform='none'
  if(model){
   credit.textContent=''
   if(cutActive(s))cutPlot(ctx,d,s,width,height)
   else drawPlanJet(ctx,s,width,height,scale,xy)
   return
  }
  const attr=paint(ctx,s,{xy,width,height,scale})
  if(credit.textContent!==attr)credit.textContent=attr
  const km=74/scale,u=10**Math.floor(Math.log10(km))
  const len=u*(km/u>=5?5:km/u>=2?2:1)
  scaleBar.style.width=len*scale+'px';scaleBar.dataset.focus='On ground'
  scaleBar.textContent=scaleLabel(len)
  if(fromRoad(s)){
   for(const el of controls.values())el.hidden=true
   const {x,z}=observer(s),point=jet(aircraft)
   line(route,'#1b202a',5);line(route,amber,2.4)
   line([route.at(-1),jet(replayPoint(d.rows,IMPACT))],blue,2,[4,3])
   line([[x,z],point],'#0e2030',4);line([[x,z],point],blue,2,[4,3])
   dot([0,0],4,red);dot([x,z],6,blue);dot(point,6,aircraft.projected?blue:amber)
   return
  }
  if(focused(s)){
   const {p,show,x,z,radius}=recoveryArea(s,d)
   const center=[p.x,p.z],end=[x,z]
   ctx.beginPath()
   ctx.arc(...xy(center),radius*scale,0,Math.PI*2)
   ctx.strokeStyle='#132734';ctx.lineWidth=4;ctx.stroke()
   ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.stroke()
   if(show){
    line([center,end],'#152736',4);line([center,end],blue,2,[4,3])
    dot(end,6,blue,'#122235')
   }
  }
  if(site||s.debris&&!sim){
   line(field,gold,1.7,[],'#ffbf4f47')
   ctx.beginPath()
   ctx.ellipse(...xy([crater.east/1000,crater.south/1000]),crater.major*scale/2000,crater.minor*scale/2000,0,0,2*Math.PI)
   ctx.fillStyle=red;ctx.fill()
  }
  if(!site||s.siteTrack&&!focused(s)){
   line(route,'#071b27ca',5)
   line(route,site?blue:amber,2.45)
   if(!site&&s.page!=='weather')line([route.at(-1),jet(replayPoint(d.rows,IMPACT))],blue,2,[4,3])
   if(s.points&&!site)for(const p of fixes.slice(1))dot(p,2.2,'#ffe298')
  }
  if(s.flashes&&!site)for(const [t,lat,lon] of d.lightning){
   if(s.t<t||s.t-t>60)continue
   const [x,y]=xy(local(lat,lon))
   ctx.beginPath();ctx.moveTo(x+1,y-7);ctx.lineTo(x-4,y+1);ctx.lineTo(x+4,y-1);ctx.lineTo(x-1,y+7)
   ctx.strokeStyle='#112233';ctx.lineWidth=4.7;ctx.stroke()
   ctx.strokeStyle='#fff6a1';ctx.lineWidth=2.4;ctx.stroke()
  }
  ctx.font='600 11px "Inter Variable", sans-serif'
  const group=all?(pairs.hovered()||focus?.id||s.piece):s.piece
  if(showParts(s)){
   const tag=container.querySelector('#release-count')
   if(tag)tag.textContent='Simulation · '+paths.filter(v=>v.p.release<=s.t).length+' of 8 released'
   const visible=all?paths.slice().sort((a,b)=>Number(a.p.id===group)-Number(b.p.id===group)):paths
   for(const {p,coords,target} of visible){
    const active=group===p.id
    if(!all&&!active&&(single||sim&&!s.showAll&&!p.forced))continue
    ctx.globalAlpha=all&&!active?.61:1
    const now=positionAt(p,s.t)
    const end=coords.at(-1)
    if(all||single||sim&&s.fallLines){
     line(coords,'#091e2b92',4.4)
     line(coords,active?blue:all?'#bce9fa':'#9eeafaaa',active?(all?2.7:2):1.35,[6,5])
    }
    if(now){
     const last=p.path.findIndex(q=>q[0]>now[0])
     const seg=coords.slice(0,last<0?coords.length:last)
     seg.push(position(now))
     line(seg,'#0a1928c7',5.2)
     line(seg,active?blue:'#98e9f1',active?3.1:2)
    }
    if(all){
     if(active){
      line([end,target],'#101c29',4)
      line([end,target],gold,1.6,[3,3])
      dot(end,3,blue)
     }
     if(now)dot(position(now),active?6:4,blue,'#071726')
     ctx.globalAlpha=1
    }else if(single){
     const radius=.035*scale
     const guide=container.querySelector('.map-key')
     if(guide)guide.hidden=radius<6
     if(radius>=6){
      ctx.beginPath()
      ctx.arc(...xy(target),radius,0,Math.PI*2)
      ctx.strokeStyle='#132734';ctx.lineWidth=3;ctx.stroke()
      ctx.strokeStyle='white';ctx.lineWidth=1.55;ctx.stroke()
      ctx.fillStyle='#e9f4ff18';ctx.fill()
     }
     line([end,target],'#192736',4.4);line([end,target],gold,2,[4,3])
     if(!s.mapEnd)mark('release',coords[0],p.id+' · Release '+clock(p.release,s.utc,true)+' '+(s.utc?'UTC':'EST'),{trial:'release'},blue)
     mark('landing',end,'Landing · '+fmt(p.miss)+' m miss',{trial:'touch'},'#bce9ff',1)
     mark('found-'+p.id,target,'≈ Recovery '+p.id,{part:p.id},gold)
     if(now)dot(position(now),6,blue,'white')
    }else{
     if(sim)dot(target,active?7:4,'#1c2a3a90',gold)
     if(now)mark('part-'+p.id,position(now),String(p.id),{piece:p.id},active?blue:'#d7ebf7',1,true)
    }
   }
  }
  if(all){
   dot([0,0],5,red,'#380f19')
   pairs.draw({paths,xy,active:group,selected:s.piece,now:s.t,width,height,
    key:[width,height,cx,cy,scale,s.run,s.utc].join('/'),stamp:t=>clock(t,s.utc,true)+(s.utc?' UTC':' EST')})
  }else if(!single){
   const areaClose=focused(s)&&h/scale<.95
   if(!areaClose||s.part===8)mark('impact',[0,0],'Impact site',{action:'impact'},red,1)
   if(site&&s.close&&s.siteTrack)mark('last',jet(d.rows.at(-1)),'Last fix',{seek:END},blue)
   if(site||s.debris&&!sim)for(const p of parts){
    const selected=parts[s.part-1]
    if(areaClose&&Math.hypot(selected.x-p.x,selected.z-p.z)>=.25)continue
    mark('recovery-'+p.id,[p.x,p.z],String(p.id),{part:p.id},site&&s.part===p.id?'white':gold,1,true)
   }
  }
  if(!site&&s.t<=IMPACT){
   const [a,b]=xy(jet(aircraft))
   ctx.save();ctx.translate(a,b);ctx.rotate(aircraft.track*rad)
   ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath()
   ctx.fillStyle=aircraft.projected?blue:amber;ctx.lineWidth=2.3;ctx.strokeStyle='#0a1721';ctx.fill();ctx.stroke();ctx.restore()
   pins.set('aircraft',{a,b,w:26})
  }
  for(const [id,el] of controls)if(!pins.has(id))el.hidden=true
  mapLabels()
 }
 return {draw,magnify,reset,north:reset,project:p=>xy(jet(p))}
}
