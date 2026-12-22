import {colors,clamp,local,sample,sectionStart,END} from './data.js'
import {readInput} from './inputs.js'

// A volume is a snapshot of the whole area. Hold it still across the time
// axis of the flight-path section. The aircraft position follows the clock.
export const isMRMS=s=>s.page==='weather'&&s.layer==='mrms'
export const NO_COVERAGE=-9990, NO_RETURN=-990
export const flightHeight=p=>(p.geo+93)*.0003048
export const closest=(arr,n)=>arr.reduce((best,z,i)=>Math.abs(z-n)<Math.abs(arr[best]-n)?i:best,0)
export const levelAt=(m,p)=>closest(m.levels,flightHeight(p))
export const indexAt=(m,t)=>closest(m.frames.map(f=>f.t),t)
export function cellAt(m,p){
 const x=Math.floor((p.lon-m.west)/m.step)
 const y=Math.floor((m.north-p.lat)/m.step)
 return x<0||x>=m.width||y<0||y>=m.height?-1:y*m.width+x
}
export function readCell(m,grid,cell,level){
 if(cell<0||cell>=m.width*m.height||level<0||level>=m.levels.length)return NO_COVERAGE
 return grid[level*m.width*m.height+cell]
}
export function column(m,grid,cell){
 const profile=m.levels.map((_,k)=>readCell(m,grid,cell,k))
 const tops=m.thresholds.map((_,i)=>cell<0?-3000:grid[(m.levels.length+i)*m.width*m.height+cell])
 const max=Math.max(...profile)
 return {profile,tops,max,at:profile.indexOf(max)}
}
export function neighbours(m,grid,cell,level){
 const values=[]
 if(cell<0)return values
 const x=cell%m.width,y=Math.floor(cell/m.width)
 for(let j=Math.max(0,y-1);j<=Math.min(m.height-1,y+1);j++){
  for(let i=Math.max(0,x-1);i<=Math.min(m.width-1,x+1);i++){
   const z=readCell(m,grid,j*m.width+i,level)
   if(z>NO_RETURN)values.push(z/10)
  }
 }
 return values
}
export async function decodeMRMS(m,r){
 const bytes=new Uint8Array(await r.arrayBuffer())
 // Some servers can decompress the gzip stream when transferring it.
 const raw=bytes[0]===31&&bytes[1]===139?
  await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():bytes.buffer
 const n=m.width*m.height*(m.levels.length+m.thresholds.length)
 if(raw.byteLength!==2*n)throw new Error('Incomplete radar mosaic')
 const data=new Int16Array(raw)
 if(new Int16Array(new Uint8Array([1,0]).buffer)[0]!==1){
  const v=new DataView(raw)
  for(let i=0;i<n;i++)data[i]=v.getInt16(i*2,true)
 }
 return data
}
// The comparison and Weather share decoded MRMS volumes. Keep the pending
// request so a view change during loading can attach its own refresh callback.
export function volumeRecord(d,index){
 const cache=d.mosaicCache??=new Map()
 if(!cache.has(index)){
  const m=d.mrms,record={}
  cache.set(index,record)
  record.ready=readInput('mrms/'+m.frames[index].file,r=>decodeMRMS(m,r))
   .then(grid=>{record.grid=grid}).catch(()=>{record.failed=true})
   .finally(()=>{record.refresh?.();delete record.refresh})
 }
 return cache.get(index)
}
export function prepareMRMS(d,s,refresh){
 if(!isMRMS(s)){d.mosaic=null;return}
 const m=d.mrms,p=sample(d.rows,s.t)
 const index=s.mosaicFrame<0?indexAt(m,s.t):s.mosaicFrame
 const level=s.mosaicLevel<0?levelAt(m,p):s.mosaicLevel
 const frame=m.frames[index]
 const record=volumeRecord(d,index)
 const {grid,failed}=record
 if(!grid&&!failed)record.refresh=refresh
 const key=grid?'mrms/'+index+'/'+level:null
 const nearest=s.echo&&s.curtain&&s.cam==='orbit'?closestEcho(m,grid,p,s.echo):null
 d.mosaic={grid,failed,index,frame,level,key,nearest,cell:cellAt(m,p)}
}

const palette=colors.map(c=>parseInt(c.slice(1),16))
export function mosaicPixels(m,{grid,level}){
 const n=m.width*m.height,buf=new Uint8Array(n*4)
 for(let i=0;i<n;i++){
  const z=grid[n*level+i]
  if(z===NO_COVERAGE){
   // Diagonal grey hatch. Do not colour data gaps as weak echoes.
   if((i%m.width+Math.floor(i/m.width))%4===0)buf.set([116,128,150,97],4*i)
   continue
  }
  if(z<100)continue
  const ix=clamp(Math.floor((z-100)/80),0,7),c=palette[ix]
  buf.set([c>>16,(c>>8)&255,c&255,Math.min(218,82+ix*30)],4*i)
 }
 return buf
}
export function layerBounds(m,i){
 const a=m.levels[i],b=m.levels
 return [i?(a+b[i-1])/2:a,i+1<b.length?(a+b[i+1])/2:a]
}
export function mosaicCells(d,start){
 const rows=d.rows,m=d.mrms,v=d.mosaic
 if(!v?.grid)return []
 const spans=m.levels.map((_,j)=>layerBounds(m,j))
 const cells=[]
 const xy=t=>{const p=sample(rows,t);return local(p.lat,p.lon)}
 for(let t=Math.max(sectionStart,Math.round(start));t<=END;t++){
  const t0=Math.max(start,t-.5),t1=Math.min(END,t===Math.floor(END)?END:t+.5)
  if(t1<=t0)continue
  const p=xy(t0),q=xy(t1)
  const index=cellAt(m,sample(rows,t))
  for(const [j,[lo,hi]] of spans.entries()){
   const z=readCell(m,v.grid,index,j)
   if(z<100)continue
   // Renderer treats y=0 as the 17 ft MSL site elevation.
   cells.push({p,q,y0:lo-.0051816,y1:hi-.0051816,z:z/10})
  }
 }
 return cells
}

// A single volume is held fixed for every release comparison. The map
// slider can select any level, so look up the flight height independently.
export function releaseColumns(d,cases){
 const {mrms:m,mosaic:v}=d
 if(!v?.grid)return []
 return cases.map(({id,release})=>{
  const p=sample(d.rows,release)
  const level=levelAt(m,p),cell=cellAt(m,p)
  return {id,release,height:m.levels[level],value:readCell(m,v.grid,cell,level),stamp:v.frame.times[level]}
 }).sort((a,b)=>a.release-b.release||a.id-b.id)
}

// Measure to an actual sample at or above a threshold. The point can be
// well inside the interpolated surface. Never treat this as cloud clearance.
export function closestEcho(m,grid,position,dbz){
 if(!grid||!dbz||cellAt(m,position)<0)return null
 const {north,west,step,width:w,height:h,levels}=m
 const a=(position.lon-west)/step-.5,b=(north-position.lat)/step-.5
 const dx=99.584*step,dz=110.798*step,limit=dbz*10,msl=flightHeight(position)
 const middle=levelAt(m,position)
 let best=Infinity,cell=-1,level=-1
 // Start near flight height, then reject rows and columns already farther
 // away than the best real sample. No radial cut-off or missing-data fill.
 for(let i=0;i<levels.length;i++){
  const k=i===0?middle:i<=middle?i-1:i
  const vertical=(levels[k]-msl)**2
  if(vertical>=best)continue
  for(let y=0;y<h;y++){
   const yz=vertical+((b-y)*dz)**2
   if(yz>=best)continue
   const reach=Math.sqrt(best-yz)/dx
   const lo=Math.max(0,Math.ceil(a-reach)),hi=Math.min(w-1,Math.floor(a+reach))
   const start=(k*h+y)*w
   for(let x=lo;x<=hi;x++){
    if(grid[start+x]<limit)continue
    const distance=yz+((x-a)*dx)**2
    if(distance<best){best=distance;cell=y*w+x;level=k}
   }
  }
 }
 if(cell<0)return null
 const x=cell%w,y=Math.floor(cell/w)
 return {cell,level,lat:north-(y+.5)*step,lon:west+(x+.5)*step,
  msl:levels[level],dbz:readCell(m,grid,cell,level)/10,
  horizontal:Math.hypot((x-a)*dx,(y-b)*dz),vertical:levels[level]-msl,distance:Math.sqrt(best)}
}
