import {clock,fmt,clamp,sample,rangeStart,END,parts} from './data.js'
import {cutLink} from './separation.js'
import {casesFor,simRange} from './drift.js'
import {$,icon} from './ui.js'

// Keep each leader anchored at its original time. Only the number bubbles move.
// Pool adjacent out-of-order runs after subtracting the required button spacing.
export function spaceMarkers(xs,left,right,spacing){
 if(!xs.length)return []
 const step=Math.min(spacing,(right-left)/Math.max(1,xs.length-1))
 const runs=[]
 xs.forEach((x,i)=>{
  runs.push({mean:x-step*i,n:1})
  while(runs.length>1 && runs.at(-1).mean<runs.at(-2).mean){
   const b=runs.pop(),a=runs.pop()
   runs.push({mean:(a.mean*a.n+b.mean*b.n)/(a.n+b.n),n:a.n+b.n})
  }
 })
 return runs.flatMap(r=>Array(r.n).fill(clamp(r.mean,left,right-step*(xs.length-1)))).map((x,i)=>x+i*step)
}
// Include original fixes at every change of direction. The shaded interval
// joins tested times for display only. Keep disjoint intervals separate.
export function releaseLocation(rows,a,start){
 const at=sample(rows,a.release)
 const segments=a.windows.filter(([,hi])=>hi>=start).map(([lo,hi])=>{
  const first=Math.max(start,lo)
  return first===hi?[sample(rows,first)]:[sample(rows,first),
   ...rows.filter(p=>p.t>first&&p.t<hi),sample(rows,hi)]
 })
 return {id:a.id,at,segments}
}
export function releases(data,state,highlight){
 const bar=$('.release-strip')
 let key='',items=[],hover=0,active=0,closed=0
 bar.addEventListener('click',e=>{
  if(e.target.closest('.release-hide')){
   items.forEach(o=>o.guide.classList.remove('compare'))
   closed=active;hover=0
   highlight(null)
   bar.querySelector('.release-tip').hidden=true
  }
  if(e.target.closest('.release-point')){closed=active=0}
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!bar.hidden&& !$('dialog').open)bar.querySelector('.release-hide')?.click()
 })
 function update({w,h,top,base,left,right}){
  const sim=state.page==='fragments',weather=state.page==='weather'
  bar.hidden=!(sim||weather&&state.weatherParts||state.page==='flight'&&state.releases)
  if(bar.hidden){key='';highlight(null);return}
  const view=[state.page,state.cam,state.range,w,h,state.run,state.utc,state.longFall,state.altLine].join('/')
  if(key!==view){
   key=view
   closed=active=hover=0
   highlight(null)
   const start=rangeStart(state),end=sim?simRange(state,data):END
   const list=casesFor(state,data).slice().sort((a,b)=>a.release-b.release||a.id-b.id)
   const X=t=>left+(w-left-right)*(t-start)/(end-start)
   if(state.page==='flight'&&state.range<2){
    const a=list[0],b=list.at(-1),x=X(a.release),x2=X(b.release)
    items=[]
    bar.innerHTML='<button class="release-overview" data-overview-release="'+a.id+'" aria-label="Zoom to the first of eight modelled separations on the last 90 seconds">'+icon('Focus',14)+'8 modelled separations · last 90 s</button>'+
     '<svg class="release-guide" aria-hidden="true"><path d="M'+(x-12)+',15 L'+x+',35"/><rect class="overview-window" x="'+x+'" y="'+(top+28)+'" width="'+Math.max(1,x2-x)+'" height="'+(base-top)+'"/></svg>'
    bar.firstElementChild.style.right=(w-x+10)+'px'
    return
   }
   const xs=list.map(p=>X(p.release)),textRight=xs[3]<w/2
   const margin=w<400?81:w<650?123:218
   const pos=spaceMarkers(xs,textRight?15:margin+12,w-(textRight?margin+12:15),w<500?26:29)
   const zone=state.utc?'UTC':'EST',mini=w<400
   bar.innerHTML='<button class="release-caption" data-study="groups">'+(mini?'Modelled':w<650?'Model times':'Modelled separations')+icon('ChartNoAxesCombined',13)+'</button><div class="release-tip" hidden></div>'
   const caption=bar.firstElementChild,tip=bar.lastElementChild
   tip.style.bottom=(38+$('.chart-head').offsetHeight)+'px'
   caption.setAttribute('aria-label','Modelled separations · compare all eight timing ranges')
   caption.style[textRight?'right':'left']=w<650?'9px':'13px'
   const detail=items=> {
    // A log jump can scroll the strip under a stationary pointer. Keep the
    // selected piece pinned until it is dismissed, played or changed.
    const info=items.find(o=>o.id===active&&closed!==active)||items.find(o=>o.id===hover)
    items.forEach(o=>o.guide.classList.toggle('compare',o===info))
    highlight(info?.location||null)
    if(!info){tip.hidden=true;return}
    if(tip.dataset.id!==String(info.id)||tip.dataset.selected!==String(active===info.id)){
     tip.dataset.id=info.id;tip.dataset.selected=active===info.id
     tip.innerHTML='<b>'+info.id+' · '+parts[info.id-1].name+'</b><span>Model · '+info.when+' '+zone+' · '+fmt(info.geo)+' ft GNSS</span><span>≈ '+info.place+'</span>'+info.other+'<span class="window-note" title="The cyan route segment and chart shading mark the tested time range for a landing within 500 m of the recovery.">'+info.range+'</span>'+
      (active===info.id?'<button class="release-hide" aria-label="Dismiss separation details">'+icon('X',13)+'</button><div class="release-watch"><button data-watch="'+info.id+'" title="Follow this fragment at quarter speed">'+icon('Play',12)+' Watch separation</button><button data-watch-jet="'+info.id+'" title="Keep the camera on the jet as pieces fall away">Stay with jet</button></div><div class="release-options"><button data-spread="'+info.id+'">Timing ranges '+icon('ArrowRight',12)+'</button>'+(weather?'':'<button data-release-weather="'+info.id+'" title="Inspect NOAA radar near this modelled release">Radar</button>')+(state.cam==='map'?'':'<button data-map-trial="'+info.id+'">'+icon('Map',12)+' Part map</button>')+'</div>'+cutLink(info.id,true):'')
     tip.dataset.aim=clamp(info.x,122,w-122)
     tip.style.left=tip.dataset.aim+'px'
    }
    tip.hidden=false
   }
   items=list.map((a,i)=>{
    const id=a.id,x=pos[i],anchor=xs[i],when=clock(a.release,state.utc,true)
    const location=releaseLocation(data.rows,a,start)
    const {geo,lat,lon}=location.at
    const place=lat.toFixed(3)+'° N, '+(-lon).toFixed(3)+'° W'
    const y=sim||weather||state.altLine?base-(base-top)*(geo+(sim?76:0))/40000:base
    const together=list.filter(v=>v.id!==id&&v.release===a.release).map(v=>v.id).join(', ')
    const other=together?'<span>Same time as '+(together.includes(',')?'groups ':'group ')+together+'</span>':''
    const ranges=a.windows.map(([lo,hi])=>clock(lo,state.utc,true)+'–'+clock(hi,state.utc,true))
    const range=a.shared?(ranges.length?'Shared fit · 500 m · '+ranges.join(' or '):'No common time fits within 500 m.'):a.switchDelay!=null?'Shared fit · drag changes at +'+a.switchDelay+' s.':a.forced?'Release time fixed for this test.':ranges.length?'Landings within 500 m · '+ranges.join(' or '):'No release within 500 m in this run.'
    const el=document.createElement('button')
    el.className='release-point';el.dataset.release=id;el.style.left=x+'px'
    el.setAttribute('aria-label','Modelled separation '+id+' · '+parts[id-1].name+' at '+when+' '+zone+(together?', with group '+together:''))
    el.innerHTML='<span>'+id+'</span>'
    const guide=document.createElementNS('http://www.w3.org/2000/svg','svg')
    guide.setAttribute('aria-hidden','true')
    guide.setAttribute('class','release-guide')
    const ax=anchor.toFixed(2),ay=(y+28).toFixed(2)
    const bands=a.windows.filter(([lo,hi])=>hi>=start&&lo<=end).map(([lo,hi])=>{
     const u=X(Math.max(start,lo)),v=X(Math.min(end,hi))
     return '<rect class="release-window" x="'+u+'" y="'+(top+28)+'" width="'+Math.max(1,v-u)+'" height="'+(base-top)+'"/>'
    }).join('')
    guide.innerHTML=bands+'<path d="M'+x+',22 L'+ax+',38"/><path stroke-dasharray="2,3" d="M'+ax+',38 V'+ay+'"/><circle cx="'+ax+'" cy="'+ay+'" r="3.3"/>'
    bar.append(guide,el)
    el.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=id;detail(items)}}
    el.onfocus=()=>{if(el.matches(':focus-visible')){hover=id;detail(items)}}
    el.onpointerleave=el.onblur=()=>{hover=0;detail(items)}
    return {id,release:a.release,x,el,guide,when,geo,place,other,range,detail,location}
   })
  }
  let selected=0
  for(const item of items){
   const {el,release,guide,id}=item
   const atTime=Math.abs(state.t-release)<.001
   const current=atTime&&id===state.piece
   if(current&&!state.playing&&state.cam!=='map')selected=id
   el.classList.toggle('past',state.t>=release)
   el.classList.toggle('active',atTime)
   el.setAttribute('aria-pressed',String(current))
   guide.classList.toggle('current',atTime)
   if(atTime)guide.style.zIndex=1
   else guide.style.zIndex=''
  }
  if(closed!==selected)closed=0
  if(selected!==active){active=selected;items[0].detail(items)}
 }
 update.clear=()=>{
  bar.hidden=true
  if(key){
   key='';items=[];hover=active=closed=0
   bar.replaceChildren();highlight(null)
  }
 }
 return update
}
