import {clock,fmt,local,sample,END} from './data.js'
import {volumeRecord,NO_RETURN,NO_COVERAGE,flightHeight} from './mrms.js'
import {$,group,icon,link} from './ui.js'

const note='https://github.com/danielroy96/learjet-60/blob/main/docs/mrms.md#did-the-radar-pattern-change-or-just-move'
const high=64094.95
const zoom=7.6
const xy=p=>local(p.lat,p.lon)
const levelChoices=[10,11,12],thresholds=[18,25,30]
const zone=s=>s.utc?'UTC':'EST'

// Distances in the same local plane as the replay. The stencils are fixed
// at the geographic high point, irrespective of which scan is selected.
export function areaGrid(m,p){
 const [ox,oy]=xy(p)
 const dx=99.584*m.step,dy=110.798*m.step
 const centres=[],inner=[],moves=[]
 for(let i=0;i<m.width*m.height;i++){
  const [x,y]=local(m.north-(.5+Math.floor(i/m.width))*m.step,m.west+(.5+i%m.width)*m.step)
  const radius=Math.hypot(x-ox,y-oy)
  if(radius>20)continue
  centres.push({i,x:x-ox,y:y-oy,radius})
  if(radius<=10)inner.push(i)
 }
 for(let j=-Math.floor(10/dy);j<=10/dy;j++)
  for(let i=-Math.floor(10/dx);i<=10/dx;i++)
   if(Math.hypot(dx*i,dy*j)<=10)moves.push(i+j*m.width)
 return {ox,oy,dx,dy,centres,inner,moves}
}

export function areaSample(m,stencil,grid,level,threshold){
 const base=m.width*m.height*level
 let outer=0,count=0,missing=0,nearest=Infinity,peak=-Infinity
 const field=stencil.centres.map(c=>{
  const value=grid[base+c.i]
  if(value<=NO_RETURN)missing++
  if(c.radius<=10&&value>NO_RETURN)peak=Math.max(peak,value/10)
  const hit=value>=threshold*10
  if(hit){
   nearest=Math.min(nearest,c.radius)
   outer++
   if(c.radius<=10)count++
  }
  return {value,hit}
 })
 return {field,count,outer,missing,nearest,peak}
}

// No interpolated pixels or optimization of radar intensity. Shift all
// samples by the same whole-cell offset. The entire 20 km disc is in bounds.
export function mostAfterShift(m,stencil,grid,level,threshold){
 const base=m.width*m.height*level
 let best=0
 for(const delta of stencil.moves){
  let count=0
  for(const k of stencil.inner)if(grid[base+k-delta]>=threshold*10)count++
  best=Math.max(best,count)
 }
 return best
}

export function areaStudy(s){
 const buttons=(arr,key,value)=>group(arr.map(x=>[x,x]),key,value)
 return `<details id="echo-area">
  <summary>Was there already a high radar echo nearby?</summary>
  <p>In the NOAA mosaic stamped ${clock(63997,s.utc)} ${zone(s)}, a return of at least 18 dBZ at 11 km was already 1.2 km horizontally from the high point of the climb. The jet reached about <b id="area-alt">11.4 km</b> above sea level at ${clock(high,s.utc,true)} ${zone(s)}. Compare the extent of the echoes at different heights and thresholds.</p>
  <div class="area-controls">
   <div>Height · km MSL${buttons(levelChoices,'area-height',s.areaHeight)}</div>
   <div>At least · dBZ${buttons(thresholds,'area-dbz',s.areaDbz)}</div>
   <button class="text-link" id="area-reset">${icon('RotateCcw',14)} Compare around high point</button>
  </div>
  <div id="area-status" role="status">Loading the seven radar volumes…</div>
  <div id="area-panels" hidden>
   <p class="fine">Grid centres within 10 km · ${s.utc?'17':'12'}h ${zone(s)}. Select a time to compare it with the previous volume.</p>
   <div id="area-times"></div>
   <div class="area-pair"></div>
   <div class="area-key"><span>Below threshold</span><span>Meets threshold</span><span>Flight path and high point</span></div>
   <p class="fine">North is up. Rings mark 10 and 20 km. The orange line shows the route across different altitudes. Both maps use the same flight path. Select a map to view that volume in Weather.</p>
   <h3>Could the earlier pattern simply have moved?</h3>
   <p id="area-test" aria-live="polite"></p>
   <p class="fine" id="area-limit"></p>
  </div>
  <p>Radar samples different heights at different times. The same observation can appear in successive maps. Storm development, movement, interpolation and changes in the available scans can all affect the counts. These maps cannot date an encounter or establish turbulence, icing or structural damage.</p>
  <button class="text-link" data-study="guidance">Check the times of the radar beams ${icon('ArrowRight',14)}</button>
  <p class="fine">${link(note,'Method and checks')} · ${link('./mrms/sources.json','Original NOAA files and digests')}</p>
 </details>`
}
const svgPalette=['#1b2a3b','#233951','#2b4862','#346887','#227d90','#38aec3','#73dfe6','#c4fcfa']
function map(stencil,a,path){
 const {dx,dy,centres}=stencil
 const num=x=>(x*zoom).toFixed(2)
 const bins=svgPalette.map(()=>'')
 const size='h'+num(dx)+'v'+num(dy)+'h-'+num(dx)+'Z'
 for(let k=0;k<centres.length;k++){
  const {value,hit}=a.field[k],{x,y}=centres[k]
  if(value===NO_COVERAGE||value===NO_RETURN)continue
  const ix=hit?value<220?4:value<250?5:value<300?6:7:value<100?0:value<150?1:value<180?2:3
  bins[ix]+='M'+num(x-dx/2)+' '+num(y-dy/2)+size
 }
 return `<svg viewBox="-169 -166 338 332" role="img" aria-label="${a.count} grid centres within ten kilometres reach the threshold">
  <g shape-rendering="crispEdges">${bins.map((path,i)=>path?'<path d="'+path+'" fill="'+svgPalette[i]+'"/>':'').join('')}</g>
  <g fill="none" stroke="#bac8d8" stroke-width="1" stroke-opacity=".75">
   <circle r="${num(10)}"/><circle r="${num(20)}" stroke-dasharray="4 4"/>
   <path d="M145 -113v-22m-5 8 5-10 5 10" stroke-opacity="1" stroke-width="1.6"/>
  </g>
  <path d="${path}" fill="none" stroke="#192433" stroke-width="4"/>
  <path d="${path}" fill="none" stroke="#ffb34d" stroke-width="2"/>
  <circle r="5" fill="#ffb34d" stroke="#091622" stroke-width="2"/>
  <g text-anchor="middle" class="area-label"><text x="145" y="-144">N</text><text y="80">10 km</text><text y="156">20 km</text></g>
 </svg>`
}
function pathAt(rows,{ox,oy}){
 let path=''
 for(let t=high-100;t<=END;t++){
  const [x,y]=xy(sample(rows,t))
  if(Math.hypot(x-ox,y-oy)>20)continue
  path+=(path?'L':'M')+((x-ox)*zoom).toFixed(1)+' '+((y-oy)*zoom).toFixed(1)
 }
 return path
}

export function bindAreaStudy(s,d){
 const el=$('#echo-area'),panels=$('#area-panels'),status=$('#area-status')
 const m=d.mrms
 let grids,stencil,path,pending=false
 const pair=$('.area-pair'),times=$('#area-times')
 function render(){
  if(!grids)return
  const level=m.levels.indexOf(s.areaHeight),threshold=s.areaDbz
  const i=s.areaFrame
  const tick=n=>m.frames[n].times[level]
  const stamp=n=>clock(tick(n),s.utc)
  const samples=grids.map(g=>areaSample(m,stencil,g,level,threshold))
  const earlier=samples[i-1],later=samples[i]
  const countMax=Math.max(...samples.map(a=>a.count),1)
  if(!times.children.length)times.innerHTML=samples.map((_,j)=>
   `<button data-area-frame="${j}" ${j?'':'disabled'}><b></b><i></i><time></time></button>`).join('')
  for(const [j,b] of Array.from(times.children).entries()){
   const a=samples[j]
   b.classList.toggle('prior',j===i-1)
   b.setAttribute('aria-pressed',String(j===i))
   b.title=stamp(j)+' '+zone(s)+' · '+a.count+' grid centres within 10 km'
   b.setAttribute('aria-label',b.title)
   b.firstElementChild.textContent=a.count
   b.querySelector('i').style.setProperty('--fill',100*a.count/countMax+'%')
   b.lastElementChild.textContent=stamp(j).slice(3)
  }
  pair.innerHTML=[i-1,i].map(j=>{
   const a=samples[j]
   const dt=tick(j)-high
   const nearest=Number.isFinite(a.nearest)?fmt(a.nearest,1)+' km':'None within 20 km'
   return `<button class="area-map" data-mosaic-jump="${high}" data-pin-frame="${j}" data-pin-level="${level}">
    <span><b>${stamp(j)} ${zone(s)}</b>${icon('ArrowUpRight',15)}</span>
    <small>${fmt(Math.abs(dt),2)} s ${dt<0?'before':'after'} the high point</small>
    ${map(stencil,a,path)}
    <span>Within 10 km<b>${a.count} / ${stencil.inner.length}</b></span>
    <span>Within 20 km<b>${a.outer} / ${stencil.centres.length}</b></span>
    <span>Nearest centre<b>${nearest}</b></span>
    <span>Peak within 10 km<b>${Number.isFinite(a.peak)?a.peak+' dBZ':'—'}</b></span>
   </button>`
  }).join('')
  const best=mostAfterShift(m,stencil,grids[i-1],level,threshold)
  const text=$('#area-test'),limit=$('#area-limit')
  if(earlier.missing||later.missing){
   text.textContent='Some grid values are missing. A comparison of movement alone is unavailable.'
   limit.textContent='The counts include only cells with retained measurements.'
  }else{
   const diff=later.count-best
   const conclusion=diff>0?`The later map has <b>${later.count}</b>, ${diff} more than any tested shift could supply.`:
    `The later count of <b>${later.count}</b> is within that maximum. The counts alone cannot distinguish movement from a change in intensity.`
   text.innerHTML=`Moving the earlier grid up to 10 km in any direction placed at most <b>${best}</b> qualifying centres in the inner ring. ${conclusion}`
   limit.textContent=`We tried ${stencil.moves.length} whole-cell shifts, including no movement. The 10 km limit is a sensitivity test across the ${tick(i)-tick(i-1)} s between product stamps. The test holds every grid value fixed and does not estimate wind speed or follow individual clouds.`
  }
  for(const [key,value] of [['area-height',s.areaHeight],['area-dbz',s.areaDbz]]){
   for(const b of el.querySelectorAll('[data-'+key+']')){
    const on=+b.getAttribute('data-'+key)===value
    b.classList.toggle('active',on)
    b.setAttribute('aria-pressed',on)
   }
  }
 }
 el.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  if(b.id==='area-reset'){s.areaFrame=5;s.areaHeight=11;s.areaDbz=18}
  else if(b.dataset.areaFrame)s.areaFrame=+b.dataset.areaFrame
  else if(b.dataset.areaHeight)s.areaHeight=+b.dataset.areaHeight
  else if(b.dataset.areaDbz)s.areaDbz=+b.dataset.areaDbz
  else return
  render()
 }
 async function show(){
  if(!el.open||pending||grids)return
  pending=true
  const peak=sample(d.rows,high)
  stencil=areaGrid(m,peak)
  path=pathAt(d.rows,stencil)
  $('#area-alt').textContent=fmt(flightHeight(peak),2)+' km'
  const records=m.frames.map((_,i)=>volumeRecord(d,i))
  await Promise.all(records.map(r=>r.ready))
  if(!el.isConnected)return
  if(records.some(r=>!r.grid)){
   status.textContent='A radar volume is unavailable. Reload to retry the comparison.'
   return
  }
  grids=records.map(r=>r.grid)
  render()
  status.hidden=true
  panels.hidden=false
 }
 el.ontoggle=show
 show()
}
