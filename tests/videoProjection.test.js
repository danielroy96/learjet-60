import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PerspectiveCamera,Vector3} from 'three'
import {END,derive,local,sceneHeight} from '../src/data.js'
import {IMPACT,replayPoint} from '../src/impact.js'
import {roadFrame} from '../src/observer.js'
import {measuredMotion,observerMotion,projectRoad,relativeAngle} from '../src/videoProjection.js'
import {readView,writeView} from '../src/view.js'

const read=name=>JSON.parse(readFileSync('public/data/'+name+'.json'))
const rows=derive(read('a9ab17').trace)
const video=read('video-screen')
const near=(a,b,tolerance=1e-8)=>assert.ok(Math.abs(a-b)<tolerance,a+' vs '+b)

test('the measured masks clear the sky crop and one repeated position is counted once',()=>{
 const [left,top,right,bottom]=video.crop
 assert.deepEqual(video.bounds,[363,645])
 assert.deepEqual(video.samples.map(s=>s.offset),[.005,.038,.072,.105,.138])
 for(const cut of video.cuts){
  for(const {masks} of video.samples){
   const {pixels,x,y,box:[x0,y0,x1,y1]}=masks[cut]
   assert.ok(x0>left&&x1<right-1&&y0>top&&y1<bottom-1)
   assert.ok(x0<=x&&x<=x1&&y0<=y&&y<=y1&&pixels>0&&pixels<=(x1-x0+1)*(y1-y0+1))
  }
  assert.deepEqual(video.samples[2].masks[cut],video.samples[3].masks[cut])
  const {angle,points}=measuredMotion(video,cut)
  assert.equal(points.length,4)
  assert.ok(angle>67.27&&angle<67.46)
 }
 const {dx,dy,angle}=measuredMotion(video,160)
 near(dx,-35.74);near(dy,85.49);near(angle,67.3121,.0001)
})

test('separate stationary features cannot supply a common translation',()=>{
 const {patches,search,from,to}=video.background
 assert.equal(from,video.samples[0].offset)
 assert.equal(to,video.samples.at(-1).offset)
 const motion=measuredMotion(video,160)
 for(const {dx,dy,region:[left,top,right,bottom]} of patches){
  assert.ok(Math.abs(dx)<search[0]&&Math.abs(dy)<search[1])
  assert.ok(left>=search[0]&&top>=search[1])
  assert.ok(right+search[0]<=video.bounds[0]&&bottom+search[1]<=video.bounds[1])
 }
 assert.deepEqual(patches.map(p=>+relativeAngle(motion,p).toFixed(1)),[66.1,67.3,65.7])
 assert.equal(motion.points.length,4)
})

test('the analytical roadside projection matches the 3D renderer in both viewing directions',()=>{
 for(const south of [false,true])for(const levelRoad of [false,true]){
  const s={south,levelRoad}
  for(const [width,height] of [[1920,1080],[320,460]]){
   for(const t of [END,END+.13,END+.27,IMPACT]){
    const p=replayPoint(rows,t),[x,z]=local(p.lat,p.lon)
    const {eye,az,el,fov}=roadFrame(s,p,width/height,1,0,0,height)
    const camera=new PerspectiveCamera(fov,width/height,.00012,60)
    camera.position.fromArray(eye)
    camera.rotation.set(el,-az,0,'YXZ')
    camera.updateMatrixWorld()
    const q=new Vector3(x,sceneHeight(p),z).project(camera)
    const screen=projectRoad(p,s,width,height)
    near(screen.x,(q.x+1)*width/2)
    near(screen.y,(1-q.y)*height/2)
   }
  }
  const {dx,dy,angle}=observerMotion(rows,south,levelRoad)
  assert.ok(dy>0&&(south?dx<0:dx>0))
  near(angle,south?(levelRoad?71.936:54.389):(levelRoad?72.620:52.061),.001)
 }
})

test('camera and threshold choices are reproducible in a link and invalid selections fall back safely',()=>{
 const study=readView('#view=analysis&section=video&videoCut=130&videoLevel=1&videoView=north')
 const next=readView(writeView(study))
 assert.deepEqual([next.section,next.videoCut,next.videoView,next.videoLevel],['video',130,'north',1])
 const other=readView('#view=analysis&section=video&videoCut=90&videoLevel=2&videoView=near')
 assert.deepEqual([other.videoCut,other.videoView,other.videoLevel],[160,'clip',0])
 const road='#view=site&cam=ground&levelRoad=1&t='+END
 assert.equal(readView(writeView(readView(road))).levelRoad,true)
 assert.equal(readView(road+'&trackJet=1').levelRoad,false)
})
