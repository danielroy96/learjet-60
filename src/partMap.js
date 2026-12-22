import {parts,rad} from './data.js'

export const comparingParts=s=>s.page==='fragments'&&s.cam==='map'&&s.mapAll

// Ground displacement to the printed recovery dot. The simulation can land
// elsewhere. Its last sample and its residual stay independent of this line.
export function recoveryVector(trial){
 const [,east,north]=trial.path[0]
 const part=parts[trial.id-1]
 const x=part.x*1000-east,y=-part.z*1000-north
 const distance=Math.hypot(x,y)
 return {distance,bearing:distance?(Math.atan2(x,y)/rad+360)%360:null}
}

// Mark each group's origin and recovery, even for simultaneous releases.
// Offset only the number buttons. The crosshairs stay on the input points.
export function mapAnchors(paths,xy){
 return paths.flatMap(({p,coords,target})=>[
  {id:p.id,release:true,point:xy(coords[0])},
  {id:p.id,release:false,point:xy(target)}
 ])
}

function cutsControl(x,y,a,b,r){
 // Clip a leader to the rectangle. A positive overlap puts the leader
 // underneath a control, even if both endpoints remain clear.
 let enter=0,leave=1
 for(const [start,end,lo,hi] of [[x,a,r.left,r.right],[y,b,r.top,r.bottom]]){
  if(start===end){
   if(start<lo||start>hi)return false
   continue
  }
  const u=(lo-start)/(end-start),v=(hi-start)/(end-start)
  enter=Math.max(enter,Math.min(u,v))
  leave=Math.min(leave,Math.max(u,v))
 }
 return enter<leave
}
function separation(x,y,r){
 return Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom))
}
export function mapNumbers(anchors,width,height,controls=[],extra=[]){
 const visible=anchors.filter(({point:[x,y]})=>x>=0&&y>=0&&x<=width&&y<=height)
 const locations=[]
 const targets=[...visible.map(t=>t.point),...extra]
 const radius=width<480?11:12
 // Use a grid of candidates outside the symbols and control margins. Tackling
 // the densest clusters first makes room for the three near-simultaneous
 // releases at the south end of the turn. Selection never moves the labels.
 const crowded=([u,v])=>visible.reduce((n,{point:[x,y]})=>n+Number(Math.hypot(x-u,y-v)<58),0)
 const order=visible.slice().sort((a,b)=>crowded(b.point)-crowded(a.point)||a.point[1]-b.point[1])
 const gap=2*radius+4
 const left=radius+5,top=radius+4,right=width-left,bottom=height-top
 const candidates=[]
 const countX=Math.floor((right-left)/gap),countY=Math.floor((bottom-top)/gap)
 for(let i=0;i<=countX;i++)for(let j=0;j<=countY;j++){
  const a=left+i*(right-left)/(countX||1),b=top+j*(bottom-top)/(countY||1)
  if(controls.some(r=>separation(a,b,r)<radius+4))continue
  const nearest=Math.min(...targets.map(([x,y])=>Math.hypot(x-a,y-b)))
  candidates.push({a,b,busy:Math.max(0,radius+9-nearest)*90,used:false})
 }
 for(const row of order){
  const {point:[x,y],release}=row
  let best,cost=Infinity
  for(const loc of candidates){
   if(loc.used)continue
   const {a,b}=loc
   const dx=a-x,dy=b-y,distance=Math.hypot(dx,dy)
   let score=distance+loc.busy+(release?dx<0:dx>0)*14+Math.abs(dy)*.12
   if(score>=cost)continue
   if(controls.some(r=>cutsControl(x,y,a,b,r)))score+=150
   // Keep leaders away from the other number buttons.
   for(const other of locations){
    const t=Math.min(1,Math.max(0,((other.a-x)*dx+(other.b-y)*dy)/(distance**2||1)))
    if(Math.hypot(other.a-x-t*dx,other.b-y-t*dy)<radius+1)score+=60
   }
   if(score<cost){best=loc;cost=score}
  }
  if(!best)continue
  best.used=true
  locations.push({...row,a:best.a,b:best.b,w:radius*2})
 }
 // Untangle crossings by exchanging labels whenever that shortens both
 // leaders together. Coincident origins retain their deterministic order.
 const length=(p,q)=>Math.hypot(p.point[0]-q.a,p.point[1]-q.b)
 for(let pass=0;pass<8;pass++){
  let changed=false
  for(const [i,p] of locations.entries())for(const q of locations.slice(i+1)){
   if(p.release!==q.release)continue
   if(length(p,p)+length(q,q)<=length(p,q)+length(q,p)+.01)continue
   if(controls.some(r=>cutsControl(...p.point,q.a,q.b,r)||cutsControl(...q.point,p.a,p.b,r)))continue
   const {a,b}=p
   p.a=q.a;p.b=q.b;q.a=a;q.b=b
   changed=true
  }
  if(!changed)break
 }
 return locations
}

export function pairOverlay(container,ctx,labels,controls,pins,request){
 let layoutKey='',numbers=[],hover=0
 function reflow(key,paths,xy,width,height){
  // Measure the actual controls to allow for the short-height layout and
  // the fallback GPU notice. Never measure a moving flight marker here.
  const c=container.getBoundingClientRect()
  const boxes=['.view','.tools','.legend','.scale','.credit'].map(sel=>{
   const r=container.querySelector(sel).getBoundingClientRect()
   return {left:r.left-c.left,top:r.top-c.top,right:r.right-c.left,bottom:r.bottom-c.top}
  })
  numbers=mapNumbers(mapAnchors(paths,xy),width,height,boxes,[xy([0,0])])
  layoutKey=key
 }
 function button(ref,release,id){
  if(controls.has(ref))return controls.get(ref)
  const b=document.createElement('button')
  controls.set(ref,b);labels.append(b)
  b.className='plan-pin compact pair-number '+(release?'origin':'recovery')
  b.dataset.laneJump=id
  b.textContent=String(id)
  b.onpointerenter=e=>{if(e.pointerType==='mouse'){hover=id;request()}}
  b.onpointerleave=()=>{hover=0;request()}
  b.onblur=b.onpointerleave
  return b
 }
 function draw({paths,xy,active,selected,now,width,height,key,stamp}){
  if(key!==layoutKey)reflow(key,paths,xy,width,height)
  const ink=(release,id)=>release?id===active?'#a1ffff':'#71dfe9':id===active?'#ffeb9e':'#ffcf5c'
  // Draw the leaders first, then the exact positions. A shared release can
  // have multiple leaders to the same diamond.
  for(const row of numbers){
   const {id,release,a,b,point:[x,y]}=row
   const ref=(release?'release-':'dot-')+id
   pins.set(ref,row)
   const el=button(ref,release,id)
   const event=paths[id-1].p
   const label=(release?'Model release':'Approximate recovery')+' · group '+id+' · '+parts[id-1].name+'. Go to release at '+stamp(event.release)
   if(el.title!==label){el.title=label;el.setAttribute('aria-label',label)}
   el.hidden=false
   el.style.left=a+'px';el.style.top=b+'px'
   el.dataset.mapX=x.toFixed(2);el.dataset.mapY=y.toFixed(2)
   el.style.setProperty('--ink',ink(release,id))
   el.classList.toggle('paired',active===id)
   el.classList.toggle('past',event.release<=now)
   el.setAttribute('aria-pressed',String(id===selected))
   ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y)
   ctx.lineWidth=3.5;ctx.strokeStyle='#081423da';ctx.stroke()
   ctx.lineWidth=active===id?2:1;ctx.strokeStyle=ink(release,id);ctx.stroke()
  }
  const ordered=numbers.slice().sort((a,b)=>Number(a.id===active)-Number(b.id===active))
  for(const {id,release,point:[x,y]} of ordered){
   const on=id===active
   const r=on?6:4
   const colour=ink(release,id)
   ctx.beginPath()
   if(release){
    ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.closePath()
   }else ctx.arc(x,y,r,0,2*Math.PI)
   ctx.strokeStyle='#0a1827';ctx.lineWidth=4;ctx.stroke()
   ctx.fillStyle=release&&paths[id-1].p.release<=now?colour:'#102738';ctx.fill()
   ctx.strokeStyle=colour;ctx.lineWidth=1.8;ctx.stroke()
   if(on){
    ctx.beginPath();ctx.arc(x,y,10,0,2*Math.PI)
    ctx.lineWidth=3.2;ctx.strokeStyle='#091722bd';ctx.stroke()
    ctx.lineWidth=1.4;ctx.strokeStyle=colour;ctx.stroke()
   }
  }
 }
 return {
  draw,hovered:()=>hover,
  clear(){hover=0;layoutKey='';numbers=[]}
 }
}
