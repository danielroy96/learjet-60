import * as T from 'three'
import {Line2} from 'three/addons/lines/Line2.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'
import {LineGeometry} from 'three/addons/lines/LineGeometry.js'
import {sceneHeight,scaleLabel,local,clamp,rad,sample,parts,rangeStart,wxBounds,END} from './data.js'
import {isMRMS,mosaicCells} from './mrms.js'
import {echoMesh} from './echoMesh.js'
import {visibleLayer,visibleOpacity} from './visible.js'
import {places,surfaceKey,weatherImage} from './baseMap.js'
import {modelExtents,alignInset} from './inset.js'
import {learjet,setFlightPose} from './aircraft.js'
import {sliceCells,beamColor} from './radar.js'
import {siteModel} from './site.js'
import {focused,recoveryArea} from './recoveryArea.js'
import {createDeck,pilotCamera} from './deckModel.js'
import {inCockpit,seated,onDeck,headView} from './cockpit.js'
import {fromRoad,roadFrame} from './observer.js'
import {sinceContact} from './aftermath.js'
import {createTerrain} from './terrain.js'
import {photoTexture,sendPhoto} from './photoTexture.js'
import {createClouds} from './clouds.js'
import {horizonSky,sunVector} from './sky.js'
import {aimLight,gloomAt,lightShader,lightUniforms,sceneLight} from './sceneLight.js'
import {createFire} from './fire.js'
import {falling} from './falling.js'
import {cutScene} from './cutScene.js'
import {impactScene} from './crater.js'
import {createPace} from './pace.js'
import {linkShaders,prepareClipping,rest} from './readyShaders.js'
import {px,put,reveal,say} from './quietDom.js'
import {crater as footprint} from './craterProfile.js'
import {replayPoint,recordPoint,registeredPoint,IMPACT,showCrater,contactVelocity} from './impact.js'
import {createSmear} from './smear.js'
import {arrivalFrame,glidePose,mix,settledFrame,watchPose} from './arrival.js'
import {flightPose,useRoll} from './performance.js'
import {frameInsets,frameViewport,framingKey,framingPoints,groundRange,insetPosition} from './framing.js'
import {casesFor,showParts} from './drift.js'

const V=(...args)=>new T.Vector3(...args)
const xyz=(p,ground=false)=>{
 const [x,z]=local(p.lat,p.lon)
 return V(x,ground?0:sceneHeight(p),z)
}
function thick(points,color,width,opacity=1,dashed=false){
 const geo=new LineGeometry()
 geo.setPositions(points.flatMap(p=>p.toArray()))
 const mat=new LineMaterial({color,linewidth:width,transparent:true,opacity,dashed,dashSize:.14,gapSize:.115,depthWrite:false})
 const line=new Line2(geo,mat);line.computeLineDistances()
 return line
}
function surface(bounds,material,level){
 const [west,south,east,north]=bounds
 const [x,z]=local(north,west),[r,b]=local(south,east)
 // Squares, so that the parts under a finer map can be left out.
 const g=new T.PlaneGeometry(r-x,b-z,64,64)
 g.rotateX(-Math.PI/2)
 let mesh=new T.Mesh(g,material);mesh.position.set((x+r)/2,0,(z+b)/2)
 mesh.renderOrder=level;mesh.frustumCulled=false
 return mesh
}
function basemap(bounds,texture,level){
 // NAIP exports are in Web Mercator, while the canvas axes are linear in
 // latitude. Use the local expansion of the Mercator integral in normalized
 // UV space to avoid subtracting nearly equal values on the smallest tiles.
 const south=bounds[1]*rad,L=level?(bounds[3]-bounds[1])*rad:0,t=Math.tan(south)
 const projection=V(.5*t*L,(1+2*t*t)*L*L/6,t*(5+6*t*t)*L**3/24)
 const material=new T.ShaderMaterial({
  uniforms:{projection:{value:projection},bounds:{value:new T.Vector4(...bounds)},map:{value:texture},exposure:{value:0},range:{value:1},horizon:{value:0},...lightUniforms()},
  vertexShader:`varying vec2 coords;varying float d;
    void main(){coords=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform vec3 projection;uniform vec4 bounds;uniform sampler2D map;uniform float exposure;uniform float horizon;uniform float range;varying vec2 coords;varying float d;
    ${lightShader}
    void main(){
     float f=coords.y;
     vec3 powers=vec3(f,f*f,f*f*f);
     vec2 uvMap=vec2(coords.x,f*(1.+dot(projection,powers))/(1.+dot(projection,vec3(1.))));
     vec3 raw=texture2D(map,uvMap).rgb;
     float v=dot(raw,vec3(.299,.587,.114));
     float blue=smoothstep(.02,.15,raw.b-raw.r);
     vec3 land=mix(vec3(.012,.044,.072),vec3(.40,.51,.58),pow(max(0.,v),1.65));
     vec3 sea=vec3(.036,.116,.18)+raw*.055;
     vec3 c=mix(land,sea,blue);
     // USGS coverage ends offshore. Blend its no-data pixels into open water.
     c=mix(c,raw,exposure);
     // The archive switches mosaics across deep water. Keep the shallows,
     // then blend dark blue pixels and no-data into the same offshore tone.
     vec2 ll=mix(bounds.xy,bounds.zw,coords);
     float depth=smoothstep(-80.035,-79.897,ll.x);
     vec3 ocean=mix(vec3(.044,.132,.20),mix(vec3(.103,.274,.400),vec3(.061,.195,.306),depth),exposure);
     float deepBlue=smoothstep(.096,.225,raw.b-raw.r)*smoothstep(.016,.065,raw.b-raw.g);
     float waterEdge=smoothstep(-80.021,-80.001,ll.x)*smoothstep(26.39,26.53,ll.y);
     float offshore=max(mix(1.-smoothstep(.02,.10,v),1.-smoothstep(.18,.30,v),waterEdge),deepBlue);
     c=mix(c,ocean,offshore);
     float haze=d<=0.?1.:smoothstep(1.01,2.1,d/range);
     float level=hazeLevel(horizon);
     vec3 hazeTint=mix(vec3(.065,.135,.205),farTone(vec3(.70,.765,.79)),level);
     gl_FragColor=vec4(mix(underCloud(c),hazeTint,haze*mix(.93,1.,level)),1.);
    }`,
  depthWrite:false
 })
 if(!level){material.fragmentShader=material.fragmentShader.replace('float haze=','c=raw;float haze=')}
 return surface(bounds,material,level-20)
}
// Scale the opacity of an overlay without losing its original value.
function fade(root,k){
 root.traverse(({material:m})=>{
  if(!m||m.opacity===undefined)return
  m.userData.opacity??=m.opacity
  m.opacity=m.userData.opacity*k
 })
}
const clearGroup=g=>{g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});g.clear()}

export function createScene(container,data,state,request,context){
 const renderer=new T.WebGLRenderer({canvas:context.canvas,context,antialias:true,alpha:true,powerPreference:'high-performance'})
 // Reading the compiler's log waits for the compiler, so do it only in development.
 renderer.debug.checkShaderErrors=!!import.meta.env?.DEV
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','Interactive 3D view. Drag to orbit, shift-drag to pan and scroll to zoom.')
 canvas.tabIndex=0;container.prepend(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,2000)
 const jet=learjet(),ground=new T.Group(),route=new T.Group(),site=siteModel(),air=new T.Group()
 let deck,crater,veil,flash
 // Diffuse contact shading near the nose gives a depth cue over the road.
 // Keep it local to the last metres. The historical orthophoto already
 // contains shadows and there is no measured illumination at contact.
 const shade=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
  uniforms:{opacity:{value:0}},transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q; void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 q; uniform float opacity; void main(){float d=dot(q,q);gl_FragColor=vec4(.065,.07,.085,opacity*(.68*exp(-22.*d)+.32*exp(-230.*d)));}'
 }))
 shade.rotation.x=-Math.PI/2
 scene.add(shade)
 const sky=horizonSky()
 scene.add(ground,route,jet,site,air,sky)
 const light=new T.DirectionalLight(0xfff6e3,2.35)
 const fill=new T.HemisphereLight(0xf2f8ff,0x809bc0,1.74)
 light.position.set(-2,9,5);scene.add(light,light.target,fill)
 // The aircraft shades itself: engines on the fuselage, the tail on the fin.
 light.castShadow=true
 light.shadow.mapSize.set(2048,2048)
 light.shadow.bias=-.0026;light.shadow.radius=2.5;light.shadow.intensity=.8
 for(const part of jet.children)part.castShadow=part.receiveShadow=true
 function aimShadow(sun){
  const unit=jet.scale.x,view=light.shadow.camera
  light.target.position.copy(jet.position)
  light.position.copy(jet.position).addScaledVector(sun,20*unit)
  if(view.right!==9.7*unit){
   Object.assign(view,{left:-9.7*unit,right:9.7*unit,top:9.7*unit,bottom:-9.7*unit,near:9*unit,far:31*unit})
   view.updateProjectionMatrix()
  }
 }
 // The crater and the flight deck keep shadow settings of their own.
 function drawScene(){
  const map=renderer.shadowMap,saved=[map.enabled,map.type,map.autoUpdate,map.needsUpdate]
  map.enabled=true;map.type=T.PCFSoftShadowMap;map.autoUpdate=false;map.needsUpdate=jet.visible
  renderer.render(scene,camera)
  ;[map.enabled,map.type,map.autoUpdate,map.needsUpdate]=saved
 }
 // Scenery arrives while the replay runs. Link its shaders in the background and
 // send its photographs one at a time, so that no single frame pays for both.
 const moving=()=>state.playing||!!state.arrival||!!state.after?.playing
 let uploads=Promise.resolve()
 async function prepare(object,texture){
  await linkShaders(renderer,object,camera,scene,{shadows:true})
  if(!texture)return
  // Leave time for frames only while the picture moves.
  const turn=()=>rest(moving()?17:0)
  uploads=uploads.then(turn).then(()=>sendPhoto(renderer,texture,turn)).catch(()=>{})
  await uploads
 }
 const edge=new T.DirectionalLight(0xaccdff,2.35);edge.position.set(3,1,-4);scene.add(edge)
 const tints=[[light.color,0xf6f5f3],[fill.color,0xf5f5f6],[fill.groundColor,0x80807e],[edge.color,0xeeeef0]].map(([lamp,grey])=>[lamp,[lamp.clone(),new T.Color(grey)]])
 const grid=new T.GridHelper(180,90,0x60798f,0x496075)
 grid.position.y=-2.2;grid.material.transparent=true;grid.material.opacity=.2;air.add(grid)
 // Plain concrete around the parked aircraft, seen from its cockpit. It fades
 // into the haze of the sky and depicts no particular airport.
 const apron=new T.Mesh(new T.PlaneGeometry(600,600),new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   void main(){
    vec2 slab=q/7.5,width=fwidth(slab);
    vec2 joint=abs(fract(slab)-.5);
    vec2 line=smoothstep(.5-.006-width*1.2,vec2(.5),joint)*min(vec2(1.),.02/width);
    float detail=1.-smoothstep(.15,.6,max(width.x,width.y));
    float tone=.36+.035*(hash(floor(slab))-.5)*detail-.09*max(line.x,line.y);
    gl_FragColor=vec4(tone*vec3(.98,1.,1.01),.92*exp(-dot(q,q)/9500.));
    #include <colorspace_fragment>
   }`
 }))
 apron.rotation.x=-Math.PI/2;apron.position.y=-2.2;apron.visible=false;air.add(apron)
 let width=0,height=0,distance=1,base=1,az=0,el=0,zoom=1,viewKey='',pathKey='',wxKey='',pointer=new Map(),target=V(),offset=V()
 const maps={},labels=container.querySelector('.labels')
 const terrain=createTerrain({ground,maps,site,request,prepare})
 const clouds=createClouds({renderer,scene,request})
 const fire=createFire({renderer,request,ground(){
  const {elevation}=terrain.roadSurvey()
  return elevation&&((x,z)=>1000*elevation(x/1000,z/1000))
 }})
 const credit=container.querySelector('.credit')
 function ensureMap(k,level){
  if(maps[k])return
  const obj=basemap(data.bounds[k],null,level)
  obj.visible=false
  maps[k]=obj;ground.add(obj)
  photoTexture('./maps/'+k+'.webp').then(async tex=>{
   tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
   obj.material.uniforms.map.value=tex
   await prepare(obj,tex)
   obj.userData.ready=true
   request()
  }).catch(err=>console.warn('Basemap unavailable',k,err))
 }
 function label(className,html,button=false){
  let el=document.createElement(button?'button':'div');el.className='label '+className;el.innerHTML=html;labels.append(el)
  return el
 }
 const impact=label('impact','<i></i><span>Impact site</span>',true)
 impact.dataset.action='impact'
 // A separate optical inset keeps the scene's aircraft at 1:1 for every zoom.
 const reticle=label('road-reticle','<i></i>')
 reticle.hidden=true
 const dot=label('fix','<i></i>',true)
 dot.dataset.cam='follow';dot.title='View the aircraft at close range';dot.setAttribute('aria-label',dot.title)
 const leader=label('leader','')
 const controls=container.querySelector('.view'),tools=container.querySelector('.tools')
 const tag=label('zoom-card','<b>N722BD</b><span>MAGNIFIED</span>',true)
 tag.dataset.cam='follow';tag.title='Switch to the close-up follow camera'
 let detail,skipInset=false,framedArc=null
 function renderInset(small){
  if(!detail){
   const canvas=document.createElement('canvas')
   const context=canvas.getContext('webgl2',{antialias:true,alpha:true})
   if(!context){skipInset=true;tag.hidden=leader.hidden=true;return}
   canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();skipInset=true;request()})
   canvas.addEventListener('webglcontextrestored',()=>{skipInset=false;request()})
   const output=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true})
   output.setSize(340,188,false)
   tag.append(output.domElement)
   const airScene=new T.Scene(), viewpoint=new T.PerspectiveCamera(27,340/188,.01,100)
   const model=learjet()
   const [a,b]=[light.clone(),edge.clone()]
   a.intensity=b.intensity=2.35;a.castShadow=false
   a.position.sub(light.target.position).normalize().multiplyScalar(10);a.target.position.set(0,0,0)
   airScene.add(model,a,b,new T.HemisphereLight(0xfffffe,0x758dab,1.9))
   detail={model,airScene,viewpoint,output,corners:modelExtents(model)}
  }
  const {model,airScene,viewpoint,output}=detail
  model.userData.separate(showParts(state)?casesFor(state,data).filter(p=>p.release<=state.t).map(p=>p.id):[])
  model.quaternion.copy(jet.quaternion)
  alignInset(camera,jet,viewpoint,detail.corners,small?110/(79*.82):168/(111*.82))
  output.render(airScene,viewpoint)
 }
 const projected=data.rows.filter(p=>p.t>=64040).map(p=>xyz(p,true))
 const sitePath=new T.Group()
 const outline=thick(projected,0x081420,5,.88),line=thick(projected,0x65e0e3,2.5)
 outline.renderOrder=7;line.renderOrder=8
 sitePath.add(outline,line)
 const siteEnd=new T.Group()
 const endSegment=projected.filter(p=>p.length()<1.42)
 const endOutline=thick(endSegment,0x081420,5,.88),endLine=thick(endSegment,0x65e0e3,2.5)
 endOutline.renderOrder=7;endLine.renderOrder=8
 siteEnd.add(endOutline,endLine)
 scene.add(sitePath,siteEnd)
 const lastMark=label('last-mark','<i></i><span>Last fix</span>',true)
 lastMark.dataset.seek=END
 lastMark.title='Open the last archived position in Flight replay'
 const areaLines=new T.Group()
 const landingDot=label('area-landing','')
 let areaKey='',oldElevation
 scene.add(areaLines)
 function drawArea(){
  areaLines.visible=focused(state)
  if(!areaLines.visible)return reveal(landingDot,false)
  const {p,x,z,show,elevation,radius}=recoveryArea(state,data)
  const surface=terrain.areaSurface(p.id)
  const point=(x,z)=>V(x,(surface?.(x,z)??elevation)+.0001,z)
  const next=[p.id,state.run,show].join('/')
  if(next!==areaKey||oldElevation!==surface){
   areaKey=next;oldElevation=surface
   for(const line of areaLines.children){line.geometry.dispose();line.material.dispose()}
   areaLines.clear()
   const loop=Array.from({length:129},(_,i)=>{
    const a=i*Math.PI/64
    return point(p.x+radius*Math.cos(a),p.z+radius*Math.sin(a))
   })
   const draw=(pts,colour,width,order,opacity=1)=>{
    const line=thick(pts,colour,width,opacity)
    line.material.depthTest=false
    line.renderOrder=order
    areaLines.add(line)
   }
   draw(loop,0x0a1723,4,12,.82);draw(loop,0xffffff,1.8,13)
   if(show){
    const segment=Array.from({length:41},(_,i)=>point(p.x+(x-p.x)*i/40,p.z+(z-p.z)*i/40))
    draw(segment,0x0a1723,4.5,14,.9);draw(segment,0x7cf2ff,2.1,15)
   }
  }
  place(landingDot,point(x,z),show)
 }
 const pinAnchors=parts.map(()=>label('pin-anchor',''))
 const pins=parts.map(p=>{
  let el=label('pin',''+p.id,true);el.title=p.name;el.dataset.part=p.id;el.setAttribute('aria-label',p.id+' · '+p.name)
  return el
 })
 const cities=places.map(([name,lat,lon,lo,hi,cls])=>[label('place '+(cls||''),name),xyz({lat,lon},true),lo,hi])
 const flashEls=data.lightning.map(p=>[label('flash','ϟ'),xyz({lat:p[1],lon:p[2]},true),p[0]])
 const scale=container.querySelector('.scale'),legend=container.querySelector('.legend')
 const drift=falling({scene,data,state,jet,label,place,thick})
 const detailScene=cutScene(jet,air)
 const closing=contactVelocity(data.rows).map(v=>v/1000)
 // Build the crater while the page is idle. Its first use falls on the
 // frame of contact, where a pause to compile and upload would show.
 let craterStage=0,smear
 const idle=task=>window.requestIdleCallback?requestIdleCallback(task,{timeout:1500}):setTimeout(task,120)
 // Build the deck in steps, ahead of its first use where possible.
 const note=container.querySelector('#loading')
 let deckWork,deckLinked=false,deckReady=false,deckTimer=0,noted=false
 function prepareDeck(){
  deckWork??=(async()=>{
   await rest()
   deck=createDeck()
   // If a step fails, the deck still draws. It only starts less smoothly.
   await deck.prepare(renderer).catch(error=>console.warn('The cockpit could not be prepared ahead.',error))
   deckLinked=true
   request()
  })()
 }
 document.addEventListener('pointerover',e=>{if(e.target.closest?.('[data-cam=cockpit]'))prepareDeck()},{passive:true})
 function warmDeck(){
  // These pictures are drawn over by the frame that follows. In the view
  // outside, wait for a pause.
  if(deckLinked&&!deckReady&&(inCockpit(state)||!moving())){deckReady=deck.prime(renderer);request()}
  if(deckWork||deckTimer||moving()||state.page!=='flight'||state.cam!=='follow'||matchMedia('(pointer:coarse)').matches)return
  deckTimer=setTimeout(()=>idle(()=>{deckTimer=0;if(!moving()&&state.cam==='follow')prepareDeck()}),2500)
 }
 function warmCrater(){
  if(craterStage===0){
   // A pause close to the aircraft is a better time than the final minute.
   const paused=!moving()&&(state.cam==='follow'||state.cam==='cockpit')
   if(!(state.page==='flight'&&(state.t>END-60||paused)||fromRoad(state)))return
   craterStage=1
   idle(()=>{crater??=impactScene(container,renderer,state,terrain,request);craterStage=2;request()})
  }else if(craterStage===2){
   const {elevation,texture}=terrain.roadSurvey()
   if(!elevation||!texture)return
   craterStage=3
   idle(()=>crater.prepare().then(()=>{craterStage=4;request()}))
  }else if(craterStage===4){
   // The ordinary frame that follows clears this one before it is shown.
   craterStage=5
   crater.prime()
   // Compile the aircraft's materials for its last moments as well.
   idle(()=>linkShaders(renderer,scene,camera,scene,{shadows:true,planes:roadPlane}).then(()=>{craterStage=6;request()}))
  }else if(craterStage===6){
   craterStage=7
   overGround()
   idle(()=>{terrain.warm();fire.warm().then(()=>{craterStage=8;request()})})
  }else if(craterStage===8){
   craterStage=9
   fire.prime()
  }
  if(craterStage>=7&&!crater.debris.ready)crater.debris.prepare()
 }
 function over(layer,view){
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(layer,view)}
  finally{renderer.autoClear=clear}
 }
 // Keep the last cockpit frame to dissolve over the first outside frames.
 function holdFrame(arrival){
  const size=renderer.getDrawingBufferSize(new T.Vector2())
  const texture=new T.FramebufferTexture(size.x,size.y)
  const material=new T.ShaderMaterial({
   uniforms:{map:{value:texture},opacity:{value:1}},transparent:true,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 q; void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 q; uniform sampler2D map; uniform float opacity; void main(){gl_FragColor=vec4(texture2D(map,q).rgb,opacity);}'
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material),layer=new T.Scene()
  mesh.frustumCulled=false
  layer.add(mesh)
  renderer.copyFramebufferToTexture(texture)
  return {layer,material,arrival,dispose(){texture.dispose();material.dispose();mesh.geometry.dispose()}}
 }
 // The survey does not write depth, so cut the aircraft off at the road.
 const roadPlane=[new T.Plane(new T.Vector3(0,1,0),0)]
 function overGround(){
  renderer.clippingPlanes=roadPlane
  try{over(scene,camera)}finally{renderer.clippingPlanes=[]}
 }
 // Draw the aircraft without the rest of the scene.
 function alone(draw){
  const others=scene.children.filter(o=>o.visible&&o!==jet&&!o.isLight),shown=jet.visible
  for(const o of others)o.visible=false
  jet.visible=true
  draw()
  jet.visible=shown
  for(const o of others)o.visible=true
 }
 function blurred(action='draw'){
  smear??=createSmear(renderer)
  renderer.clippingPlanes=roadPlane
  try{smear[action](scene,camera,jet,closing)}finally{renderer.clippingPlanes=[]}
 }
 // The crater shares the depth of the scene below it. The aircraft follows,
 // and the road hides each part as it passes below the surface.
 function drawCrater(frame){
  crater.overlay(camera,frame,height)
  if(frame.entering)alone(state.dash&&fromRoad(state)?()=>blurred():overGround)
  // The fire has the depth of the scene around it. Clear the smoke close to
  // the camera as it moves in over the crater.
  if(state.after&&!state.measureCrater)fire.draw(camera,state.after.t,width,height,state.debrisView?0:46*frame.u,state.after.playing,renderer.getPixelRatio()/Math.min(2,window.devicePixelRatio))
  if(veil&&frame.veil>0){
   veil.material.uniforms.opacity.value=frame.veil
   over(veil.layer,camera)
  }
 }
 function orient(){
  camera.position.copy(target).addScaledVector(V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),distance)
  camera.near=Math.max(distance*.002,.000002);camera.far=distance*80+500
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function fit(points,margin=1.28,frame=''){
  let box=new T.Box3().setFromPoints(points)
  box.getCenter(target);distance=1;orient()
  const inv=camera.quaternion.clone().invert()
  const rr=points.map(p=>p.clone().sub(target).applyQuaternion(inv))
  const c=new T.Box3().setFromPoints(rr).getCenter(V())
  target.add(c.clone().applyQuaternion(camera.quaternion))
  for(const p of rr)p.sub(c)
  base=Math.max(...rr.map(u=>margin*Math.max(Math.abs(u.x)/camera.aspect,Math.abs(u.y))/Math.tan(18*rad)+u.z))
  if(frame){
   const focused=frame!=='overview'
   const insets=frameInsets(width,height,controls,tools,focused)
   const f=frameViewport(rr,width,height,insets,Math.max(base,focused?.98:0),camera.fov)
   target.add(V(f.x,f.y,0).applyQuaternion(camera.quaternion))
   base=f.distance
  }
 }
 function reset(){
  if(showCrater(state)&&crater){crater.reset();return}
  framedArc=null
  offset.set(0,0,0);zoom=1
  camera.fov=36
  camera.up.set(0,1,0)
  canvas.setAttribute('aria-label',seated(state)?
   'Illustrated view from a pilot seat. Drag to look around, scroll to zoom, and double-click or press Home to reset.':
   inCockpit(state)?
   'Simulated pilot view. Drag to look around, scroll to zoom, and double-click or press Home to reset.':
   fromRoad(state)?
   'Simulated roadside view. Drag to look around. Scroll to zoom. Double-click or press Home to reset.':
   'Interactive 3D view. Drag to orbit, shift-drag to pan and scroll to zoom.')
  const isSite=state.page==='site',model=state.page==='aircraft'
  if(model&&!seated(state)){
   az=state.cam==='side'?-Math.PI/2:state.cam==='front'?Math.PI:-2.22
   el=state.cam==='top'?89.99*rad:state.cam==='side'||state.cam==='front'?.02:.33
   base=Math.max(21,34/camera.aspect);target.set(0,.5,0)
   if(state.cut){
    if(state.cam==='orbit'){
     const fin=state.component==='fin'
     az=fin?1.19:-1.15;el=fin?(state.cut===7?-1.24:.54):.84
    }
    if(state.cam==='side'&&state.component==='fin')az=Math.PI/2
    if(state.cam==='front')az=0
    if(state.cam==='top'&&state.cut===7)el=-89.99*rad
   }else if(state.cam==='orbit'&&state.component==='elevator'){
    az=-.87;el=.83;base=Math.max(10,13/camera.aspect);target.set(0,1.53,7.14)
   }else if(state.cam==='orbit'&&['fin','fins'].includes(state.component)){
    az=.98;el=-.73;base=Math.max(8,10/camera.aspect);target.set(.5,.3,6.94)
   }
  }else if(fromRoad(state)||onDeck(state)){
   az=el=0;base=1
   target.set(0,0,0)
  }else if(isSite){
   az=state.cam==='top'?0:-.26;el=state.cam==='top'?1.5707:.85
   if(focused(state)){
    const {p,show,x,z,elevation}=recoveryArea(state,data)
    target.set(show?(p.x+x)/2:p.x,elevation,show?(p.z+z)/2:p.z)
    const reach=show?Math.hypot(x-p.x,z-p.z):0
    base=Math.max(.275,.25/camera.aspect,(reach+.11)*2.55/Math.min(1,camera.aspect))
    if(state.cam!=='top'){el=.86;az=-.32}
   }else if(state.close){
    target.set(-.216,0,-.027);base=Math.max(.91,1.21/camera.aspect)
    if(state.cam==='street'){
     target.set(.001,.001,-.005);az=.12;el=.225;base=.117
    }
   }else{
    fit([V(-4.76,0,-7.95),V(1.78,0,.63),V(1.78,0,-7.95),V(-4.76,0,.63)],width<600?1.38:1.22)
   }
  }else{
   let top=state.cam==='top'
   az=top?0:state.range===3?-.42:-.32;el=top?1.5707:state.range===3?.84:.67
   if(isMRMS(state)&&state.echo&&!top&&state.curtain)el=.54
   if(state.cam==='follow'){
    el=.68;az=-.12;base=width<600?.063:.053
    if(showParts(state)){
     // Fix the observer in world axes once at the chosen release. Look aft
     // over the tail (or under the belly for fin skins) as the jet moves on.
     const release=casesFor(state,data)[state.piece-1].release
     const pose=flightPose(data,release,useRoll(state))
     const q=new T.Euler(pose.slope*rad,-pose.track*rad,-pose.bank*rad,'YXZ')
     const fin=[2,4,7].includes(state.piece)
     const ray=V(fin?.45:-.32,fin?-1:1,.83).applyEuler(q).normalize()
     az=Math.atan2(ray.x,ray.z);el=clamp(Math.asin(ray.y),.22,1.02)
     base=Math.max(.038,.038/camera.aspect)
    }
   }
   else if(state.partSpan==='focus'){
    const {aircraft,pieces,azimuth,bounds}=framingPoints(state,data)
    framedArc=Array.from({length:33},(_,i)=>xyz(sample(data.rows,bounds[0]+(bounds[1]-bounds[0])*i/32),top))
    if(!top){az=azimuth;el=.57}
    const pts=[...aircraft,...pieces].map(([x,y,z])=>V(x,top?0:y,z))
    fit(pts,1.44,framingKey(state))
   }
   else {
    const pts=data.rows.filter(p=>p.t>=rangeStart(state)).map(p=>xyz(p,top&&state.cam==='top'))
    pts.unshift(xyz(sample(data.rows,rangeStart(state)),top&&state.cam==='top'))
    if(state.page==='weather'&&!top){
     const projected=pts.map(p=>V(p.x,0,p.z))
     pts.push(...projected)
    }
    if(state.page==='fragments'){
     for(const part of parts)pts.push(V(part.x,0,part.z))
     for(const trial of casesFor(state,data)){
      const [,x,y]=trial.path.at(-1)
      pts.push(V(x/1000,0,-y/1000))
     }
    }
    pts.push(V());fit(pts,width<600?1.39:1.35,framingKey(state))
   }
  }
  request()
 }
 function makeRoute(){
  clearGroup(route)
  const start=rangeStart(state)
  const list=[sample(data.rows,start),...data.rows.filter(p=>p.t>start)]
  const register=state.page==='flight'||state.page==='fragments'
  const placed=register?list.map(p=>registeredPoint(data.rows,p)):list
  const pts=placed.map(p=>xyz(p)),floor=placed.map(p=>xyz(p,true))
  const track=thick(pts,0xffb54c,3.2),glow=thick(pts,0xff9f32,9,.14)
  const back=thick(pts,0x1c1511,5.5,.59)
  back.renderOrder=4;route.add(back)
  const drop=thick(floor,0xffcb7b,1.65,.89,true)
  drop.material.dashSize=drop.material.gapSize=[6,.9,.24,.12][state.range]
  route.add(track,glow,drop)
  if(state.page==='flight'||state.page==='fragments'){
   const projected=thick([pts.at(-1),xyz(replayPoint(data.rows,IMPACT))],0x87e6ec,2.5,1,true)
   projected.material.dashSize=.009
   projected.material.gapSize=.006
   projected.renderOrder=7
   route.add(projected)
  }
  track.renderOrder=6;glow.renderOrder=5;drop.renderOrder=2
  let vec=[],rgba=[],ids=[]
  for(let i=0;i<pts.length;i++){
   vec.push(...pts[i].toArray(),...floor[i].toArray())
   rgba.push(1,.47,.075,.285,1,.34,.03,.018)
   const k=2*i
   if(i)ids.push(k-2,k-1,k,k-1,k,k+1)
  }
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vec,3));g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setIndex(ids)
  const curtain=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}))
  route.add(curtain)
  let lines=[]
  for(let t=END-2.75;t>=start;t-=[180,60,15,5][state.range]){
   const p=(register?replayPoint:recordPoint)(data.rows,t);lines.push(xyz(p),xyz(p,true))
  }
  const poles=new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0xffd292,transparent:true,opacity:.29,depthWrite:false}))
  route.add(poles)
  // Observation markers stay at the unmodified coordinates.
  const dots=new T.Points(new T.BufferGeometry().setFromPoints(list.map(p=>xyz(p))),new T.PointsMaterial({transparent:true,color:0xffefd0,size:5*renderer.getPixelRatio(),sizeAttenuation:false,depthWrite:false}))
  dots.renderOrder=7;route.add(dots)
  let section
  if(isMRMS(state)&&state.echo){
   section=echoMesh(data,state.echo)
   section.renderOrder=1;route.add(section)
  }else if(state.page==='weather'){
   const vs=[],shade=[],index=[]
   const cells=isMRMS(state)?mosaicCells(data,start):sliceCells(data,start)
   for(const {p,q,y0,y1,z} of cells){
    const color=new T.Color(beamColor(z))
    const k=vs.length/3
    vs.push(p[0],y0,p[1],p[0],y1,p[1],q[0],y1,q[1],q[0],y0,q[1])
    for(let i=0;i<4;i++)shade.push(color.r,color.g,color.b,Math.min(.84,.34+z/95))
    index.push(k,k+1,k+2,k,k+2,k+3)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(vs,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(shade,4))
   geo.setIndex(index)
   section=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}))
   section.renderOrder=1;route.add(section)
  }
  route.userData={dots,poles,curtain,track,glow,drop,section}
 }
 let weather
 function updateWeather(){
  const key=surfaceKey(state,data)
  if(wxKey===key)return
  wxKey=key
  if(weather){ground.remove(weather);weather.material.map.dispose();weather.material.dispose();weather.geometry.dispose();weather=null}
  if(!key)return
  const {buf,width,height}=weatherImage(data,state,key)
  const tex=new T.DataTexture(buf,width,height);tex.flipY=true;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
  weather=surface(wxBounds,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),-1)
  ground.add(weather)
 }

 const locator=new T.Group()
 const spoke=new T.Line(new T.BufferGeometry().setFromPoints([V(),V()]),new T.LineDashedMaterial({
  color:0xf6ffff,transparent:true,opacity:.96,depthWrite:false,dashSize:.15,gapSize:.08
 }))
 spoke.renderOrder=8;spoke.frustumCulled=false
 const centre=new T.Mesh(new T.SphereGeometry(1,12,10),
  new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}))
 centre.renderOrder=10
 const rim=new T.Mesh(centre.geometry,new T.MeshBasicMaterial({color:0x091b28,transparent:true,depthWrite:false}))
 rim.renderOrder=9
 locator.add(spoke,centre,rim);scene.add(locator)
 const stem=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(0,1,0)]),new T.LineBasicMaterial({color:0xffe6b6,transparent:true,opacity:.75,depthWrite:false}))
 const ring=new T.Mesh(new T.RingGeometry(.74,1,48),new T.MeshBasicMaterial({color:0xffc167,transparent:true,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;scene.add(stem,ring)
 const projection=V()
 function onScreen(point,dx=0,dy=0){
  const p=projection.copy(point).project(camera)
  if(Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&Math.abs(p.z)<1)return {left:(p.x+1)*width/2+dx,top:(1-p.y)*height/2+dy}
 }
 function settle(el,at){
  if(at){put(el,'left',px(at.left));put(el,'top',px(at.top))}
  reveal(el,!!at)
  return at
 }
 function place(el,point,show,dx,dy){return settle(el,show?onScreen(point,dx,dy):undefined)}
 const pace=createPace(),began=performance.now()
 const busy=()=>performance.now()-began<3000||!!deckWork&&!(deckReady||deckLinked&&!inCockpit(state))||craterStage>0&&craterStage<9
 function draw(){
  const ratio=Math.min(2,window.devicePixelRatio),drawn=Math.max(Math.min(ratio,.8),ratio*pace(document.timeline?.currentTime??performance.now(),busy()?moving()&&null:moving()))
  if(renderer.getPixelRatio()!==drawn)renderer.setPixelRatio(drawn)
  warmDeck()
  const arrival=showCrater(state)?state.arrival:null
  if(veil&&veil.arrival!==arrival){veil.dispose();veil=null}
  if(arrival&&inCockpit(state)&&!veil){
   paint(null,true)
   veil=holdFrame(arrival)
  }
  paint(arrival)
 }
 let gliding=null,settled=false,inspected=false,overlays=1,start
 function paint(arrival,inside=false){
  const w=container.clientWidth,h=container.clientHeight
  if(!w||!h)return
  const controlBoxes=showParts(state)||state.partSpan==='focus'?[controls,tools,legend].map(el=>({
   left:el.offsetLeft,right:el.offsetLeft+el.offsetWidth,top:el.offsetTop,bottom:el.offsetTop+el.offsetHeight
  })):[]
  const controlBottom=controls.offsetTop+controls.offsetHeight+7
  const controlRight=controls.offsetLeft+controls.offsetWidth+7
  if(state.t>END)container.style.setProperty('--view-bottom',controlBottom+'px')
  if(width!==w||height!==h){
   width=w;height=h;camera.aspect=w/h
   renderer.setSize(w,h,false);viewKey=''
  }
  const inspecting=showCrater(state)&&!arrival&&!inside
  if(!arrival&&gliding){
   gliding=null
   settled=showCrater(state)
  }
  if(inspected&&!inspecting&&!arrival){
   inspected=false
   camera.fov=36
   camera.clearViewOffset()
  }
  if(inspecting){
   crater??=impactScene(container,renderer,state,terrain,request)
   if(viewKey!=='crater'){
    // An arrival has already brought the camera to this pose.
    if(!settled)crater.reset()
    settled=false
    viewKey='crater'
    canvas.setAttribute('aria-label','Model of the impact crater. Drag to orbit, shift-drag to pan and scroll to zoom out over the neighbourhood. Press Home to reset.')
   }
  }
  if(state.page==='flight'&&state.t>END-2)terrain.roadSurvey()
  warmCrater()
  const model=state.page==='aircraft',isSite=state.page==='site',flight=!model&&!isSite
  const sim=state.page==='fragments'
  const road=fromRoad(state)&&!inspecting,parked=seated(state),cockpit=parked||inCockpit(state)&&!arrival&&!inspecting
  const vk=[state.page,state.cam,cockpit&&state.deckView,cockpit&&state.deckRight,road&&(state.dash?'dash':state.south),road&&state.trackJet,road&&state.levelRoad,state.range,state.cut,framingKey(state),!!(isMRMS(state)&&state.echo&&state.curtain),state.close,focused(state)&&state.part,focused(state)&&state.siteFit,state.compare?'comparison':state.run,state.component,showParts(state)&&state.cam==='follow'?state.piece+'-'+useRoll(state):''].join('/')
  if(!inspecting&&viewKey!==vk){viewKey=vk;reset()}
  const pathMode=state.range+'-'+state.page+(isMRMS(state)?'-mrms-'+state.echo+'-'+(data.mosaic?.grid?data.mosaic.index:'load'):'')
  if(pathKey!==pathMode){makeRoute();pathKey=pathMode}
  const display=state.page==='flight'||state.page==='fragments'||road
  const p=(display?replayPoint:recordPoint)(data.rows,state.t),pos=xyz(p)
  if(!model)detailScene.prepare(state,data)
  const selected=drift.prepare()
  const cut=model?detailScene.prepare(state,data):null
  grid.visible=!cut&&!parked
  apron.visible=parked
  if(cut){
   target.copy(cut.target)
   // Keep both the attachment point and moving part in frame without
   // changing the physical scale of either mesh.
   base=((state.component==='fin'?4.4:5)+cut.length*2.08)/Math.min(1,camera.aspect*1.05)
  }
  const count=container.querySelector('#release-count')
  if(count){
   const n=casesFor(state,data).filter(p=>p.release<=state.t).length
   const text='Simulation · '+n+' of 8 released'
   if(count.textContent!==text)count.textContent=text
  }
  const followingPiece=sim&&state.cam==='follow'&&selected
  const after=sim&&state.t>IMPACT
  distance=base/zoom
  const dt=followingPiece?state.t-casesFor(state,data)[state.piece-1].release:0
  if(followingPiece)distance*=1-.87*T.MathUtils.smoothstep(dt,.2,1.9)
  const center=followingPiece?pos.clone().lerp(followingPiece,T.MathUtils.smoothstep(dt,0,.20)):pos
  if(flight&&state.cam==='follow')target.copy(center)
  const flat=flight&&state.cam==='top'
  const pose=flight||road?flightPose(data,p.t,useRoll(state),flat&&!arrival,state.wingFit):null
  if(pose)setFlightPose(jet,pos,pose.track,pose.slope,pose.bank)
  let span,head
  if(cockpit){
   prepareDeck()
   head=headView(state,camera.aspect,zoom,offset.x,offset.y)
   if(parked){jet.position.set(0,0,0);jet.quaternion.identity()}
   pilotCamera(camera,jet,head,parked?1:.001)
   const ray=camera.getWorldDirection(V())
   az=Math.atan2(-ray.x,-ray.z);el=-Math.asin(ray.y)
   distance=.006
   span=.02
   scale.hidden=true
  }else if(road){
   const lens=roadFrame(state,p,camera.aspect,zoom,offset.x,offset.y,height)
   camera.position.fromArray(lens.eye)
   camera.rotation.set(lens.el,-lens.az,0,'YXZ')
   camera.fov=lens.fov
   az=-lens.az;el=-lens.el
   camera.near=.00012;camera.far=60
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   distance=camera.position.distanceTo(pos)
   const depth=-pos.clone().applyMatrix4(camera.matrixWorldInverse).z
   scale.hidden=depth<=0||Math.abs(pos.clone().project(camera).x)>1||Math.abs(pos.clone().project(camera).y)>1
   span=2*Math.max(.0001,depth)*Math.tan(camera.fov*rad/2)
   const fov=container.querySelector('#road-fov')
   if(fov)fov.textContent=Math.round(camera.fov)+'° vertical'
  }else{
   target.add(offset);orient();target.sub(offset)
   span=distance*.64984
  }
  let viewAz=az,viewEl=el,frame,flatLens=false
  if(arrival){
   crater??=impactScene(container,renderer,state,terrain,request)
   if(gliding!==arrival){
    gliding=arrival
    settled=true
    // Finish on the heading of the current view, to come straight in. The
    // roadside observers look along the road.
    start=road?{eye:camera.position.toArray(),az,el,fov:camera.fov,held:state.dash}:
     inCockpit(state)?{aim:pos.toArray(),az:-p.track*rad,el:.68,distance:.053,fov:36,moving:true}:
     {aim:target.clone().add(offset).toArray(),az,el,distance,fov:camera.fov,moving:state.cam==='follow'}
    crater.approach(road?state.south&&!state.dash?0:Math.PI:start.az)
   }
   // The dashcam's car drives on, and its camera keeps its direction.
   if(start.held)start.eye=camera.position.toArray()
   frame=arrivalFrame(arrival)
  }else if(inspecting)frame=settledFrame
  if(frame){
   const end=crater.pose(w,h)
   const to={...end,aim:end.aim.map(v=>v/1000),distance:end.distance/1000}
   const glide=arrival?glidePose(watchPose(start,{back:frame.back,model:arrival.model},Math.hypot(...closing),to.aim),to,frame):glidePose({...to,offset:0},to,settledFrame)
   inspected=true
   flatLens=end.flat
   distance=glide.distance;viewAz=glide.az;viewEl=glide.el
   camera.position.fromArray(glide.eye)
   camera.rotation.set(-viewEl,viewAz,0,'YXZ')
   camera.fov=glide.fov
   camera.near=Math.max(distance*(flatLens?.95:.002),.000002);camera.far=distance*80+500
   camera.setViewOffset(w,h,0,-glide.offset,w,h)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   span=2*distance*Math.tan(glide.fov*rad/2)
   if(arrival)jet.position.addScaledVector(V(...closing),arrival.model)
   crater.ruler(w,h)
  }
  terrain.setOpening(footprint.east/1000,footprint.south/1000,frame?.open>.4?mix(.005,.0095,frame.reveal):0,
   // The crater model is opaque out to this distance. See alpha in crater.js.
   frame?.open>.4?mix(.0054,.0228,frame.reveal):0)
  if(flat&&!arrival)pos.y=0
  const screenUnit=span/height
  const closeFlight=flight&&(state.cam==='follow'||inCockpit(state))
  const tight=flight&&state.partSpan==='focus'&&!flat&&!closeFlight
  const groundSpan=cockpit?Math.max(.24,2*pos.y):road?.24:closeFlight?Math.max(span,2*center.y):tight?Math.max(span,target.y*1.8):span
  // The crater view ends with the haze of the roadside view.
  const progress=frame?frame.back:0
  const hazeRange=mix(cockpit?Math.max(2,2.2*pos.y):road?.75:closeFlight?distance+center.y*1.8:groundRange(distance,target.y,el),flatLens?1e3:Math.max(.75,distance*1.6),progress)
  ground.visible=!model;air.visible=model;site.visible=isSite&&!road||flight&&!cockpit&&state.debris&&!sim
  site.userData.buildings.visible=span<3&&state.buildings
  site.userData.setStreet(isSite&&state.cam==='street')
  const nearArea=focused(state)&&span<.95
  const onlyEnd=state.close&&span<1.7
  sitePath.visible=isSite&&!road&&state.siteTrack&&!onlyEnd&&!focused(state)
  siteEnd.visible=isSite&&!road&&state.siteTrack&&onlyEnd
  jet.visible=model&&!parked||road||flight&&!cockpit&&!after&&screenUnit<.018
  shade.visible=!!(jet.visible&&!model&&!flat&&p.projected&&p.clearance<14)
  if(shade.visible){
   shade.position.set(0,0,-.0085).applyQuaternion(jet.quaternion).add(jet.position)
   shade.position.y=.00004
   shade.scale.setScalar(.006+p.clearance*.0009)
   shade.material.uniforms.opacity.value=.61*Math.pow(1-p.clearance/14,2.5)
  }
  route.visible=flight&&(!closeFlight||span>.22)
  const {dots,poles,curtain,drop,section}=route.userData
  dots.material.size=5*renderer.getPixelRatio()
  const radar=section&&(state.layer==='radar'||isMRMS(state))&&state.curtain&&!flat&&!closeFlight
  if(section)section.visible=!!radar
  const nearest=data.mosaic?.nearest
  locator.visible=!!(radar&&nearest)
  if(locator.visible){
   const [x,z]=local(nearest.lat,nearest.lon)
   const q=centre.position.set(x,nearest.msl-.0051816,z)
   const size=screenUnit*camera.position.distanceTo(q)/Math.max(.001,distance)
   centre.scale.setScalar(size*3.8)
   rim.position.copy(q);rim.scale.setScalar(size*5.3)
   const g=spoke.geometry,where=g.getAttribute('position')
   where.setXYZ(0,pos.x,pos.y,pos.z)
   where.setXYZ(1,q.x,q.y,q.z);where.needsUpdate=true
   const lengths=g.getAttribute('lineDistance')
   if(!lengths)spoke.computeLineDistances()
   else {lengths.setX(1,q.distanceTo(pos));lengths.needsUpdate=true}
  }
  route.scale.y=flat?.00001:1
  const shown=arrival?frame.veil:inspecting?0:1
  dots.visible=state.points;curtain.visible=poles.visible=state.curtain&&!flat&&!sim&&!radar;drop.visible=!flat&&state.curtain&&!sim
  stem.visible=ring.visible=flight&&!flat&&state.curtain&&route.visible&&!sim
  stem.position.set(pos.x,0,pos.z);stem.scale.y=pos.y;ring.position.set(pos.x,.0001,pos.z);ring.scale.setScalar(screenUnit*5)
  // The flight's own annotations leave as the camera moves to the site.
  if(shown!==overlays){
   overlays=shown
   for(const o of [route,stem,ring,site])fade(o,shown)
  }
  if(shown<1)fade(route,shown)
  if(!shown){
   for(const o of [route,stem,ring,site,sitePath,siteEnd,locator])o.visible=false
   drift.hide()
  }
  if(inspecting)jet.visible=shade.visible=false
  if(model){
   jet.position.set(0,0,0);jet.scale.setScalar(1);jet.userData.pose(0,0)
   jet.userData.highlight(cut?'':state.component)
  }else if(flight||road){
   const label=container.querySelector('#pose-mode span')
   if(label){
    label.parentElement.hidden=after||!!followingPiece&&state.t>casesFor(state,data)[state.piece-1].release+1
    const caption=pose.estimated?(pose.constrained?'Site fit · ':'Modelled bank · ')+Math.round(Math.abs(pose.bank))+'° '+(Math.abs(pose.bank)>.5?(pose.bank>=0?'R':'L'):''):'Flight path · No roll'
    if(label.textContent!==caption)label.textContent=caption
   }
  }
  const lit=Math.max(+state.daylight,progress)
  const level=clamp((.565-viewEl)/.29,0,1)
  const horizon=road||cockpit?mix(1,level,progress):model?0:lit*level
  sky.visible=horizon>0
  const sun=model?V(-2,9,5).normalize():isSite?sunVector():sunVector(state.t,p.lat,p.lon)
  aimShadow(sun)
  sky.material.uniforms.sun.value.copy(sun)
  sky.material.uniforms.clearDay.value=isSite&&!road&&!frame?horizon:0
  // Weather belongs to the views of the flight, the road and the crater. The
  // survey pages keep the light of their photographs.
  const weathered=model||isSite&&!road&&!frame?0:lit,gloom=parked?0:gloomAt(Math.max(0,camera.position.y))
  sceneLight.overcast.value=weathered
  sceneLight.gloom.value=gloom
  fire.light(camera,frame&&state.after?sinceContact(state):Infinity)
  const buffer=renderer.getDrawingBufferSize(new T.Vector2())
  aimLight(camera,buffer.x,buffer.y)
  if(!model){
   const all=['gulf','fl','zone','area','local']
   for(const [i,k] of all.entries()){
    let visible=groundSpan<[Infinity,620,189,48,3.2][i]
    if(visible&&!maps[k])ensureMap(k,i)
    const m=maps[k]
    if(!m)continue
    m.visible=visible&&!!m.userData.ready
    m.material.uniforms.exposure.value=mix(isSite?.44:.045,1,lit)
    m.material.uniforms.horizon.value=horizon
    m.material.uniforms.range.value=Math.max(horizon*.70,hazeRange)
   }
  }
  terrain.update({camera,state,groundSpan,horizon,lit,inspecting:!!frame})
  drawArea()
  const enabled=closeFlight&&!inspecting&&state.daylight&&(cockpit?state.deckClouds:state.clouds)
  const cloudView=clouds.update({camera,sun,distance,width,height,enabled,t:state.t})
  const dim=weathered*gloom
  light.intensity=(road?1.15:2.35-1.15*clouds.shade)*(1-.88*dim)
  fill.intensity=1.74*(1-.34*dim)
  edge.intensity=2.35*(1-.86*dim)
  // Thick cloud passes a neutral light, from every side.
  for(const [lamp,[clear,grey]] of tints)lamp.lerpColors(clear,grey,dim)
  jet.traverse(({material:m})=>{
   if(!m?.envMap)return
   m.userData.shine??=m.envMapIntensity
   m.envMapIntensity=m.userData.shine*(1-.72*dim)
  })
  const cloudText=container.querySelector('#cloud-state')
  if(cloudText&&!arrival){
   const text=!enabled?'Clouds · off':cloudView?'Modelled clouds · HRRR':clouds.status==='loading'?'Loading clouds…':clouds.status==='error'?'Clouds unavailable':distance>=2?'Zoom in for clouds':'Outside cloud grid'
   if(cloudText.textContent!==text)cloudText.textContent=text
   cloudText.dataset.status=cloudView?'visible':enabled?clouds.status:'off'
  }
  const attribution=inspecting?'Palm Beach County GIS · USGS · NTSB':model?'':groundSpan<31?'Palm Beach County GIS · USGS':groundSpan>620?'Natural Earth':'USGS / USDA · NAIP'
  const creditLine=visibleLayer(state)&&data.sunlit?.key?'NOAA GOES-19'+(state.visibleOpacity<100?' · '+attribution:''):attribution
  if(credit.textContent!==creditLine)credit.textContent=creditLine
  updateWeather()
  if(weather)weather.visible=!cockpit&&shown>0
  if(weather)weather.material.opacity=visibleLayer(state)?visibleOpacity(state):radar?.44:1
  if(weather)weather.material.opacity*=shown
  place(reticle,pos,road&&state.locateJet&&.0179/screenUnit<24)
  // A screen-sized map pin can obscure the radome during the last metres.
  const ip=place(impact,V(),!road&&!model&&!cockpit&&(!closeFlight||pos.y>.2)&&(!nearArea||state.part===8))
  const jp=place(dot,pos,flight&&span>.55&&!after)
  dot.classList.toggle('framed',tight&&.0179/screenUnit>=5)
  let card
  let detailed=false
  if(jp){
   const showDetail=!skipInset&&state.inset&&!closeFlight&&!(sim&&width<600)
   if(showDetail){
    detailed=true
    const small=width<=600
    tag.classList.toggle('compact',small)
    const half=small?56:85,reach=small?90:137
    const side=jp.left+reach+half>width-62?-1:1
    let x=sim?width-half-85:clamp(jp.left+side*reach,half+6,width-half-55)
    // Keep the title visible below the camera and scenario controls.
    const minY=Math.max(small?98:73,x-half<controlRight?controlBottom+(small?41:57):0)
    let y=clamp(sim?80:jp.top+(jp.top<115?79:-67),minY,height-90)
    if(Math.abs(jp.left-x)<half+16&&Math.abs(jp.top-y)<(small?56:72)){
     y=clamp(jp.top+(small?65:84),minY,height-90)
    }
    if(framedArc){
     const arc=framedArc.map(point=>{
      const v=point.clone().project(camera)
      return [(v.x+1)*width/2,(1-v.y)*height/2]
     })
     const spot=insetPosition(arc,controlBoxes,width,height)
     if(spot){x=spot.left;y=spot.top}
    }
    card=place(tag,pos,true,x-jp.left,y-jp.top)
    const a=Math.atan2(y-jp.top,x-jp.left)
    place(leader,pos,true)
    leader.style.width=Math.hypot(x-jp.left,y-jp.top)+'px'
    leader.style.transform='rotate('+a+'rad)'
    // Leave the inset on its last attitude while it fades.
    if(!arrival)renderInset(small)
   }
   impact.classList.toggle('near',!!ip&&Math.hypot(jp.left-ip.left,jp.top-ip.top)<26)
  }else impact.classList.remove('near')
  if(!detailed){reveal(tag,false);reveal(leader,false)}
  const kmPerPixel=screenUnit*(model?.001:1),km=kmPerPixel*74
  const unit=10**Math.floor(Math.log10(km)),length=unit*(km/unit>=5?5:km/unit>=2?2:1)
  const scaleWidth=length/kmPerPixel,smallView=window.innerWidth<=620
  if(showParts(state))controlBoxes.push({left:width-19-scaleWidth,right:width,top:height-(smallView?40:50),bottom:height})
  if(ip){
   const small=smallView,half=small?37:43
   const top=ip.top+(small&&!impact.classList.contains('near')?10:20)
   const bottom=top+(small?25:28)
   const right=controlBoxes.reduce((x,r)=>top<r.bottom&&bottom>r.top&&r.left>width/2?Math.min(r.left-5,x):x,width-4)
   const centre=clamp(ip.left,half+4,right-half)
   impact.lastElementChild.style.left='calc(50% + '+(centre-ip.left).toFixed(1)+'px)'
   controlBoxes.push({left:centre-half,right:centre+half,top,bottom})
  }
  const last=place(lastMark,projected.at(-1),siteEnd.visible&&span<1.6&&!((state.cam==='street')&&span<.15))
  const taken=[ip,jp,card,last].filter(Boolean)
  // Keep each leader anchored to the digitised location at every zoom.
  const occupied=[ip,jp,last].filter(Boolean)
  // The release diamond stays on the trajectory while the marker follows
  // the falling part. Reserve both at the tight scale.
  let release
  if(framedArc&&showParts(state)){
   const a=casesFor(state,data)[state.piece-1]
   const p=xyz(replayPoint(data.rows,a.release),flat).project(camera)
   if(Math.abs(p.z)<1)release={left:(p.x+1)*width/2,top:(1-p.y)*height/2}
  }
  if(showParts(state))taken.push(...drift.draw(flat,span,[ip,jp,release,card&&{...card,card:true}],width,height,controlBoxes))
  pins.forEach((el,i)=>{
   const part=parts[i],anchor=pinAnchors[i]
   el.classList.toggle('selected',state.part===part.id&&isSite)
   const elevation=focused(state)?terrain.areaSurface(part.id)?.(part.x,part.z)??0:0
   const here=parts[state.part-1]
   const inside=!nearArea||Math.hypot(here.x-part.x,here.z-part.z)<.25
   const src=(inside&&site.visible&&(!isSite||!state.close||span>1.4||Math.hypot(part.x,part.z)<.6&&state.cam!=='street'))&&onScreen(V(part.x,elevation,part.z))
   if(!src){reveal(anchor,false);reveal(el,false);return}
   let pt=src
   const overlaps=a=>occupied.some(b=>Math.hypot(a.left-b.left,a.top-b.top)<30)
   if(overlaps(pt)){
    const angles=[-2.25,-.8,.7,2.4,Math.PI,0,-Math.PI/2,Math.PI/2]
    search:for(let r of [31,49,65,82])for(let a of angles){
     const q={left:src.left+Math.cos(a)*r,top:src.top+Math.sin(a)*r}
     if(q.left<15||q.left>width-16||q.top<15||q.top>height-30||overlaps(q))continue
     pt=q;break search
    }
   }
   const dx=pt.left-src.left,dy=pt.top-src.top
   settle(anchor,pt===src?undefined:src)
   if(pt!==src){put(anchor,'width',px(Math.hypot(dx,dy)));anchor.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'}
   settle(el,pt)
   taken.push(pt);occupied.push(pt)
  })
  cities.forEach(([el,pt,lo,hi])=>{
   let loc=!road&&!model&&!cockpit&&state.labels&&span>lo&&span<hi&&onScreen(pt,0,el.classList.contains('airport')?17:0)
   if(loc&&(loc.left<44||loc.left>width-(loc.top<310?104:50)||loc.top<77||loc.top>height-64||taken.some(a=>Math.abs(a.left-loc.left)<(a===card?147:106)&&Math.abs(a.top-loc.top)<(a===card?75:39))))loc=null
   if(settle(el,loc))taken.push(loc)
  })
  flashEls.forEach(([el,pt,t])=>place(el,pt,flight&&!cockpit&&state.flashes&&state.t>=t&&state.t-t<=60))
  put(container.querySelector('.north'),'transform','rotate('+Math.round(-viewAz/rad*10)/10+'deg)')
  put(scale,'width',px(scaleWidth))
  say(scale,scaleLabel(length))
  const focus=frame?flatLens?'On ground':'At crater':cut?'At centre':followingPiece?'At fragment':closeFlight||road?'At aircraft':flat||isSite?'On ground':'At centre'
  if(scale.dataset.focus!==focus)scale.dataset.focus=focus
  if(inspecting)scale.hidden=false
  if(frame)jet.visible=false
  if(frame&&crater.stale)crater.prime()
  // The dashcam blurs the aircraft over its exposure. No nearer object crosses it.
  const dash=road&&state.dash,quick=dash&&!frame&&jet.visible&&state.t>END-1
  if(dash&&!smear&&state.t>END-60)alone(()=>blurred('warm'))
  if(smear&&!dash)smear.release()
  if(quick)jet.visible=false
  drawScene()
  if(quick)alone(()=>blurred())
  if(frame)drawCrater(frame)
  clearTimeout(flash)
  // Show the view outside until the deck is ready.
  const waiting=cockpit&&!deckReady
  if(waiting)say(note,'Preparing the cockpit…')
  if(waiting||noted)reveal(note,waiting)
  noted=waiting
  if(cockpit&&deckReady){
   const wait=deck.render(renderer,camera,jet,head,pose,parked?null:p,data,state,sun,parked?.2:Math.max(clouds.shade,dim))
   // Flashing readouts carry on while the replay is paused.
   if(wait&&!state.playing)flash=setTimeout(request,wait+4)
  }
 }
 function magnify(factor){
  if(showCrater(state))return crater?.magnify(factor)
  if(onDeck(state)){zoom=clamp(zoom*factor,.72,3.6);request();return}
  if(fromRoad(state)){
   zoom=clamp(zoom*factor,state.trackJet?.15:.8,state.trackJet?3:18)
   request();return
  }
  zoom=clamp(zoom*factor,state.cam==='follow'?.002:.43,state.page==='aircraft'?4:Math.min(1500,base/.022))
  request()
 }
 function move(dx,dy,pan){
  if(showCrater(state))return crater?.move(dx,dy,pan)
  if(onDeck(state)){
   const k=2*Math.tan(camera.fov*rad/2)/height
   const natural=headView(state,camera.aspect)
   offset.x=clamp(offset.x-dx*k,-1.46-natural.yaw,1.46-natural.yaw)
   offset.y=clamp(offset.y+dy*k,-1.05-natural.pitch,.44-natural.pitch)
  }else if(fromRoad(state)){
   const k=2*Math.tan(camera.fov*rad/2)/height
   offset.x-=dx*k/Math.max(.22,Math.cos(el))
   offset.y=clamp(offset.y+dy*k,-1.2,1.2)
  }else if(pan||state.cam==='top'&&state.page!=='aircraft'){
   let k=distance*.65/height
   offset.addScaledVector(V(Math.cos(az),0,-Math.sin(az)),-dx*k)
   offset.addScaledVector(V(Math.sin(az),0,Math.cos(az)),-dy*k/Math.max(.3,Math.sin(el)))
  }else{
   az-=dx*.007
   el=clamp(el+dy*.007,state.page==='aircraft'?-1.48:.06,1.5707)
  }
  request()
 }
 const pairs=()=>[...pointer.values()].map(p=>new T.Vector2(p.x,p.y))
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);pointer.set(e.pointerId,e);canvas.style.cursor='grabbing'})
 canvas.addEventListener('pointermove',e=>{
  const prev=pointer.get(e.pointerId)
  if(!prev)return
  let old=pairs();pointer.set(e.pointerId,e)
  if(pointer.size===2){
   let cur=pairs()
   magnify(cur[0].distanceTo(cur[1])/Math.max(1,old[0].distanceTo(old[1])))
   move((e.x-prev.x)/2,(e.y-prev.y)/2,true)
  }else move(e.x-prev.x,e.y-prev.y,e.shiftKey||e.buttons===2||e.buttons===4)
 })
 const stop=e=>{pointer.delete(e.pointerId);canvas.style.cursor='grab'}
 for(let ev of ['pointercancel','pointerup','lostpointercapture'])canvas.addEventListener(ev,stop)
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('wheel',e=>{e.preventDefault();magnify(Math.exp(clamp(-e.deltaY*.00185,-.45,.45)))},{passive:false})
 canvas.addEventListener('dblclick',reset)
 canvas.addEventListener('keydown',e=>{
  let ar={ArrowUp:[0,14],ArrowDown:[0,-14],ArrowLeft:[14,0],ArrowRight:[-14,0]}[e.key]
  if(ar){move(...ar,e.shiftKey);e.stopPropagation();e.preventDefault()}
  if(e.key==='+'||e.key==='=')magnify(1.25)
  if(e.key==='-')magnify(.8)
  if(e.key==='Home')reset()
 })
 new ResizeObserver(request).observe(container)
 function project(p,floor=false){
  const pos=xyz(p,floor||state.cam==='top').project(camera)
  if(Math.abs(pos.z)>=1)return null
  return [(pos.x+1)*width/2,(1-pos.y)*height/2]
 }
 // The aircraft and the sky appear in the first frame of every view.
 const ready=()=>{
  prepareClipping(renderer,camera,roadPlane)
  return Promise.all([prepare(jet),prepare(sky),prepare(shade)])
 }
 return {ready,draw,project,reset,magnify,north(){if(showCrater(state))return crater?.north();az=0;request()}}
}
