import * as T from 'three'

// Daylight enters the flight deck only through its windows. Render the
// assembled deck from a set of sky directions, then add up which of them reach
// each cell of a coarse grid. The result holds the mean arriving light and its
// direction, so recesses, footwells and the hood darken by their own geometry.
export const lightBounds={min:[-1.04,-.78,-6.98],max:[1.04,.98,-4.42]}
const cells=[42,36,52],size=256,reach=1.72
export function skyDirections(count=60){
 // A spherical Fibonacci set. The ground also reflects light into the cabin.
 return Array.from({length:count},(_,i)=>{
  const y=1-(2*i+1)/count,a=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-y*y)
  return {x:r*Math.cos(a),y,z:r*Math.sin(a),weight:y>0?.72+.5*y:.34*(1+.6*y)}
 }).filter(d=>d.y>-.8)
}

export function createWindowLight(){
 const volume=new T.WebGL3DRenderTarget(...cells,{type:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false})
 const map=volume.texture
 map.minFilter=map.magFilter=T.LinearFilter
 map.wrapS=map.wrapT=map.wrapR=T.ClampToEdgeWrapping
 const uniforms={
  windowLight:{value:map},lightMin:{value:new T.Vector3(...lightBounds.min)},lightMax:{value:new T.Vector3(...lightBounds.max)},
  daylight:{value:new T.Color(1,1,1)},floorLight:{value:new T.Color(.085,.085,.09)}
 }
 // The bake takes several turns. Advance it with next() until it is done.
 function* bake(renderer,scene,hidden){
  const middle=new T.Vector3(...lightBounds.min).add(new T.Vector3(...lightBounds.max)).multiplyScalar(.5)
  const depth=new T.WebGLRenderTarget(size,size,{depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType),minFilter:T.NearestFilter,magFilter:T.NearestFilter})
  const lamp=new T.OrthographicCamera(-reach,reach,reach,-reach,0,2*reach)
  const probe=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const total=skyDirections().reduce((a,d)=>a+d.weight,0)
  const gather=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
   blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
   uniforms:{depthMap:{value:depth.depthTexture},toLamp:{value:new T.Matrix4()},direction:{value:new T.Vector3()},weight:{value:1},
    slice:{value:0},lightMin:uniforms.lightMin,lightMax:uniforms.lightMax},
   vertexShader:'varying vec2 cell;void main(){cell=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
    uniform sampler2D depthMap;uniform mat4 toLamp;uniform vec3 direction,lightMin,lightMax;uniform float weight,slice;varying vec2 cell;
    void main(){
     vec3 p=mix(lightMin,lightMax,vec3(cell,slice));
     vec3 q=(toLamp*vec4(p,1.)).xyz*.5+.5;
     float seen=0.;
     for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)seen+=step(q.z-.004,texture2D(depthMap,q.xy+vec2(i,j)*${(1.6/size).toFixed(6)}).r);
     gl_FragColor=vec4(1.,direction)*weight*seen/9.;
    }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),gather),pass=new T.Scene(),flat=new T.Camera()
  quad.frustumCulled=false
  pass.add(quad)
  // Hand over these shaders first, for the caller to compile.
  const shape=new T.PlaneGeometry(1e-3,1e-3),trial=new T.Group()
  trial.add(new T.Mesh(shape,probe),new T.InstancedMesh(shape,probe,1))
  yield [[trial,scene,depth],[pass,pass,volume]]
  shape.dispose()
  function within(draw){
  const {autoClear}=renderer,target=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled
  const color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
  const shown=hidden.map(o=>o.visible),override=scene.overrideMaterial
  try{
   renderer.shadowMap.enabled=false
   renderer.setClearColor(0,0)
   hidden.forEach(o=>o.visible=false)
   draw()
  }finally{
   scene.overrideMaterial=override
   hidden.forEach((o,i)=>o.visible=shown[i])
   renderer.setRenderTarget(target)
   renderer.setClearColor(color,alpha)
   renderer.autoClear=autoClear
   renderer.shadowMap.enabled=shadows
  }
  }
  const cast=d=>{
    const {direction,toLamp}=gather.uniforms
    direction.value.set(d.x,d.y,d.z)
    lamp.up.set(...(Math.abs(d.y)>.9?[0,0,1]:[0,1,0]))
    lamp.position.copy(middle).addScaledVector(direction.value,reach)
    lamp.lookAt(middle)
    lamp.updateMatrixWorld()
    toLamp.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse)
    scene.overrideMaterial=probe
    renderer.autoClear=true
    renderer.setRenderTarget(depth)
    renderer.render(scene,lamp)
    renderer.autoClear=false
    gather.uniforms.weight.value=d.weight/total
    for(let i=0;i<cells[2];i++){
     gather.uniforms.slice.value=(i+.5)/cells[2]
     renderer.setRenderTarget(volume,i)
     renderer.render(pass,flat)
    }
  }
  const directions=skyDirections()
  within(()=>{for(let i=0;i<cells[2];i++){renderer.setRenderTarget(volume,i);renderer.clear()}})
  for(let n=0;n<directions.length;n+=8){
   within(()=>directions.slice(n,n+8).forEach(cast))
   yield
  }
  depth.depthTexture.dispose();depth.dispose();gather.dispose();probe.dispose();quad.geometry.dispose()
 }
 return {uniforms,bake}
}
