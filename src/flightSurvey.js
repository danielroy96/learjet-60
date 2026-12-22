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
export function surveyEnabled(s,span){
 return span<routeTiles[0].span&&['flight','weather','fragments'].includes(s.page)&&
  (s.cam==='cockpit'||(s.cam==='top'||s.cam==='orbit')&&s.range===3)
}
