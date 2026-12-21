import * as T from 'three'
import {parts,field,rad} from './data.js'
// Footprints sampled from the local NAIP reference. Heights are schematic.
export function siteModel(){
 const root=new T.Group()
 let footprints=[]
 function building(x,y,w,d,h=5,rotation=-2,kind=0){
  footprints.push([x,y,w,d,h,rotation,kind])
 }
 // Pixel origin of the impact point in the inspection crop is approximately (760,400).
 for(let a of [[685,157,115,74,8],[601,182,52,15],[638,281,76,78,7],[907,412,72,17],[926,434,21,54],[871,411,106,15],[873,498,73,16],[842,550,51,18],[858,201,60,19],[838,308,28,34],[691,639,62,29],[24,563,55,74],[79,397,34,56],[143,398,32,56],[201,409,36,72],[180,455,70,35],[169,501,47,34],[145,574,85,50],[279,538,30,62],[286,644,25,90],[116,223,63,22]])building(...a)
 for(let i=0;i<11;i++){
  for(let j=0;j<4;j++){
   if(j===0&&i>9)continue
   const x=[513,553,582,620][j], y=416+i*14+(j%2)*2
   building(x-.027*(y-412),y,23,9,3.2,j===1||j===3?-26:24,1)
  }
  if(i<4)building(650-i*2,534+i*12,26,9,3.2,28,1)
  if(i<10)building(508+i*15,594+i*.5,26,10,3.2,54,1)
 }
 const box=new T.BoxGeometry(1,1,1),mesh=new T.InstancedMesh(box,new T.MeshStandardMaterial({roughness:.9}),footprints.length)
 let ob=new T.Object3D()
 footprints.forEach(([x,y,w,d,h,r,k],i)=>{
  ob.position.set((x-760)*.000747,h*.0005,(y-400)*.000747)
  ob.scale.set(w*.000747,h*.001,d*.000747);ob.rotation.y=r*rad;ob.updateMatrix()
  mesh.setMatrixAt(i,ob.matrix);mesh.setColorAt(i,new T.Color(k?0x9aabb6:0x768896))
 })
 root.add(mesh)
 const outline=field.map(([x,z])=>new T.Vector3(x,.011,z))
 const border=new T.LineLoop(new T.BufferGeometry().setFromPoints(outline),new T.LineBasicMaterial({color:0xffb44c}))
 root.add(border)
 const shape=new T.Shape(field.map(([x,z])=>new T.Vector2(x,-z)))
 const fill=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:0xffb33f,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false}))
 fill.rotation.x=-Math.PI/2;fill.position.y=.0109;root.add(fill)
 const crater=new T.Mesh(new T.CircleGeometry(.001,48),new T.MeshBasicMaterial({color:0xff654d,side:T.DoubleSide}))
 crater.rotation.x=-Math.PI/2;crater.scale.set(2.29,2.90,1);crater.position.y=.0001;root.add(crater)
 root.userData.buildings=mesh
 return root
}
