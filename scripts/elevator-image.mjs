// Compare silhouettes formed from the same airframe as the 3D viewer.
// Operates on the model alone. No recorded pixels or measured camera
// parameters are used. Run with Node from the project root.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {learjet,setFlightPose} from '../src/aircraft.js'
import {derive,local,sceneHeight,END} from '../src/data.js'
import {contactDelay,replayPoint} from '../src/impact.js'
import {flightPose} from '../src/performance.js'
import {roadFrame} from '../src/observer.js'
import {projectRoad} from '../src/videoProjection.js'

const {PNG}=createRequire(import.meta.url)('playwright-core/lib/utilsBundle')
const width=88,height=112,t0=END+contactDelay/2
const shutter=[0,500,120,60,30] // zero denotes an instantaneous sample
const parts=[1,5]
const read=f=>JSON.parse(readFileSync('public/data/'+f+'.json'))
const d={rows:derive(read('a9ab17').trace),air:read('air')}
const jet=learjet(()=>({getContext:()=>null}))
const point=t=>replayPoint(d.rows,t)
const round=x=>+x.toFixed(4)

// Fill subpixel centres inside the projected triangles. Bit 1 denotes a
// section under test and bit 2 the remainder of the opaque airframe. The
// two subpixel unions count overlap only once, including at shared edges.
function triangle(v,i,j,k,mask,pitch,bit){
 const ax=v[i],ay=v[i+1],bx=v[j],by=v[j+1],cx=v[k],cy=v[k+1]
 const x0=Math.ceil(Math.min(ax,bx,cx)),x1=Math.floor(Math.max(ax,bx,cx))
 const y0=Math.ceil(Math.min(ay,by,cy)),y1=Math.floor(Math.max(ay,by,cy))
 if(x1<x0||y1<y0)return
 const signed=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay)
 if(!signed)return
 const dir=Math.sign(signed)
 const abx=(bx-ax)*dir,aby=(by-ay)*dir
 const bcx=(cx-bx)*dir,bcy=(cy-by)*dir
 const cax=(ax-cx)*dir,cay=(ay-cy)*dir
 for(let y=y0;y<=y1;y++){
  const a=abx*(y-ay),b=bcx*(y-by),c=cax*(y-cy)
  for(let x=x0;x<=x1;x++){
   if(a>=aby*(x-ax)&&b>=bcy*(x-bx)&&c>=cay*(x-cx))mask[y*pitch+x]|=bit
  }
 }
}

function position(p){
 const [x,z]=local(p.lat,p.lon)
 return new Vector3(x,sceneHeight(p),z)
}

export function setup(south,levelRoad,roll){
 const settings={south,levelRoad}
 const mid=point(t0)
 const pose=flightPose(d,END,roll)
 setFlightPose(jet,position(mid),pose.track,pose.slope,pose.bank)
 jet.updateMatrixWorld(true)
 const {eye,az,el,fov}=roadFrame(settings,mid,1920/1080,1,0,0,1080)
 const camera=new PerspectiveCamera(fov,1920/1080,.00012,60)
 camera.position.fromArray(eye)
 camera.rotation.set(el,-az,0,'YXZ')
 camera.updateMatrixWorld()
 const focalLength=540*camera.projectionMatrix.elements[5]
 const center=projectRoad(mid,settings)
 const left=Math.round(center.x)-width/2,top=Math.round(center.y)-height/2
 // The optical axis and aircraft pose are constant for the full modeled
 // interval. Translate every vertex in 3D before perspective division.
 const view=camera.matrixWorldInverse
 const velocity=position(point(END+contactDelay)).applyMatrix4(view)
  .sub(position(point(END)).applyMatrix4(view)).divideScalar(contactDelay)
 jet.userData.separate(parts)
 const meshes=jet.children.map(mesh=>{
  const m=new Matrix4().multiplyMatrices(view,mesh.matrixWorld)
  const positions=mesh.geometry.attributes.position
  const xyz=new Float64Array(positions.count*3),v=new Vector3()
  for(let i=0;i<positions.count;i++)v.fromBufferAttribute(positions,i).applyMatrix4(m).toArray(xyz,3*i)
  return {bit:mesh.visible?2:1,indices:mesh.geometry.index.array,xyz,xy:new Float64Array(positions.count*2)}
 })
 assert.ok(meshes.some(m=>m.bit===1))
 jet.userData.separate()
 return {settings,roll,pose,left,top,focalLength,meshes,velocity}
}

export function expose(model,denominator,grid=8,instants=32){
 const {settings,left,top,focalLength,meshes,velocity}=model
 const duration=denominator?1/denominator:0
 if(!duration)instants=1
 assert.ok(duration<contactDelay)
 const pitch=width*grid,mask=new Uint8Array(pitch*height*grid)
 const full=new Float64Array(width*height),delta=full.slice()
 // Rebin the same subpixels on grids displaced by half a pixel. This
 // tests sensor alignment separately from exposure and viewing angle.
 assert.equal(grid%2,0)
 const horizontal=delta.slice(),vertical=delta.slice(),both=delta.slice()
 const weight=1/(grid*grid*instants)
 for(let j=0;j<instants;j++){
  const t=duration*((j+.5)/instants-.5)
  const dx=t*velocity.x,dy=t*velocity.y,dz=t*velocity.z
  mask.fill(0)
  for(const {xyz,xy,indices,bit} of meshes){
   for(let k=0,i=0;k<xyz.length;k+=3){
    const scale=focalLength/(-xyz[k+2]-dz)
    const u=960-left+(xyz[k]+dx)*scale,v=540-top-(xyz[k+1]+dy)*scale
    if(u<1||v<1||u>width-1||v>height-1)throw Error('Airframe crosses the crop boundary')
    xy[i++]=u*grid-.5;xy[i++]=v*grid-.5
   }
   for(let k=0;k<indices.length;k+=3)triangle(xy,2*indices[k],2*indices[k+1],2*indices[k+2],mask,pitch,bit)
  }
  for(let y=0;y<height*grid;y++){
   const origin=Math.floor(y/grid)*width
   for(let x=0;x<pitch;x++){
    const m=mask[y*pitch+x]
    if(!m)continue
    const k=origin+Math.floor(x/grid)
    full[k]+=weight
    if(m===1){
     delta[k]+=weight
     const ox=Math.floor(x/grid+.5)-Math.floor(x/grid)
     const oy=(Math.floor(y/grid+.5)-Math.floor(y/grid))*width
     horizontal[k+ox]+=weight;vertical[k+oy]+=weight;both[k+ox+oy]+=weight
    }
   }
  }
 }
 const start=projectRoad(point(t0-duration/2),settings),end=projectRoad(point(t0+duration/2),settings)
 const sum=values=>values.reduce((a,b)=>a+b,0)
 const metrics={travel:round(Math.hypot(start.x-end.x,start.y-end.y)),
  area:round(sum(full)),loss:round(sum(delta)),peak:round(Math.max(...delta)),
  shiftedPeaks:[horizontal,vertical,both].map(a=>round(Math.max(...a)))}
 return {full,delta,metrics}
}

// The first two panels use the same scale. The last magnifies the tail
// twice, centered on the mean of the changed subpixels at zero exposure.
// Amber identifies at least 1 percentage point of coverage change.
function paint(sheet,column,row,frame,focus){
 const {full,delta}=frame
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const k=y*width+x
  const u=focus[0]+Math.floor(x/2)-width/4,v=focus[1]+Math.floor(y/2)-height/4
  const key=u<0||u>=width||v<0||v>=height?-1:u+width*v
  const values=[full[k],full[k]-delta[k],key<0?0:full[key]*.65]
  values.forEach((a,i)=>{
   const offset=((row*height+y)*sheet.width+(column*3+i)*width+x)*4
   const rgb=i===2&&key>=0&&delta[key]>=.01?[255,178,62]:[226,237,246].map((light,n)=>{
    const dark=[11,23,36][n]
    return Math.round(dark+(light-dark)*a)
   })
   sheet.data.set([...rgb,255],offset)
  })
 }
}
function focusOnTail(frame){
 const {delta}=frame
 let x=0,y=0,sum=0
 for(let i=0;i<delta.length;i++){
  x+=delta[i]*(i%width+.5);y+=delta[i]*(Math.floor(i/width)+.5);sum+=delta[i]
 }
 assert.ok(sum>0)
 return [Math.round(x/sum),Math.round(y/sum)]
}

function createStudy(){
 const grid=16,stillGrid=64,samples=[1,16,64,128,256]
 const sheet=new PNG({width:8*width*3,height:shutter.length*height})
 const views=[]
 for(const south of [false,true])for(const level of [false,true])for(const roll of [false,true]){
  const model=setup(south,level,roll),frames=[]
  let focus
  for(const [row,denominator] of shutter.entries()){
   const frame=expose(model,denominator,denominator?grid:stillGrid,samples[row])
   if(!focus)focus=focusOnTail(frame)
   paint(sheet,views.length,row,frame,focus)
   frames.push(frame.metrics)
  }
  const {left,top,pose}=model
  console.log('Computed view',views.length+1,'of 8')
  views.push({south,level,roll,bank:round(pose.bank),left,top,focus,frames})
 }
 const record={model:'Independent projection of the 3D replay mesh. Synthetic image coverage only.',
  units:'Time in seconds on the archive clock. Bank in degrees. Travel in pixels. Area and loss in square pixels. Peak is the greatest coverage difference in any pixel. Shifted grids add 0.5 px horizontally, vertically and on both axes. Shutter is the reciprocal exposure in seconds. Zero denotes the limiting instantaneous case.',
  t0,parts,sensor:[1920,1080],width,height,grid,stillGrid,shutter,samples,views}
 writeFileSync('public/data/elevator-image.json',JSON.stringify(record,null,2)+'\n')
 writeFileSync('src/controls/site/elevator-image.png',PNG.sync.write(sheet))
}
// Optional numerical convergence check on the shipped values. Keep
// quadrature error separate from the much larger modelling uncertainty.
function compareResolution(){
 const data=read('elevator-image')
 const maximum={area:0,loss:0,peak:0,shift:0}
 for(const v of data.views){
  const model=setup(v.south,v.level,v.roll)
  v.frames.forEach((a,j)=>{
   const b=expose(model,data.shutter[j],j?20:80,2*data.samples[j]).metrics
   for(const k of ['area','loss','peak'])maximum[k]=Math.max(maximum[k],Math.abs(b[k]-a[k]))
   a.shiftedPeaks.forEach((n,i)=>{maximum.shift=Math.max(maximum.shift,Math.abs(n-b.shiftedPeaks[i]))})
  })
  console.log('Maximum absolute changes so far',JSON.stringify(maximum))
 }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.includes('--refine'))compareResolution()
 else createStudy()
}
