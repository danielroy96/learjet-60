// The ground is a stack of photographs, each finer and smaller than the one
// below it. Leave out the squares of a layer that finer layers hide, so that
// the graphics processor does not shade the same ground several times.

// Index entries for a grid of `columns` by `rows` squares, without those in
// `holes` ([left, top, right, bottom] in squares). Returns the count.
export function packIndex(whole,out,columns,rows,holes){
 let n=0
 for(let j=0;j<rows;j++){
  const row=holes.filter(h=>j>=h[1]&&j<h[3]&&h[2]>h[0]).sort((a,b)=>a[0]-b[0])
  let from=0
  const keep=to=>{if(to>from){const part=whole.subarray(6*(j*columns+from),6*(j*columns+to));out.set(part,n);n+=part.length}}
  for(const [left,,right] of row){keep(left);from=Math.max(from,right)}
  keep(columns)
 }
 return n
}
// The squares that lie completely inside each cover [west, north, east, south].
export function holesIn([w,n,e,s],columns,rows,covers){
 const dx=(e-w)/columns,dz=(s-n)/rows,cell=(v,most)=>Math.max(0,Math.min(most,v))
 return covers.map(([a,b,c,d])=>[cell(Math.ceil((a-w)/dx),columns),cell(Math.ceil((b-n)/dz),rows),cell(Math.floor((c-w)/dx),columns),cell(Math.floor((d-n)/dz),rows)])
  .filter(([a,b,c,d])=>c>a&&d>b)
}
export function boxOf(mesh){
 const {width,height}=mesh.geometry.parameters,{x,z}=mesh.position
 return [x-width/2,z-height/2,x+width/2,z+height/2]
}
export const inset=([w,n,e,s],share)=>[w+(e-w)*share,n+(s-n)*share,e-(e-w)*share,s-(s-n)*share]

function trim(mesh,covers){
 const g=mesh.geometry,{widthSegments:columns,heightSegments:rows}=g.parameters
 const holes=holesIn(boxOf(mesh),columns,rows,covers),key=holes.join('/')
 if(key===(g.userData.holes??''))return
 g.userData.holes=key
 const whole=g.userData.whole??=g.index.array.slice(),n=packIndex(whole,g.index.array,columns,rows,holes)
 g.index.clearUpdateRanges();g.index.addUpdateRange(0,n);g.index.needsUpdate=true
 g.setDrawRange(0,n)
}
// `layers` holds the visible {mesh, edge} from the coarsest to the finest.
// `edge` is the share of the width that fades out at each side. A layer that is
// still fading in has none and covers nothing.
export function trimHidden(layers){
 const covers=[]
 for(const {mesh,edge} of [...layers].reverse()){
  trim(mesh,covers)
  if(edge!==undefined)covers.push(inset(boxOf(mesh),edge+.015))
 }
}
