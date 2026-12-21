import * as T from 'three'
import {roadProfile,roadShader,surveyCurbs,surveyVehicles} from './terrainRoad.js'

// Metres converted to scene kilometres. Coordinates are west, north, east,
// south in the map's east / down-map axes. There is no vertical exaggeration.
const levels = {
  district: {box: [-18, -15, 10, 13], count: 321},
  approach: {box: [-12.5, -12, 3.5, 4], count: 193, grid: 'district', span: 31, order: -15},
  local: {box: [-1.2, -.9, .6, .9], count: 321, span: 4, order: -14},
  site: {box: [-.54, -.35, .16, .35], count: 257, span: 1.5, order: -13},
  road: {box: [-.13, -.17, .15, .19], count: 257, span: .34, order: -12},
}

const clamp = (v,a,b) => Math.max(a,Math.min(b,v))
const blend = (a,b,t) => a + (b-a)*t

// The scene uses a perspective camera, so reciprocal fragment w is the
// view-space depth (km). Match the basemap colour at the horizon and add a
// little aerial perspective to the buildings visible against that horizon.
const atmosphere=`
  uniform float natural;
  uniform float range;
  uniform float horizon;
  vec3 aerial(vec3 color,float detail) {
    float d=1./(gl_FragCoord.w*range);
    float haze=smoothstep(1.01,2.1,d)*mix(.93,1.,horizon);
    haze=mix(haze,1.,detail*.16*horizon*smoothstep(.18,1.25,d));
    return mix(color,mix(vec3(.065,.135,.205),vec3(.70,.765,.79),horizon),haze);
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

function surface(spec, elevation, texture) {
  const [w,n,e,s]=spec.box
  const x=(w+e)/2,z=(n+s)/2
  const g=new T.PlaneGeometry(e-w,s-n,spec.count-1,spec.count-1)
  g.rotateX(-Math.PI/2)
  displace(g,x,z,elevation)
  // Orthophotos contain baked sunlight. Shade only the low-amplitude terrain
  // relief here and feather edges into the lower-resolution imagery.
  const material=new T.ShaderMaterial({
    defines:{NEAR_CANAL:spec===levels.site||spec===levels.road?1:0,STREET:spec===levels.road?1:0},
    uniforms:{atlas:{value:texture}, natural:{value:1}, range:{value:20},horizon:{value:0},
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
      ${atmosphere}
      ${roadShader}
      varying vec2 coords;
      varying vec3 slope;
      varying vec3 survey;
      void main() {
        vec3 raw=texture2D(atlas,coords).rgb;
        #if STREET
          // Recover some local contrast lost to oblique texture filtering.
          vec3 broader=texture2D(atlas,coords,1.35).rgb;
          float nearView=1.-smoothstep(.04,.21,1./gl_FragCoord.w);
          raw=clamp(raw+nearView*.5*clamp(raw-broader,-.105,.105),0.,1.);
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
        vec2 edge=min(coords,1.-coords);
        float opacity=smoothstep(.0,.052,min(edge.x,edge.y));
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
  const uniforms={
    localAtlas:{value:null},siteAtlas:{value:null},roadAtlas:{value:null},
    closeup:{value:false},street:{value:false},natural:{value:1},
    range:{value:20},horizon:{value:0},
  }
  ground.add(detail)
  function ensureDetail() {
    if(pending.detail)return
    pending.detail=Promise.all([binary('buildings'),binary('plants')])
      .then(([roofs,plants])=>{
        detail.add(...readStructures(roofs,uniforms),...readPlants(plants,uniforms))
        request()
      }).catch(err=>console.warn('Local structures unavailable',err))
  }
  let districtReady=false
  function field(name) {
    if(!fields[name]) fields[name]=binary(name).then(bytes=>interpolator(name,bytes))
    return fields[name]
  }
  function ensure(name) {
    if(pending[name])return
    const spec=levels[name]
    pending[name]=Promise.all([
      field(spec.grid||name),
      loader.loadAsync('./terrain/'+name+'.webp')
    ]).then(([elevation,texture])=>{
      texture.anisotropy=4
      textures[name]=texture
      const obj=surface(spec,elevation,texture)
      objects[name]=obj
      ground.add(obj)
      samples[name]=elevation
      if(name==='road'){
        objects.posts=roadside(elevation,uniforms)
        objects.curbs=surveyCurbs(elevation,uniforms,atmosphere)
        objects.vehicles=surveyVehicles(elevation,uniforms,atmosphere)
        detail.add(objects.posts,objects.curbs,objects.vehicles)
      }
      if(samples.site&&samples.local&&name!=='approach'){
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
  function update({camera,state,groundSpan,horizon=0}) {
    if(!ground.visible)return
    uniforms.natural.value=state.daylight?1:state.page==='site'?.44:.045
    uniforms.horizon.value=state.daylight?clamp(horizon,0,1):0
    uniforms.range.value=Math.max(.7,maps.area?.material.uniforms.range.value||groundSpan*1.54)
    if(groundSpan<48)district()
    for(const name of ['approach','local','site','road']){
      const level=levels[name], [w,n,e,s]=level.box
      const dx=camera.position.x,dz=camera.position.z
      const reach=groundSpan*2.5
      const near=groundSpan<level.span&&dx>w-reach&&dx<e+reach&&dz>n-reach&&dz<s+reach
      if(near)ensure(name)
      const obj=objects[name]
      if(!obj)continue
      obj.visible=near
      if(!near)continue
      obj.material.uniforms.natural.value=uniforms.natural.value
      obj.material.uniforms.horizon.value=uniforms.horizon.value
      obj.material.uniforms.range.value=uniforms.range.value
    }
    const show=!!objects.local?.visible&&state.buildings&&groundSpan<3.3&&
      (state.cam!=='top'||state.page==='site')
    if(show)ensureDetail()
    detail.visible=show
    if(show) {
      uniforms.localAtlas.value=textures.local
      uniforms.siteAtlas.value=textures.site||textures.local
      uniforms.roadAtlas.value=textures.road||textures.local
      uniforms.closeup.value=!!objects.site?.visible
      uniforms.street.value=!!objects.road?.visible
      if(objects.posts)objects.posts.visible=uniforms.street.value
      if(objects.curbs)objects.curbs.visible=uniforms.street.value
      if(objects.vehicles)objects.vehicles.visible=uniforms.street.value&&state.page==='site'&&state.daylight
    }
  }
  return {update}
}

// Low overhead geometry for the study area. Centimetre heights and decimetre
// plan coordinates are decoded once rather than on every animation frame.
function readStructures(bytes, uniforms) {
  const packed = new Int16Array(bytes)
  let at=0
  const blocks=packed[at++], roofs=[], roofIndices=[], walls=[], facets=[], wallIndices=[]
  for(let i=0;i<blocks;i++) {
    const nRings=packed[at++], nPts=packed[at++], nTri=packed[at++]
    const bottom=packed[at++]*.00001
    const trailer=packed[at++]
    const style=trailer+(i*.61803398875)%1
    const rings=packed.subarray(at,at+nRings)
    at+=nRings
    const start=roofs.length/3
    for(let v=0;v<nPts;v++)roofs.push(packed[at++]*.0001,packed[at++]*.00001,packed[at++]*.0001)
    for(let t=0;t<3*nTri;t++)roofIndices.push(start+packed[at++])
    let count=0
    for(const size of rings) {
      for(let j=0;j<size;j++) {
        const p=(start+count+j)*3,q=(start+count+((j+1)%size))*3
        const x=roofs[p],z=roofs[p+2],xt=roofs[q],zt=roofs[q+2]
        const cap=roofs[p+1],end=roofs[q+1]
        const dx=xt-x,dz=zt-z, length=Math.hypot(dx,dz)
        if(length<.0001)continue
        const ix=walls.length/3
        walls.push(x,bottom,z, xt,bottom,zt, xt,end,zt, x,cap,z)
        const faceLight=.71+.23*(dx*.68-dz*.73)/length
        const width=length*1000, rise=(cap-bottom)*1000
        // Facade patterns are purely illustrative, never used as observations.
        const bays=width>2.6&&width<34?Math.round(width/(trailer?3.6:4.2)):0
        const floors=Math.max(1,Math.round((rise-.45)/3.28))
        facets.push(0,0,faceLight,style, bays,0,faceLight,style,
          bays,floors,faceLight,style, 0,floors,faceLight,style)
        wallIndices.push(ix,ix+1,ix+2,ix,ix+2,ix+3)
      }
      count+=size
    }
  }
  if(at!==packed.length)throw new Error('Incomplete building records')
  const shell = new T.BufferGeometry()
  shell.setAttribute('position',new T.Float32BufferAttribute(walls,3))
  shell.setAttribute('facade',new T.Float32BufferAttribute(facets,4))
  shell.setIndex(wallIndices)
  const wallMat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute vec4 facade;
      varying vec4 f;
      varying float distanceToView;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        distanceToView=-p.z;
        f=facade;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec4 f;
      varying float distanceToView;
      ${atmosphere}
      void main(){
        vec2 b=fract(f.xy);
        float visibility=1.-smoothstep(.22,1.6,distanceToView);
        float detail=1.-smoothstep(.06,.24,distanceToView);
        float trim=smoothstep(.915,.954,b.y);
        float house=floor(f.w);
        float seed=fract(f.w);
        float bay=fract(seed*16.71+dot(floor(f.xy),vec2(.642,.217)));
        vec3 paint=mix(vec3(.895,.824,.715),vec3(.736,.779,.774),seed);
        paint=mix(paint,vec3(.933,.934,.891),house*.55);
        vec3 accent=mix(vec3(.462,.59,.61),vec3(.70,.548,.4),fract(seed*7.283));
        float siding=house*detail*.07*pow(.5+.5*cos(118.*b.y),4.);
        float skirt=smoothstep(.264,.281,f.y);
        paint*=1.-siding;
        paint=mix(accent*.87,paint,skirt);
        paint=mix(paint,accent,.86*trim*visibility);
        paint*=1.-.16*smoothstep(.807,.911,b.y)*(1.-trim);
        float door=step(.89,bay)*step(f.y,.90);
        vec2 delta=abs(b-vec2(.5,mix(.551,.457,door)));
        vec2 opening=vec2(mix(.16+.051*seed,.116,door),mix(.166+.05*bay,.30,door));
        float frame=max(delta.x-opening.x,delta.y-opening.y);
        float sill=1.-smoothstep(.026,.044,frame);
        float pane=1.-smoothstep(-.012,.009,frame);
        float mullion=1.-smoothstep(.0,.018,min(delta.x,delta.y));
        float shade=.76+.36*fract(seed*4.49+bay*11.);
        vec3 glass=mix(vec3(.163,.209,.226),vec3(.446,.564,.599),smoothstep(.47,.76,b.y));
        glass=mix(glass*shade,accent*.74,door);
        glass=mix(glass,vec3(.79,.814,.79),.65*detail*mullion*(1.-door));
        vec3 color=mix(paint,vec3(.938,.92,.862),sill*detail);
        color=mix(color,glass,pane*visibility);
        color*=f.z*mix(.48,1.,smoothstep(.0,.40,f.y));
        gl_FragColor=vec4(aerial(mix(color*vec3(.28,.44,.54),color,natural),1.),1.);
      }`,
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
        xy=position.xz;
        slope=normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      varying vec3 slope;
      ${atmosphere}
      uniform sampler2D localAtlas;
      uniform sampler2D siteAtlas;
      uniform sampler2D roadAtlas;
      uniform bool closeup;
      uniform bool street;
      void main(){
        vec2 detail=(xy-vec2(-.54,.35))/vec2(.7,-.7);
        vec2 edge=min(detail,1.-detail);
        vec2 localUV=(xy-vec2(-1.2,.9))/vec2(1.8,-1.8);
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
function leafNoise(){
  // Three repeatable spatial frequencies keep leaf detail stable as the
  // camera moves. Mipmaps average it away before it would start shimmering.
  const size=128, pixels=new Uint8Array(size*size*4)
  let seed=56321
  for(const [channel,n] of [[0,12],[1,37],[2,128]]){
    const grid=Float32Array.from({length:n*n},()=>{
      seed=seed*16807%2147483647
      return seed/2147483647
    })
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      const x=i*n/size,z=j*n/size,u=Math.floor(x),v=Math.floor(z)
      const sample=(du,dv)=>grid[(u+du)%n+((v+dv)%n)*n]
      pixels[(i+j*size)*4+channel]=255*blend(
        blend(sample(0,0),sample(1,0),x-u),blend(sample(0,1),sample(1,1),x-u),z-v)
    }
  }
  const texture=new T.DataTexture(pixels,size,size)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.needsUpdate=true
  return texture
}

function crownGeometry(close,palm){
  const positions=[],normals=[],uv=[]
  if(palm) {
    // A tapered, curved blade. The highest fronds point up, while the older
    // ones hang beneath the crown. UVs run along and across each frond.
    const count=close?18:10, segments=close?6:2
    for(let j=0;j<count;j++){
      const age=j/(count-1),theta=j*2.39996
      const c=Math.cos(theta),s=Math.sin(theta)
      const point=(t,side)=>{
        const width=(.132+.034*Math.sin(theta*2))*Math.sin(Math.PI*t)**.52
        const r=t*(.67+.31*Math.sin(age*2.1))
        const bend=.105*t*t+side*width
        const h=(.51-age*1.46)*t+(.37+.13*age)*Math.sin(t*Math.PI)
        positions.push(r*c+bend*s,h,r*s-bend*c)
        uv.push(.01+.99*t,side)
      }
      for(let k=0;k<segments;k++){
        const a=k/segments,b=(k+1)/segments
        point(a,-1);point(a,1);point(b,1)
        point(a,-1);point(b,1);point(b,-1)
      }
    }
  }else{
    const ico=close?new T.DodecahedronGeometry(1,0):new T.IcosahedronGeometry(1,0)
    const p=ico.attributes.position
    // Overlapping, uneven volumes leave an irregular outline near the camera.
    // The far LOD uses a single smooth-shaded crown of the same height.
    function lobe(cx,cy,cz,rx,ry,rz){
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        positions.push(cx+x*rx,cy+y*ry,cz+z*rz)
        normals.push(x,y,z)
        uv.push(0,0)
      }
    }
    if(close){
      lobe(0,.05,0,.89,.96,.89)
      for(let j=0;j<10;j++){
        const theta=j*2.39996,r=j<6?.56:.39
        const h=j<6?-.23+.24*Math.sin(j*1.2):.37+.1*Math.sin(j)
        const width=.51+.061*Math.sin(j*2.5)
        lobe(r*Math.cos(theta),h,r*Math.sin(theta),width,width*1.19,width)
      }
    }else lobe(0,0,0,1.12,1.14,1.12)
    ico.dispose()
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(palm)geo.computeVertexNormals()
  else geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  return geo
}

function readPlants(bytes,uniforms) {
  const a=new Int16Array(bytes)
  if(a.length%5)throw new Error('Incomplete canopy records')
  uniforms.leaves={value:leafNoise()}
  const crownMaterial=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 sampleUV;
      varying vec3 lightData;
      varying vec2 blade;
      varying vec4 leaf;
      void main() {
        mat4 world=modelMatrix*instanceMatrix;
        vec2 center=world[3].xz;
        float seed=fract(dot(center,vec2(1823.7,9601.1)));
        float warp=sin(dot(position,vec3(11.,6.,15.))+seed*46.);
        vec3 shape=position*(1.+warp*.085);
        vec3 point=(world*vec4(shape,1.)).xyz;
        sampleUV=(mix(center,point.xz,.52)-vec2(-1.2,.9))/vec2(1.8,-1.8);
        vec3 n=normalize(mat3(world)*normal);
        float sun=dot(n,vec3(.39,.73,.56));
        float facing=abs(dot(n,normalize(cameraPosition-point)));
        lightData=vec3(.80+.36*sun+.115*position.y,seed,facing);
        leaf=vec4((point.xy+point.z*vec2(.61,-.68))*192.,
                  (point.zy+point.x*vec2(-.57,.82))*235.);
        blade=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform sampler2D localAtlas;
      uniform sampler2D leaves;
      ${atmosphere}
      varying vec2 sampleUV;
      varying vec3 lightData;
      varying vec2 blade;
      varying vec4 leaf;
      void main() {
        vec3 foliage=texture2D(localAtlas,sampleUV).rgb;
        vec3 pattern=.5*(texture2D(leaves,leaf.xy).rgb+texture2D(leaves,leaf.zw).rgb)-.5;
        float variation=dot(pattern,vec3(.715,.605,.774));
        float nearDetail=1.-smoothstep(.09,.38,1./gl_FragCoord.w);
        float rim=1.-smoothstep(.0,.61,lightData.z);
        if(blade.x>0.) {
          float slit=.68+.25*sin(137.*blade.x-abs(blade.y)*5.2);
          if(abs(blade.y)>mix(1.,slit,nearDetail))discard;
          variation+=.1*(1.-abs(blade.y));
        }else if(variation<-.56+nearDetail*(.31+.355*rim))discard;
        vec3 tone=mix(vec3(.127,.227,.097),vec3(.348,.406,.182),lightData.y);
        vec3 color=mix(tone,clamp(foliage,vec3(.07),vec3(.39,.48,.315)),.43);
        color*=lightData.x*(1.+variation*1.19);
        gl_FragColor=vec4(aerial(mix(color*vec3(.29,.49,.65),color,natural),1.),1.);
      }`,
    side:T.DoubleSide,
  })
  const trunkMaterial=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 lightData;
      void main(){
        vec3 n=normalize(mat3(instanceMatrix)*vec3(normal.x,0.,normal.z));
        lightData=vec2(.85+.36*dot(n,vec3(.39,0.,.56)),uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      ${atmosphere}
      varying vec2 lightData;
      void main(){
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
        const mesh=new T.InstancedMesh(geometry[k],k?crownMaterial:trunkMaterial,matrices.length/16)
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
    color:0x292d2f,transparent:true,opacity:.31,depthWrite:false
  }))
  group.scale.setScalar(.001)
  group.add(shafts,arms,conductors)
  return group
}
