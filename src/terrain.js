import {outerTiles,surroundTiles,focused} from './recoveryArea.js'
import {routeTiles,flightTileAt,groundInView,surveyEnabled,tilesInView} from './flightSurvey.js'
import {facadePlan,facadeVertex,facadeFragment} from './terrainFacade.js'
import {contactField} from './terrainShade.js'
import {leafSpray,crownGeometry,leafMaterial} from './terrainFoliage.js'
import * as T from 'three'
import {photoTexture} from './photoTexture.js'
import {trimHidden} from './nestedGround.js'
import {distantCars,outerCars,parkedCars,roadProfile,roadShader,surveyCurbs,surveyShader,surveyTraffic} from './terrainRoad.js'
import {baysPainted,coverShader,coverUniforms} from './streetSurface.js'
import {readTones,roofShader,rooftopUnits} from './terrainRoofs.js'
import {sinceContact} from './aftermath.js'
import {IMPACT} from './impact.js'
import {roadside,traffic} from './terrainPoles.js'
import {floodlights} from './floodlights.js'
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
  vec3 inAir(vec3 color,float detail) {
    float d=1./(gl_FragCoord.w*range);
    float level=hazeLevel(horizon);
    float haze=smoothstep(1.01,2.1,d)*mix(.93,1.,level);
    // Oblique road views reach the limit of the detailed survey in less
    // than a kilometre. Fade the skyline continuously across this transition.
    float oblique=horizon*(1.-smoothstep(1.,2.7,range));
    haze=mix(haze,1.,horizon*detail*.16*smoothstep(.18,1.25,d));
    haze=mix(haze,1.,oblique*.51*smoothstep(.11,1.52,d));
    return mix(color,mix(vec3(.065,.135,.205),farTone(vec3(.70,.765,.79)),level),haze);
  }
  vec3 aerial(vec3 color,float detail){return inAir(underCloud(color),detail);}
  vec3 aerial(vec3 color,float detail,vec3 n){return inAir(underCloud(color,n),detail);}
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
const FADE=350 // milliseconds
// Reach of the distances in the edge map of each cleared photograph, in metres.
const cleared={road:1,site:1.6}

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
    defines:{NEIGHBOURHOOD:spec===levels.approach||spec.flight?0:1,NEAR_CANAL:spec===levels.site||spec===levels.road?1:0,STREET:spec===levels.road?1:0,PATCHED:shared.cover&&spec===levels.local?1:0,COVERED:shared.cover&&(spec===levels.road||spec===levels.site)?1:0,EDGE_REACH:(spec===levels.road?cleared.road:cleared.site).toFixed(1),COVER_SIZE:`vec2(${(1000*(spec.box[2]-spec.box[0])).toFixed(1)},${(1000*(spec.box[3]-spec.box[1])).toFixed(1)})`,SURVEY_METRES:(1000*(spec.box[2]-spec.box[0])).toFixed(1)},
    uniforms:{atlas:{value:texture},atlasRect:shared.atlasRect,contacts:shared.contacts,occlusion:shared.occlusion, natural:{value:1}, range:{value:20},horizon:{value:0},hidden,shown:{value:1},...lightUniforms(),...coverUniforms(),patches:{value:null},patched:{value:0},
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
      uniform float shown;
      #if PATCHED
        uniform sampler2D patches;
        uniform float patched;
      #endif
      #if NEIGHBOURHOOD
        uniform vec4 atlasRect;
        uniform sampler2D contacts;
        uniform bool occlusion;
      #endif
      ${atmosphere}
      ${roadShader}
      ${coverShader}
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
          float finished=0.;
          #if COVERED
            finished=covered*overcast;
            if(finished>0.){
              float depth;
              vec3 tone=clearSurvey(clearedTone(coords,depth),cleared,coords,survey.xz,SURVEY_METRES);
              vec2 m=survey.xz*1000.;
              raw=mix(raw,groundCover(tone,depth,m,max(.004,sqrt(length(dFdx(m))*length(dFdy(m))))),finished);
            }else
          #endif
          raw=clearSurvey(raw,atlas,coords,survey.xz,SURVEY_METRES);
          #if PATCHED
            // Paving in place of the flat cars, which stand here as models.
            if(patched*overcast>0.){
              vec4 patch_=texture2D(patches,coords);
              raw=mix(raw,patch_.rgb,patch_.a*patched*overcast);
            }
          #endif
        #endif
        #if STREET
          raw=pavement(raw,survey.xz,finished);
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
        #if NEIGHBOURHOOD
          // The mesh is coarse. Its own facets would show in the wet sheen.
          c=aerial(c,0.,normalize(normalize(slope)+vec3(0.,1.,0.)));
        #else
          c=aerial(c,0.);
        #endif
        gl_FragColor=vec4(c,opacity*shown);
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
export function createTerrain({ground,maps,site,request,prepare=async()=>{}}) {
  const objects={}, textures={}, pending={}, fields={}, samples={}
  const detail=new T.Group()
  let roofs=null
  const uniforms={
    atlasRect:atlasRect(levels.local.box),contacts:{value:null},occlusion:{value:false},
    localAtlas:{value:null},siteAtlas:{value:null},roadAtlas:{value:null},
    closeup:{value:false},street:{value:false},natural:{value:1},cover:true,
    roadCleared:{value:null},roadEdges:{value:null},roadCovered:{value:0},
    range:{value:20},horizon:{value:0},opening:{value:new T.Vector3()},...lightUniforms(),
  }
  ground.add(detail)
  function ensureDetail() {
    if(pending.detail)return
    pending.detail=Promise.all([binary('buildings'),binary('plants'),field('local'),binary('roof-tones').catch(()=>null)])
      .then(async([buildings,plants,elevation,tones])=>{
        const shade=contactField(levels.local.box)
        const structures=readStructures(buildings,uniforms,shade,tones)
        roofs=roofHeights(structures[1]?.geometry)
        const local=new T.Group()
        local.add(...structures,...readPlants(plants,uniforms,shade),floodlights(elevation,uniforms,atmosphere),rooftopUnits(roofs,uniforms,atmosphere))
        const contacts=shade.texture()
        await prepare(local,contacts)
        detail.add(...local.children)
        uniforms.contacts.value=contacts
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
  // The photographs without cars and shadows. The originals remain in use for the
  // roofs, for the survey pages and until these have arrived.
  const covers={}
  function ensureCover(name){
    covers[name]??=Promise.all(['clean','edges'].map(part=>photoTexture('./terrain/'+name+'-'+part+'.webp'))).then(async([photo,edges])=>{
      photo.anisotropy=8
      // Distances have one channel, which mipmaps would only blur.
      edges.format=T.RedFormat
      edges.generateMipmaps=false
      edges.minFilter=T.LinearFilter
      await prepare(new T.Group(),photo)
      await prepare(new T.Group(),edges)
      return {photo,edges}
    })
    return covers[name]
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
      photoTexture(spec.flight?spec.url:spec.id?'./maps/'+(spec.context?'context-':'county-')+spec.id+'.jpg':'./terrain/'+name+'.webp')
    ]).then(async([elevation,texture])=>{
      if(task!==pending[name]){texture.dispose();return}
      texture.anisotropy=spec===levels.approach?4:8
      const obj=surface(spec,elevation,texture,spec.id?{atlasRect:atlasRect(spec.box),contacts:{value:null},occlusion:{value:false}}:uniforms)
      await prepare(obj,texture)
      if(task!==pending[name]){
        obj.geometry.dispose()
        obj.material.dispose()
        texture.dispose()
        return
      }
      textures[name]=texture
      objects[name]=obj
      ground.add(obj)
      samples[name]=elevation
      if(name==='road'){
        objects.posts=roadside(elevation,uniforms,atmosphere)
        objects.traffic=traffic(elevation,uniforms,atmosphere)
        objects.curbs=surveyCurbs(elevation,uniforms,atmosphere)
        objects.vehicles=surveyTraffic(elevation,uniforms,atmosphere)
        objects.parked=parkedCars(elevation,uniforms,atmosphere)
        objects.bays=baysPainted(elevation,uniforms,atmosphere)
        const street=[objects.posts,objects.traffic,objects.curbs,objects.vehicles,objects.parked,objects.bays],group=new T.Group()
        for(const part of street)part.visible=false
        group.add(...street)
        prepare(group).then(()=>{detail.add(...street);request()})
      }
      if(name==='site'){
        objects.distant=distantCars(elevation,uniforms,atmosphere)
        objects.distant.visible=false
        prepare(objects.distant).then(()=>{detail.add(objects.distant);request()})
      }
      if(name==='local'){
        objects.outer=outerCars(elevation,uniforms,atmosphere)
        objects.outer.visible=false
        prepare(objects.outer).then(()=>{detail.add(objects.outer);request()})
        photoTexture('./terrain/local-cars.webp').then(async patches=>{
          patches.anisotropy=8
          await prepare(new T.Group(),patches)
          obj.material.uniforms.patches.value=patches
          obj.material.uniforms.patched.value=1
          request()
        }).catch(err=>console.warn('Cleared ground unavailable',name,err))
      }
      if(name in cleared)ensureCover(name).then(({photo,edges})=>{
        const u=obj.material.uniforms
        u.cleared.value=photo;u.edges.value=edges;u.covered.value=1
        if(name==='road'){uniforms.roadCleared.value=photo;uniforms.roadEdges.value=edges;uniforms.roadCovered.value=1}
        request()
      }).catch(err=>console.warn('Cleared ground unavailable',name,err))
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
  let held=[]
  // A 3300 px photo can use 55 MiB with mipmaps. A late response for a
  // discarded tile is released by the task check in ensure().
  function release(name){
    const obj=objects[name]
    if(obj){
      ground.remove(obj)
      obj.geometry.dispose()
      obj.material.dispose()
      textures[name].dispose()
    }
    for(const cache of [objects,textures,pending,fields,samples])delete cache[name]
  }
  const ray=new T.Vector3()
  // Returns the frames to draw, the one under most of the view first.
  function survey(camera,state,span){
    let wanted=[]
    if(surveyEnabled(state,span)){
      if(['cockpit','follow'].includes(state.cam))wanted=tilesInView(groundInView(camera),held).map(tile=>tile.key)
      else {
        // A steep close view can be aimed several km from the camera's
        // nadir. Intersect the central sightline with the reference plane.
        camera.getWorldDirection(ray)
        const {x,y,z}=camera.position,tile=ray.y<-.05&&flightTileAt(x-y*ray.x/ray.y,z-y*ray.z/ray.y)
        if(tile)wanted=[tile.key]
      }
    }
    for(const name of wanted)ensure(name)
    // Keep the old photographs in view until the new ones are ready.
    const waiting=wanted.some(name=>!objects[name])
    for(const name of held)if(!wanted.includes(name)&&!(waiting&&objects[name]))release(name)
    held=[...new Set([...wanted,...held])].filter(name=>pending[name])
    return held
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
      const near=level.flight?flight.includes(name):(!level.id||level.id===group)&&groundSpan<level.span&&dx>w-reach&&dx<e+reach&&dz>n-reach&&dz<s+reach
      if(near)ensure(name)
      const obj=objects[name]
      if(!obj)continue
      obj.visible=near
      if(!near)continue
      if(level.flight)obj.renderOrder=level.order-.01*flight.indexOf(name)
      // Fade a new photograph in over the coarser one below it.
      const now=performance.now(),since=now-(obj.userData.since??=now)
      obj.material.uniforms.shown.value=clamp(since/FADE,0,1)
      if(since<FADE)request()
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
      if(objects.posts){
        objects.posts.visible=uniforms.street.value
        const since=state.t<IMPACT?state.t-IMPACT:sinceContact(state)
        objects.posts.userData.lean(since)
        // These cars are known only from the recording, so only its view has them.
        if(objects.traffic.visible=uniforms.street.value&&!!state.dash&&state.page==='site'&&state.cam==='ground'&&(since<0||!!state.arrival&&!state.arrival.closing))
          objects.traffic.userData.move(since)
      }
      if(objects.curbs)objects.curbs.visible=uniforms.street.value
      const cloudy=uniforms.overcast.value>0,surveyed=state.page==='site'&&state.cam!=='ground'&&state.daylight&&!inspecting
      if(objects.vehicles)objects.vehicles.visible=uniforms.street.value&&surveyed
      if(objects.parked)objects.parked.visible=uniforms.street.value&&(surveyed||cloudy)
      if(objects.distant)objects.distant.visible=uniforms.closeup.value&&(surveyed||cloudy)
      if(objects.outer)objects.outer.visible=surveyed||cloudy
      if(objects.bays)objects.bays.visible=uniforms.street.value&&cloudy
      for(const cars of [objects.vehicles,objects.parked,objects.distant,objects.outer])if(cars?.visible)cars.userData.sort(camera)
    }
    // Keep texture selection and objects independent of the ground draw order.
    let covered=false
    for(const name of [selected,'road','site','local','context-'+group,...flight,'approach']){
      const obj=objects[name]
      if(!obj?.visible)continue
      if(covered)obj.visible=false
      else if(name!=='approach'&&obj.material.uniforms.shown.value===1){
        const {min,max}=obj.geometry.boundingBox
        covered=coversScreen(camera,levels[name].box,min.y,max.y)
      }
    }
    trimHidden([
      ...Object.values(maps).filter(m=>m.visible).map(mesh=>({mesh,edge:0})),
      ...Object.values(objects).filter(o=>o.visible&&o.material?.uniforms.shown).map(mesh=>({mesh,edge:mesh.material.uniforms.shown.value===1?.13:undefined})),
    ].sort((a,b)=>a.mesh.renderOrder-b.mesh.renderOrder))
  }
  function areaSurface(part){
    return part===8?samples.site||samples.local:samples['group-'+(part===7?6:part)]
  }
  function roadSurvey(){
    ensure('road')
    return {elevation:samples.road,texture:textures.road,cleared:objects.road?.material.uniforms}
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
export function readStructures(bytes, uniforms, shade, tones=null) {
  const packed = new Int16Array(bytes)
  let at=0
  const blocks=packed[at++], roofs=[], leans=[], roofIndices=[], walls=[], facets=[], plans=[], wallIndices=[]
  if(!blocks)return []
  const colours=tones&&readTones(tones,blocks),first=[],second=[],ridges=[]
  for(let i=0;i<blocks;i++) {
    const nRings=packed[at++], nPts=packed[at++], nTri=packed[at++]
    const bottom=packed[at++]*.00001
    let kind=packed[at++]
    const seed=(i*.61803398875)%1
    const rings=packed.subarray(at,at+nRings)
    at+=nRings
    const start=roofs.length/3
    for(let v=0;v<nPts;v++)roofs.push(packed[at++]*.0001,packed[at++]*.00001,packed[at++]*.0001)
    for(let t=0;t<3*nTri;t++)roofIndices.push(start+packed[at++])
    for(let v=0;v<nPts;v++){
      for(let k=0;k<3;k++){first.push(colours?colours[8*i+k]/255:-1);second.push(colours?colours[8*i+3+k]/255:-1)}
    }
    const edges=rings.reduce((a,b)=>a+b,0)
    let area=0,round=0,eave=Infinity,ridge=-Infinity
    for(let v=0;v<nPts;v++){
      const h=roofs[3*(start+v)+1]
      if(v<edges)eave=Math.min(eave,h)
      ridge=Math.max(ridge,h)
    }
    for(let j=0;j<rings[0];j++){
      const p=3*(start+j),q=3*(start+(j+1)%rings[0])
      area+=(roofs[p]*roofs[q+2]-roofs[q]*roofs[p+2])*.5e6
      round+=Math.hypot(roofs[q]-roofs[p],roofs[q+2]-roofs[p+2])*1000
    }
    area=Math.abs(area)
    // The county photograph draws high roofs a little west of where they stand.
    // The floodlight masts give the lean around the school, whose outlines come
    // from the laser survey. County outlines elsewhere follow photographs.
    const [cx,cz]=[roofs[3*start],roofs[3*start+2]],school=cx>-.66&&cx<-.25&&cz>-.045&&cz<.33
    for(let v=0;v<nPts;v++)leans.push(school?(.30-.24*cx)*(roofs[3*(start+v)+1]-bottom-.00028):0)
    // Broad roofs, and large ones that are nearly flat, belong to shops and
    // workshops when they are up to about two storeys high. Long, narrow ones
    // are mostly apartments.
    if(kind===0&&area>320&&(area/round>8||(ridge-eave)*1000<Math.max(.4,.11*area/round)&&(area/round>5.5||area>.031*round*round))&&eave-bottom<.0085)kind=3
    for(let v=0;v<nPts;v++)ridges.push(colours?colours[8*i+6]*Math.PI/180:0,+(ridge-eave>.0004&&kind<2))
    const style=kind+seed,tower=kind===4&&area<270&&eave-bottom>.0075
    // Pitched roofs overhang their walls. Flat ones, apart from the smallest and
    // manufactured homes, stop behind a low parapet. Both sizes are typical ones.
    const pitched=ridge-eave>.0004&&kind<2,flat=!pitched&&kind!==1&&kind!==2&&area>45
    const inset=pitched?Math.min(.00036,Math.sqrt(area)*.000035):0,lift=flat?(area>300?.0006:.00028):pitched?.0001:0
    const storey=kind===3?Math.min(.0046,Math.max(.0036,eave+lift-bottom)):kind===4?.0041:Math.max(.0019,(eave+lift-bottom)/Math.max(1,Math.round(((eave-bottom)*1000-.45)/3.28)))
    let count=0
    for(const size of rings) {
      const faces=facadePlan(roofs,start+count,size,kind,seed,count===0)
      // Move each corner in along the mean normal of the two walls it joins.
      const corners=new Map(faces.map((f,k)=>{
        const g=faces.at(k-1),nx=-f.dz-g.dz,nz=f.dx+g.dx,m=inset/Math.max(.35,1+f.dx*g.dx+f.dz*g.dz)
        return [f.p,[roofs[f.p]-nx*m,roofs[f.p+2]-nz*m]]
      }))
      for(const {p,q,sun,left,right,door,front} of faces){
        const [x,z]=corners.get(p),[xt,zt]=corners.get(q)||[roofs[q],roofs[q+2]]
        shade.wall(x,z,xt,zt)
        const cap=roofs[p+1]+lift,end=roofs[q+1]+lift
        const ix=walls.length/3
        walls.push(x,bottom,z, xt,bottom,zt, xt,end,zt, x,cap,z)
        const near=(cap-bottom)/storey,far=(end-bottom)/storey
        facets.push(left,0,sun,style, right,0,sun,style,
          right,far,sun,style, left,near,sun,style)
        // Long loading side in the county photo. Treat bay locations as illustrative.
        const plan=kind===2?Number((i===1?1:-1)*(xt-x)>Math.abs(zt-z)):kind===3?+!!front:tower?-2:door
        plans.push(near,plan,far,plan,far,plan,near,plan)
        wallIndices.push(ix,ix+1,ix+2,ix,ix+2,ix+3)
        if(pitched){
          const at=walls.length/3,[a,b]=[roofs[p+1],roofs[q+1]]
          walls.push(roofs[p],a-.00019,roofs[p+2], roofs[q],b-.00019,roofs[q+2], roofs[q],b,roofs[q+2], roofs[p],a,roofs[p+2])
          for(let k=0;k<4;k++){facets.push(0,0,sun,5+seed);plans.push(1,0)}
          wallIndices.push(at,at+1,at+2,at,at+2,at+3)
        }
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
  roof.setAttribute('lean',new T.Float32BufferAttribute(leans,1))
  roof.setAttribute('first',new T.Float32BufferAttribute(first,3))
  roof.setAttribute('second',new T.Float32BufferAttribute(second,3))
  roof.setAttribute('along',new T.Float32BufferAttribute(ridges,2))
  roof.setIndex(roofIndices)
  roof.computeVertexNormals()
  const roofMat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute float lean;
      attribute vec3 first;
      attribute vec3 second;
      attribute vec2 along;
      varying vec3 toneA;
      varying vec3 toneB;
      varying vec2 ridge;
      varying vec2 xy;
      varying vec3 slope;
      varying float above;
      void main() {
        vec3 at=(modelMatrix*vec4(position,1.)).xyz;
        xy=at.xz-vec2(lean,0.);
        toneA=first;toneB=second;ridge=along;
        slope=normal;
        above=cameraPosition.y-at.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      varying vec3 slope;
      varying float above;
      ${atmosphere}
      ${roofShader}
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
        vec2 m=xy*1000.;
        float px=max(.003,sqrt(length(dFdx(m))*length(dFdy(m))));
        if(overcast>0.)raw=mix(raw,roofing(raw,m,normalize(slope)*(slope.y<0.?-1.:1.),px),overcast);
        float v=dot(raw,vec3(.299,.587,.114));
        vec3 shaded=mix(vec3(.016,.059,.096),vec3(.46,.55,.59),pow(v,1.45));
        float relief=clamp(dot(slope,vec3(.48,.8,.36))-.8,-.21,.18);
        vec3 color=mix(shaded,raw,natural)*(1.+relief*.64);
        // The underside of the eaves.
        if(above<0.)color=mix(vec3(.10,.15,.18),vec3(.40,.39,.36),natural);
        gl_FragColor=vec4(aerial(color,1.),1.);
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
  const outlines=[null,leafMaterial(uniforms,atmosphere,false,true),leafMaterial(uniforms,atmosphere,true,true)]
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
    // A palm's trunk ends inside its crown.
    const top=slender?rise-r*.10:rise
    place(stems,x,y+(top-.00022)*.5,z,radius,top+.00022,radius,angle)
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
        if(!outlines[k])return
        const outline=new T.InstancedMesh(geometry[k],outlines[k],mesh.count)
        outline.instanceMatrix=mesh.instanceMatrix
        // After the buildings and before the leaves.
        outline.renderOrder=1;mesh.renderOrder=2
        group.add(outline)
      })
      lod.addLevel(group,geometry===near?0:.35,.1)
    }
    return lod
  })
}
