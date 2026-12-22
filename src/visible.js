import {rad,clamp} from './data.js'
import {readInput} from './inputs.js'

export const heights=[0,11400,12000,14000,14700,16000]
export const satelliteLayer=s=>s.layer==='infrared'||s.layer==='visible'
export const visibleLayer=s=>s.layer==='visible'&&['weather','flight'].includes(s.page)

// The scan projection assumes every ray ends on the reference ellipsoid.
// Extend the satellite-to-cloud ray to that surface to locate the pixel
// which would see the cloud directly over a given latitude and longitude.
export function apparentPoint({a,b,h,lon0},lat,lon,altitudeM){
 if(!altitudeM)return {lat,lon}
 const phi=lat*rad,lambda=(lon-lon0)*rad,q=(b/a)**2,s=Math.sin(phi)
 const N=a/Math.sqrt(1-(1-q)*s*s),r=(N+altitudeM)*Math.cos(phi)
 const x=r*Math.cos(lambda),y=r*Math.sin(lambda),z=(q*N+altitudeM)*s
 const dx=x-(a+h)
 const other=y*y+z*z/q
 const A=dx*dx+other,B=x*dx+other,C=x*x+other-a*a
 // Work from the cloud to keep the short segment precise.
 const u=C/(-B+Math.sqrt(B*B-A*C))
 const X=x+u*dx,Y=y*(1+u),Z=z*(1+u)
 return {lat:Math.atan2(Z,q*Math.hypot(X,Y))/rad,lon:lon0+Math.atan2(Y,X)/rad}
}
export function gridPixel(m,lat,lon,height=0){
 const p=apparentPoint(m.projection,lat,lon,height)
 const [w,s,e,n]=m.bbox
 const x=(m.width-1)*(p.lon-w)/(e-w),y=(m.height-1)*(n-p.lat)/(n-s)
 return {...p,x,y,inside:x>=-.5&&y>=-.5&&x<m.width-.5&&y<m.height-.5}
}
export function displacement(m,lat,lon,height){
 const p=gridPixel(m,lat,lon,height)
 const {a,b}=m.projection
 const mid=(lat+p.lat)*.5*rad,q=(b/a)**2
 const factor=1-(1-q)*Math.sin(mid)**2
 const east=(p.lon-lon)*rad*a*Math.cos(mid)/Math.sqrt(factor)
 const north=(p.lat-lat)*rad*a*q/factor**1.5
 return {...p,east,north,shiftM:Math.hypot(east,north)}
}

// Inverse mapping avoids holes. Interpolate the *coordinates* across 16-pixel
// cells, then select a native display sample. Do not fill missing observations.
export function sampleMap(m,height,step=16){
 const {width:w,height:h,bbox:[west,south,east,north]}=m
 const map=new Int32Array(w*h)
 const nx=Math.ceil((w-1)/step)+1,ny=Math.ceil((h-1)/step)+1
 const grid=Array.from({length:ny},(_,j)=>Array.from({length:nx},(_,i)=>{
  const x=Math.min(w-1,i*step),y=Math.min(h-1,j*step)
  return gridPixel(m,north-y*(north-south)/(h-1),west+x*(east-west)/(w-1),height)
 }))
 for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const a=grid[j][i],b=grid[j][i+1],c=grid[j+1][i],d=grid[j+1][i+1]
  const x0=i*step,y0=j*step,x1=Math.min(x0+step,w-1),y1=Math.min(y0+step,h-1)
  for(let y=y0;y<=y1;y++){
   const fy=(y-y0)/(y1-y0)
   const xL=a.x+(c.x-a.x)*fy,xR=b.x+(d.x-b.x)*fy
   const yL=a.y+(c.y-a.y)*fy,yR=b.y+(d.y-b.y)*fy
   for(let x=x0;x<=x1;x++){
    const fx=(x-x0)/(x1-x0)
    const x2=Math.round(xL+(xR-xL)*fx),y2=Math.round(yL+(yR-yL)*fx)
    map[y*w+x]=x2>=0&&x2<w&&y2>=0&&y2<h?y2*w+x2:-1
   }
  }
 }
 return map
}
export function remapPixels(pixels,map){
 if(!map)return pixels
 const src=new Uint32Array(pixels.buffer,pixels.byteOffset,pixels.byteLength/4)
 const buf=new Uint32Array(map.length)
 for(let i=0;i<map.length;i++)if(map[i]>=0)buf[i]=src[map[i]]
 return new Uint8Array(buf.buffer)
}
export function visibleIndex(m,t,fixed=-1){
 if(fixed>=0&&fixed<m.frames.length)return fixed
 return m.frames.findLastIndex(frame=>frame.start<=t)
}
async function decode(m,response){
 const src=URL.createObjectURL(await response.blob()),img=new Image()
 try{
  img.src=src
  await img.decode()
  if(img.naturalWidth!==m.width||img.naturalHeight!==m.height)throw new Error('Invalid GOES scan dimensions')
  const c=document.createElement('canvas')
  c.width=m.width;c.height=m.height
  const ctx=c.getContext('2d')
  ctx.drawImage(img,0,0)
  return new Uint8Array(ctx.getImageData(0,0,c.width,c.height).data.buffer)
 }finally{URL.revokeObjectURL(src)}
}

export function prepareVisible(d,s,refresh){
 if(!visibleLayer(s)){d.sunlit=null;return}
 const m=d['visible-clouds']
 const index=visibleIndex(m,s.t,s.visibleFrame),frame=m.frames[index]
 if(!frame){d.sunlit=null;return}
 const cache=d.scanCache??=new Map()
 if(!cache.has(index)){
  const record={}
  cache.set(index,record)
  readInput(frame.src,r=>decode(m,r)).then(raw=>{record.raw=raw})
   .catch(()=>{record.failed=true}).finally(refresh)
 }
 const {raw,failed}=cache.get(index)
 const key=raw?'visible/'+index+'/'+s.visibleHeight:null
 if(key&&key===d.sunlit?.key)return
 let buf
 if(raw){
  const maps=d.parallaxMaps??=new Map()
  if(s.visibleHeight&&!maps.has(s.visibleHeight))maps.set(s.visibleHeight,sampleMap(m,s.visibleHeight))
  buf=remapPixels(raw,maps.get(s.visibleHeight))
 }
 d.sunlit={key,index,frame,buf,failed}
}
export const visibleOpacity=s=>clamp(s.visibleOpacity,15,100)/100
