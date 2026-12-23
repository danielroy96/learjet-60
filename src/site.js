import * as T from 'three'
import {field} from './data.js'
import {crater as footprint} from './craterProfile.js'

// The outline is an approximate tracing of the NTSB inset. Subdivision puts
// it on the local measured ground without changing the recovery coordinates.
export function siteModel(){
 const root=new T.Group()
 // The actual buildings and vegetation are shared with the aircraft views
 // through createTerrain(). Keep this handle for the map layer controls.
 root.userData.buildings=new T.Group()
 const strokeMaterial=new T.LineBasicMaterial({color:0xffb44c,transparent:true,depthWrite:false})
 const fieldMaterial=new T.MeshBasicMaterial({color:0xffb33f,transparent:true,opacity:.24,side:T.DoubleSide,depthWrite:false})
 const crater=new T.Mesh(new T.CircleGeometry(.001,48),new T.MeshBasicMaterial({
   color:0xff654d,side:T.DoubleSide,transparent:true,depthWrite:false
 }))
 crater.rotation.x=-Math.PI/2
 // Keep the nominal footprint consistent with the inspection view.
 // The location pin remains at the published reference coordinate.
 crater.scale.set(footprint.major/2,footprint.minor/2,1)
 crater.position.set(footprint.east/1000,0,footprint.south/1000)
 crater.renderOrder=4
 const fill=new T.Mesh(new T.BufferGeometry(),fieldMaterial)
 const border=new T.LineLoop(new T.BufferGeometry(),strokeMaterial)
 fill.renderOrder=2
 border.renderOrder=3
 root.add(fill,border,crater)
 const ring=field.map(([x,z])=>new T.Vector2(x,z))
 const faces=T.ShapeUtils.triangulateShape(ring,[])
 const outline=[]
 for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length]
   const steps=Math.ceil(a.distanceTo(b)/.004)
   for(let k=0;k<steps;k++)outline.push(a.clone().lerp(b,k/steps))
 }
 const triangles=[]
 function split(a,b,c) {
   if(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))<.018) {
     triangles.push(a,b,c)
     return
   }
   const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ac=a.clone().lerp(c,.5)
   split(a,ab,ac);split(ab,b,bc);split(ac,bc,c);split(ab,bc,ac)
 }
 for(const [i,j,k] of faces)split(ring[i],ring[j],ring[k])
 function drape(sample) {
   for(const [o,points,rise] of [[fill,triangles,.00008],[border,outline,.00013]]) {
     const g=o.geometry
     const positions=new Float32Array(points.length*3)
     points.forEach(({x,y},i)=>positions.set([x,sample(x,y)+rise,y],i*3))
     g.setAttribute('position',new T.BufferAttribute(positions,3))
     g.computeBoundingSphere()
   }
   crater.position.y=sample(crater.position.x,crater.position.z)+.00016
 }
 root.userData.drape=drape
 root.userData.setStreet=enabled=>{fieldMaterial.opacity=enabled?.095:.24}
 drape(()=>0)
 return root
}
