import * as T from 'three'
import {gloomAt} from './sceneLight.js'
import {linkShaders,rest} from './readyShaders.js'

// Illustrative Follow view. The only source of airborne material is the HRRR
// grid. Shape, lighting and opacity are display choices, never flight inputs.
const siteMSL = 17 * .0003048 // scene Y=0, in km
const vector = a => new T.Vector3().fromArray(a)

function volume(array, shape, format, type, repeat = false) {
 const texture = new T.Data3DTexture(array, ...shape)
 texture.format = format
 texture.type = type
 texture.minFilter = texture.magFilter = T.LinearFilter
 if (repeat) texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping
 texture.needsUpdate = true
 return texture
}

// Darkness under the cloud at every second kilometre, for the shader.
const levels = Array.from({length:9}, (_,i) => gloomAt(2*i))

// Collapse the two hours into one filtered 3D lookup. The weights below are
// appearance parameters. A given mass of small droplets can obscure much
// more than the same mass of large precipitation particles. Keep rain as a
// smooth veil so a near-surface shaft of rain cannot become a cloud deck.
function pack({shape, frames, encoding}, bytes) {
 const n = shape[0] * shape[1] * shape[2] * 4
 if (frames.length !== 2 || bytes.length !== 2*n || frames[0].offset !== 0 || frames[1].offset !== n)
  throw new Error('Cloud field size or frame offsets do not match')
 const values = Float32Array.from({length:256}, (_,i) => encoding.factor * (2 ** (i * encoding.power/255) - 1))
 const both = new Uint16Array(n)
 for (let frame = 0; frame < 2; frame++) {
  for (let i = 0; i < n; i += 4) {
   const j = i + frames[frame].offset
   const water = values[bytes[j]], ice = values[bytes[j+1]]
   const rain = values[bytes[j+2]], frozen = values[bytes[j+3]]
   both[i + frame*2] = T.DataUtils.toHalfFloat(115*water + 25*ice + 3.7*frozen)
   both[i + frame*2 + 1] = T.DataUtils.toHalfFloat(.85*rain)
  }
 }
 return volume(both, shape, T.RGBAFormat, T.HalfFloatType)
}

// One short column per frame for the scene light. Use only the coarse
// model so procedural detail cannot cause the aircraft to flash as it moves.
function sunlightLoss({shape:[nx,ny,nz],minKm,stepKm}, values, eye, sun, mix) {
 const decode = T.DataUtils.fromHalfFloat
 let sum = 0
 for (let s = .25; s < 28 && sum < 12; s += .5) {
  const x = (eye.x + s*sun.x - minKm[0])/stepKm[0]
  const y = (eye.y + siteMSL + s*sun.y - minKm[1])/stepKm[1]
  const z = (eye.z + s*sun.z - minKm[2])/stepKm[2]
  if (x<0 || y<0 || z<0 || x>=nx-1 || y>=ny-1 || z>=nz-1) break
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  const dx = x-i, dy = y-j, dz = z-k
  let weighted = 0
  for (let n = 0; n < 8; n++) {
   const ix = n&1, iy = (n>>1)&1, iz = n>>2
   const w = (ix?dx:1-dx)*(iy?dy:1-dy)*(iz?dz:1-dz)
   const p = 4*(i+ix+nx*(j+iy+ny*(k+iz)))
   const a = decode(values[p]) + decode(values[p+1])
   const b = decode(values[p+2]) + decode(values[p+3])
   weighted += w*(a + mix*(b-a))
  }
  sum += .5*Math.min(1.65,weighted)
 }
 return 1 - Math.exp(-.34*sum)
}

// Bake a small tile of periodic cellular noise once. The GPU samples this
// in world space at rotated, incommensurate scales. No per-frame reseeding.
function* grow() {
 const n = 64, total = n*n*n, accum = new Float32Array(total)
 let seed = 722
 const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
 for (const [cells, amplitude] of [[4,.55], [8,.30], [16,.15]]) {
  const size = n / cells
  const nearest = new Float32Array(total)
  for (let z = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
   const cx = (x + random()) * size, cy = (y + random()) * size, cz = (z + random()) * size
   yield
   for (let k = Math.ceil(cz-size); k < cz+size; k++) {
    const dz2 = (k-cz)**2
    for (let j = Math.ceil(cy-size); j < cy+size; j++) {
     const yz2 = dz2 + (j-cy)**2
     if (yz2 > size*size) continue
     const row = ((k & 63)*n + (j & 63))*n
     for (let i = Math.ceil(cx-size); i < cx+size; i++) {
      const d = 1 - Math.sqrt(yz2 + (i-cx)**2)/size
      const index = row + (i & 63)
      if (d > nearest[index]) nearest[index] = d
     }
    }
   }
  }
  for (let i = 0; i < total; i++) accum[i] += amplitude * nearest[i]
 }
 return volume(Uint8Array.from(accum, v => Math.round(255*v)), [n,n,n], T.RedFormat, T.UnsignedByteType, true)
}
// The clouds and the fire share one tile.
let tile
export function billows() {
 if (tile) return tile
 const work = grow()
 for (;;) {const {done,value} = work.next(); if (done) return tile = value}
}
// The same in short turns, so that the replay can keep drawing in between.
export async function growBillows() {
 const work = grow()
 for (let from = performance.now(); !tile;) {
  const {done,value} = work.next()
  if (done) tile ??= value
  if (performance.now()-from > 5) {await rest(4); from = performance.now()}
 }
 return tile
}

const rayVertex = `
 varying vec3 direction;
 void main(){
  vec3 ray = vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);
  direction = ray*mat3(viewMatrix);
  gl_Position = vec4(position.xy,0.,1.);
 }`

const march = `
 varying vec3 direction;
 uniform highp sampler3D field;
 uniform highp sampler3D noise3;
 uniform vec3 lower,upper,invSize,uvBase,sun;
 uniform float blend,nearPlane,samples,visibility;
 uniform float siteMSL;
 uniform float levels[9];
 // The light lost in all the cloud above a point.
 float dimAt(float km){
  float h=clamp(km*.5,0.,7.999);
  int i=int(h);
  return mix(levels[i],levels[i+1],fract(h));
 }
 vec2 mass(vec3 p){
  if (any(lessThan(p,lower)) || any(greaterThan(p,upper))) return vec2(0.);
  // Half-texel offset in uvBase places samples on HRRR grid points.
  vec4 m = textureLod(field,(p-lower)*invSize+uvBase,0.);
  return mix(m.xy,m.zw,blend);
 }
 float shape(vec3 p,float distanceKm,bool wisps){
  // Coherent sub-grid erosion only. Values never create clouds over empty cells.
  vec3 q = p*vec3(.159,.217,.159);
  float a = textureLod(noise3,q,0.).x;
  q.xz = mat2(.8,.6,-.6,.8)*q.xz;
  vec3 r = q.yzx*3.931 + vec3(.1,.4,.8);
  float b = textureLod(noise3,r,0.).x;
  r.xy = mat2(.6,.8,-.8,.6)*r.xy;
  float c = textureLod(noise3,r.zxy*4.173 + vec3(.8,.7,.3),0.).x;
  float f = .58*a + .28*b + .14*mix(c,.47,smoothstep(4.,18.,distanceKm));
  // Wisps a few metres across, only where the steps are short enough.
  float close = 1.-smoothstep(.8,5.,distanceKm);
  if (wisps && close>0.) {
   vec3 w = r.zxy*4.173 + vec3(.8,.7,.3);
   w.yz = mat2(.8,.6,-.6,.8)*w.yz;
   float d = textureLod(noise3,w.yzx*3.713 + vec3(.2,.6,.9),0.).x;
   f += close*.20*(d-.47);
  }
  return f;
 }
 float fill(float f, float q){
  return smoothstep(.472,.578,f + .090*(q/(q+.85)-.5));
 }
 vec3 illuminate(vec3 p,float t,float local,float amount,float forwardScatter){
  // Short up-sun samples capture the eroded surface. Longer samples only
  // use the weather volume to approximate broad self-shadow.
  vec3 nearSun = p + sun*.156;
  float a = mass(nearSun).x;
  float n = fill(shape(nearSun,t,false),a);
  vec3 midSun = p + sun*.626;
  float b = mass(midSun).x;
  float m = fill(shape(midSun,t,false),b);
  float depth = min(a,1.7)*n*2.2 + min(b,1.7)*m*1.12 + min(1.5,mass(p+sun*2.9).x)*.34;
  float direct = exp(-1.15*depth);
  float rim = clamp(local-n,0.,1.)*min(1.,amount*2.);
  vec3 shade = mix(vec3(.25,.305,.403),vec3(.35,.437,.54),smoothstep(2.,13.,p.y));
  // Direct sunlight reaches only the upper part of the cloud.
  float dim = dimAt(p.y), sunny = 1.-smoothstep(.05,.75,dim);
  direct *= .16+.84*sunny;
  // Deep in the cloud light arrives from every side and loses its blue.
  shade = mix(shade,vec3(dot(shade,vec3(.333)))*vec3(1.34,1.37,1.42),dim);
  vec3 lit = mix(shade,vec3(.983,.986,1.),direct);
  lit += vec3(1.,.98,.94)*sunny*(.15*rim + forwardScatter*direct);
  return mix(min(lit,vec3(1.)),mix(vec3(.73,.795,.84),vec3(.555,.575,.60),dim),1.-exp(-.034*t));
 }
 void main(){
  vec3 ray = normalize(direction);
  vec3 eye = cameraPosition + vec3(0.,siteMSL,0.);
  vec3 side = mix(lower,upper,step(vec3(0.),ray));
  vec3 exits = abs(side-eye)/max(abs(ray),vec3(.00001));
  float end = min(34., min(exits.x,min(exits.y,exits.z)));
  if (ray.y < 0.) end = min(end, -cameraPosition.y/ray.y);
  float start = nearPlane / max(.1,-(viewMatrix*vec4(ray,0.)).z);
  if (end <= start){gl_FragColor=vec4(0.);return;}
  float mu = max(0.,dot(ray,sun));
  float scatter = .08*pow(mu,3.)+.17*pow(mu,24.);
  vec2 bayer = mod(floor(gl_FragCoord.xy),2.);
  float jitter = .125+.25*(bayer.y+2.*abs(bayer.y-bayer.x));
  vec3 light = vec3(0.);
  float tr = 1., boundary = start;
  for (int i = 0; i < 96; i++) {
   if (float(i)>=samples || tr<.009 || boundary>=end) break;
   // Logarithmic spacing retains fine detail close to the camera.
   float u = (float(i)+1.)/samples;
   float next = min(end,start + .55*(exp(4.145*u)-1.));
   float ds = next-boundary;
   float t = boundary + jitter*ds;
   boundary = next;
   vec3 p = eye + t*ray;
   vec2 m = mass(p);
   if (m.x+m.y<.0002) continue;
   vec2 edge = min(p.xz-lower.xz,upper.xz-p.xz);
   float fade = smoothstep(0.,5.,min(edge.x,edge.y)) * (1.-smoothstep(24.,34.,t));
   fade *= smoothstep(0.,.40,upper.y-p.y);
   float f = m.x>.002 ? fill(shape(p,t,true),m.x) : 0.;
   float extinction = min(1.65,m.x)*(.032+8.4*f*f) + min(.55,m.y);
   float absorbed = 1.-exp(-ds*extinction*fade);
   if (absorbed<.0001) continue;
   vec3 color = illuminate(p,t,f,m.x,scatter);
   light += tr*absorbed*color;
   tr *= 1.-absorbed;
  }
  gl_FragColor = vec4(light,1.-tr)*visibility;
 }`

// A depth-tested transparent quad composites the premultiplied result behind
// the subject. Analysis tracks and labels continue to draw above this layer.
function compositor(geometry, target, nearPlane) {
 const overlay = new T.Mesh(geometry, new T.ShaderMaterial({
  uniforms:{image:{value:target.texture}, nearPlane},
  vertexShader:`
   uniform float nearPlane;
   varying vec2 coords;
   void main(){
    vec4 front = projectionMatrix*vec4(0.,0.,-nearPlane,1.);
    gl_Position = vec4(position.xy,front.z/front.w,1.);
    coords=uv;
   }`,
  fragmentShader:`
   uniform sampler2D image;
   varying vec2 coords;
   void main(){
    // Rows weighted 1, 2, 1 hold all four staggered depths equally, and hide
    // the weave left where those depths meet different wisps.
    vec2 texel = 1./vec2(textureSize(image,0));
    vec4 sum = vec4(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++)
     sum += float((2-abs(x))*(2-abs(y)))*textureLod(image,coords+vec2(x,y)*texel,0.);
    // Less than one display step of noise hides bands in smooth cloud.
    float grain = fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
    gl_FragColor = sum/16.;
    gl_FragColor.rgb += grain*gl_FragColor.a/255.;
   }`,
  transparent:true, premultipliedAlpha:true, depthTest:true, depthWrite:false
 }))
 overlay.renderOrder = -9
 overlay.frustumCulled = false
 overlay.visible = false
 return overlay
}

async function load() {
 const [metaResponse,binaryResponse] = await Promise.all([fetch('./data/cloud.json'),fetch('./data/cloud.bin')])
 if (!metaResponse.ok || !binaryResponse.ok) throw new Error('HRRR data unavailable')
 const [meta,data] = await Promise.all([metaResponse.json(),binaryResponse.arrayBuffer()])
 return [meta,new Uint8Array(data)]
}

export function createClouds({renderer,scene,request}) {
 const pass = new T.Scene()
 const target = new T.WebGLRenderTarget(1,1,{depthBuffer:false,stencilBuffer:false,type:T.HalfFloatType})
 const geometry = new T.PlaneGeometry(2,2)
 const nearPlane = {value:.12}
 const overlay = compositor(geometry,target,nearPlane)
 let meta, uniforms, cloud, disposed = false
 let key = '', timer = 0, shade = 0, status = 'idle'
 scene.add(overlay)
 async function prepare([grid,bytes]) {
  const noise = await growBillows()
  if (disposed) return
  const lower = vector(grid.minKm), step = vector(grid.stepKm), dims = vector(grid.shape)
  const upper = dims.clone().subScalar(1).multiply(step).add(lower)
  uniforms = {
   field:{value:pack(grid,bytes)}, noise3:{value:noise},
   lower:{value:lower}, upper:{value:upper}, invSize:{value:new T.Vector3(1,1,1).divide(dims).divide(step)},
   uvBase:{value:new T.Vector3(.5,.5,.5).divide(dims)}, sun:{value:new T.Vector3()},
   blend:{value:0}, samples:{value:36}, visibility:{value:1}, siteMSL:{value:siteMSL}, levels:{value:levels}, nearPlane
  }
  cloud = new T.Mesh(geometry,new T.ShaderMaterial({
   uniforms, vertexShader:rayVertex, fragmentShader:march, depthTest:false, depthWrite:false
  }))
  cloud.frustumCulled = false
  pass.add(cloud)
  await linkShaders(renderer,pass,new T.Camera(),pass,{target})
  await linkShaders(renderer,overlay,new T.Camera(),scene,{shadows:true})
  if (disposed) return
  // The first upload of the weather takes a frame of its own.
  renderer.initTexture(uniforms.noise3.value)
  await rest()
  renderer.initTexture(uniforms.field.value)
  if (disposed) return
  meta = grid
  status = 'ready'
  request()
 }
 function hide(){
  overlay.visible = false
  clearTimeout(timer)
  timer = 0
  key = ''
  shade = 0
  return false
 }
 function update({camera,sun,distance,width,height,enabled,t}) {
  if (!enabled && status === 'error') status = 'idle'
  if (!enabled || disposed || distance >= 2 || t < 61200 || t > 64800) return hide()
  if (!meta) {
   if (status === 'idle') {
    status = 'loading'
    load().then(prepare).catch(error => {
     if (disposed) return
     status = 'error'
     console.warn('HRRR cloud layer unavailable',error)
     request()
    })
   }
   return false
  }
  const [a,b] = meta.frames
  const lo = uniforms.lower.value, hi = uniforms.upper.value
  const {x,y,z} = camera.position
  const edge = Math.min(x-lo.x, hi.x-x, z-lo.z, hi.z-z)
  if (edge <= 0 || y+siteMSL <= lo.y || y+siteMSL >= hi.y || t < a.t || t > b.t) return hide()

  // While the view moves, bound shader work independently of screen size
  // and device pixel ratio. When idle, refine exactly once, then reuse it.
  const stamp = [width,height,distance,camera.fov,t,...camera.matrixWorld.elements,...sun.toArray()].join()
  const refine = key === stamp
  if (refine && (timer || overlay.userData.refined)) return true
  if (!refine) {
   clearTimeout(timer)
   timer = setTimeout(() => {timer = 0; request()},155)
   key = stamp
  }
  const compact = width < 620 || matchMedia('(pointer:coarse)').matches
  const budget = compact ? (refine ? 105000 : 34000) : (refine ? 640000 : 84000)
  const ratio = Math.min(1,Math.sqrt(budget/(width*height)))
  target.setSize(2*Math.max(1,Math.round(width*ratio*.5)),2*Math.max(1,Math.round(height*ratio*.5)))
  uniforms.sun.value.copy(sun)
  uniforms.samples.value = compact ? (refine ? 56 : 32) : (refine ? 96 : 40)
  uniforms.blend.value = (t-a.t)/(b.t-a.t)
  uniforms.visibility.value = T.MathUtils.smoothstep(edge,0,5)*(1-T.MathUtils.smoothstep(distance,.9,2))
  shade = uniforms.visibility.value * sunlightLoss(meta, uniforms.field.value.image.data, camera.position, sun, uniforms.blend.value)
  nearPlane.value = Math.max(.09,distance*1.2+.025)
  const previous = renderer.getRenderTarget()
  try {
   renderer.setRenderTarget(target)
   renderer.render(pass,camera)
  } finally {
   renderer.setRenderTarget(previous)
  }
  overlay.userData.refined = refine
  overlay.visible = true
  return true
 }
 function dispose() {
  disposed = true
  hide()
  scene.remove(overlay)
  target.dispose()
  geometry.dispose()
  overlay.material.dispose()
  cloud?.material.dispose()
  uniforms?.field.value.dispose()
  uniforms?.noise3.value.dispose()
 }
 return {update,dispose,get status(){return status},get shade(){return shade}}
}
