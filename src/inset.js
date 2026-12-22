import {Vector3} from 'three'

// Each batch in the finished jet is in the same metre-based coordinate
// system. Keep the original extents even when part of the tail is hidden.
export function modelExtents(model){
 const corners=[]
 for(const mesh of model.children){
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
  const box=mesh.geometry.boundingBox
  for(let i=0;i<8;i++)corners.push(new Vector3(
   (i&1?box.min:box.max).x,
   (i&2?box.min:box.max).y,
   (i&4?box.min:box.max).z
  ))
 }
 return corners
}

// Match the actual image-plane axes, including near-vertical views. A new
// lookAt along the ray alone would change roll as the plane crosses the map.
export function alignInset(camera,jet,viewpoint,corners,aspect){
 const centre=jet.position.clone().applyMatrix4(camera.matrixWorldInverse)
 const depth=-centre.z*1000
 const tx=centre.x/-centre.z,ty=centre.y/-centre.z
 const rotate=camera.quaternion.clone().invert().multiply(jet.quaternion)
 const p=new Vector3()
 let half=5
 for(const corner of corners){
  p.copy(corner).applyQuaternion(rotate)
  const scale=1/(1-p.z/depth)
  half=Math.max(half,Math.abs(p.x+tx*p.z)*scale/aspect,Math.abs(p.y+ty*p.z)*scale)
 }
 // For local offsets u,v,w along camera axes, subtracting the projected
 // centre gives (u + tx*w, v + ty*w) / (1 - w/depth), up to a common scale.
 // Centre the local camera on the same ray at 40 m. This keeps even a
 // continent-wide view free from large translations in the GPU matrices.
 const dist=40,sy=.91/half,sx=sy/aspect
 viewpoint.position.set(-dist*tx,-dist*ty,dist).applyQuaternion(camera.quaternion)
 viewpoint.quaternion.copy(camera.quaternion)
 viewpoint.aspect=aspect
 viewpoint.projectionMatrix.set(
  sx,0,sx*tx,0,
  0,sy,sy*ty,0,
  0,0,-1/20,-dist/20,
  0,0,-1/depth,1-dist/depth
 )
 viewpoint.projectionMatrixInverse.copy(viewpoint.projectionMatrix).invert()
 viewpoint.updateMatrixWorld()
}
