import * as T from 'three'
import {canvas,engrave,text,path,fill,gradient} from './deckCanvas.js'
import {main,lower,bay,pointerAngle,panelScale} from './deckLayout.js'
import {annunciatorRows,annunciatorBlock} from './deckArt.js'
import {rad} from './data.js'
import {shapes} from './deckShapes.js'

// The parts of the deck that move or light up. Every needle, switch lever,
// lamp and counter reads the same state object, described in deckState.js.
const lamps={green:['#7dffab','#27d768'],amber:['#ffd27a','#ff9d1c'],red:['#ff8a74','#ff2d1c'],white:['#ffffff','#e9e6da']}
const flat=name=>name.replace(/\n/g,' ')
function lamp(c,x,y,w,h,str,color,size=2.9){
 const [core,edge]=lamps[color]
 fill(c,x-w/2+.5,y-h/2+.5,w-1,h-1,gradient(c,x,y-h/2,h,[edge,core,edge]),.8)
 if(str)engrave(c,x,y,str,size,'#0b0d0c')
}

// A dark map the size of one panel's artwork, for the lamps on that panel.
export function lampMap([x,y,w,h],scale,paint){
 const [c,map]=canvas(Math.round(w*scale),Math.round(h*scale))
 c.scale(scale,scale);c.translate(-x,-y)
 fill(c,x,y,w,h,'#000')
 let drawn
 return {map,update(key,view){
  if(drawn===key)return
  drawn=key
  fill(c,x,y,w,h,'#000')
  if(view.enabled)paint(c,view)
  map.needsUpdate=true
 }}
}
export function paintBay(c,{s}){
 const [w,h]=bay.cap,on=(x,y,name)=>{const color=name&&s.annunciators[flat(name)];if(color)lamp(c,x,y,w,h,name,color)}
 bay.columns.forEach((x,i)=>bay.rows.forEach((y,j)=>on(x,y,annunciatorRows[j][i])))
 for(const side of [bay.left,bay.right])side.forEach((x,i)=>bay.blockRows.forEach((y,j)=>on(x,y,annunciatorBlock[i+3*j])))
 // A green bar over each active mode of the flight control panel.
 const at={HDG:[0,0],FLC:[2,0],ALT:[3,0],NAV:[0,1],VS:[3,1]},bar=(x,y)=>fill(c,x-3.8,y-9.4,7.6,2.4,'#59ff94',.4)
 for(const mode of s.modes){
  if(mode==='AP')bar(bay.centreKeys[2],bay.keyRows[1])
  else if(mode==='YD')bar(bay.centreKeys[1],bay.keyRows[1])
  else if(at[mode])bar(bay.keys[at[mode][0]],bay.keyRows[at[mode][1]])
 }
 if(!s.ground){const [x,y]=bay.display;c.beginPath();c.moveTo(x-8,y);c.lineTo(x-1,y-3);c.lineTo(x-1,y+3);c.closePath();c.fillStyle='#59ff94';c.fill()}
}
export function paintMain(c,{s,alerts,beat}){
 const [gx,gy]=main.gear
 for(const [a,b] of [[-10,-11],[-19,9],[1,9]]){
  if(s.moving)lamp(c,gx+a,gy+b-4.5,17,8.4,'UNSAFE','red',3)
  if(s.gear===1)lamp(c,gx+a,gy+b+4.5,17,8.4,'LOCKED DN','green',2.8)
 }
 if(alerts.pullUp){
  main.indicators.forEach(([x,y,w,h],i)=>{if(i%5===3)lamp(c,x,y,w-1,h-1,'PULL\nUP','red',3.4)})
  if(beat)for(const [x,y] of main.warnings)lamp(c,x,y-4.2,16,8.4,'WARN','red',3.6)
 }
 // The on-side sources carry a green mark on each EFIS control panel.
 for(const [x,y] of main.reversion)for(let i=0;i<4;i++)fill(c,x-27.5+i*18-5,y-3.6,10,1.7,'#59ff94',.4)
}
export function paintLower(c,{s}){
 for(const [x,y,name] of lower.toggles)if(name.startsWith('ignition')&&s.switches[name]===1)lamp(c,x,y-15.2,5.2,3.2,'','green')
}

// Small counters share one texture. Each has its own cell in panel units.
export function counterSheet(make){
 const width=1024,height=512,px=8
 const [c,map]=canvas(width,height)
 fill(c,0,0,width,height,'#000')
 const cells=[];let x=2,y=2,row=0,late=false
 const material=make({roughness:.12,env:.9,emissive:0xffffff,emissiveMap:map,emissiveIntensity:1})
 return {material,
  add(w,h,key,paint){
   const wide=Math.ceil(w*px),tall=Math.ceil(h*px)
   if(x+wide+2>width){x=2;y+=row+2;row=0}
   if(y+tall>height)throw Error('The counter sheet is full')
   cells.push({x,y,w,h,wide,tall,key,paint})
   const uv=[x/width,1-(y+tall)/height,(x+wide)/width,1-y/height]
   x+=wide+2;row=Math.max(row,tall)
   return uv
  },
  update(view){
   for(const cell of cells){
    const key=view.enabled?String(cell.key(view)):'off'
    if(cell.drawn===key)continue
    cell.drawn=key;late=true
    fill(c,cell.x,cell.y,cell.wide,cell.tall,'#000')
    if(!view.enabled)continue
    c.save();c.beginPath();c.rect(cell.x,cell.y,cell.wide,cell.tall);c.clip()
    c.translate(cell.x,cell.y);c.scale(px,px);cell.paint(c,key,view);c.restore()
   }
   if(late)map.needsUpdate=true
   late=false
  }
 }
}

// The compass drum is read on its near side, so the scale runs backwards.
export function compassDrum(){
 const [c,map]=canvas(320,164)
 let drawn
 return {map,update(heading){
  const at=Math.round(heading*2)/2
  if(at===drawn)return
  drawn=at
  fill(c,0,0,320,164,gradient(c,0,0,164,['#050607','#121417','#050607']))
  for(let a=0;a<360;a+=5){
   const d=((a-at+540)%360)-180
   if(Math.abs(d)>62)continue
   const x=160-182*Math.sin(d*rad),k=Math.cos(d*rad)
   path(c,[[x,150],[x,a%10?136:126]],'#d6d8d2',(a%10?2:3)*k)
   if(a%30===0){c.save();c.translate(x,88);c.scale(k,1);text(c,0,0,['N','3','6','E','12','15','S','21','24','W','30','33'][a/30],50,'#e4e6e0');c.restore()}
  }
  map.needsUpdate=true
 }}
}

// Needles and switch levers are instances, so that hundreds of parts keep to a
// handful of draw calls and still cast shadows.
export function movingParts(scene,m){
 const pools=new Map(),parts=[],movers=[]
 const place=new T.Matrix4(),turn=new T.Matrix4(),size=new T.Matrix4()
 function pool(key,build,material){
  if(!pools.has(key))pools.set(key,{geometry:build(),material,list:[]})
  const item=pools.get(key),slot={pool:item,index:item.list.length}
  item.list.push(slot)
  return slot
 }
 const blade=()=>{
  const s=new T.Shape([[-.24,-.045],[-.24,.045],[.55,.030],[.78,.006],[.78,-.006],[.55,-.030]].map(p=>new T.Vector2(...p)))
  return new T.ExtrudeGeometry(s,{depth:.0006,bevelEnabled:false})
 }
 const hub=()=>new T.CylinderGeometry(.10,.11,.0014,16).rotateX(Math.PI/2)
 const wedge=()=>{
  const s=new T.Shape([[-1,0],[.7,.72],[.7,-.72]].map(p=>new T.Vector2(...p)))
  return new T.ExtrudeGeometry(s,{depth:.0007,bevelEnabled:false})
 }
 const stick=cap=>()=>{
  const k=panelScale,length=.0178
  const body=new T.CylinderGeometry((cap?1.7:1.95)*k,1.2*k,length,10).rotateX(Math.PI/2).translate(0,0,.003+length/2)
  if(!cap)return body
  // A coloured paddle over the end of the lever.
  return new T.CylinderGeometry(3.1*k,2.4*k,.0128,14).scale(1,1,.72).rotateX(Math.PI/2).translate(0,0,.0152)
 }
 return {
  // `read` gives a value on the named dial.
  needle(b,x,y,r,dial,read,depth=.0024){
   const slots=[pool('blade',blade,m.white),pool('hub',hub,m.black)],base=b.base.clone().multiply(place.makeTranslation(...b.local(x,y,depth)))
   movers.push({slots,read:view=>Math.round(pointerAngle(dial,read(view))*8)/8,pose:(out,a)=>out.copy(base).multiply(turn.makeRotationZ(-a*rad)).multiply(size.makeScale(r*b.scale,r*b.scale,1))})
  },
  // A small pointer beside a vertical scale. `read` gives a drawing height.
  marker(b,x,read,r=2.6,depth=.0014,flip=1){
   movers.push({slots:[pool('wedge',wedge,m.white)],read:view=>Math.round(read(view)*50)/50,
    pose:(out,y)=>out.copy(b.base).multiply(place.makeTranslation(...b.local(x,y,depth))).multiply(size.makeScale(flip*r*b.scale,r*b.scale,1))})
  },
  toggle(b,x,y,name,cap,r=1){
   const slots=[pool('stick',stick(false),m.steel)]
   if(cap)slots.push(pool('cap-'+cap,stick(true),m[cap]))
   const base=b.base.clone().multiply(place.makeTranslation(...b.local(x,y)))
   const fixed=typeof name==='number'?name:null
   movers.push({slots,read:({s})=>fixed??s.switches[name]??-1,
    pose:(out,at)=>out.copy(base).multiply(size.makeScale(r,r,Math.sqrt(r))).multiply(turn.makeRotationX(-at*19*rad))})
  },
  // A larger lever, built once and turned or shifted as a whole.
  part(build,read,pose){
   const group=new T.Group()
   scene.add(group)
   const shape=shapes(group)
   build(shape);shape.batch()
   parts.push({group,read,pose})
  },
  finish(){
   for(const item of pools.values()){
    item.mesh=new T.InstancedMesh(item.geometry,item.material,item.list.length)
    item.mesh.castShadow=item.mesh.receiveShadow=true;item.mesh.frustumCulled=false
    scene.add(item.mesh)
   }
  },
  // Returns whether anything moved, so shadows are redrawn only then.
  update(view){
   let changed=false
   const matrix=new T.Matrix4()
   for(const item of movers){
    const at=item.read(view)
    if(at===item.at)continue
    item.at=at;changed=true
    item.pose(matrix,at)
    for(const {pool:{mesh},index} of item.slots){mesh.setMatrixAt(index,matrix);mesh.instanceMatrix.needsUpdate=true}
   }
   for(const item of parts){
    const at=Math.round(item.read(view)*500)/500
    if(at===item.at)continue
    item.at=at;changed=true
    item.pose(item.group,at)
   }
   return changed
  }
 }
}
