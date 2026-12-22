import * as T from 'three'
import {cutActive,displacement,surfaces} from './separation.js'
import {casesFor} from './drift.js'
import {flightPose} from './performance.js'
import {broadsideFrames,spinAxis,rotateFragment} from './partPose.js'
import {rad} from './data.js'

const V=(...args)=>new T.Vector3(...args)
export function cutScene(jet,air){
 const tints=new Map()
 function accented(original){
  if(!tints.has(original)){
   const material=original.clone()
   material.color.lerp(new T.Color(0xe3750c),.88)
   material.emissive?.set(0x4f2100)
   material.side=T.DoubleSide
   tints.set(original,material)
  }
  return tints.get(original)
 }
 // A solved point path has no collisions. Show any hidden edges of the
 // selected patch through the skin without moving it to clear the aircraft.
 const behind=new T.LineBasicMaterial({color:0xffbb58,transparent:true,
  opacity:.66,depthWrite:false,depthFunc:T.GreaterDepth})
 const group=new T.Group()
 air.add(group)
 group.visible=false
 // These clones share the installed components' geometry, normals and UVs.
 const patches=surfaces.map(id=>{
  const body=jet.userData.fragment(id)
  const finishes=body.children.map(o=>o.material)
  const origin=jet.userData.origin(id)
  for(const part of body.children){
   const outline=new T.LineSegments(new T.EdgesGeometry(part.geometry,46),behind)
   outline.renderOrder=5
   part.add(outline)
  }
  group.add(body)
  return {id,origin,finishes,body,spin:spinAxis(id)}
 })
 const spoke=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),
  new T.LineDashedMaterial({color:0x8beafb,dashSize:.07,gapSize:.035,depthWrite:false,transparent:true}))
 group.add(spoke)
 spoke.frustumCulled=false
 let key='',pose,inverse
 function prepare(s,d){
  if(!cutActive(s)){
   if(group.visible){group.visible=false;jet.userData.separate([])}
   return null
  }
  group.visible=true
  const cases=casesFor(s,d),selected=cases[s.cut-1]
  const signature=[s.cut,s.run,s.fragmentRoll].join('/')
  if(key!==signature){
   key=signature
   const f=flightPose(d,selected.release,s.fragmentRoll)
   pose=new T.Quaternion().setFromEuler(new T.Euler(f.slope*rad,-f.track*rad,-f.bank*rad,'YXZ'))
   inverse=pose.clone().invert()
   for(const o of patches){
    const p=cases[o.id-1]
    o.frames=p.relative?broadsideFrames(p,pose):null
   }
  }
  // Replace all components released at this instant, even while they
  // remain seated before time zero. Earlier removals stay absent.
  jet.userData.separate(cases.filter(v=>v.release<=selected.release).map(v=>v.id))
  let target,length
  for(const o of patches){
   const {body,origin,id,spin,frames,finishes}=o
   const p=cases[id-1]
   body.visible=p.release===selected.release
   if(!body.visible)continue
   const [east,north,up]=displacement(d,s.run,id,s.cutMs)
   const delta=V(east,up,-north).applyQuaternion(inverse)
   body.position.copy(origin).add(delta)
   rotateFragment(body,p,pose,frames,spin,Math.max(0,s.cutMs)/1000)
   body.quaternion.premultiply(inverse)
   const active=s.cutHighlight&&s.cut===id
   body.children.forEach((part,i)=>{
    part.material=active?accented(finishes[i]):finishes[i]
    part.children[0].visible=active
   })
   if(id!==s.cut)continue
   length=delta.length()
   target=origin.clone().addScaledVector(delta,.5)
   spoke.visible=s.cutHighlight&&length>.1
   const g=spoke.geometry,xyz=g.getAttribute('position')
   xyz.setXYZ(0,origin.x,origin.y,origin.z)
   xyz.setXYZ(1,body.position.x,body.position.y,body.position.z)
   xyz.needsUpdate=true
   const distances=g.getAttribute('lineDistance')
   if(distances){distances.setX(1,length);distances.needsUpdate=true}
   else spoke.computeLineDistances()
   spoke.material.scale=1/Math.max(.6,length*.3)
  }
  return {target,length}
 }
 return {prepare,group}
}
