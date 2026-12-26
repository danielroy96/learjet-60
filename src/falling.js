import {px,put,reveal} from './quietDom.js'
import * as T from 'three'
import {casesFor,positionAt,showParts} from './drift.js'
import {flightPose,useRoll} from './performance.js'
import {broadsideFrames,rotateFragment,spinAxis} from './partPose.js'
import {trailCursor} from './fragmentTrail.js'
import {parts,rad,clamp,local,sceneHeight} from './data.js'
import {replayPoint} from './impact.js'

const V=(...args)=>new T.Vector3(...args)
const point=([,e,n,h])=>V(e/1000,h/1000,-n/1000)
// Keep the attachment offset at release, with zero initial extra velocity.
// Fade it smoothly on both the body and its trail before ground contact.
function fragmentPoint(p,a,offset){
 const f=clamp(p[0]/Math.min(10,(a.touch-a.release)*.4),0,1)
 return point(p).addScaledVector(offset,1-f*f*(3-2*f))
}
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
// Move only the label. The leader always starts at the projected 3D point.
export function markerPosition(loc,occupied,width,height,exclusions=[]){
 const blocked=(x,y)=>x<14||x>width-14||y<17||y>height-35||
  exclusions.some(r=>x>=r.left-14&&x<=r.right+14&&y>=r.top-14&&y<=r.bottom+14)||
  occupied.some(a=>a.card
   ?Math.abs(x-a.left)<(width<=600?70:100)&&Math.abs(y-a.top)<(width<=600?55:70)
   :Math.hypot(x-a.left,y-a.top)<26)
 if(!blocked(loc.left,loc.top))return loc
 for(const r of [28,46,60,81,108,135,166,198,225,255]){
  const count=r<50?12:r<100?24:40
  for(let u=0;u<count;u++){
   const angle=Math.PI*(1+2*u/count)
   const left=loc.left+Math.cos(angle)*r,top=loc.top+Math.sin(angle)*r
   if(!blocked(left,top))return {left,top}
  }
 }
 return loc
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
  for(const item of [el,target])item.setAttribute('aria-label',a.id+' · '+item.title)
  const origin=jet.userData.origin(a.id)||V()
  return {el,body,target,line,origin,site:V(a.x,0,a.z),spin:spinAxis(a.id)}
 })
 let key='',visible=false,selected=null
 function prepare(){
  if(!showParts(s)){
   group.visible=false
   if(visible){
    items.forEach(o=>{reveal(o.el,false);reveal(o.target,false);reveal(o.line,false)})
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
    const pose=flightPose(data,a.release,useRoll(s))
    o.q=new T.Quaternion().setFromEuler(new T.Euler(pose.slope*rad,-pose.track*rad,-pose.bank*rad,'YXZ'))
    o.frames=a.relative?broadsideFrames(a,o.q):null
    // The trajectory table rounds to 0.1 m. Restore the exact attached
    // position at the joint so the painted section cannot jump on release.
    const first=replayPoint(data.rows,a.release),[ex,sz]=local(first.lat,first.lon)
    o.offset=o.origin.clone().applyQuaternion(o.q).multiplyScalar(.001)
     .add(V(ex,sceneHeight(first),sz).sub(point(a.path[0])))
    const list=a.path.map(p=>fragmentPoint(p,a,o.offset))
    o.future=thick(list.slice().reverse(),0x94fcff,1.6,.65,true)
    o.future.material.dashSize=.119;o.future.material.gapSize=.072
    o.path=thick(list,0x5ce9ff,2.7)
    o.seek=trailCursor(a.path,o.path.geometry,o.future.geometry)
    o.future.renderOrder=9;o.path.renderOrder=10
    o.error=thick([list.at(-1),o.site],0xffdd89,1.65,.95,true)
    o.error.material.dashSize=.11;o.error.material.gapSize=.085
    o.error.renderOrder=9
    o.target.innerHTML='<span>'+a.id+' · Recovered</span>'
    group.add(o.path,o.future,o.error)
   })
  }
  const released=[]
  selected=null
  items.forEach((o,i)=>{
   let a=paths[i]
   const p=positionAt(a,s.t)
   o.active=a.id===s.piece
   o.shown=s.cam==='ground'||s.page==='flight'||o.active||s.showAll||!!a.forced
   o.body.visible=!!p&&o.shown
   o.landed=s.t>=a.touch
   o.p=p?fragmentPoint(p,a,o.offset):null
   o.seek(p?p[0]:-Infinity,o.p)
   if(!p)return
   released.push(a.id)
   const dt=p[0]
   if(o.active)selected=o.p
   o.body.position.copy(o.p)
   rotateFragment(o.body,a,o.q,o.frames,o.spin,dt)
   o.body.visible=o.body.visible&&!o.landed
  })
  jet.userData.separate(released)
  return selected
 }
 function draw(flat,span,avoid,width,height,exclusions){
  if(!visible)return
  const occupied=[...avoid].filter(Boolean)
  // Reserve the selected marker before placing nearby markers.
  for(const o of items.slice().sort((a,b)=>Number(b.active)-Number(a.active))){
   const {line,el,shown,active}=o
   const wide=span>.18&&s.cam!=='ground',sim=s.page==='fragments'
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
   const pt=o.p&&shown&&wide?o.p.clone():null
   if(pt&&flat)pt.y=.00002
   const settled=o.landed&&active&&s.cam==='follow'&&!wide
   if(settled)el.classList.add('active','landed')
   const loc=place(el,settled?o.p:pt,settled||!!pt)
   if(!pt||!loc){reveal(line,false);continue}
   el.classList.toggle('active',active)
   el.classList.toggle('landed',o.landed)
   const spot=markerPosition(loc,occupied,width,height,exclusions)
   const {left:x,top:y}=spot
   if(spot!==loc){
    place(line,pt,true)
    put(line,'width',px(Math.hypot(x-loc.left,y-loc.top)))
    line.style.transform='rotate('+Math.atan2(y-loc.top,x-loc.left)+'rad)'
    put(el,'left',px(x));put(el,'top',px(y))
   }else reveal(line,false)
   occupied.push({left:x,top:y})
  }
  return occupied
 }
 return {prepare,draw,hide(){group.visible=false}}
}
