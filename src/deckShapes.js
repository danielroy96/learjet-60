import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {V} from './jetMesh.js'

// Everything of one material becomes one mesh, in aircraft metres.
export function shapes(root){
 const batches=new Map()
 function add(geometry,material){
  if(!batches.has(material))batches.set(material,[])
  batches.get(material).push(geometry)
 }
 function batch(){
  const made=new Map()
  for(const [material,list] of batches){
   const flat=list.map(g=>g.index?g.toNonIndexed():g)
   const mesh=new T.Mesh(flat.length===1?flat[0]:mergeGeometries(flat),material)
   mesh.castShadow=mesh.receiveShadow=true
   root.add(mesh)
   made.set(material,mesh)
   if(flat.length>1)flat.forEach(g=>g.dispose())
  }
  batches.clear()
  return made
 }
 function box(x,y,z,w,h,d,m,r=0,tilt=0,heading=0,roll=0){
  const g=r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d)
  add(g.rotateZ(roll).rotateX(tilt).rotateY(heading).translate(x,y,z),m)
 }
 // A cylinder or cone between two points. Radii apply to each end.
 function rod(a,b,r,m,r2=r,count=16,open=false){
  const p=V(...a),q=V(...b),along=q.clone().sub(p),length=along.length()
  const g=new T.CylinderGeometry(r2,r,length,count,1,open)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),along.normalize()))
  add(g.translate((p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2),m)
 }
 function ball(x,y,z,r,m,sx=1,sy=1,sz=1,count=16){
  add(new T.SphereGeometry(r,count,Math.ceil(count*.7)).scale(sx,sy,sz).translate(x,y,z),m)
 }
 function pipe(list,r,m,n=8,step=4){
  const curve=new T.CatmullRomCurve3(list.map(p=>V(...p)))
  const segments=Math.max(6,list.length*step)
  const g=new T.TubeGeometry(curve,segments,typeof r==='number'?r:1,n,false)
  if(typeof r!=='number'){
   // Tapered sections, such as the grips, scale each ring about its centre.
   const p=g.getAttribute('position'),q=V()
   for(let i=0;i<=segments;i++){
    const centre=curve.getPointAt(i/segments),radius=r(i/segments)
    for(let j=0;j<=n;j++){
     const k=i*(n+1)+j
     q.fromBufferAttribute(p,k).sub(centre).multiplyScalar(radius).add(centre)
     p.setXYZ(k,q.x,q.y,q.z)
    }
   }
   g.computeVertexNormals()
  }
  add(g,m)
 }
 function sheet(countU,countV,sample,m){
  const mesh=new T.PlaneGeometry(1,1,countU,countV)
  const p=mesh.getAttribute('position')
  for(let i=0;i<p.count;i++){
   const u=(i%(countU+1))/countU,v=Math.floor(i/(countU+1))/countV
   p.setXYZ(i,...sample(u,v))
  }
  mesh.computeVertexNormals()
  add(mesh,m)
 }
 // A soft upholstered pad with a slightly uneven pile.
 function pad(x,y,z,w,h,d,r,m,{tilt=0,rough=.0024,detail=30}={}){
  const g=new T.BoxGeometry(w,h,d,Math.ceil(detail*Math.max(.25,w/.45)),Math.ceil(detail*Math.max(.25,h/.45)),Math.ceil(detail*Math.max(.25,d/.45)))
  const p=g.getAttribute('position'),n=V(),q=V()
  const core=V(w/2-r,h/2-r,d/2-r)
  for(let i=0;i<p.count;i++){
   q.fromBufferAttribute(p,i)
   const inner=q.clone().clamp(core.clone().negate(),core)
   n.copy(q).sub(inner).normalize()
   const wave=Math.sin(q.x*91+q.z*37)*Math.sin(q.z*83-q.y*47)+.6*Math.sin(q.x*203-q.y*151)*Math.sin(q.z*187+q.y*129)
   q.copy(inner).addScaledVector(n,r+rough*wave)
   p.setXYZ(i,q.x,q.y,q.z)
  }
  // Join the six faces before taking normals, so no seam shows at the edges.
  const merged=smooth(g)
  add(merged.rotateX(tilt).translate(x,y,z),m)
 }
 return {add,box,rod,ball,pipe,sheet,pad,batch}
}
function smooth(g){
 g.computeVertexNormals()
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),sums=new Map(),keys=[]
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*2e4)).join()
  keys.push(key)
  const s=sums.get(key)??sums.set(key,V()).get(key)
  s.add(V(n.getX(i),n.getY(i),n.getZ(i)))
 }
 for(const s of sums.values())s.normalize()
 keys.forEach((key,i)=>n.setXYZ(i,...sums.get(key).toArray()))
 return g
}

// A flat panel laid out in the units of its reference drawing, y downwards.
// Raised parts take their faces from the panel artwork at the same position.
export function board(shape,{scale,anchor,origin,right=[1,0,0],up=[0,1,0],art,material}){
 const x=V(...right).normalize(),y=V(...up).normalize(),z=x.clone().cross(y)
 const base=new T.Matrix4().makeBasis(x,y,z).setPosition(...origin)
 const [ax,ay]=anchor,[left,top,width,height]=art
 const local=(px,py,d=0)=>[(px-ax)*scale,(ay-py)*scale,d]
 const at=(px,py,d=0)=>V(...local(px,py,d)).applyMatrix4(base).toArray()
 const uv=(px,py)=>[(px-left)/width,1-(py-top)/height]
 const place=(g,m)=>shape.add(g.applyMatrix4(base),m)
 function polygon(rings,m){
  // rings: lists of [px,py,depth], joined in order, then capped by the last.
  const pos=[],tex=[]
  const push=p=>{pos.push(...local(...p));tex.push(...uv(p[0],p[1]))}
  for(let k=1;k<rings.length;k++){
   const a=rings[k-1],b=rings[k]
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length
    for(const p of [a[i],b[i],b[j],a[i],b[j],a[j]])push(p)
   }
  }
  const cap=rings.at(-1)
  const faces=T.ShapeUtils.triangulateShape(cap.map(([px,py])=>new T.Vector2(px,-py)),[])
  for(const f of faces)for(const i of f)push(cap[i])
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.computeVertexNormals()
  place(g,m??material)
 }
 // Counter-clockwise when seen from the front.
 const corners=(px,py,w,h,d,r=0,n=3)=>{
  if(!r)return [[px-w/2,py+h/2,d],[px+w/2,py+h/2,d],[px+w/2,py-h/2,d],[px-w/2,py-h/2,d]]
  const out=[]
  for(const [sx,sy,from] of [[1,1,90],[1,-1,0],[-1,-1,-90],[-1,1,-180]]){
   for(let i=0;i<=n;i++){
    const a=(from-90*i/n)*Math.PI/180
    out.push([px+sx*(w/2-r)+r*Math.cos(a),py+sy*(h/2-r)+r*Math.sin(a),d])
   }
  }
  return out
 }
 function plate(outline,d=0,m,depth=0){
  const ring=e=>outline.map(([a,b])=>[a,b,e])
  polygon(depth?[ring(d-depth),ring(d)]:[ring(d)],m)
 }
 function block(px,py,w,h,d,{r=0,bevel=Math.min(w,h)*.09,from=0,m}={}){
  const inner=r?Math.max(.01,r-bevel):0
  polygon([corners(px,py,w,h,from,r),corners(px,py,w,h,Math.max(from,d-bevel*scale),r),corners(px,py,w-2*bevel,h-2*bevel,d,inner)],m)
 }
 // A raised frame with an open middle.
 function frame(px,py,w,h,iw,ih,d,{r=0,ir=0,bevel=1.2,from=0,sink=0,m}={}){
  const n=5
  const rings=[corners(px,py,w,h,from,Math.max(r,.01),n),corners(px,py,w,h,d-bevel*scale,Math.max(r,.01),n),
   corners(px,py,w-2*bevel,h-2*bevel,d,Math.max(.01,r-bevel),n),corners(px,py,iw+2*bevel,ih+2*bevel,d,ir+bevel,n),
   corners(px,py,iw,ih,d-bevel*scale,Math.max(ir,.01),n),corners(px,py,iw,ih,sink,Math.max(ir,.01),n)]
  const pos=[],tex=[]
  const push=p=>{pos.push(...local(...p));tex.push(...uv(p[0],p[1]))}
  for(let k=1;k<rings.length;k++)for(let i=0;i<rings[k].length;i++){
   const a=rings[k-1],b=rings[k],j=(i+1)%a.length
   for(const p of [a[i],b[i],b[j],a[i],b[j],a[j]])push(p)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.computeVertexNormals()
  place(g,m??material)
 }
 // A turned part from [radius in drawing units, height in metres] pairs.
 function turned(px,py,profile,m,count=20){
  const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(Math.max(0,r*scale),h)),count)
  place(g.rotateX(Math.PI/2).translate(...local(px,py)),m)
 }
 // `cell` is a part of the material's texture: left, bottom, right and top.
 function face(px,py,w,h,d,m,cell){
  const g=new T.PlaneGeometry(w*scale,h*scale)
  if(cell)g.setAttribute('uv',new T.Float32BufferAttribute([cell[0],cell[3],cell[2],cell[3],cell[0],cell[1],cell[2],cell[1]],2))
  place(g.translate(...local(px,py,d)),m)
 }
 function rod(a,b,r,m,r2=r,count=12){
  shape.rod(at(...a),at(...b),r*scale,m,r2*scale,count)
 }
 return {at,base,local,place,plate,block,frame,turned,face,rod,polygon,corners,scale,z}
}
