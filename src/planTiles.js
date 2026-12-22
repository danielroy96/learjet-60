import {ORIGIN,parts,local,rad,wxBounds} from './data.js'
import {surroundTiles,focused} from './recoveryArea.js'
import {fromRoad} from './observer.js'
import {routeTiles,flightTileAt,surveyEnabled} from './flightSurvey.js'
import {visibleLayer,visibleOpacity} from './visible.js'
import {weatherImage,surfaceKey} from './baseMap.js'

// East and south in kilometres, using the same rectified county images as the mesh.
const survey=[
 ['approach',[-12.5,-12,3.5,4],31],
 ['local',[-1.2,-.9,.6,.9],4],
 ['site',[-.54,-.35,.16,.35],1.5],
 ['road',[-.13,-.17,.15,.19],.40]
]
export const detailTiles=parts.filter(p=>p.id!==7).map(p=>({
  url:'./maps/county-'+p.id+'.jpg',box:[p.x-.25,p.z-.25,p.x+.25,p.z+.25],limit:.9,credit:'Palm Beach County GIS'
}))
const extent=([w,s,e,n])=>[...local(n,w),...local(s,e)]
const merc=y=>Math.asinh(Math.tan((ORIGIN[0]-y/110.798)*rad))

export function planTiles(d,request){
 const images=new Map()
 const tiles=['gulf','fl','zone','area','local'].map((name,i)=>({
  url:'./maps/'+name+'.webp',box:extent(d.bounds[name]),limit:[Infinity,620,190,48,3.2][i],warp:i>0,
  credit:i?'USGS / USDA · NAIP':'Natural Earth'
 }))
 const district=survey.map(([name,box,limit])=>({url:'./terrain/'+name+'.webp',box,limit,credit:'Palm Beach County GIS'}))
 const frames=routeTiles.map(t=>({...t,limit:t.span,credit:'Palm Beach County GIS'}))
 tiles.push(district[0],...frames,...surroundTiles.map(t=>({url:'./maps/context-'+t.id+'.jpg',box:t.box,
  limit:t.span,area:t.id,credit:'Palm Beach County GIS'})),...district.slice(1),...detailTiles)
 function image(url){
  if(!images.has(url)){
   const el=new Image()
   el.onload=el.onerror=request
   el.src=url
   images.set(url,el)
  }
  const el=images.get(url)
  return el.complete&&el.naturalWidth?el:null
 }
 let grid,layer,previousPhoto
 return (ctx,s,{xy,width,height,scale})=>{
  let credit=''
  ctx.fillStyle='#102434';ctx.fillRect(0,0,width,height)
  function draw(el,[w,n,e,b],warp){
   const [x0,y0]=xy([w,n]),[x1,y1]=xy([e,b])
   // Only submit the visible region. At street scale, the route background
   // can extend several million screen pixels on either side.
   const l=Math.max(0,x0),r=Math.min(width,x1),top=Math.max(0,y0),bottom=Math.min(height,y1)
   if(!(r>l&&bottom>top))return
   const srcX=(l-x0)/(x1-x0)*el.width
   const srcW=(r-l)/(x1-x0)*el.width
   const sourceY=y=>warp?(merc(n)-merc(n+(y-y0)/scale))/(merc(n)-merc(b))*el.height:(y-y0)/(y1-y0)*el.height
   const step=warp&&b-n>40?32:height
   for(let y=top;y<bottom;y+=step){
    const end=Math.min(y+step,bottom),sy=sourceY(y)
    ctx.drawImage(el,srcX,sy,srcW,sourceY(end)-sy,l,y,r-l,end-y)
   }
  }
  // A close-up usually needs just one county photograph. Skip lower
  // resolution layers when their entire area on screen would be hidden.
  const stack=[]
  const [x,z]=xy([0,0])
  const photo=fromRoad(s)||surveyEnabled(s,height/scale)?flightTileAt((width/2-x)/scale,(height/2-z)/scale):null
  if(previousPhoto&&previousPhoto!==photo)images.delete(previousPhoto.url)
  previousPhoto=photo
  const id=focused(s)?s.part:s.page==='fragments'&&s.cam==='map'&&s.mapEnd?s.piece:0
  for(let i=tiles.length-1;i>=0;i--){
   const t=tiles[i]
   if(t.flight&&t.key!==photo?.key)continue
   if(height/scale>t.limit||t.area&&t.area!==(id===7?6:id))continue
   const [w,n,e,b]=t.box
   const [l,top]=xy([w,n]),[r,bottom]=xy([e,b])
   if(r<=0||l>=width||bottom<=0||top>=height)continue
   const el=image(t.url)
   if(el)stack.push([t,el])
   if(l<=0&&r>=width&&top<=0&&bottom>=height&&(!images.get(t.url).complete||el))break
  }
  for(const [t,el] of stack.reverse()){
   draw(el,t.box,t.warp)
   credit=t.credit
  }
  ctx.fillStyle=s.daylight?'#08142338':'#071724b8'
  ctx.fillRect(0,0,width,height)
  const key=surfaceKey(s,d)
  if(key){
   if(key!==layer){
    layer=key
    grid=document.createElement('canvas')
    const {width,height,buf}=weatherImage(d,s,key)
    grid.width=width;grid.height=height
    grid.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.buffer),width,height),0,0)
   }
   ctx.save()
   if(visibleLayer(s)){
    credit='NOAA GOES-19'+(s.visibleOpacity<100?' · '+credit:'')
    ctx.globalAlpha=visibleOpacity(s)
   }
   if(s.layer==='mrms'||visibleLayer(s))ctx.imageSmoothingEnabled=false
   draw(grid,extent(wxBounds),false)
   ctx.restore()
  }
  return credit
 }
}
