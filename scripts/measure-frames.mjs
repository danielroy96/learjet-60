// Run against five local PNG captures of the WPEC player in the stated
// order. No images are fetched, enhanced, or distributed with the site.
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
const {PNG}=createRequire(import.meta.url)('playwright-core/lib/utilsBundle')

const offsets=[.005,.038,.072,.105,.138]
const cuts=[130,145,160,175]
const crop=[240,174,354,326]
const files=process.argv.slice(2)
if(files.length!==offsets.length)throw Error('Supply five 363 × 645 player captures. See docs/visual-evidence.md.')
function luma({width,data},x,y){
 const i=(y*width+x)*4
 return .2126*data[i]+.7152*data[i+1]+.0722*data[i+2]
}
function measure(frame,region,threshold){
 const {width,height}=frame
 if(width!==363||height!==645)throw Error('Use the original displayed size of 363 × 645.')
 const [left,top,right,bottom]=region
 let n=0,sumX=0,sumY=0,minX=width,minY=height,maxX=0,maxY=0
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  if(luma(frame,x,y)>=threshold)continue
  n++;sumX+=x;sumY+=y
  minX=Math.min(x,minX);minY=Math.min(y,minY)
  maxX=Math.max(x,maxX);maxY=Math.max(y,maxY)
 }
 if(!n)throw Error('Empty mask')
 if(minX===left||minY===top||maxX===right-1||maxY===bottom-1)throw Error('Clipped mask')
 return {x:+(sumX/n).toFixed(2),y:+(sumY/n).toFixed(2),pixels:n,box:[minX,minY,maxX,maxY]}
}
const frames=files.map(file=>PNG.sync.read(readFileSync(file)))
const samples=frames.map((frame,i)=>{
 const masks=Object.fromEntries(cuts.map(cut=>[cut,measure(frame,crop,cut)]))
 return {offset:offsets[i],masks}
})
// Compare two endpoint images. Moving vehicles, video compression, parallax
// and the text overlay preclude a single registration of the whole frame.
const search=[6,20]
function match(name,region){
 const [a,d]=[frames[0],frames.at(-1)]
 const [left,top,right,bottom]=region
 let best={rms:Infinity}
 for(let dx=-search[0];dx<=search[0];dx++)for(let dy=-search[1];dy<=search[1];dy++){
  let sum=0
  for(let x=left;x<right;x++)for(let y=top;y<bottom;y++){
   sum+=(luma(a,x,y)-luma(d,x+dx,y+dy))**2
  }
  const rms=Math.sqrt(sum/((right-left)*(bottom-top)))
  if(rms<best.rms)best={dx,dy,rms}
 }
 if(Math.abs(best.dx)===search[0]||Math.abs(best.dy)===search[1])throw Error('Match on search boundary')
 return {name,region,...best,rms:+best.rms.toFixed(2)}
}
const patches=[
 match('Left pole',[20,395,34,438]),
 match('Inner right',[291,488,305,531]),
 match('Outer right',[327,473,347,541])
]
console.log(JSON.stringify({
 source:'https://www.youtube.com/watch?v=4rOrvv-g5vg',credit:'WPEC / PalmBeachGremlins',
 units:'Player offsets in seconds. Pixels counted from the upper left, x right and y down. Box endpoints inclusive. Region excludes the right and bottom bounds.',
 bounds:[363,645],crop,cuts,samples,
 background:{from:offsets[0],to:offsets.at(-1),search,patches}
},null,2))
