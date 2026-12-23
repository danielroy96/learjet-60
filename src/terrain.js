import {outerTiles,surroundTiles,focused} from './recoveryArea.js'
import {routeTiles,flightTileAt,surveyEnabled} from './flightSurvey.js'
import {facadePlan,facadeVertex,facadeFragment} from './terrainFacade.js'
import {contactField} from './terrainShade.js'
import {leafSpray,crownGeometry,leafMaterial} from './terrainFoliage.js'
import * as T from 'three'
import {roadProfile,roadShader,surveyCurbs,surveyShader,surveyVehicles} from './terrainRoad.js'
import {lightShader,lightUniforms} from './sceneLight.js'

// Metres converted to scene kilometres. Coordinates are west, north, east,
// south in the map's east / down-map axes. There is no vertical exaggeration.
const levels = {
  district: {box: [-18, -15, 10, 13], count: 321},
  approach: {box: [-12.5, -12, 3.5, 4], count: 193, grid: 'district', span: 31, order: -15},
  local: {box: [-1.2, -.9, .6, .9], count: 321, span: 4, order: -14},
  site: {box: [-.54, -.35, .16, .35], count: 257, span: 1.5, order: -13},
  road: {box: [-.13, -.17, .15, .19], count: 257, span: .34, order: -12},
}

for(const tile of outerTiles)levels['group-'+tile.id]=tile
for(const tile of surroundTiles)levels['context-'+tile.id]=tile
for(const tile of routeTiles)levels[tile.key]=tile
const tileKeys=['approach',...routeTiles.map(t=>t.key),'local','site','road',...outerTiles.flatMap(t=>['group-'+t.id,'context-'+t.id])]

const atlasRect=([w,n,e,s])=>({value:new T.Vector4(w,n,e-w,s-n)})
const clamp = (v,a,b) => Math.max(a,Math.min(b,v))
const blend = (a,b,t) => a + (b-a)*t

// The scene uses a perspective camera, so reciprocal fragment w is the
// view-space depth (km). Match the basemap colour at the horizon and add a
// little aerial perspective to the buildings visible against that horizon.
const atmosphere=`
  uniform float natural;
  uniform float range;
  uniform float horizon;
  ${lightShader}
  vec3 aerial(vec3 color,float detail) {
    color=underCloud(color);
    float d=1./(gl_FragCoord.w*range);
    float haze=smoothstep(1.01,2.1,d)*mix(.93,1.,horizon);
    // Oblique road views reach the limit of the detailed survey in less
    // than a kilometre. Fade the skyline continuously across this transition.
    float oblique=horizon*(1.-smoothstep(1.,2.7,range));
    haze=mix(haze,1.,horizon*detail*.16*smoothstep(.18,1.25,d));
    haze=mix(haze,1.,oblique*.51*smoothstep(.11,1.52,d));
    return mix(color,mix(vec3(.065,.135,.205),farTone(vec3(.70,.765,.79)),horizon),haze);
  }
`

export function interpolator(name, buffer) {
  const {box: [w,n,e,s], count} = levels[name]
  const data = new Int16Array(buffer)
  if (data.length !== count * count) throw new Error('Invalid elevation grid ' + name)
  const sx = (count-1)/(e-w), sz = (count-1)/(s-n)
  return (x,z) => {
    const u = clamp((x-w)*sx,0,count-1), v = clamp((z-n)*sz,0,count-1)
    const i = Math.min(count-2, Math.floor(u)), j = Math.min(count-2,Math.floor(v))
    const k = j*count+i
    return blend(blend(data[k],data[k+1],u-i), blend(data[k+count],data[k+count+1],u-i), v-j)*.00001
  }
}

function displace(geometry, x0, z0, sample) {
  const p = geometry.attributes.position
  for (let i=0;i<p.count;i++) {
    p.setY(i, sample(p.getX(i)+x0,p.getZ(i)+z0))
  }
  p.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  return geometry
}

// A terrain layer can hide coarser ones only if all four corner rays
// traverse its fully opaque interior at every height in its measured range.
// Horizon views and cameras inside that height band keep all available tiers.
export function coversScreen(camera,box,low,high) {
  const [w,n,e,s]=box
  const marginX=(e-w)*.14, marginZ=(s-n)*.14
  const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld)
  if(eye.y<=high)return false
  const ray=new T.Vector3()
  for(const x of [-1,1])for(const y of [-1,1]){
    ray.set(x,y,-1).unproject(camera).sub(eye)
    if(ray.y>=0||eye.y+ray.y<=high||eye.y+ray.y*camera.far/camera.near>=low)return false
    for(const h of [low,high]){
      const t=(h-eye.y)/ray.y
      const east=eye.x+ray.x*t,south=eye.z+ray.z*t
      if(east<w+marginX||east>e-marginX||south<n+marginZ||south>s-marginZ)return false
    }
  }
  return true
}

// Centre and radius of the ground that the crater model covers completely.
const hidden={value:new T.Vector3()}

function surface(spec, elevation, texture, shared) {
  const [w,n,e,s]=spec.box
  const x=(w+e)/2,z=(n+s)/2
  const g=new T.PlaneGeometry(e-w,s-n,spec.count-1,spec.count-1)
  g.rotateX(-Math.PI/2)
  displace(g,x,z,elevation)
  g.computeBoundingBox()
  // Orthophotos contain baked sunlight. Shade only the low-amplitude terrain
  // relief here and feather edges into the lower-resolution imagery.
  const material=new T.ShaderMaterial({
    defines:{NEIGHBOURHOOD:spec===levels.approach||spec.flight?0:1,NEAR_CANAL:spec===levels.site||spec===levels.road?1:0,STREET:spec===levels.road?1:0,SURVEY_METRES:(1000*(spec.box[2]-spec.box[0])).toFixed(1)},
    uniforms:{atlas:{value:texture},atlasRect:shared.atlasRect,contacts:shared.contacts,occlusion:shared.occlusion, natural:{value:1}, range:{value:20},horizon:{value:0},hidden,...lightUniforms(),
      streetProfile:{value:spec===levels.road?roadProfile():null}},
    vertexShader:`
      varying vec2 coords;
      varying vec3 slope;
      varying vec3 survey;
      void main() {
        coords=uv;
        slope=normal;
        survey=(modelMatrix*vec4(position,1.)).xyz;
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec3 hidden;
      #if NEIGHBOURHOOD
        uniform vec4 atlasRect;
        uniform sampler2D contacts;
        uniform bool occlusion;
      #endif
      ${atmosphere}
      ${roadShader}
      ${surveyShader}
      varying vec2 coords;
      varying vec3 slope;
      varying vec3 survey;
      void main() {
        if(distance(survey.xz,hidden.xy)<hidden.z)discard;
        vec3 raw=texture2D(atlas,coords).rgb;
        #if NEIGHBOURHOOD
          // Recover some local contrast lost to oblique texture filtering.
          vec3 broader=texture2D(atlas,coords,1.35).rgb;
          float nearView=1.-smoothstep(.07,.62,1./gl_FragCoord.w);
          raw=clamp(raw+nearView*.50*clamp(raw-broader,-.105,.105),0.,1.);
          raw=clearSurvey(raw,atlas,coords,survey.xz,SURVEY_METRES);
        #endif
        #if STREET
          raw=pavement(raw,survey.xz);
        #endif
        #if NEAR_CANAL
          // A shallow Fresnel sheen only along the low canal bed visible
          // in the LiDAR. Its road crossing and both banks remain unshaded.
          float axis=abs(survey.z+.03635-survey.x*.037);
          float water=(1.-smoothstep(.0026,.004,axis))*
            (1.-smoothstep(-.00194,-.00152,survey.y));
          vec3 ray=normalize(cameraPosition-survey);
          float reflection=pow(1.-clamp(ray.y,0.,1.),3.);
          raw=mix(raw,vec3(.492,.615,.675),water*(.044+.46*reflection));
        #endif
        float v=dot(raw,vec3(.299,.587,.114));
        vec3 dark=mix(vec3(.015,.048,.075),vec3(.405,.518,.585),pow(v,1.65));
        float relief=clamp(dot(normalize(slope),vec3(.48,.8,.36))-.8,-.24,.24);
        vec3 c=mix(dark,raw,natural)*(1.+relief*.54);
        #if NEIGHBOURHOOD
          if(occlusion){
            vec2 q=(survey.xz-atlasRect.xy)/atlasRect.zw;
            float shade=texture2D(contacts,q).r;
            c*=1.-shade*vec3(1.,.956,.87);
          }
        #endif
        vec2 edge=min(coords,1.-coords);
        float feather=mix(.052,.13,horizon*smoothstep(.2,1.,1./gl_FragCoord.w));
        float opacity=smoothstep(.0,feather,min(edge.x,edge.y));
        gl_FragColor=vec4(aerial(c,0.),opacity);
      }`,
    depthWrite:false,
    transparent:true,
  })
  const object=new T.Mesh(g,material)
  object.position.set(x,0,z)
  object.renderOrder=spec.order
  return object
}

async function binary(name) {
  const response = await fetch('./terrain/'+name+'.bin')
  if(!response.ok) throw new Error('Geographic layer unavailable: '+name)
  return response.arrayBuffer()
}

// Request detailed layers only at useful zoom levels. All assets are local.
// The existing basemap remains usable if an optional detail layer cannot load.
export function createTerrain({ground,maps,site,request}) {
  const objects={}, textures={}, pending={}, fields={}, samples={}
  const loader=new T.TextureLoader()
  const detail=new T.Group()
  let roofs=null
  const uniforms={
    atlasRect:atlasRect(levels.local.box),contacts:{value:null},occlusion:{value:false},
    localAtlas:{value:null},siteAtlas:{value:null},roadAtlas:{value:null},
    closeup:{value:false},street:{value:false},natural:{value:1},
    range:{value:20},horizon:{value:0},opening:{value:new T.Vector3()},...lightUniforms(),
  }
  ground.add(detail)
  function ensureDetail() {
    if(pending.detail)return
    pending.detail=Promise.all([binary('buildings'),binary('plants')])
      .then(([buildings,plants])=>{
        const shade=contactField(levels.local.box)
        const structures=readStructures(buildings,uniforms,shade)
        roofs=roofHeights(structures[1]?.geometry)
        detail.add(...structures,...readPlants(plants,uniforms,shade))
        uniforms.contacts.value=shade.texture()
        request()
      }).catch(err=>{
        // The ground alone still serves for the debris.
        roofs??=()=>-Infinity
        console.warn('Local structures unavailable',err)
      })
  }
  const areas=new Map(),recent=[]
  function remember(id){
    if(id<1||id>6||recent.at(-1)===id)return
    const slot=recent.indexOf(id)
    if(slot>=0)recent.splice(slot,1)
    recent.push(id)
    if(recent.length<=2)return
    // The GPU textures for a single photo pair take about 34 MiB after
    // mipmaps. Leave one neighbouring view warm for quick comparisons.
    const old=recent.shift()
    for(const name of ['group-'+old,'context-'+old]){
      const obj=objects[name]
      if(obj){
        ground.remove(obj)
        obj.geometry.dispose()
        obj.material.uniforms.contacts.value?.dispose()
        obj.material.dispose()
        textures[name].dispose()
      }
      const area=areas.get(name)
      if(area){
        ground.remove(area)
        area.traverse(o=>{
          if(o.isInstancedMesh)o.dispose()
          o.geometry?.dispose()
          o.material?.dispose()
        })
        areas.delete(name)
      }
      for(const cache of [objects,textures,pending,fields,samples])delete cache[name]
    }
  }
  function ensureArea(name,material){
    if(areas.has(name))return
    const area=new T.Group()
    const level=levels[name]
    const [w,n,e,s]=level.box
    area.position.set((w+e)/2,0,(n+s)/2)
    areas.set(name,area)
    ground.add(area)
    const frame={
      ...uniforms,atlasRect:material.uniforms.atlasRect,
      localAtlas:{value:textures[name]},siteAtlas:{value:textures[name]},roadAtlas:{value:textures[name]},
      street:{value:false},closeup:{value:false}
    }
    Promise.all([binary(name+'-buildings'),binary(name+'-plants')]).then(([houses,plants])=>{
      // Footprints and trees are stored relative to the centre to preserve
      // sub-metre precision beyond the range of a signed 16-bit coordinate.
      if(areas.get(name)!==area)return
      const shade=contactField([-.25,-.25,.25,.25],768)
      area.add(...readStructures(houses,frame,shade),...readPlants(plants,frame,shade))
      material.uniforms.contacts.value=shade.texture()
      request()
    }).catch(err=>console.warn('Recovery structures unavailable',name,err))
  }
  let districtReady=false
  function field(name) {
    if(!fields[name]) fields[name]=binary(name).then(bytes=>interpolator(name,bytes))
    return fields[name]
  }
  function ensure(name) {
    if(pending[name])return
    const spec=levels[name]
    const task=pending[name]=Promise.all([
      field(spec.grid||name),
      loader.loadAsync(spec.flight?spec.url:spec.id?'./maps/'+(spec.context?'context-':'county-')+spec.id+'.jpg':'./terrain/'+name+'.webp')
    ]).then(([elevation,texture])=>{
      if(task!==pending[name]){texture.dispose();return}
      texture.anisotropy=spec===levels.approach?4:8
      textures[name]=texture
      const obj=surface(spec,elevation,texture,spec.id?{atlasRect:atlasRect(spec.box),contacts:{value:null},occlusion:{value:false}}:uniforms)
      objects[name]=obj
      ground.add(obj)
      samples[name]=elevation
      if(name==='road'){
        objects.posts=roadside(elevation,uniforms)
        objects.curbs=surveyCurbs(elevation,uniforms,atmosphere)
        objects.vehicles=surveyVehicles(elevation,uniforms,atmosphere)
        detail.add(objects.posts,objects.curbs,objects.vehicles)
      }
      if(samples.site&&samples.local&&name!=='approach'&&!spec.id&&!spec.flight){
        site.userData.drape?.((x,z)=>{
          for(const layer of ['road','site']){
            const [west,north,east,south]=levels[layer].box
            if(samples[layer]&&x>=west&&x<=east&&z>=north&&z<=south)return samples[layer](x,z)
          }
          return samples.local(x,z)
        })
      }
      request()
    }).catch(err=>console.warn('Terrain detail unavailable',name,err))
  }
  function district() {
    if(districtReady||!maps.area)return
    districtReady=true
    field('district').then(elevation=>{
      const m=maps.area
      const {width,height}=m.geometry.parameters
      const g=new T.PlaneGeometry(width,height,288,288)
      g.rotateX(-Math.PI/2)
      m.geometry.dispose()
      m.geometry=displace(g,m.position.x,m.position.z,elevation)
      request()
    }).catch(err=>console.warn('Regional relief unavailable',err))
  }
  let lastSurvey=''
  const ray=new T.Vector3()
  function survey(camera,state,span){
    let key=''
    if(surveyEnabled(state,span)){
      // A steep close view can be aimed several km from the camera's
      // nadir. Intersect the central sightline with the reference plane.
      camera.getWorldDirection(ray)
      if(ray.y<-.05){
        const {x,y,z}=camera.position
        key=flightTileAt(x-y*ray.x/ray.y,z-y*ray.z/ray.y)?.key||''
      }
    }
    if(lastSurvey&&key!==lastSurvey){
      // A 3300 px photo can use 55 MiB with mipmaps. A late response for
      // a discarded tile is released by the task check in ensure().
      const obj=objects[lastSurvey]
      if(obj){
        ground.remove(obj)
        obj.geometry.dispose()
        obj.material.dispose()
        textures[lastSurvey].dispose()
      }
      for(const cache of [objects,textures,pending,fields,samples])delete cache[lastSurvey]
    }
    lastSurvey=key
    return key
  }
  // `lit` runs from the map colours of the current page to full daylight.
  // An inspection of the crater keeps the neighbourhood in every camera mode.
  function update({camera,state,groundSpan,horizon=0,lit=+state.daylight,inspecting=false}) {
    if(!ground.visible)return
    uniforms.natural.value=blend(state.page==='site'?.44:.045,1,lit)
    uniforms.horizon.value=clamp(horizon,0,1)*lit
    uniforms.range.value=Math.max(.7,maps.area?.material.uniforms.range.value||groundSpan*1.54)
    if(groundSpan<48)district()
    const group=focused(state)?(state.part===7?6:state.part):0
    const selected=group>0&&group<8?'group-'+group:''
    if(selected)remember(group)
    const flight=survey(camera,state,groundSpan)
    for(const name of tileKeys){
      const level=levels[name], [w,n,e,s]=level.box
      const dx=camera.position.x,dz=camera.position.z
      const reach=groundSpan*2.5
      const near=level.flight?name===flight:(!level.id||level.id===group)&&groundSpan<level.span&&dx>w-reach&&dx<e+reach&&dz>n-reach&&dz<s+reach
      if(near)ensure(name)
      const obj=objects[name]
      if(!obj)continue
      obj.visible=near
      if(!near)continue
      obj.material.uniforms.natural.value=uniforms.natural.value
      obj.material.uniforms.horizon.value=uniforms.horizon.value
      obj.material.uniforms.range.value=uniforms.range.value
    }
    const showArea=selected&&objects[selected]?.visible&&state.buildings
    if(showArea)ensureArea(selected,objects[selected].material)
    for(const [name,area] of areas){
      area.visible=!!showArea&&name===selected
      const u=objects[name].material.uniforms
      u.occlusion.value=area.visible&&!!u.contacts.value
    }
    const show=!!objects.local?.visible&&state.buildings&&groundSpan<3.3&&
      (state.cam!=='top'||state.page==='site'||inspecting)&&!(inspecting&&state.measureCrater)
    if(show)ensureDetail()
    detail.visible=show
    uniforms.occlusion.value=show&&!!uniforms.contacts.value
    if(show) {
      uniforms.localAtlas.value=textures.local
      uniforms.siteAtlas.value=textures.site||textures.local
      uniforms.roadAtlas.value=textures.road||textures.local
      uniforms.closeup.value=!!objects.site?.visible
      uniforms.street.value=!!objects.road?.visible
      if(objects.posts)objects.posts.visible=uniforms.street.value
      if(objects.curbs)objects.curbs.visible=uniforms.street.value
      if(objects.vehicles)objects.vehicles.visible=uniforms.street.value&&state.page==='site'&&state.cam!=='ground'&&state.daylight&&!inspecting
    }
    // Keep texture selection and objects independent of the ground draw order.
    let covered=false
    for(const name of [selected,'road','site','local','context-'+group,flight,'approach']){
      const obj=objects[name]
      if(!obj?.visible)continue
      if(covered)obj.visible=false
      else if(name!=='approach'){
        const {min,max}=obj.geometry.boundingBox
        covered=coversScreen(camera,levels[name].box,min.y,max.y)
      }
    }
  }
  function areaSurface(part){
    return part===8?samples.site||samples.local:samples['group-'+(part===7?6:part)]
  }
  function roadSurvey(){
    ensure('road')
    return {elevation:samples.road,texture:textures.road}
  }
  // Load the surroundings of the crater before a view from far away needs them.
  function warm(){
    for(const name of ['road','site','local'])ensure(name)
    ensureDetail()
  }
  function height(x,z){
    for(const name of ['road','site','local']){
      const [w,n,e,s]=levels[name].box
      if(samples[name]&&x>=w&&x<=e&&z>=n&&z<=s)return samples[name](x,z)
    }
    return 0
  }
  // The ground or the roof above it, where one stands.
  const cover=(x,z)=>Math.max(height(x,z),roofs?roofs(x,z):-Infinity)
  const surveyed=()=>!!(samples.road&&samples.site&&samples.local&&roofs)
  function setOpening(east,south,radius,covered=0){
    uniforms.opening.value.set(east,south,radius)
    hidden.value.set(east,south,covered)
  }
  return {update,areaSurface,roadSurvey,warm,height,cover,surveyed,setOpening}
}

// Roof heights on a one-metre grid around the debris field, in kilometres.
export function roofHeights(geometry,[west,north,east,south]=[-.9,-.45,.25,.45]){
  const cell=.001,nx=Math.round((east-west)/cell),nz=Math.round((south-north)/cell)
  const grid=new Float32Array(nx*nz).fill(-Infinity)
  const p=geometry?.attributes.position,index=geometry?.index
  for(let t=0;index&&t<index.count;t+=3){
    const [a,b,c]=[0,1,2].map(k=>index.getX(t+k)).map(i=>[(p.getX(i)-west)/cell,p.getY(i),(p.getZ(i)-north)/cell])
    const area=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
    if(!area)continue
    const from=k=>Math.max(0,Math.floor(Math.min(a[k],b[k],c[k])-.5))
    const to=(k,n)=>Math.min(n-1,Math.ceil(Math.max(a[k],b[k],c[k])-.5))
    for(let j=from(2);j<=to(2,nz);j++)for(let i=from(0);i<=to(0,nx);i++){
      const x=i+.5-a[0],z=j+.5-a[2]
      const u=(x*(c[2]-a[2])-(c[0]-a[0])*z)/area,v=((b[0]-a[0])*z-x*(b[2]-a[2]))/area
      if(u>=0&&v>=0&&u+v<=1)grid[j*nx+i]=Math.max(grid[j*nx+i],a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]))
    }
  }
  return (x,z)=>{
    const i=Math.floor((x-west)/cell),j=Math.floor((z-north)/cell)
    return i<0||j<0||i>=nx||j>=nz?-Infinity:grid[j*nx+i]
  }
}

// Low overhead geometry for the study area. Centimetre heights and decimetre
// plan coordinates are decoded once rather than on every animation frame.
function readStructures(bytes, uniforms, shade) {
  const packed = new Int16Array(bytes)
  let at=0
  const blocks=packed[at++], roofs=[], roofIndices=[], walls=[], facets=[], plans=[], wallIndices=[]
  if(!blocks)return []
  for(let i=0;i<blocks;i++) {
    const nRings=packed[at++], nPts=packed[at++], nTri=packed[at++]
    const bottom=packed[at++]*.00001
    const kind=packed[at++]
    const style=kind+(i*.61803398875)%1
    const rings=packed.subarray(at,at+nRings)
    at+=nRings
    const start=roofs.length/3
    for(let v=0;v<nPts;v++)roofs.push(packed[at++]*.0001,packed[at++]*.00001,packed[at++]*.0001)
    for(let t=0;t<3*nTri;t++)roofIndices.push(start+packed[at++])
    let count=0
    for(const size of rings) {
      const faces=facadePlan(roofs,start+count,size,kind,style-kind,count===0)
      for(const {p,q,sun,left,right,door} of faces){
        const x=roofs[p],z=roofs[p+2],xt=roofs[q],zt=roofs[q+2]
        shade.wall(x,z,xt,zt)
        const cap=roofs[p+1],end=roofs[q+1]
        const ix=walls.length/3
        walls.push(x,bottom,z, xt,bottom,zt, xt,end,zt, x,cap,z)
        const floors=Math.max(1,Math.round(((cap-bottom)*1000-.45)/3.28))
        facets.push(left,0,sun,style, right,0,sun,style,
          right,floors,sun,style, left,floors,sun,style)
        // Long loading side in the county photo. Treat bay locations as illustrative.
        const plan=kind===2?Number((i===1?1:-1)*(xt-x)>Math.abs(zt-z)):door
        plans.push(floors,plan,floors,plan,floors,plan,floors,plan)
        wallIndices.push(ix,ix+1,ix+2,ix,ix+2,ix+3)
      }
      count+=size
    }
  }
  if(at!==packed.length)throw new Error('Incomplete building records')
  const shell = new T.BufferGeometry()
  shell.setAttribute('position',new T.Float32BufferAttribute(walls,3))
  shell.setAttribute('facade',new T.Float32BufferAttribute(facets,4))
  shell.setAttribute('plan',new T.Float32BufferAttribute(plans,2))
  shell.setIndex(wallIndices)
  const wallMat=new T.ShaderMaterial({
    uniforms,
    vertexShader:facadeVertex,
    fragmentShader:atmosphere+facadeFragment,
    side:T.DoubleSide
  })
  const roof=new T.BufferGeometry()
  roof.setAttribute('position',new T.Float32BufferAttribute(roofs,3))
  roof.setIndex(roofIndices)
  roof.computeVertexNormals()
  const roofMat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 xy;
      varying vec3 slope;
      void main() {
        xy=(modelMatrix*vec4(position,1.)).xz;
        slope=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      varying vec3 slope;
      ${atmosphere}
      uniform vec4 atlasRect;
      uniform sampler2D localAtlas;
      uniform sampler2D siteAtlas;
      uniform sampler2D roadAtlas;
      uniform bool closeup;
      uniform bool street;
      void main(){
        vec2 detail=(xy-vec2(-.54,.35))/vec2(.7,-.7);
        vec2 edge=min(detail,1.-detail);
        vec2 localUV=(xy-atlasRect.xy)/atlasRect.zw;
        localUV.y=1.-localUV.y;
        vec3 raw=texture2D(localAtlas,localUV).rgb;
        if(closeup&&min(edge.x,edge.y)>.0)
          raw=mix(raw,texture2D(siteAtlas,detail).rgb,smoothstep(.0,.052,min(edge.x,edge.y)));
        vec2 road=(xy-vec2(-.13,.19))/vec2(.28,-.36);
        edge=min(road,1.-road);
        if(street&&min(edge.x,edge.y)>.0)
          raw=mix(raw,texture2D(roadAtlas,road).rgb,smoothstep(.0,.052,min(edge.x,edge.y)));
        float v=dot(raw,vec3(.299,.587,.114));
        vec3 shaded=mix(vec3(.016,.059,.096),vec3(.46,.55,.59),pow(v,1.45));
        float relief=clamp(dot(slope,vec3(.48,.8,.36))-.8,-.21,.18);
        gl_FragColor=vec4(aerial(mix(shaded,raw,natural)*(1.+relief*.64),1.),1.);
      }`,
    side:T.DoubleSide,
  })
  return [new T.Mesh(shell,wallMat),new T.Mesh(roof,roofMat)]
}

// Repeated meshes preserve each observed crown's location and height.
// Species, branching, foliage texture and trunk dimensions are illustrative.
function readPlants(bytes,uniforms,shade) {
  const a=new Int16Array(bytes)
  if(a.length%5)throw new Error('Incomplete canopy records')
  uniforms.leaves??={value:leafSpray()}
  const broadleaf=leafMaterial(uniforms,atmosphere,false)
  const frond=leafMaterial(uniforms,atmosphere,true)
  const trunkMaterial=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 lightData;
      void main(){
        vec3 n=normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
        lightData=vec2(.85+.36*dot(n,vec3(-.191,0.,.646)),uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec2 lightData;
      void main(){
        // Leave a gap around the eye point.
        if(1./gl_FragCoord.w<.012)discard;
        vec3 bark=vec3(.38,.346,.275)*lightData.x*(.95+.05*sin(lightData.y*120.));
        gl_FragColor=vec4(aerial(bark*mix(.49,1.,natural),1.),1.);
      }`
  })
  const trunks=new T.CylinderGeometry(.76,1.26,1,6,1,true)
  const near=[trunks,crownGeometry(true,false),crownGeometry(true,true)]
  const far=[trunks,crownGeometry(false,false),crownGeometry(false,true)]
  const cells=new Map(), obj=new T.Object3D()
  function place(matrices,x,y,z,width,height,depth,angle) {
    obj.position.set(x,y,z)
    obj.scale.set(width,height,depth)
    obj.rotation.y=angle
    obj.updateMatrix()
    matrices.push(...obj.matrix.elements)
  }
  // Split the 1.8 km square into 300 m tiles. A close camera sees full
  // foliage nearby and simplified silhouettes beyond the immediate blocks.
  for(let k=0;k<a.length;k+=5){
    const east=a[k]*.0001,y=a[k+1]*.00001,south=a[k+2]*.0001
    const h=a[k+3]*.0001,r=a[k+4]*.0001
    const i=Math.floor(east/.3),j=Math.floor(south/.3),key=i+j*10
    if(!cells.has(key))cells.set(key,{x:(i+.5)*.3,z:(j+.5)*.3,data:[[],[],[]]})
    const cell=cells.get(key),x=east-cell.x,z=south-cell.z
    const [stems,crowns,palms]=cell.data
    const angle=(k*4.377)%6.283
    const slender=h>r*4.3
    shade.plant(east,south,r,slender)
    const rise=slender?h-r*.68:h*.68
    const radius=clamp(h*.017,.000085,.00024)
    place(stems,x,y+(rise-.00022)*.5,z,radius,rise+.00022,radius,angle)
    if(slender)place(palms,x,y+rise,z,r,r,r,angle)
    else {
      const size=Math.min(h*(.356+.035*Math.sin(angle)),r*1.11)
      place(crowns,x,y+h-size,z,r,size,r*(.946+.083*Math.sin(angle*4.)),angle)
    }
  }
  return [...cells.values()].map(({x,z,data})=>{
    const lod=new T.LOD()
    lod.position.set(x,0,z)
    for(const geometry of [near,far]){
      const group=new T.Group()
      data.forEach((matrices,k)=>{
        if(!matrices.length)return
        const mesh=new T.InstancedMesh(geometry[k],[trunkMaterial,broadleaf,frond][k],matrices.length/16)
        mesh.instanceMatrix.array.set(matrices)
        group.add(mesh)
      })
      lod.addLevel(group,geometry===near?0:.35,.1)
    }
    return lod
  })
}

// Approximate post bases traced from the county's 2026 orthophoto. Plan
// coordinates use east and south metres. The nearest isolated returns are
// about 11.5 m and 13 m above grade on the two sides of the road. Remaining
// heights, arm widths and the curve of the visible western lines are sketches.
// None of these features enters the flight or debris calculations.
function roadside(elevation,uniforms){
  const west=[
    [-.2,-128.9,11.6],[-1.3,-105.7,11.6],[-1.8,-94.3,11.6],
    [-3.5,-55.4,11.5],[-4.6,-22.1,11.5],[-5.1,-6.5,11.5],
    [-5.6,10.8,11.5],[-6.9,38.5,11.3],[-8.2,70.4,11.3],[-9.9,127.9,10.8],
  ]
  const east=[
    [30,-122.9,11.5],[29.8,-79.5,12.3],[27.4,-25.5,13.1],
    [27.3,-23.4,13.1],[26.7,-11.7,13.1],[25.6,17.4,13.3],
    [24.8,54.9,12.4],[24.4,72.4,11.5],[22.5,123.2,11.1],[21,169,11.1],
  ]
  const group=new T.Group()
  const poles=new T.CylinderGeometry(.121,.212,1,8)
  const beam=new T.BoxGeometry(1,1,1)
  const paint=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying float brightness;
      void main(){
        brightness=.67+.35*dot(normal,vec3(.39,.73,.56));
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      varying float brightness;
      void main(){
        vec3 c=mix(vec3(.19,.245,.28),vec3(.737,.703,.618),natural);
        gl_FragColor=vec4(aerial(c*brightness,1.),1.);
      }`
  })
  const count=west.length+east.length
  const shafts=new T.InstancedMesh(poles,paint,count)
  const arms=new T.InstancedMesh(beam,paint,count)
  const obj=new T.Object3D(),wire=[]
  let i=0
  for(const line of [west,east]){
    let last
    for(const [x,z,h] of line){
      const y=elevation(x*.001,z*.001)*1000
      obj.position.set(x,y+h/2-.08,z)
      obj.scale.set(1,h+.16,1)
      obj.updateMatrix()
      shafts.setMatrixAt(i,obj.matrix)
      const top=y+h-.34
      obj.position.set(x-1.39,top,z)
      obj.scale.set(3.65,.135,.16)
      obj.updateMatrix()
      arms.setMatrixAt(i++,obj.matrix)
      if(last&&line===west){
        const sag=Math.min(1,(z-last.z)*.015)
        for(const offset of [-2.94,-1.4,.13]){
          for(let j=0;j<8;j++){
            for(const t of [j/8,(j+1)/8])
              wire.push(blend(last.x,x,t)+offset,blend(last.top,top,t)-sag*4*t*(1-t),blend(last.z,z,t))
          }
        }
      }
      last={x,z,top}
    }
  }
  const spans=new T.BufferGeometry()
  spans.setAttribute('position',new T.Float32BufferAttribute(wire,3))
  const conductors=new T.LineSegments(spans,new T.LineBasicMaterial({
    color:0x1f2325,transparent:true,opacity:.42,depthWrite:false
  }))
  group.scale.setScalar(.001)
  group.add(shafts,arms,conductors)
  return group
}
