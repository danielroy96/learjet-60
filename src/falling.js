import * as T from 'three'
import {casesFor,positionAt,showParts} from './drift.js'
import {flightPose,useRoll} from './performance.js'
import {broadsideFrames,platePose} from './partPose.js'
import {parts,rad,clamp} from './data.js'

const V=(...args)=>new T.Vector3(...args)
const point=([,e,n,h])=>V(e/1000,h/1000,-n/1000)
// Generic schematic patch only when the origin or shape cannot be identified.
function patch(id){
 const body=new T.Group()
 const length=id===3?.62:.32,width=id===8?.25:.155
 const material=new T.MeshStandardMaterial({color:0xc8d6e8,metalness:.32,roughness:.62,side:T.DoubleSide})
 const g=new T.PlaneGeometry(length,width,6,2)
 const p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.03*Math.sin(p.getX(i)*7)+.008*Math.sin(i*14))
 g.computeVertexNormals()
 const o=new T.Mesh(g,material)
 body.add(o)
 return body
}
export function falling({scene,data,state:s,jet,label,place,thick}){
 const group=new T.Group()
 scene.add(group)
 const items=parts.map(a=>{
  const el=label('fall-marker',String(a.id),true)
  const line=label('fall-lead','')
  const target=label('recovery-target','',true)
  const body=jet.userData.fragment(a.id)||patch(a.id)
  body.scale.setScalar(.001)
  group.add(body)
  el.hidden=line.hidden=target.hidden=true
  el.dataset.piece=target.dataset.piece=a.id
  el.title='Modelled · '+a.name;target.title='Recovered · '+a.name
  for(const item of [el,target])item.setAttribute('aria-label',item.title)
  const origin=jet.userData.origin(a.id)||V()
  return {el,body,target,line,origin,site:V(a.x,0,a.z),spin:V(.42+a.id%3,.11,a.id%2?.4:-.4).normalize()}
 })
 let key='',visible=false,selected=null
 function prepare(){
  if(!showParts(s)){
   group.visible=false
   if(visible){
    items.forEach(o=>{o.el.hidden=o.target.hidden=o.line.hidden=true})
    jet.userData.separate([])
    visible=false
   }
   return null
  }
  visible=group.visible=true
  const paths=casesFor(s,data)
  const scenario=s.run+'-'+useRoll(s)
  if(key!==scenario){
   key=scenario
   items.forEach((o,i)=>{
    const a=paths[i]
    for(let q of [o.path,o.future,o.error])if(q){
     group.remove(q);q.geometry.dispose();q.material.dispose()
    }
    const list=a.path.map(point)
    o.future=thick(list,0x94fcff,1.6,.65,true)
    o.future.material.dashSize=.119;o.future.material.gapSize=.072
    o.path=thick(list,0x5ce9ff,2.7)
    o.future.renderOrder=9;o.path.renderOrder=10
    o.error=thick([list.at(-1),o.site],0xffdd89,1.65,.95,true)
    o.error.material.dashSize=.11;o.error.material.gapSize=.085
    o.error.renderOrder=9
    o.target.innerHTML='<span>'+a.id+' · Recovered</span>'
    group.add(o.path,o.future,o.error)
    const pose=flightPose(data,a.release,useRoll(s))
    o.q=new T.Quaternion().setFromEuler(new T.Euler(pose.slope*rad,-pose.track*rad,-pose.bank*rad,'YXZ'))
    o.frames=a.relative?broadsideFrames(a,o.q):null
    o.offset=o.origin.clone().applyQuaternion(o.q).multiplyScalar(.001)
   })
  }
  const released=[]
  selected=null
  items.forEach((o,i)=>{
   let a=paths[i]
   const p=positionAt(a,s.t)
   o.active=a.id===s.piece
   o.shown=s.page==='flight'||o.active||s.showAll||!!a.forced
   o.body.visible=!!p&&o.shown
   o.landed=s.t>=a.touch
   o.p=null
   if(!p)return
   released.push(a.id)
   const dt=p[0]
   // Calculations start at the reference position. For identified components
   // keep the attachment offset at release, with zero initial extra velocity.
   // Return smoothly to the reference trajectory long before ground contact.
   const f=clamp(dt/Math.min(10,(a.touch-a.release)*.4),0,1)
   o.p=point(p).addScaledVector(o.offset,1-f*f*(3-2*f))
   if(o.active)selected=o.p
   o.body.position.copy(o.p)
   o.body.quaternion.copy(o.q)
   const elapsed=o.frames?platePose(o.body.quaternion,a,o.q,o.frames,dt):a.ratio?Math.min(a.delay,dt):dt
   const tumbling=elapsed-.28*(1-Math.exp(-elapsed/.28))
   o.body.rotateOnAxis(o.spin,(1.8+a.id*.21)*tumbling)
   o.body.rotateY(.54*tumbling)
   if(a.ratio&&dt>a.delay){
    // Show the assumed glide plane using a steady flight-path orientation.
    // No angle of attack or attitude was measured for the recovered pieces.
    const steady=new T.Quaternion().setFromEuler(new T.Euler(-Math.atan(1/a.ratio),-a.toward*rad,0,'YXZ'))
    const t=clamp((dt-a.delay)/2,0,1)
    o.body.quaternion.slerp(steady,t*t*(3-2*t))
   }
   o.body.visible=o.body.visible&&!o.landed
   let count=a.path.findIndex(q=>q[0]>dt)
   o.path.geometry.instanceCount=count<0?a.path.length-1:Math.max(0,count-1)
  })
  jet.userData.separate(released)
  return selected
 }
 function draw(flat,span,avoid,width,height){
  if(!visible)return
  const occupied=[...avoid].filter(Boolean)
  // Reserve the selected marker before placing nearby markers.
  for(const o of items.slice().sort((a,b)=>Number(b.active)-Number(a.active))){
   const {line,el,shown,active}=o
   const wide=span>.18,sim=s.page==='fragments'
   o.path.visible=!!o.p&&shown&&wide
   o.error.visible=sim&&wide&&active&&o.landed
   o.future.visible=sim&&shown&&wide&&s.fallLines&&!o.landed
   o.future.material.opacity=active?.93:.36
   o.path.material.opacity=active?1:.72
   o.path.material.linewidth=active?3.25:2.25
   o.path.scale.y=o.future.scale.y=flat?.00001:1
   o.body.visible=o.body.visible&&!flat
   o.target.classList.toggle('active',active)
   place(o.target,o.site,sim&&shown&&wide)
   el.hidden=line.hidden=true
   if(o.landed&&active&&s.cam==='follow'&&!wide){
    place(el,o.p,true);el.classList.add('active','landed')
   }
   if(!o.p||!shown||!wide)continue
   let pt=o.p.clone()
   if(flat)pt.y=.00002
   const loc=place(el,pt,true)
   if(!loc)continue
   el.classList.toggle('active',active)
   el.classList.toggle('landed',o.landed)
   const close=(x,y)=>occupied.some(a=>a&&(
    a.card?Math.abs(x-a.left)<(width<600?70:100)&&Math.abs(y-a.top)<70:Math.hypot(x-a.left,y-a.top)<26
   ))
   let {left:x,top:y}=loc
   if(close(x,y)){
    search:for(let r of [28,46,60,81,108])for(let u=0;u<12;u++){
     const a=Math.PI*(1+u/6),xx=loc.left+Math.cos(a)*r,yy=loc.top+Math.sin(a)*r
     if(xx<15||xx>width-48||yy<30||yy>height-40||close(xx,yy))continue
     x=xx;y=yy;break search
    }
    place(line,pt,true)
    line.style.width=Math.hypot(x-loc.left,y-loc.top)+'px'
    line.style.transform='rotate('+Math.atan2(y-loc.top,x-loc.left)+'rad)'
    el.style.left=x+'px';el.style.top=y+'px'
   }
   occupied.push({left:x,top:y})
  }
  return occupied
 }
 return {prepare,draw}
}
