import {ORIGIN,END,clock,fmt,rad,clamp,local} from './data.js'
import {$,$$,group,link,kv,icon} from './ui.js'
const notes='https://github.com/danielroy96/learjet-60/blob/main/docs/local-sweeps.md'
const palettes={
 z:[[-32,'#425472'],[-5,'#516d9b'],[0,'#3d89c3'],[5,'#2ab1c4'],[10,'#23ccaa'],[15,'#79cf6d'],[20,'#d4ce55'],[25,'#fbaf4b'],[30,'#ff7541'],[35,'#ff4661'],[40,'#df58af'],[45,'#ce91eb']],
 v:[[-80,'#2e6788'],[-20,'#328da4'],[-15,'#25bdd4'],[-10,'#31dfd3'],[-5,'#99ddce'],[-2,'#7a8191'],[2,'#e5bc7a'],[5,'#ff9956'],[10,'#f46359'],[15,'#e34889'],[20,'#9b3589']]
}
const title=(k,v)=>v==null?'No reading':(k==='v'&&v>0?'+':'')+fmt(v,1)+(k==='v'?' m/s':' dBZ')
export function radarCell(manifest,bytes,scan,x,y){
 const {grid,frames}=manifest
 if(!Number.isInteger(x)||x<0||x>=grid.width||!Number.isInteger(y)||y<0||y>=grid.height||!frames[scan])return null
 const frame=frames[scan],i=y*grid.width+x
 const a=bytes[frame.zOffset+i],b=bytes[frame.vOffset+i]
 return {z:a<2?null:(a-66)/2,v:b<2?null:(b-129)/2,t:frame.t+bytes[frame.timeOffset+i],
  lat:ORIGIN[0]+(grid.northM-y*grid.stepM)/grid.northMPerDegree,lon:ORIGIN[1]+(grid.westM+x*grid.stepM)/grid.eastMPerDegree}
}
const tracks=d=>d.rows.filter(p=>p.t>=64060).map(p=>local(p.lat,p.lon))
export function sweepCard(s,d){
 const {site,frames,crossChecks:c}=d['local-sweeps']
 const z=s.utc?'UTC':'EST',stamp=t=>clock(t,s.utc)
 const lr=c.longRange,near=c.nearby,sim=c.atRayTime
 const earlier=frames.findLast(q=>q.siteTime<END),later=frames.find(q=>q.siteTime>=END)
 return `<article id="airport-radar">
  <div class="eyebrow">TDJT · West Palm Beach · 13 low sweeps</div>
  <h2>What did the airport radar see above the road?</h2>
  <p>The beam centre crossed the site at about ${fmt(earlier.siteAglFt)} ft above the road. The closest return was weak at both ${stamp(earlier.siteTime)} and ${stamp(later.siteTime)} ${z}. A separate, coarser reflectivity scan at ${stamp(lr.siteTime)} measured ${lr.siteDbz} dBZ. The reported ray times have a ±2 s tolerance.</p>
  <div class="sweep-grid">
   <section>
    <div class="sweep-controls">${group([['z','Reflectivity'],['v','Radial velocity']],'sweep-layer',s.product)}
     <button class="text-link" id="sweep-home">${icon('Crosshair',13)} Site</button></div>
    <div class="sweep-map">
     <canvas id="sweep-plot" width="845" height="725" tabindex="0" role="img" aria-label="Local radar over Palm Beach with the aircraft’s final ground track in white and the site in red. Click or use arrow keys to sample a cell."></canvas>
     <div id="sweep-load">Loading radar samples…</div>
    </div>
    <div class="sweep-colors"></div>
    <p class="fine">North up · Tap the map or use the arrow keys. White shows the aircraft’s ground track for reference. The red ring marks the site. Each cell samples the closest radar gate. USGS / USDA imagery.</p>
   </section>
   <section>
    <label class="slider">Site ray · ${z}<output id="sweep-at"></output><input id="sweep-index" type="range" min="0" max="${frames.length-1}" step="1" value="${s.sweep}"></label>
    <div id="sweep-steps" aria-label="Choose a site observation"></div>
    <div id="sweep-site"></div>
    <div id="sweep-sample" aria-live="polite"></div>
    <div id="sweep-sources"></div>
   </section>
  </div>
  <p id="sweep-explainer"></p>
  <details class="sweep-check"><summary>Did a higher sweep cross the jet’s path?</summary>
   <p>The ${fmt(sim.angleDeg,2)}° scan passed near two positions roughly seven seconds after the jet. Select a row to replay it. Altitudes are approximate and relative to mean sea level.</p>
   <div class="sweep-snapshots">${[...near,sim].map((p,i)=>'<button data-seek="'+p.t+'"><time>'+clock(p.t,s.utc,true)+' '+z+'</time><b>'+(i===2?'At ray time':'Earlier fix')+'</b><span>Aircraft '+fmt(p.altFt)+' ft</span><span>Beam '+fmt(p.beamFt)+' ft</span><span>'+title('z',p.dbz)+' · '+stamp(p.rayTime)+'</span></button>').join('')}</div>
   <p>At the ray time the beam centre above the jet’s new position was about ${fmt(sim.gapFt)} ft too high. Of the final sweeps within two seconds of passage, the closest nominal beam edge was still ${fmt(Math.min(...c.within2s.map(p=>p.edgeGapFt)))} ft away vertically.</p>
   <p class="fine">${link(sim.rawUrl,'Higher sweep · Level II')} · ${link(lr.rawUrl,'300 m scan · Level II')}</p>
  </details>
  <p class="fine">This is weather radar. The observations cannot identify aircraft debris or resolve the impact clock. The sightline to the site is ${fmt(site.rangeM/1000,1)} km long. The nearest gate centre is offset about ${fmt(earlier.siteOffsetM)} m horizontally. Beam width, clutter, attenuation and folding limit interpretation. ${link(notes,'Method and data')} · ${link('./data/local-sweeps.json','All scans')}</p>
 </article>`
}
const makeColors=key=>Array.from({length:256},(_,n)=>{
 if(n<2)return [0,0,0,0]
 const val=(n-(key==='z'?66:129))/2
 const color=palettes[key].findLast(([v])=>v<=val)?.[1]||palettes[key][0][1]
 return [...color.match(/[\da-f]{2}/gi).map(x=>parseInt(x,16)),key==='z'&&val<0?105:180]
})
const lookup={z:makeColors('z'),v:makeColors('v')}
function paint(ctx,d,s,bytes,bg){
 const {grid:g,frames}=d['local-sweeps'],frame=frames[s.sweep]
 const k=s.product,w=g.width,h=g.height,scale=ctx.canvas.width/w
 const layer=document.createElement('canvas')
 layer.width=w;layer.height=h
 const buffer=layer.getContext('2d'),im=buffer.createImageData(w,h),start=frame[k+'Offset']
 for(let i=0;i<w*h;i++)im.data.set(lookup[k][bytes[start+i]],4*i)
 buffer.putImageData(im,0,0)
 const X=m=>(.5+(m-g.westM)/g.stepM)*scale,Y=m=>(.5+(g.northM-m)/g.stepM)*scale
 ctx.fillStyle='#152332';ctx.fillRect(0,0,w*scale,h*scale)
 if(bg?.naturalWidth){
  const [west,south,east,north]=d.bounds.area
  const merc=y=>Math.asinh(Math.tan(y*rad))
  const northing=y=>(merc(y)-merc(ORIGIN[0]))*Math.cos(ORIGIN[0]*rad)*g.northMPerDegree/rad
  ctx.imageSmoothingEnabled=true;ctx.globalAlpha=.69
  ctx.drawImage(bg,X((west-ORIGIN[1])*g.eastMPerDegree),Y(northing(north)),(east-west)*g.eastMPerDegree/g.stepM*scale,(northing(north)-northing(south))/g.stepM*scale)
  ctx.globalAlpha=1
 }
 ctx.imageSmoothingEnabled=false;ctx.drawImage(layer,0,0,w*scale,h*scale)
 ctx.save()
 ctx.beginPath()
 tracks(d).forEach(([a,b],i)=>ctx[i?'lineTo':'moveTo'](X(1000*a),Y(-1000*b)))
 ctx.lineWidth=8;ctx.strokeStyle='#152632ae';ctx.stroke()
 ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke()
 const circle=(x,y,r,c,b)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=c;ctx.lineWidth=b;ctx.stroke()}
 circle(X(0),Y(0),12,'#351f2b',9);circle(X(0),Y(0),12,'#ff7966',5)
 const word=(txt,x,y)=>{ctx.lineWidth=6;ctx.strokeStyle='#0e1b27';ctx.fillStyle='#fff';ctx.strokeText(txt,x,y);ctx.fillText(txt,x,y)}
 ctx.font='500 30px "IBM Plex Mono",monospace';ctx.lineJoin='round'
 word('N ↑',755,52);word('Site',X(0)+21,Y(0)+10)
 word('2 km',30,676)
 ctx.beginPath();ctx.moveTo(32,687);ctx.lineTo(32,697);ctx.lineTo(32+2000/g.stepM*scale,697);ctx.lineTo(32+2000/g.stepM*scale,687)
 ctx.strokeStyle='#101b22';ctx.lineWidth=9;ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke()
 ctx.restore()
}
let loading
function loadGrid(){
 if(!loading)loading=fetch('./data/sweeps.bin').then(r=>{if(!r.ok)throw Error('radar');return r.arrayBuffer()}).then(b=>new Uint8Array(b)).catch(e=>{loading=null;throw e})
 return loading
}

export function bindSweeps(s,d){
 const target=$('#airport-radar')
 const canvas=$('#sweep-plot'),ctx=canvas.getContext('2d')
 const manifest=d['local-sweeps'],{grid,site,frames}=manifest
 const {width:w,height:h}=grid
 const stamp=t=>clock(t,s.utc),slider=$('#sweep-index')
 const bg=new Image(),base=document.createElement('canvas')
 base.width=canvas.width;base.height=canvas.height
 let bytes=null,x=site.col,y=site.row
 const pin=()=>{
  if(!bytes||!canvas.isConnected)return
  ctx.drawImage(base,0,0)
  if(x!==site.col||y!==site.row){
   const left=canvas.width*(x+.5)/w,top=canvas.height*(y+.5)/h
   ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.fillStyle='#0c1b2a'
   ctx.fillRect(left-8,top-8,16,16);ctx.strokeRect(left-8,top-8,16,16)
  }
  const p=radarCell(manifest,bytes,s.sweep,x,y)
  $('#sweep-sample').innerHTML='<div class="sweep-mark">'+(x===site.col&&y===site.row?'Site sample':fmt(p.lat,4)+'° N · '+fmt(-p.lon,4)+'° W')+'</div>'+kv('Sample time',stamp(p.t)+' ±2 s')+kv('Reflectivity',title('z',p.z))+kv('Radial velocity',title('v',p.v))
 }
 function repaint(){
  if(!bytes||!canvas.isConnected)return
  paint(base.getContext('2d'),d,s,bytes,bg)
  pin()
 }
 const update=()=>{
  if(!canvas.isConnected)return
  const f=frames[s.sweep],v=s.product==='v'
  $('#sweep-at').textContent=stamp(f.siteTime)+' ±2 s'
  slider.setAttribute('aria-valuetext',$('#sweep-at').textContent)
  $$('[data-sweep-layer]').forEach(b=>{
   b.classList.toggle('active',b.dataset.sweepLayer===s.product)
   b.setAttribute('aria-pressed',b.dataset.sweepLayer===s.product)
  })
  const steps=$('#sweep-steps')
  if(!steps.children.length){
   steps.innerHTML=frames.map((item,i)=>'<button data-sweep="'+i+'"><i></i></button>').join('')
   Array.from(steps.children).forEach((button,i)=>button.onclick=()=>{slider.value=i;s.sweep=i;update()})
  }
  Array.from(steps.children).forEach((button,i)=>{
   const g=frames[i],val=v?g.siteMps:g.siteDbz
   button.title=stamp(g.siteTime)+' · '+title(s.product,val)
   button.setAttribute('aria-label',button.title);button.setAttribute('aria-pressed',i===s.sweep)
   button.firstChild.style.height=(v?Math.abs(val)*2:val+8)+'px'
   button.firstChild.style.background=palettes[s.product].findLast(([t])=>t<=val)[1]
  })
  $('#sweep-site').innerHTML=kv('Site · '+(v?'velocity':'reflectivity'),title(s.product,v?f.siteMps:f.siteDbz))+kv('Time across sweep',stamp(f.t)+' – '+stamp(f.end))+kv('Beam centre · site',fmt(f.siteAglFt)+' ft above road')+kv('Within 1 km · peak',title('z',f.peakDbz1km))
  $('#sweep-sources').innerHTML=[link(f.rawUrl,'Level II'),link(f.zUrl,'Reflectivity'),link(f.vUrl,'Velocity')].join(' · ')
  $('#sweep-explainer').textContent=v?'Blue and green show motion toward the radar. Orange and red show motion away. The bars show the magnitude of each site reading. Radial velocity measures only motion along the beam. It cannot give the full local wind or the speed of the jet.':'Reflectivity describes the energy returned to the radar. Stronger returns are often associated with heavier precipitation. Uncoloured cells have no usable measurement. The bars show the 13 site readings.'
  $('.sweep-colors').innerHTML='<div><span>'+(v?'Toward · m/s':'dBZ')+'</span><span>'+(v?'Away':'Stronger return')+'</span></div><div>'+palettes[s.product].map(([value,color],i)=>'<i style="background:'+color+'">'+(i%2===1||!i?'':value)+'</i>').join('')+'</div>'
  repaint()
 }
 function select(x0,y0){
  x=clamp(x0,0,w-1);y=clamp(y0,0,h-1)
  pin()
 }
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect()
  select(Math.floor((e.clientX-r.left)*w/r.width),Math.floor((e.clientY-r.top)*h/r.height))
 }
 canvas.onkeydown=e=>{
  const dir={ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]}[e.key]
  if(dir){e.preventDefault();select(x+dir[0],y+dir[1])}
 }
 $('#sweep-home').onclick=()=>select(site.col,site.row)
 slider.oninput=()=>{s.sweep=+slider.value;update()}
 $$('[data-sweep-layer]').forEach(b=>b.onclick=()=>{s.product=b.dataset.sweepLayer;update()})
 update()
 const load=async()=>{
  if(!canvas.isConnected)return
  bg.onload=repaint;bg.src='./maps/area.webp'
  try{
   bytes=await loadGrid()
   if(!canvas.isConnected)return
   if(bytes.length!==frames.length*w*h*3){loading=null;throw Error('length')}
   $('#sweep-load').hidden=true;repaint()
  }catch{
   if(!canvas.isConnected)return
   $('#sweep-load').innerHTML='<button class="text-link">Map unavailable · Retry</button>'
   $('#sweep-load button').onclick=load
  }
 }
 const observer=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){observer.disconnect();load()}
 },{rootMargin:'600px'})
 observer.observe(target)
}
