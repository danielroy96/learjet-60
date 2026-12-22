import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {modelExtents,alignInset} from '../src/inset.js'
import {learjet,setFlightPose} from '../src/aircraft.js'

const jet=learjet(()=>({getContext:()=>({fillText(){}})}))
const corners=modelExtents(jet)
test('inset matches the actual off-centre image of nose, wingtips and T-tail at one common magnification',()=>{
 const eye=new PerspectiveCamera(36,1.9,.001,6000)
 const inset=new PerspectiveCamera()
 const point=new Vector3()
 for(const [az,elevation] of [[0,Math.PI/2-.0001],[-.42,.84],[1,.5],[-1.48,.25]]){
  eye.position.set(Math.sin(az)*Math.cos(elevation),Math.sin(elevation),Math.cos(az)*Math.cos(elevation))
  eye.lookAt(0,0,0)
  eye.updateMatrixWorld()
  for(const aspect of [110/(79*.82),168/(111*.82)])for(const [track,slope,bank] of [[0,0,0],[99.3,0,0],[275,-67,85],[42,-20,-15]]){
   for(const [x,y,z] of [[0,0,-1],[.35,.23,-1],[-.39,.16,-1.5],[590,-130,-2500]]){
    const origin=new Vector3(x,y,z).applyMatrix4(eye.matrixWorld)
    setFlightPose(jet,origin,track,slope,bank)
    const image=origin.clone().project(eye)
    jet.updateMatrixWorld()
    alignInset(eye,jet,inset,corners,aspect)
    assert.ok(point.set(0,0,0).project(inset).length()<1e-11)
    for(const corner of corners){
     point.copy(corner).applyQuaternion(jet.quaternion).project(inset)
     assert.ok(Math.abs(point.x)<.911&&Math.abs(point.y)<.911&&Math.abs(point.z)<1)
    }
    let ratio
    for(const p of [[0,0,-8.95],[6.67,0,3],[-6.67,0,3],[0,2.786,8.6]]){
     const normal=new Vector3(...p).applyMatrix4(jet.matrixWorld).project(eye).sub(image)
     const large=new Vector3(...p).applyQuaternion(jet.quaternion).project(inset)
     normal.x*=eye.aspect
     large.x*=aspect
     const length=Math.hypot(normal.x,normal.y)
     if(length<1e-9)continue
     ratio??=Math.hypot(large.x,large.y)/length
     assert.ok(Math.hypot(large.x-ratio*normal.x,large.y-ratio*normal.y)<1e-7)
    }
   }
  }
 }
})
