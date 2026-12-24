import * as T from 'three'

// A browser can need seconds to compile the shaders of a new scene. Drawing
// with them early stops the page for all of that time. Compile them in the
// background and wait here until they are ready.
export const rest=(ms=24)=>new Promise(done=>setTimeout(done,ms))
const away=new T.WebGLRenderTarget(1,1),blank=new T.Scene(),kept=new Set()
blank.add(new T.Mesh(new T.PlaneGeometry(1e-6,1e-6),new T.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(0.);}'})))
blank.children[0].frustumCulled=false

// The material with which the renderer draws an object into a shadow map.
const depthSide={[T.FrontSide]:T.BackSide,[T.BackSide]:T.FrontSide,[T.DoubleSide]:T.DoubleSide}
export function depthMaterial(m){
 return new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:m.shadowSide??depthSide[m.side],
  map:m.map??null,alphaMap:m.alphaMap??null,alphaTest:m.alphaToCoverage?.5:m.alphaTest})
}
function variants(object){
 const lit=new Map(),cast=new Map()
 object.traverse(o=>{
  for(const m of [o.material??[]].flat()){
   const shape=[!!o.isInstancedMesh,!!o.instanceColor].join()
   lit.set([m.uuid,shape,o.receiveShadow].join(),o)
   if(!o.castShadow)continue
   const d=depthMaterial(m),key=[shape,d.side,!!d.map,!!d.alphaMap,d.alphaTest>0].join()
   if(cast.has(key))continue
   const twin=o.isInstancedMesh?new T.InstancedMesh(o.geometry,d,1):new T.Mesh(o.geometry,d)
   if(o.instanceColor)twin.instanceColor=o.instanceColor
   cast.set(key,twin)
  }
 })
 return [[...new Set(lit.values())],[...cast.values()]]
}
// The renderer counts clipping planes while it draws. Draw a speck out of sight,
// so that the shaders compiled next are made for these planes.
export function prepareClipping(renderer,camera,planes){
 const before=renderer.getRenderTarget()
 renderer.clippingPlanes=planes
 try{renderer.setRenderTarget(away);renderer.render(blank,camera)}
 finally{renderer.clippingPlanes=[];renderer.setRenderTarget(before)}
}
export async function linkShaders(renderer,object,camera,scene=object,{shadows=false,planes,target}={}){
 let over=false
 const [lit,cast]=variants(object),work=[]
 // Each shader also takes the graphics process a moment. Leave room between
 // them for the frames of a running replay.
 const link=(o,into)=>{
  const map=renderer.shadowMap,saved=[map.enabled,map.type],before=renderer.getRenderTarget()
  try{
   map.enabled=shadows
   if(shadows)map.type=T.PCFSoftShadowMap
   if(planes)prepareClipping(renderer,camera,planes)
   renderer.setRenderTarget(into??before)
   work.push(renderer.compileAsync(o,camera,scene))
  }finally{
   renderer.setRenderTarget(before)
   ;[map.enabled,map.type]=saved
  }
 }
 const all=(async()=>{
  for(const o of lit){link(o,target);await rest(4)}
  if(shadows&&!planes)for(const o of cast){kept.add(o.material);link(o,away);await rest(4)}
  await Promise.all(work)
 })()
 // A lost graphics context never reports its shaders as ready.
 const lost=async()=>{while(!over&&!renderer.getContext().isContextLost())await rest(500)}
 await Promise.race([all,lost(),rest(30000)]).finally(()=>over=true)
}
