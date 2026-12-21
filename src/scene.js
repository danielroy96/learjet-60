import * as T from 'three'
import {Line2} from 'three/addons/lines/Line2.js'
import {LineMaterial} from 'three/addons/lines/LineMaterial.js'
import {LineGeometry} from 'three/addons/lines/LineGeometry.js'
import {sceneHeight,scaleLabel,local,clamp,rad,sample,parts,rangeStart,colors,irColors,wxBounds,radarIndex,scanNames,END} from './data.js'
import {learjet,setFlightPose} from './aircraft.js'
import {sliceCells,beamColor} from './radar.js'
import {siteModel} from './site.js'
import {createTerrain} from './terrain.js'
import {createClouds} from './clouds.js'
import {horizonSky,sunVector} from './sky.js'
import {falling} from './falling.js'
import {flightPose,useRoll} from './performance.js'
import {casesFor,showParts} from './drift.js'

const V=(...args)=>new T.Vector3(...args)
const xyz=(p,ground=false)=>{
 const [x,z]=local(p.lat,p.lon)
 return V(x,ground?0:sceneHeight(p),z)
}
const places=[
 ['West Palm Beach',26.7153,-80.0534,8,140],['Palm Beach',26.705,-80.037,3,21],['Greenacres',26.628,-80.15,2,76],['Lake Worth Beach',26.615,-80.056,5,70],['Palm Springs',26.636,-80.09,1,22],['Wellington',26.659,-80.246,8,105],['Royal Palm Beach',26.707,-80.23,7,60],['KDJT',26.683,-80.096,3,50,'airport'],['Boynton Beach',26.53,-80.077,20,120],['Jupiter',26.93,-80.103,25,150],['Boca Raton',26.36,-80.08,35,170],['Fort Lauderdale',26.121,-80.14,50,550],['Miami',25.765,-80.21,75,2400],['Naples',26.14,-81.8,75,700],['Fort Myers',26.64,-81.87,80,580],['Tampa',27.95,-82.46,140,2500],['Orlando',28.54,-81.38,240,1900],['Freeport',26.54,-78.7,130,850],['North Eleuthera · MYEH',25.475,-76.68,390,3500],['Austin · AUS',30.19,-97.67,250,3600,'airport'],['Houston',29.773,-95.369,250,3600],['New Orleans',29.95,-90.075,300,3600],['ATLANTIC OCEAN',26.643,-79.973,16,84,'water'],['LAKE OKEECHOBEE',26.94,-80.8,62,330,'water'],['GULF OF MEXICO',26.79,-90,500,4100,'water'],
 ['S Military Trail',26.63084,-80.11296,.1,1.5,'road'],['Canal',26.63331,-80.1144,.2,1.6],['School grounds',26.6321,-80.11626,.22,2.3],['10th Ave N',26.6295,-80.115,.25,2.6]
]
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
 const g=new T.PlaneGeometry(r-x,b-z)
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
  uniforms:{projection:{value:projection},bounds:{value:new T.Vector4(...bounds)},map:{value:texture},exposure:{value:0},range:{value:1},horizon:{value:0}},
  vertexShader:`varying vec2 coords;varying float d;
    void main(){coords=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform vec3 projection;uniform vec4 bounds;uniform sampler2D map;uniform float exposure;uniform float horizon;uniform float range;varying vec2 coords;varying float d;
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
     vec3 hazeTint=mix(vec3(.065,.135,.205),vec3(.70,.765,.79),horizon);
     gl_FragColor=vec4(mix(c,hazeTint,haze*mix(.93,1.,horizon)),1.);
    }`,
  depthWrite:false
 })
 if(!level){material.fragmentShader=material.fragmentShader.replace('float haze=','c=raw;float haze=')}
 return surface(bounds,material,level-20)
}
const clearGroup=g=>{g.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});g.clear()}

export function createScene(container,data,state,request){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 const canvas=renderer.domElement
 canvas.setAttribute('aria-label','Interactive 3D view. Drag to orbit, shift-drag to pan and scroll to zoom.')
 canvas.tabIndex=0;container.prepend(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,2000)
 const jet=learjet(),ground=new T.Group(),route=new T.Group(),site=siteModel(),air=new T.Group()
 const sky=horizonSky()
 scene.add(ground,route,jet,site,air,sky)
 const light=new T.DirectionalLight(0xfff6e3,2.35)
 light.position.set(-2,9,5);scene.add(light,new T.HemisphereLight(0xf2f8ff,0x809bc0,1.74))
 const edge=new T.DirectionalLight(0xaccdff,2.35);edge.position.set(3,1,-4);scene.add(edge)
 const grid=new T.GridHelper(180,90,0x60798f,0x496075)
 grid.position.y=-2.2;grid.material.transparent=true;grid.material.opacity=.2;air.add(grid)
 let width=0,height=0,distance=1,base=1,az=0,el=0,zoom=1,viewKey='',pathKey='',wxKey='',pointer=new Map(),target=V(),offset=V()
 const loader=new T.TextureLoader(),maps={},labels=container.querySelector('.labels')
 const terrain=createTerrain({ground,maps,site,request})
 const clouds=createClouds({renderer,scene,request})
 const credit=container.querySelector('.credit')
 function ensureMap(k,level){
  if(maps[k])return
  const tex=loader.load('./maps/'+k+'.webp',()=>{maps[k].userData.ready=true;request()})
  tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const obj=basemap(data.bounds[k],tex,level)
  maps[k]=obj;ground.add(obj)
 }
 function label(className,html,button=false){
  let el=document.createElement(button?'button':'div');el.className='label '+className;el.innerHTML=html;labels.append(el)
  return el
 }
 const impact=label('impact','<i></i><span>Impact site</span>',true)
 impact.dataset.action='impact'
 // A separate optical inset keeps the scene's aircraft at 1:1 for every zoom.
 const dot=label('fix','<i></i>',true)
 dot.dataset.cam='follow';dot.title='View the aircraft at close range';dot.setAttribute('aria-label',dot.title)
 const leader=label('leader','')
 const tag=label('zoom-card','<b>N722BD</b><span>MAGNIFIED</span>',true)
 tag.dataset.cam='follow';tag.title='Switch to the close-up follow camera'
 let detail
 function renderInset(){
  if(!detail){
   const output=new T.WebGLRenderer({antialias:true,alpha:true})
   output.setSize(340,188,false)
   tag.append(output.domElement)
   const airScene=new T.Scene(), viewpoint=new T.PerspectiveCamera(27,340/188,.01,100)
   const model=learjet()
   airScene.add(model,light.clone(),edge.clone(),new T.HemisphereLight(0xfffffe,0x758dab,1.9))
   detail={model,airScene,viewpoint,output}
  }
  const {model,airScene,viewpoint,output}=detail
  model.userData.separate(showParts(state)?casesFor(state,data).filter(p=>p.release<=state.t).map(p=>p.id):[])
  model.quaternion.copy(jet.quaternion)
  const ray=camera.position.clone().sub(jet.position).normalize()
  viewpoint.position.copy(ray.multiplyScalar(31+Math.min(11,Math.abs(model.rotation.x)*9)))
  viewpoint.lookAt(0,0,0)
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
 const pinAnchors=parts.map(()=>label('pin-anchor',''))
 const pins=parts.map(p=>{
  let el=label('pin',''+p.id,true);el.title=p.name;el.dataset.part=p.id;el.setAttribute('aria-label',p.name)
  return el
 })
 const cities=places.map(([name,lat,lon,lo,hi,cls])=>[label('place '+(cls||''),name),xyz({lat,lon},true),lo,hi])
 const flashEls=data.lightning.map(p=>[label('flash','ϟ'),xyz({lat:p[1],lon:p[2]},true),p[0]])
 const scale=container.querySelector('.scale')
 const drift=falling({scene,data,state,jet,label,place,thick})
 function orient(){
  camera.position.copy(target).addScaledVector(V(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el)),distance)
  camera.near=Math.max(distance*.002,.000002);camera.far=distance*80+500
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function fit(points,margin=1.28){
  let box=new T.Box3().setFromPoints(points)
  box.getCenter(target);distance=1;orient()
  const inv=camera.quaternion.clone().invert()
  const rr=points.map(p=>p.clone().sub(target).applyQuaternion(inv))
  const c=new T.Box3().setFromPoints(rr).getCenter(V())
  target.add(c.clone().applyQuaternion(camera.quaternion))
  base=Math.max(...rr.map(q=>{
   let u=q.clone().sub(c)
   return margin*Math.max(Math.abs(u.x)/camera.aspect,Math.abs(u.y))/Math.tan(18*rad)+u.z
  }))
 }
 function reset(){
  offset.set(0,0,0);zoom=1
  const isSite=state.page==='site',model=state.page==='aircraft'
  if(model){
   az=state.cam==='side'?-Math.PI/2:state.cam==='front'?Math.PI:-2.22
   el=state.cam==='top'?89.99*rad:state.cam==='side'||state.cam==='front'?.02:.33
   base=Math.max(21,34/camera.aspect);target.set(0,.5,0)
   if(state.cam==='orbit'&&state.component==='elevator'){
    az=-.87;el=.83;base=Math.max(10,13/camera.aspect);target.set(0,1.53,7.14)
   }else if(state.cam==='orbit'&&['fin','fins'].includes(state.component)){
    az=.98;el=-.73;base=Math.max(8,10/camera.aspect);target.set(.5,.3,6.94)
   }
  }else if(isSite){
   az=state.cam==='top'?0:-.26;el=state.cam==='top'?1.5707:.85
   if(state.close){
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
    pts.push(V());fit(pts,width<600?1.39:1.35)
   }
  }
  request()
 }
 function makeRoute(){
  clearGroup(route)
  const start=rangeStart(state)
  const list=[sample(data.rows,start),...data.rows.filter(p=>p.t>start)]
  const pts=list.map(p=>xyz(p)),floor=list.map(p=>xyz(p,true))
  const track=thick(pts,0xffb54c,3.2),glow=thick(pts,0xff9f32,9,.14)
  const back=thick(pts,0x1c1511,5.5,.59)
  back.renderOrder=4;route.add(back)
  const drop=thick(floor,0xffcb7b,1.65,.89,true)
  drop.material.dashSize=drop.material.gapSize=[6,.9,.24,.12][state.range]
  route.add(track,glow,drop)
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
   const p=sample(data.rows,t);lines.push(xyz(p),xyz(p,true))
  }
  const poles=new T.LineSegments(new T.BufferGeometry().setFromPoints(lines),new T.LineBasicMaterial({color:0xffd292,transparent:true,opacity:.29,depthWrite:false}))
  route.add(poles)
  const dots=new T.Points(new T.BufferGeometry().setFromPoints(pts),new T.PointsMaterial({color:0xffefd0,size:5*renderer.getPixelRatio(),sizeAttenuation:false,depthWrite:false}))
  dots.renderOrder=7;route.add(dots)
  let section
  if(state.page==='weather'){
   const vs=[],shade=[],index=[]
   for(const {p,q,y0,y1,z} of sliceCells(data,start)){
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
  const ir=state.layer==='infrared',index=ir?(state.t>=63977?1:state.t>=63677?0:-1):radarIndex(state.t)
  let key=(ir?'ir'+index:scanNames[index])||'off'
  if(!['flight','weather'].includes(state.page)||state.layer==='none'||index<0)key='off'
  if(wxKey===key)return
  wxKey=key
  if(weather){ground.remove(weather);weather.material.map.dispose();weather.material.dispose();weather.geometry.dispose();weather=null}
  if(key==='off')return
  const array=data.grids[key],buf=new Uint8Array(640*512*4)
  const palette=(ir?irColors:colors).map(c=>parseInt(c.slice(1),16))
  array.forEach((v,i)=>{
   const ix=ir?Math.floor((v+80)/10):Math.floor((v/2-10)/8)
   if(ix<0||v===127&&ir)return
   let c=palette[clamp(ix,0,7)]
   buf.set([c>>16,(c>>8)&255,c&255,ir?175:Math.min(204,75+ix*29)],4*i)
  })
  const tex=new T.DataTexture(buf,640,512);tex.flipY=true;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
  weather=surface(wxBounds,new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:T.DoubleSide}),-1)
  ground.add(weather)
 }

 const stem=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(0,1,0)]),new T.LineBasicMaterial({color:0xffe6b6,transparent:true,opacity:.75,depthWrite:false}))
 const ring=new T.Mesh(new T.RingGeometry(.74,1,48),new T.MeshBasicMaterial({color:0xffc167,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;scene.add(stem,ring)
 function place(el,point,show,dx=0,dy=0){
  if(show){
   let p=point.clone().project(camera)
   if(Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&Math.abs(p.z)<1){
    const left=(p.x+1)*width/2+dx,top=(1-p.y)*height/2+dy
    el.style.left=left.toFixed(1)+'px';el.style.top=top.toFixed(1)+'px'
    el.hidden=false
    return {left,top}
   }
  }
  el.hidden=true
 }
 function draw(){
  const w=container.clientWidth,h=container.clientHeight
  if(!w||!h)return
  if(width!==w||height!==h){
   width=w;height=h;camera.aspect=w/h
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio));renderer.setSize(w,h,false);viewKey=''
  }
  const model=state.page==='aircraft',isSite=state.page==='site',flight=!model&&!isSite
  const sim=state.page==='fragments'
  const vk=[state.page,state.cam,state.range,state.close,state.run,state.component,showParts(state)&&state.cam==='follow'?state.piece+'-'+useRoll(state):''].join('/')
  if(viewKey!==vk){viewKey=vk;reset()}
  const pathMode=state.range+'-'+(state.page==='weather')
  if(pathKey!==pathMode){makeRoute();pathKey=pathMode}
  const p=sample(data.rows,state.t),pos=xyz(p)
  const selected=drift.prepare()
  const count=container.querySelector('#release-count')
  if(count){
   const n=casesFor(state,data).filter(p=>p.release<=state.t).length
   const text='Simulation · '+n+' of 8 released'
   if(count.textContent!==text)count.textContent=text
  }
  const followingPiece=sim&&state.cam==='follow'&&selected
  const after=sim&&state.t>END
  distance=base/zoom
  const dt=followingPiece?state.t-casesFor(state,data)[state.piece-1].release:0
  if(followingPiece)distance*=1-.87*T.MathUtils.smoothstep(dt,.2,1.9)
  const center=followingPiece?pos.clone().lerp(followingPiece,T.MathUtils.smoothstep(dt,0,.20)):pos
  if(flight&&state.cam==='follow')target.copy(center)
  target.add(offset);orient();target.sub(offset)
  const span=distance*.64984
  const flat=flight&&state.cam==='top'
  if(flat)pos.y=0
  const screenUnit=span/height
  const closeFlight=flight&&state.cam==='follow'
  const groundSpan=closeFlight?Math.max(span,2*center.y):span
  ground.visible=!model;air.visible=model;site.visible=isSite||flight&&state.debris&&!sim
  site.userData.buildings.visible=span<3&&state.buildings
  site.userData.setStreet(isSite&&state.cam==='street')
  const onlyEnd=state.close&&span<1.7
  sitePath.visible=isSite&&state.siteTrack&&!onlyEnd
  siteEnd.visible=isSite&&state.siteTrack&&onlyEnd
  jet.visible=model||flight&&!after&&screenUnit<.018
  route.visible=flight&&(!closeFlight||span>.22)
  const {dots,poles,curtain,drop,section}=route.userData
  const radar=section&&state.layer==='radar'&&state.curtain&&!flat&&!closeFlight
  if(section)section.visible=!!radar
  route.scale.y=flat?.00001:1
  dots.visible=state.points;curtain.visible=poles.visible=state.curtain&&!flat&&!sim&&!radar;drop.visible=!flat&&state.curtain&&!sim
  stem.visible=ring.visible=flight&&!flat&&state.curtain&&route.visible&&!sim
  stem.position.set(pos.x,0,pos.z);stem.scale.y=pos.y;ring.position.set(pos.x,.0001,pos.z);ring.scale.setScalar(screenUnit*5)
  if(model){
   jet.position.set(0,0,0);jet.scale.setScalar(1);jet.userData.pose(0,0)
   jet.userData.highlight(state.component)
  }else if(flight){
   const pose=flightPose(data,p.t,useRoll(state),flat)
   setFlightPose(jet,pos,pose.track,pose.slope,pose.bank)
   const label=container.querySelector('#pose-mode span')
   if(label){
    label.parentElement.hidden=after||!!followingPiece&&state.t>casesFor(state,data)[state.piece-1].release+1
    const caption=pose.estimated?'Model bank · '+Math.round(Math.abs(pose.bank))+'° '+(Math.abs(pose.bank)>.5?(pose.bank>=0?'R':'L'):''):'Flight path · No roll'
    if(label.textContent!==caption)label.textContent=caption
   }
  }
  const horizon=state.daylight&&!model?clamp((.565-el)/.29,0,1):0
  sky.visible=horizon>0
  const sun=model?V(-2,9,5).normalize():isSite?sunVector():sunVector(state.t,p.lat,p.lon)
  light.position.copy(sun).multiplyScalar(10)
  sky.material.uniforms.sun.value.copy(sun)
  if(!model){
   const all=['gulf','fl','zone','area','local']
   for(const [i,k] of all.entries()){
    let visible=groundSpan<[Infinity,620,189,48,3.2][i]
    if(visible&&!maps[k])ensureMap(k,i)
    const m=maps[k]
    if(!m)continue
    m.visible=visible&&!!m.userData.ready
    m.material.uniforms.exposure.value=state.daylight?1:isSite?.44:.045
    m.material.uniforms.horizon.value=horizon
    m.material.uniforms.range.value=Math.max(horizon*.70,closeFlight?distance+center.y*1.8:distance)
   }
  }
  terrain.update({camera,state,groundSpan,horizon})
  const enabled=closeFlight&&state.daylight&&state.clouds
  const cloudView=clouds.update({camera,sun,distance,width,height,enabled,t:state.t})
  light.intensity=2.35-1.15*clouds.shade
  const cloudText=container.querySelector('#cloud-state')
  if(cloudText){
   const text=!enabled?'Clouds · off':cloudView?'Modelled clouds · HRRR':clouds.status==='loading'?'Loading clouds…':clouds.status==='error'?'Clouds unavailable':distance>=2?'Zoom in for clouds':'Outside cloud grid'
   if(cloudText.textContent!==text)cloudText.textContent=text
   cloudText.dataset.status=cloudView?'visible':enabled?clouds.status:'off'
  }
  const attribution=model?'':groundSpan<31?'Palm Beach County GIS · USGS':groundSpan>620?'Natural Earth':'USGS / USDA · NAIP'
  if(credit.textContent!==attribution)credit.textContent=attribution
  updateWeather()
  if(weather)weather.material.opacity=radar?.44:1
  const ip=place(impact,V(),!model)
  const jp=place(dot,pos,flight&&span>.55&&!after)
  let card
  tag.hidden=leader.hidden=true
  if(jp){
   const showDetail=state.inset&&!closeFlight&&!(sim&&width<600)
   if(showDetail){
    const small=width<600
    const half=small?56:85,reach=small?90:137
    const side=jp.left+reach+half>width-62?-1:1
    const x=sim?width-half-85:clamp(jp.left+side*reach,half+6,width-half-55)
    const y=sim?80:clamp(jp.top+(jp.top<115?79:-67),small?98:73,height-90)
    card=place(tag,pos,true,x-jp.left,y-jp.top)
    const a=Math.atan2(y-jp.top,x-jp.left)
    place(leader,pos,true)
    leader.style.width=Math.hypot(x-jp.left,y-jp.top)+'px'
    leader.style.transform='rotate('+a+'rad)'
    renderInset()
   }
   impact.classList.toggle('near',!!ip&&Math.hypot(jp.left-ip.left,jp.top-ip.top)<26)
  }else impact.classList.remove('near')
  const last=place(lastMark,projected.at(-1),siteEnd.visible&&span<1.6&&!((state.cam==='street')&&span<.15))
  const taken=[ip,jp,card,last].filter(Boolean)
  // Keep each leader anchored to the digitised location at every zoom.
  const occupied=[ip,jp,last].filter(Boolean)
  if(showParts(state))taken.push(...drift.draw(flat,span,[ip,jp,card&&{...card,card:true}],width,height))
  pins.forEach((el,i)=>{
   const part=parts[i],anchor=pinAnchors[i]
   el.classList.toggle('selected',state.part===part.id&&isSite)
   const src=place(anchor,V(part.x,0,part.z),site.visible&&(!isSite||span>1.4||Math.hypot(part.x,part.z)<.6&&state.cam!=='street'))
   if(!src){el.hidden=true;return}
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
   anchor.hidden=pt===src
   anchor.style.width=Math.hypot(dx,dy)+'px';anchor.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
   el.hidden=false;el.style.left=pt.left+'px';el.style.top=pt.top+'px'
   taken.push(pt);occupied.push(pt)
  })
  cities.forEach(([el,pt,lo,hi])=>{
   let loc=place(el,pt,!model&&state.labels&&span>lo&&span<hi,0,el.classList.contains('airport')?17:0)
   if(!loc)return
   if(loc.left<44||loc.left>width-(loc.top<310?104:50)||loc.top<77||loc.top>height-64||taken.some(a=>Math.abs(a.left-loc.left)<(a===card?147:106)&&Math.abs(a.top-loc.top)<(a===card?75:39)))el.hidden=true
   else taken.push(loc)
  })
  flashEls.forEach(([el,pt,t])=>place(el,pt,flight&&state.flashes&&state.t>=t&&state.t-t<=60))
  container.querySelector('.north').style.transform='rotate('+(-az/rad)+'deg)'
  let km=screenUnit*74
  let unit=10**Math.floor(Math.log10(km));let length=unit*(km/unit>=5?5:km/unit>=2?2:1)
  scale.style.width=(length/screenUnit)+'px'
  scale.textContent=scaleLabel(length)
  scale.dataset.focus=followingPiece?'At fragment':closeFlight?'At aircraft':flat||isSite?'On ground':'At center'
  renderer.render(scene,camera)
 }
 function magnify(factor){
  zoom=clamp(zoom*factor,state.cam==='follow'?.002:.43,state.page==='aircraft'?4:Math.min(1500,base/.022))
  request()
 }
 function move(dx,dy,pan){
  if(pan||state.cam==='top'&&state.page!=='aircraft'){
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
 return {draw,reset,magnify,north(){az=0;request()}}
}
