import * as T from 'three'

// The aircraft moves about 1.3 m while the dashcam's shutter is open, so draw it
// at several moments of one exposure and average them. The recording does not
// state its shutter speed. 1/250 s matches the depth of the blur on the wings.
export const shutter=1/250
const count=11
const full='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}'
const flat=(fragmentShader,uniforms,blend)=>new T.ShaderMaterial({vertexShader:full,fragmentShader,uniforms,
 transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:blend,blendSrcAlpha:T.OneFactor,blendDstAlpha:blend})

export function createSmear(renderer){
 let one,sum
 const add=flat(`uniform sampler2D map;varying vec2 q;void main(){gl_FragColor=texture2D(map,q)/${count}.;}`,{map:{value:null}},T.OneFactor)
 const show=flat(`uniform sampler2D map;varying vec2 q;void main(){
  vec4 c=texture2D(map,q);
  if(c.a<.002)discard;
  vec3 k=clamp(c.rgb/c.a,0.,1.);
  k=mix(k*12.92,1.055*pow(k,vec3(1./2.4))-.055,step(.0031308,k));
  gl_FragColor=vec4(k*c.a,c.a);
 }`,{map:{value:null}},T.OneMinusSrcAlphaFactor)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),add),layer=new T.Scene(),view=new T.Camera()
 quad.frustumCulled=false
 layer.add(quad)
 function prepare(){
  // The result is blurred, so a large screen does not need every pixel.
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  const {x,y}=size.multiplyScalar(Math.min(1,1600/size.x)).round()
  one??=new T.WebGLRenderTarget(x,y,{type:T.HalfFloatType})
  sum??=new T.WebGLRenderTarget(x,y,{type:T.HalfFloatType,depthBuffer:false})
  if(one.width!==x||one.height!==y){one.setSize(x,y);sum.setSize(x,y)}
 }
 // The part of the picture that the object can cover, or null if it is outside.
 // Its reference point is within 10 m of every part, here in kilometres.
 function cover(camera,object){
  const p=object.position.clone().applyMatrix4(camera.matrixWorldInverse),r=.0112
  if(-p.z<2*r)return [0,0,one.width,one.height]
  const e=camera.projectionMatrix.elements,k=1/(-p.z-r)
  const span=(v,scale,shift,size)=>{
   const mid=(v*scale)/-p.z-shift,half=r*scale*k*(1+Math.abs(v)*k)
   return [Math.max(0,Math.floor((mid-half+1)/2*size)),Math.min(size,Math.ceil((mid+half+1)/2*size))]
  }
  const [x0,x1]=span(p.x,e[0],e[8],one.width),[y0,y1]=span(p.y,e[5],e[9],one.height)
  return x1>x0&&y1>y0?[x0,y0,x1-x0,y1-y0]:null
 }
 function put(material,target){
  quad.material=material
  renderer.setRenderTarget(target)
  renderer.render(layer,view)
 }
 // `velocity` is in scene units per second. Only the object should be visible.
 function draw(scene,camera,object,velocity,whole){
  prepare()
  const box=whole?[0,0,one.width,one.height]:cover(camera,object)
  if(!box)return
  for(const o of [one,sum]){o.scissor.set(...box);o.scissorTest=true}
  const from=object.position.clone(),target=renderer.getRenderTarget(),clear=renderer.autoClear
  const tone=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  try{
   renderer.setClearColor(0,0)
   renderer.autoClear=false
   // Clear all of the sum, or the last frame would remain outside the box.
   sum.scissorTest=false;renderer.setRenderTarget(sum);renderer.clear();sum.scissorTest=true
   for(let i=0;i<count;i++){
    const t=((i+.5)/count-.5)*shutter
    object.position.set(from.x+velocity[0]*t,from.y+velocity[1]*t,from.z+velocity[2]*t)
    renderer.setRenderTarget(one);renderer.clear()
    renderer.render(scene,camera)
    add.uniforms.map.value=one.texture
    put(add,sum)
   }
   show.uniforms.map.value=sum.texture
   put(show,target)
  }finally{
   object.position.copy(from);object.updateMatrixWorld(true)
   renderer.setRenderTarget(target);renderer.setClearColor(tone,alpha);renderer.autoClear=clear
  }
 }
 // Compile the materials while the object is still out of the picture.
 function warm(scene,camera,object){
  const culled=[]
  object.traverse(o=>{if(o.frustumCulled){culled.push(o);o.frustumCulled=false}})
  try{draw(scene,camera,object,[0,0,0],true)}finally{for(const o of culled)o.frustumCulled=true}
 }
 function release(){one?.dispose();sum?.dispose();one=sum=null}
 return {draw,warm,release}
}
