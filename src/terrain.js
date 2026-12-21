import * as T from 'three'

// Metres converted to scene kilometres. Coordinates are west, north, east,
// south in the map's east / down-map axes. There is no vertical exaggeration.
const levels = {
  district: {box: [-18, -15, 10, 13], count: 321},
  approach: {box: [-12.5, -12, 3.5, 4], count: 193, grid: 'district', span: 31, order: -15},
  local: {box: [-1.2, -.9, .6, .9], count: 321, span: 4, order: -14},
  site: {box: [-.54, -.35, .16, .35], count: 257, span: 1.5, order: -13},
}

const clamp = (v,a,b) => Math.max(a,Math.min(b,v))
const blend = (a,b,t) => a + (b-a)*t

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
    uniforms:{atlas:{value:texture}, natural:{value:1}, range:{value:20}},
    vertexShader:`
      varying vec2 coords;
      varying vec3 slope;
      varying float depth;
      void main() {
        coords=uv;
        slope=normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        depth=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform float natural;
      uniform float range;
      varying vec2 coords;
      varying vec3 slope;
      varying float depth;
      void main() {
        vec3 raw=texture2D(atlas,coords).rgb;
        float v=dot(raw,vec3(.299,.587,.114));
        vec3 dark=mix(vec3(.015,.048,.075),vec3(.405,.518,.585),pow(v,1.65));
        float relief=clamp(dot(normalize(slope),vec3(.48,.8,.36))-.8,-.24,.24);
        vec3 c=mix(dark,raw,natural)*(1.+relief*.54);
        float haze=smoothstep(1.01,2.1,depth/range);
        vec2 edge=min(coords,1.-coords);
        float opacity=smoothstep(.0,.052,min(edge.x,edge.y));
        gl_FragColor=vec4(mix(c,vec3(.065,.135,.205),haze*.93),opacity);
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
  const objects={}, textures={}, pending={}, fields={}
  const loader=new T.TextureLoader()
  const detail=new T.Group()
  const uniforms={
    localAtlas:{value:null}, siteAtlas:{value:null},
    closeup:{value:false},natural:{value:1}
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
      if(name==='site')field('local').then(local=>site.userData.drape?.((x,z)=>
        x<spec.box[0]||x>spec.box[2]||z<spec.box[1]||z>spec.box[3]?local(x,z):elevation(x,z)))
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
  function update({camera,state,groundSpan}) {
    if(!ground.visible)return
    if(groundSpan<48)district()
    for(const name of ['approach','local','site']){
      const level=levels[name], [w,n,e,s]=level.box
      const dx=camera.position.x,dz=camera.position.z
      const reach=groundSpan*2.5
      const near=groundSpan<level.span&&dx>w-reach&&dx<e+reach&&dz>n-reach&&dz<s+reach
      if(near)ensure(name)
      const obj=objects[name]
      if(!obj)continue
      obj.visible=near
      if(!near)continue
      obj.material.uniforms.natural.value=state.daylight?1:state.page==='site'?.44:.045
      obj.material.uniforms.range.value=Math.max(.88,maps.area?.material.uniforms.range.value||groundSpan*1.54)
    }
    const show=!!objects.local?.visible&&state.buildings&&groundSpan<3.3&&
      (state.cam!=='top'||state.page==='site')
    if(show)ensureDetail()
    detail.visible=show
    if(show) {
      uniforms.localAtlas.value=textures.local
      uniforms.siteAtlas.value=textures.site||textures.local
      uniforms.closeup.value=!!objects.site?.visible
      uniforms.natural.value=objects.local.material.uniforms.natural.value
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
        facets.push(0,0,faceLight,trailer, bays,0,faceLight,trailer,
          bays,floors,faceLight,trailer, 0,floors,faceLight,trailer)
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
      uniform float natural;
      void main(){
        vec2 b=fract(f.xy);
        float visibility=1.-smoothstep(.22,1.6,distanceToView);
        float trim=1.-smoothstep(.0,.06,1.-b.y);
        float windowX=1.-smoothstep(.17,.20,abs(b.x-.5));
        float windowY=1.-smoothstep(.17,.21,abs(b.y-.54));
        vec3 paint=mix(vec3(.83,.797,.73),vec3(.83,.84,.81),f.w);
        vec3 color=mix(paint,vec3(.23,.30,.34),windowX*windowY*visibility);
        color=mix(color,vec3(.93),trim*.66*visibility);
        color*=f.z*mix(.65,1.,smoothstep(.0,.36,f.y));
        gl_FragColor=vec4(mix(color*vec3(.28,.44,.54),color,natural),1.);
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
      uniform float natural;
      uniform sampler2D localAtlas;
      uniform sampler2D siteAtlas;
      uniform bool closeup;
      void main(){
        vec2 detail=(xy-vec2(-.54,.35))/vec2(.7,-.7);
        vec2 edge=min(detail,1.-detail);
        vec2 localUV=(xy-vec2(-1.2,.9))/vec2(1.8,-1.8);
        vec3 raw=texture2D(localAtlas,localUV).rgb;
        if(closeup&&min(edge.x,edge.y)>.0)
          raw=mix(raw,texture2D(siteAtlas,detail).rgb,smoothstep(.0,.052,min(edge.x,edge.y)));
        float v=dot(raw,vec3(.299,.587,.114));
        vec3 shaded=mix(vec3(.016,.059,.096),vec3(.46,.55,.59),pow(v,1.45));
        float relief=clamp(dot(slope,vec3(.48,.8,.36))-.8,-.21,.18);
        gl_FragColor=vec4(mix(shaded,raw,natural)*(1.+relief*.64),1.);
      }`,
    side:T.DoubleSide,
  })
  return [new T.Mesh(shell,wallMat),new T.Mesh(roof,roofMat)]
}

// Repeated crown meshes are scaled individually to the measured height of
// each local maximum. The trunk and any fronds are representative geometry.
function readPlants(bytes,uniforms) {
  const a=new Int16Array(bytes)
  if(a.length%5)throw new Error('Incomplete canopy records')
  let nPalms=0
  for(let k=0;k<a.length;k+=5)if(a[k+3]>a[k+4]*4.3)nPalms++
  const crownMaterial=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 sampleUV;
      varying vec3 lightData;
      varying vec3 leaf;
      void main() {
        vec3 point=(instanceMatrix*vec4(position,1.)).xyz;
        vec2 center=instanceMatrix[3].xz;
        sampleUV=(mix(center,point.xz,.6)-vec2(-1.2,.9))/vec2(1.8,-1.8);
        float seed=fract(dot(center,vec2(1823.7,9601.1)));
        float sun=dot(normal,vec3(.48,.8,.36));
        lightData=vec3(.81+.35*sun+.12*position.y,seed,position.y);
        leaf=point*1600.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      uniform sampler2D localAtlas;
      uniform float natural;
      varying vec2 sampleUV;
      varying vec3 lightData;
      varying vec3 leaf;
      float fleck(vec3 p) {
        vec3 q=fract(floor(p)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main() {
        vec3 foliage=texture2D(localAtlas,sampleUV).rgb;
        vec3 tone=mix(vec3(.145,.227,.119),vec3(.322,.378,.198),lightData.y);
        float dapple=1.+.1*(fleck(leaf)-.5)+.18*(fleck(leaf*4.5)-.5);
        vec3 color=mix(tone,clamp(foliage,vec3(.07),vec3(.39,.48,.315)),.58)*lightData.x*dapple;
        gl_FragColor=vec4(mix(color*vec3(.29,.49,.65),color,natural),1.);
      }`,
    side:T.DoubleSide,
  })
  const canopy=new T.IcosahedronGeometry(1,0)
  const g=canopy.attributes.position
  for(let k=0;k<g.count;k++){
    const x=g.getX(k),y=g.getY(k),z=g.getZ(k)
    const d=1+.085*Math.sin(23*x-8*y+15*z)
    g.setXYZ(k,x*d,y*d,z*d)
  }
  canopy.computeVertexNormals()
  const crowns=new T.InstancedMesh(canopy,crownMaterial,a.length/5-nPalms)
  const stems=new T.InstancedMesh(new T.CylinderGeometry(1,1.3,1,5,1,true),new T.MeshBasicMaterial({color:0x615645}),a.length/5)
  // Silhouette of a palm crown for taller, narrow profiles.
  const fronds=[]
  for(let j=0;j<10;j++){
    const theta=j*2.39996
    const cos=Math.cos(theta),sin=Math.sin(theta)
    const bottom=j<5
    const mid=bottom?.35:.62,end=bottom?-.72:.12
    const tip=bottom?1:.82
    const p=(r,h,dx)=>[cos*r+dx*sin,h,sin*r-dx*cos]
    const l=p(.52,mid,-.17),r=p(.52,mid,.17),t=p(tip,end,.15)
    fronds.push(...p(0,0,0),...l,...r,...l,...t,...r)
  }
  const palm=new T.BufferGeometry()
  palm.setAttribute('position',new T.Float32BufferAttribute(fronds,3))
  palm.computeVertexNormals()
  const palms=new T.InstancedMesh(palm,crownMaterial,nPalms)
  const obj=new T.Object3D()
  let ni=0,pi=0
  function set(mesh,index,x,y,z,scaleX,scaleY,scaleZ,angle){
    obj.position.set(x,y,z)
    obj.scale.set(scaleX,scaleY,scaleZ)
    obj.rotation.y=angle
    obj.updateMatrix()
    mesh.setMatrixAt(index,obj.matrix)
  }
  for(let k=0;k<a.length;k+=5){
    const x=a[k]*.0001,y=a[k+1]*.00001,z=a[k+2]*.0001
    const h=a[k+3]*.0001,r=a[k+4]*.0001
    const angle=(k*4.377)%6.283
    const slender=h>r*4.3
    const rise=slender?h-r*.60:h*.68
    const radius=clamp(h*.017,.000085,.00024)
    set(stems,k/5,x,y+(rise-.00035)*.5,z,radius,rise+.00035,radius,angle)
    if(slender)set(palms,pi++,x,y+rise,z,r,r,r,angle)
    else {
      const size=Math.min(h*.415,r*1.26)
      set(crowns,ni++,x,y+h-size,z,r*1.1,size*1.1,r,angle)
    }
  }
  return [stems,crowns,palms]
}

