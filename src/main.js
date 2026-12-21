import './style.css'
import {sample,motion,derive,clock,windows,END,START,clamp,events,scanNames,fmt,parts} from './data.js'
import {btn,icon,$,$$,pages,group,kv,warn,sourceLink} from './ui.js'
import {panel,telemetry} from './panels.js'
import {createScene} from './scene.js'
import {chart} from './chart.js'
import {analysis,sourceDialog} from './research.js'
const data={grids:{}}
const s={page:'flight',cam:'orbit',t:64126.43,range:3,playing:false,speed:1,utc:false,inset:true,points:false,daylight:false,labels:true,curtain:true,layer:'none',debris:false,flashes:false,filter:'all',component:'',part:1,close:false,siteTrack:true,buildings:true,speedLine:true,altLine:true,pressure:false}
let scene,plot,pending=false,last=0,hideToast
let replay=()=>['flight','weather'].includes(s.page)
const read=async path=>{let r=await fetch('./'+path);if(!r.ok)throw new Error(path);return r}
async function init(){
 await Promise.all([
  ...['a9ab17','profile','section','lightning','comparison','bounds'].map(async k=>data[k]=await (await read((k==='bounds'?'maps/':'data/')+k+'.json')).json()),
  ...[...scanNames,'ir0','ir1'].map(async k=>data.grids[k]=new Int8Array(await (await read('data/'+k+'.bin')).arrayBuffer()))
 ])
 data.rows=derive(data.a9ab17.trace)
 try{scene=createScene($('#scene'),data,s,request)}catch(err){console.error(err);$('#loading').textContent='3D requires WebGL 2. Enable browser hardware acceleration. The timeline and data remain available.'}
 if(scene)$('#loading').hidden=true
 plot=chart(data,s,seek,request)
 loadHash()
 window.addEventListener('hashchange',loadHash)
 document.fonts.ready.then(request)
}
function loadHash(){
 const h=new URLSearchParams(location.hash.slice(1))
 if(h.has('t')&&Number.isFinite(+h.get('t')))s.t=clamp(+h.get('t'),START,END)
 if(h.has('range'))s.range=clamp(parseInt(h.get('range'))||0,0,3)
 while(s.range&&s.t<windows[s.range][1])s.range--
 if(h.get('utc'))s.utc=true
 if(h.has('part'))s.part=clamp(parseInt(h.get('part'))||1,1,8)
 s.close=h.has('close')
 if(h.has('component')&&['elevator','aileron','fin','fins'].includes(h.get('component')))s.component=h.get('component')
 page(pages.find(p=>p[0]===h.get('view'))?.[0]||'flight')
}
function request(){if(!pending){pending=true;requestAnimationFrame(frame)}}
function frame(now){
 pending=false
 if(s.playing){
  if(last)s.t=Math.min(END,s.t+Math.min(.2,(now-last)/1000)*s.speed)
  last=now
  if(s.t>=END)pause()
  else request()
 }
 if(s.page==='analysis')return
 scene?.draw()
 if(replay()){
  const p=sample(data.rows,s.t),m=motion(data.rows,s.t)
  telemetry(s,data,p,m)
  let time=clock(s.t,s.utc,true)
  $('#clock').innerHTML=time.slice(0,8)+'<span>'+time.slice(8)+'</span>'
  plot()
 }
}
function pause(){
 s.playing=false;last=0
 if($('#play')){$('#play').innerHTML=icon('Play',18);$('#play').setAttribute('aria-label','Play')}
}
function toggle(){
 if(!replay())return
 if(s.playing)pause()
 else{
  if(s.t>=END)s.t=windows[s.range][1]
  s.playing=true;last=0;$('#play').innerHTML=icon('Pause',18);$('#play').setAttribute('aria-label','Pause')
 }
 request()
}
function seek(t){
 pause()
 s.t=clamp(t,START,END)
 let range=s.range
 while(range>0&&s.t<windows[range][1])range--
 if(range!==s.range){s.range=range;s.speed=[120,30,3,1][range];layout()}
 request()
}
function step(dir){
 const p=sample(data.rows,s.t)
 let i=clamp(p.i+(dir>0?1:p.exact?-1:0),0,data.rows.length-1)
 seek(data.rows[i].t)
}
function page(id){
 pause()
 if(id==='weather'){
  if(s.t<63600)s.t=64096.99
  s.range=s.t<windows[3][1]?2:3
  s.layer='radar';s.flashes=true
 }else if(s.page==='weather'){s.layer='none';s.flashes=false}
 s.page=id;s.cam=id==='weather'?'top':'orbit'
 document.body.classList.remove('expanded')
 layout()
 $('aside').scrollTop=0
 if(id==='analysis'){$('#analysis').scrollTop=0}
}
function header(){
 $('header').innerHTML=`<div class="brand"><img src="./mark.svg" alt=""><div><strong>N722BD</strong><span>Learjet 60</span></div></div>
 <nav>${pages.map(([id,name,ico])=>`<button data-page="${id}" class="${id===s.page?'active':''}">${icon(ico,17)}${name}</button>`).join('')}</nav>
 <div class="utilities"><button class="status" data-source="official"><i></i> Preliminary</button><button class="sources" data-source="all">${icon('BookOpen',16)}<span>Sources</span></button>${btn('share','Share2','Copy link to this view')}</div>`
}
function layout(){
 document.body.dataset.page=s.page
 $('main').hidden=s.page==='analysis';$('#analysis').hidden=s.page!=='analysis'
 header()
 if(s.page==='analysis'){analysis(s,data);return}
 const model=s.page==='aircraft',site=s.page==='site'
 $('.view').innerHTML=model?group([['orbit','3D model','Box'],['side','Side'],['front','Front'],['top','Top']],'cam',s.cam):
 site?group([['false','Recovery map','Map'],['true','Impact site','LocateFixed']],'close',String(s.close)):
 group([['orbit','3D view','Box'],['top','Top down','Map'],['follow','Follow','Focus']],'cam',s.cam)
 $('.tools').innerHTML=`<button class="square compass" data-action="north" title="Face north" aria-label="Face north" ${model?'hidden':''}><span class="north"><b>N</b><i></i></span></button>
 ${model?'':btn('layers','Layers','Map layers')}
 <div class="zoom">${btn('in','Plus','Zoom in')+btn('out','Minus','Zoom out')}</div>
 ${btn('reset','Scan','Reset view')+btn('expand',document.body.classList.contains('expanded')?'Minimize':'Maximize','Toggle wide view')}`
 $('.legend').innerHTML=model?'<span>Drag to rotate · Scroll to zoom</span>':site?s.close?'<span class="swatch field">Main debris field</span><span>Approximate extent</span>':'<span class="swatch parts">Recovered part</span><span class="swatch site">Impact</span>':
 '<span class="swatch path">Flight path</span><span class="swatch site">Impact site</span><button data-source="track">1:1 aircraft · illustrative attitude '+icon('Info',13)+'</button>'
 if(site&&s.siteTrack)$('.legend').innerHTML+='<span class="swatch speed">Ground track</span>'
 $('.scale').hidden=model
 $('.credit').textContent=model?'':s.range===0&&!site?'Natural Earth · USGS / USDA':'USGS / USDA · NAIP'
 $('#layer-menu').hidden=true
 $('#timeline').hidden=!replay()
 if(replay())timeline()
 panel(s,data)
 request()
}
function timeline(){
 const weather=s.page==='weather'
 $('.chart-head').innerHTML=`<div class="keys">${weather?'<b>Radar section · dBZ</b>':''}<button class="swatch path ${s.altLine||weather?'':'off'}" data-check="altLine">GNSS <span>altitude</span> (ft)</button>
 ${weather?'':'<button class="swatch speed '+(s.speedLine?'':'off')+'" data-check="speedLine">Groundspeed (kt)</button>'}
 <button class="swatch pressure ${s.pressure?'':'off'}" data-check="pressure">Baro <span>(ft)</span></button></div>
 ${group(windows.map(([name],i)=>[i,name]).slice(weather?2:0),'range',s.range)}`
 $('.transport').innerHTML=`
 <div class="player">${btn('back','SkipBack','Previous ADS-B fix','',16)}<button id="play" data-action="play" aria-label="Play">${icon(s.playing?'Pause':'Play',18)}</button>${btn('next','SkipForward','Next ADS-B fix','',16)}
 <div id="clock"></div><button id="zone" data-action="utc" title="Switch between local and UTC">${s.utc?'UTC':'EST'}${icon('ChevronDown',12)}</button>
 <label class="speed-control"><select aria-label="Playback speed">${[.25,.5,1,2,3,5,10,30,60,120,300].map(v=>'<option '+(s.speed===v?'selected':'')+' value="'+v+'">'+v+'×</option>').join('')}</select>${icon('ChevronDown',13)}</label></div>
 <div class="dateline">${icon('CalendarDays',15)}1 Nov 2026 <span>·</span> Greenacres, FL</div>
 ${btn('csv','Download','Download the 833 replay samples as CSV')}`
 $('.speed-control select').onchange=e=>{s.speed=+e.target.value}
}
function layers(){
 const menu=$('#layer-menu')
 const list=s.page==='site'?[['siteTrack','ADS-B ground track'],['daylight','Natural color'],['buildings','3D buildings'],['labels','Place names']]:[['daylight','Natural color'],['labels','Place names'],['inset','Aircraft detail inset'],['curtain','Altitude curtain'],['points','ADS-B fixes'],['debris','Recovery points'],['flashes','Lightning · 60 s']]
 menu.innerHTML='<h3>Map layers</h3>'+(s.page==='site'?group([['orbit','3D view'],['top','Top down']],'cam',s.cam):'')+list.map(([k,n])=>`<button class="check-row" data-check="${k}">${n}<i class="switch ${s[k]?'on':''}"></i></button>`).join('')+(s.page==='flight'?group([['none','Clear'],['radar','Radar'],['infrared','IR']],'layer',s.layer):'')+(s.page==='flight'&&s.layer!=='none'?'<p>See Weather for scales and scan times.</p>':'')
 menu.hidden=false
}
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false
 clearTimeout(hideToast);hideToast=setTimeout(()=>el.hidden=true,3200)
}
export function dialog(title,inner){
 $('.dialog-inner').innerHTML='<div class="dialog-head"><h2>'+title+'</h2>'+btn('dismiss','X','Close')+'</div>'+inner
 $('dialog').showModal();$('.dialog-inner').scrollTop=0
}
function sampleDialog(){
 pause()
 const p=sample(data.rows,s.t),m=motion(data.rows,s.t)
 const b=data.rows[p.i+1]
 const rawRate=p.rate==null?'—':fmt(p.rate)+' ft/min'
 dialog('Position details',`<div class="readout">
 <p>${clock(s.t,s.utc,true)} ${s.utc?'UTC':'EST'} · ${p.exact?'Archived ADS-B fix':'Interpolated between '+clock(data.rows[p.i].t,s.utc,true)+' and '+clock(b.t,s.utc,true)}</p>
 ${kv('Latitude',p.lat.toFixed(6)+'° N')+kv('Longitude',(-p.lon).toFixed(6)+'° W')+kv('GNSS height · WGS84',fmt(p.geo)+' ft')+kv('Pressure altitude',fmt(p.baro)+' ft'+(p.t>=64163.06?' · held':''))+kv('Groundspeed',fmt(p.gs,1)+' kt')+kv('Track · true',fmt(p.track,1)+'°')+kv('Derived vertical speed',fmt(m.vr)+' ft/min')+kv('Ground-path angle',m.slope==null?'—':fmt(m.slope,1)+'°')+kv('Last rate field',rawRate)+kv('Last reported NIC',p.nic??'—')+kv('Last squawk',p.squawk??'—')}
 ${warn('Decimal places preserve the source values or interpolation. They do not imply survey accuracy. The flight-path angle differs from body pitch.')}
 ${sourceLink('track')}</div>`)
}
function download(){
 const a=document.createElement('a')
 const lines=data.rows.map(p=>[clock(p.t,true,true),clock(p.t,false,true),p.lat,p.lon,p.geo,p.baro,p.gs,p.track,p.rate,p.flags&4?'geom':'baro',p.grate,p.nic,p.squawk,Number(p.t>=64163.06),motion(data.rows,p.t).vr?.toFixed(1)].join(','))
 const blob=new Blob([['UTC,EST,latitude,longitude,GNSS_ft,baro_ft,GS_kt,track_deg,rate_fpm,rate_source,geom_rate_fpm,last_NIC,last_squawk,pressure_held,derived_GNSS_5s_fpm',...lines].join('\r\n')],{type:'text/csv'})
 a.href=URL.createObjectURL(blob);a.download='N722BD-20261101-adsb-lol-ODbL.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function share(){
 let h=new URLSearchParams({view:s.page,t:s.t.toFixed(2),range:s.range})
 if(s.utc)h.set('utc','1')
 if(s.page==='site'){h.set('part',s.part);if(s.close)h.set('close','1')}
 if(s.component)h.set('component',s.component)
 const url=location.href.split('#')[0]+'#'+h.toString()
 try{await navigator.clipboard.writeText(url);toast('Link copied')}catch{dialog('Share this view','<input readonly value="'+url+'">')}
}
const actions={
 back:()=>step(-1),next:()=>step(1),play:toggle,utc(){s.utc=!s.utc;timeline();panel(s,data);request()},
 in:()=>scene?.magnify(1.3),out:()=>scene?.magnify(1/1.3),reset:()=>scene?.reset(),north:()=>scene?.north(),
 layers(){let m=$('#layer-menu');if(m.hidden)layers();else m.hidden=true},
 impact(){s.close=true;page('site')},expand(){document.body.classList.toggle('expanded');layout()},
 sample:sampleDialog,dismiss:()=>$('dialog').close(),share,csv:download
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!e.target.closest('#layer-menu')&&b?.dataset.action!=='layers')$('#layer-menu').hidden=true
 if(!b)return
 const d=b.dataset
 if(d.action){actions[d.action]?.();return}
 if(d.source){pause();sourceDialog(d.source,dialog);return}
 if(d.page){page(d.page);return}
 if(d.cam){s.cam=d.cam;layout();scene?.reset();return}
 if(d.range!=null){
  pause();s.range=+d.range;s.speed=[120,30,3,1][s.range]
  if(s.t<windows[s.range][1]||s.t===END)s.t=windows[s.range][1]
  if(s.range<2)s.cam='top';else if(s.page==='flight')s.cam='orbit'
  layout();return
 }
 if(d.check){
  s[d.check]=!s[d.check]
  if(d.check==='siteTrack'){layout();layers();return}
  if(['speedLine','pressure','altLine'].includes(d.check)){
   if(!s.altLine&&!s.pressure&&!s.speedLine)s.altLine=true
   timeline()
  }else if(!$('#layer-menu').hidden)layers()
  else panel(s,data)
  request();return
 }
 if(d.layer){
  s.layer=d.layer
  if(s.page==='weather')panel(s,data);else layers()
  if((s.layer==='radar'&&s.t<62990)||(s.layer==='infrared'&&s.t<63677))toast('No scan for this time. Select a later position.')
  request();return
 }
 if(d.event!=null){seek(events[+d.event][0]);return}
 if(d.seek!=null){s.range=3;page(d.to||'flight');seek(+d.seek);return}
 if(d.filter){s.filter=d.filter;panel(s,data);request();return}
 if(d.part){s.part=+d.part
  if(s.page==='site'&&!s.close){panel(s,data);request()}
  else{s.close=false;page('site')}
  return
 }
 if(d.close){s.close=d.close==='true';page('site');return}
 if(d.component!==undefined){
  s.component=d.component
  if(s.page==='aircraft'){panel(s,data);request()}else page('aircraft')
 }
})
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'){$('#layer-menu').hidden=true;document.body.classList.remove('expanded')}
 if(!replay()||$('dialog').open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  const dir=e.key==='ArrowRight'?1:-1
  if(e.shiftKey)step(dir);else seek(s.t+dir)
 }
})
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))e.target.close()})
init().catch(err=>{console.error(err);$('#loading').hidden=false;$('#loading').textContent='Could not load local data. Reload this page to retry.'})
