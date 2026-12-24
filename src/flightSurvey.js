import {Vector3} from 'three'
import frames from './surveyFrames.json' with {type:'json'}

// The frames are east / north in metres. The map and the mesh work in
// kilometres east / south of the NTSB reference coordinate.
export const routeTiles=frames.map(([name,east,north,side])=>{
 const r=side/2,key='flight-'+name
 return {
  key,url:'./terrain/'+key+'.jpg',count:257,order:-14.6,flight:true,span:3.8,
  box:[east-r,-north-r,east+r,-north+r].map(m=>m/1000)
 }
})

// Where photographs overlap, maximise the distance from the nearest edge.
// Only one detailed frame is needed even on a boundary.
export function flightTileAt(x,z){
 let best,margin=0
 for(const tile of routeTiles){
  const [w,n,e,s]=tile.box
  const gap=Math.min(x-w,e-x,z-n,s-z)
  if(gap>margin){best=tile;margin=gap}
 }
 return best
}
// Where a grid of sightlines meets the reference plane, up to `far` km away.
// Beyond that a one-metre photograph is finer than the screen can show.
export function groundInView(camera,far=5,n=9){
 const points=[],ray=new Vector3(),{x,y,z}=camera.position
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  ray.set((2*i+1)/n-1,(2*j+1)/n-1,.5).unproject(camera).sub(camera.position).normalize()
  const t=-y/ray.y
  if(t>0&&t<far)points.push([x+t*ray.x,z+t*ray.z])
 }
 return points
}
// A camera at the aircraft sees past the edge of any one frame. Choose the
// frame under most of the view and the one that best continues it, and stay
// with the frames in `held` unless another is clearly better.
export function tilesInView(points,held=[]){
 const chosen=[],least=Math.max(1,points.length*.03)
 let open=points
 while(chosen.length<2){
  let best,most=least,rest
  for(const tile of routeTiles){
   if(chosen.includes(tile))continue
   const [w,n,e,s]=tile.box,left=open.filter(([x,z])=>x<w||x>e||z<n||z>s)
   const count=(open.length-left.length)*(held.includes(tile.key)?1.4:1)
   if(count>most){best=tile;most=count;rest=left}
  }
  if(!best)break
  chosen.push(best)
  open=rest
 }
 return chosen
}
const aboard=s=>s.cam==='cockpit'||s.cam==='follow'
// From the aircraft the span is twice its height, so these views use the
// photographs from the height where the ground comes within `groundInView`.
export function surveyEnabled(s,span){
 return ['flight','weather','fragments'].includes(s.page)&&
  (aboard(s)?span<10:(s.cam==='top'||s.cam==='orbit')&&s.range===3&&span<routeTiles[0].span)
}
