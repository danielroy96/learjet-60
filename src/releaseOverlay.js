// Project the same geographic fixes used by the flight trace. Drawing in
// screen coordinates keeps the ring legible across zoom levels and lets the
// WebGL and fallback maps show the same release windows.
const coordinate=p=>p.map(x=>x.toFixed(1)).join(' ')
export function projectedWindows(segments,project){
 return segments.map(segment=>{
  let path='',move=true
  for(const row of segment){
   const p=project(row)
   if(!p){move=true;continue}
   path+=(move?'M':'L')+coordinate(p)
   if(segment.length===1)path+='h0.1'
   move=false
  }
  return path
 }).join('')
}
// Keep the release point clear. Prefer moving the card sideways so a finger
// can still reach its actions from the timeline. If a narrow screen has no
// room on either side, there may be room just above the point instead.
export function cardPosition(w,h,width,height,aim,mark,floor,obstacles=[]){
 const fit=(x,l,r)=>Math.max(l,Math.min(x,r))
 const [x,y]=mark,half=width/2
 const home=fit(aim,half+5,w-half-5)
 const bottom=h-10-height
 const candidates=[]
 const sides=obstacles.flatMap(o=>[o.left-half-8,o.right+half+8])
 for(const a of [home,x-half-25,x+half+25,floor[0]-half-14,floor[0]+half+14,...sides]){
  for(const b of [bottom,y-height-51]){
   const left=fit(a,half+5,w-half-5)
   const top=fit(b,Math.min(5,bottom),bottom)
   const covers=([cx,cy],dx,dy)=>Math.abs(left-cx)<half+dx&&cy>=top-dy&&cy<=top+height+dy
   const penalty=(covers(mark,20,20)?1e5:0)+(covers([x,y<65?y+34:y-34],11,11)?5000:0)+
    (covers(floor,10,10)?900:0)+(top<57&&left-half<210?450:0)
   let cost=0
   for(const o of obstacles){
    const dx=Math.min(left+half,o.right)-Math.max(left-half,o.left)
    const dy=Math.min(top+height,o.bottom)-Math.max(top,o.top)
    if(dx>0&&dy>0)cost+=200+Math.min(dx*dy/10,850)
   }
   const score=penalty+cost+Math.abs(home-left)+Math.abs(bottom-top)*1.6
   candidates.push({left,top,score})
  }
 }
 return candidates.sort((a,b)=>a.score-b.score)[0]
}
function arrangeCard(container,p,floor){
 const tip=container.parentElement.querySelector('.release-tip:not([hidden])')
 if(!tip)return
 const parent=tip.parentElement.getBoundingClientRect(),scene=container.getBoundingClientRect()
 const origin=parent.left-scene.left
 const obstacles=[]
 for(const el of container.querySelectorAll('.impact,.impact span,.zoom-card,.tools,.plan-pin[data-action="impact"]')){
  if(el.hidden)continue
  const box=el.getBoundingClientRect()
  if(box.width&&box.height)obstacles.push({left:box.left-scene.left,right:box.right-scene.left,top:box.top-scene.top,bottom:box.bottom-scene.top})
 }
 const target=cardPosition(scene.width,scene.height,tip.offsetWidth,tip.offsetHeight,+tip.dataset.aim+origin,p,floor||p,obstacles)
 tip.style.left=(target.left-origin).toFixed(1)+'px'
 tip.style.bottom=(parent.bottom-scene.top-target.top-tip.offsetHeight).toFixed(1)+'px'
}
export function releaseOverlay(container){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.classList.add('release-position')
 svg.setAttribute('aria-hidden','true')
 svg.innerHTML=`<path class="preview-halo"/><path class="preview-position"/>
  <g class="preview-height"><path/><circle r="5"/></g>
  <g class="preview-mark"><circle r="14"/><circle r="14"/>
  <path class="preview-origin" d="M0 -7L7 0L0 7L-7 0Z"/>
  <g class="preview-id"><path d="M0 -14V-25"/><circle cy="-34" r="10"/><text y="-30"/></g></g>`
 container.append(svg)
 const get=selector=>svg.querySelector(selector)
 const lines=[get('.preview-halo'),get('.preview-position')]
 const drop=get('.preview-height'),foot=drop.lastElementChild,stem=drop.firstElementChild
 const mark=get('.preview-mark'),badge=get('.preview-id')
 const display=(node,visible)=>node.style.display=visible?'':'none'
 display(svg,false)
 return (focus,project,s)=>{
  const enabled=focus&&project&&s.cam!=='follow'&&s.cam!=='map'
  display(svg,enabled)
  if(!enabled)return
  svg.dataset.group=focus.id
  const locked=s.partSpan==='focus'
  svg.classList.toggle('focus-window',locked)
  svg.classList.toggle('away',locked&&Math.abs(focus.at.t-s.t)>.001)
  const path=projectedWindows(focus.segments,project)
  for(const line of lines)line.setAttribute('d',path)
  const p=project(focus.at),floor=project(focus.at,true)
  display(mark,p)
  const showHeight=p&&floor&&Math.hypot(floor[0]-p[0],floor[1]-p[1])>25
  display(drop,showHeight)
  if(!p)return
  arrangeCard(container,p,floor)
  if(showHeight){
   stem.setAttribute('d','M'+coordinate(p)+'L'+coordinate(floor))
   foot.setAttribute('transform','translate('+coordinate(floor)+')')
  }
  mark.setAttribute('transform','translate('+coordinate(p)+')')
  // The aircraft dot is already a large symbol. The outer ring stays
  // concentric even when the estimate and the current fix coincide.
  // At detachment the numbered fragment already labels this position.
  // Keep the ring and its projection, including when several parts coincide.
  const labelled=Math.abs(focus.at.t-s.t)<.001&&!container.classList.contains('is-plan')&&
   container.querySelector('.fall-marker[data-piece="'+focus.id+'"]:not([hidden])')
  display(badge,!labelled&&!locked)
  if(labelled||locked)return
  const down=p[1]<65
  badge.setAttribute('transform',down?'scale(1 -1)':'')
  const text=badge.lastElementChild
  text.setAttribute('transform',down?'translate(0 -68) scale(1 -1)':'')
  if(text.textContent!==String(focus.id))text.textContent=focus.id
 }
}
