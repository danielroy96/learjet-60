import './style.css'
import './report.css'
import './cockpit.css'
import {inCockpit,deckViews,openCockpit} from './cockpit.js'
import {setFlightCommands,syncControls,ensureFlightUI,radioDisplay} from './flightUi.js'
import {fromRoad,openRoad,roadStart,roadFix} from './observer.js'
import {roadBar,roadViews,roadTelemetry} from './observerPanel.js'
import {cutActive,cutBar,cutTag,cutTelemetry,startMs,endMs} from './separation.js'
import {loadInputs} from './inputs.js'
import {initialView,readView,speeds,defaultSpeed,nearestFix} from './view.js'
import {visibleLayer,satelliteLayer,prepareVisible} from './visible.js'
import {isMRMS,prepareMRMS} from './mrms.js'
import {beamDialog} from './radar.js'
import {observationsDialog} from './observations.js'
import {records} from './records.js'
import {recoveryVector} from './partMap.js'
import {mapExport} from './mapExport.js'
import {withGlides,simRange,simEnd,casesFor,steps,liftBounds,simStart,shortNames} from './drift.js'
import {releaseRanges} from './releaseRanges.js'
import {fragmentHeader,modelNotes} from './fragmentPanel.js'
import {ORIGIN,sample,motion,derive,clock,windows,sectionStart,rangeStart,END,START,clamp,events,fmt,parts} from './data.js'
import {btn,icon,$,$$,pages,group,kv,warn,sourceLink} from './ui.js'
import {panel,telemetry} from './panels.js'
import {poseDialog} from './pose.js'
import {useRoll} from './performance.js'
import {focused,recoveryArea} from './recoveryArea.js'
import {siteCompare} from './siteGeometry.js'
import {renderView} from './renderView.js'
import {orderSwitcher,validAlternative} from './sequence.js'
import {releaseComparison} from './releaseFixes.js'
import {eventComparison} from './flightEvents.js'
import {partBounds,partTitle,openParts,partTimeline,partWindow,partSpans} from './partTimes.js'
import {chart} from './chart.js'
import {replayChange} from './motionChange.js'
import {goSection,questionDialog} from './guide.js'
import {bindHistory,bookmark} from './history.js'
import {qualitySummary,qualityValues,accuracyFields} from './quality.js'
import {analysis,sourceDialog} from './research.js'
const data={}
const s=initialView()
let radio=null
let scene,plot,plotParts,remember,highlighted=null,pending=false,last=0,hideToast
const fragment=()=>s.page==='fragments'
const replay=()=>['flight','weather','fragments'].includes(s.page)
const maxTime=()=>fragment()?simRange(s,data):END
const playEnd=()=>s.partSpan?partBounds(s,data)[1]:maxTime()
async function init(){
 const url=new URL(location.href)
 if(url.searchParams.has('retry-build')&&[...document.querySelectorAll('link[rel="stylesheet"]')].every(l=>l.sheet)){
  url.searchParams.delete('retry-build')
  history.replaceState(history.state,'',url.href)
 }
 Object.assign(data,await loadInputs())
 data.rows=derive(data.a9ab17.trace)
 data.elevator=withGlides(data.elevator,data['glide-check'],data['changing-drag'],data['glide-duration'],data['plate-replay'])
 scene=renderView($('#scene'),data,s,request,layout)
 $('#loading').hidden=true
 const highlight=location=>{if(location!==highlighted){highlighted=location;request()}}
 plot=chart(data,s,t=>seek(s.snap&&!fragment()?Math.max(rangeStart(s),nearestFix(data.rows,t).t):t),request,highlight,()=>!!radio)
 plotParts=partTimeline(data,s,seek,highlight,()=>remember())
 loadHash()
 remember=bindHistory(s,data,loadHash)
 document.fonts.ready.then(request)
}
function loadHash(){
 pause()
 disconnectRadio()
 Object.assign(s,readView(location.hash,data))
 s.t=Math.min(s.t,maxTime())
 document.body.classList.remove('expanded')
 layout()
 scene?.reset()
}
function request(){if(!pending){pending=true;requestAnimationFrame(frame)}}
function frame(now){
 pending=false
 if(cutActive(s)&&s.playing){
  if(last)s.cutMs=Math.min(endMs,s.cutMs+Math.min(200,now-last)*.01)
  last=now
  if(s.cutMs>=endMs){pause();remember()}
  else request()
 }else if(s.playing){
  const audioTime=radio?.time(s.t,s.speed,playEnd())
  if(audioTime!=null)s.t=audioTime
  else if(last)s.t+=Math.min(.2,(now-last)/1000)*s.speed
  if(fragment()&&!s.partSpan&&!s.longFall&&s.t>END){
   s.longFall=true;s.speed=30
   timeline()
   toast('Last fix reached · Modelled drift continues at 30×')
  }
  s.t=Math.min(playEnd(),s.t)
  last=now
  if(s.t>=playEnd()){pause();remember()}
  else request()
 }
 if(s.page==='analysis')return
 prepareMRMS(data,s,request)
 prepareVisible(data,s,request)
 if(replay()){
  if(s.partSpan&&partWindow(s,data)!==s.partSpan)timeline()
  if(s.partSpan)plotParts();else plot()
 }
 scene?.draw(replay()?highlighted:null)
 if(cutActive(s))cutTelemetry(s,data)
 if(fromRoad(s))roadTelemetry(s,data)
 if(replay()){
  const p=sample(data.rows,s.t),m=motion(data.rows,s.t)
  telemetry(s,data,p,m)
  if(radio)radioDisplay(s,true)
  let time=clock(s.t,s.utc,true)
  $('#clock').innerHTML=time.slice(0,8)+'<span>'+time.slice(8)+'</span>'
 }
}
function disconnectRadio(){
 if(!radio)return
 radio.close()
 radio=null
 radioDisplay(s,false)
 request()
}
async function radioDialog(caller){
 pause()
 const controls=await ensureFlightUI()
 if(!controls){toast('Radio controls unavailable. Please reload.');return}
 if(s.page==='flight'&&caller?.isConnected)controls.showRadio(caller,s.t)
}
function playRadio({player,t}){
 if(s.page!=='flight'||document.hidden){
  player?.close()
  return
 }
 pause()
 if(player){disconnectRadio();radio=player}
 if(!radio)return
 // Keep the selected camera and orientation. A narrow part-time window
 // would cut off most exchanges, so return to the normal flight clock.
 s.t=clamp(t,START,END)
 s.range=windows.findLastIndex(([,time])=>time<=s.t)
 s.speed=1
 s.partSpan=''
 layout()
 toggle()
 radioDisplay(s,true)
 remember()
 if(innerWidth<=800)window.scrollTo(0,0)
}
function pause(){
 s.playing=false;last=0
 if(radio){radio.stop();radioDisplay(s,true)}
 if($('#play')){$('#play').innerHTML=icon('Play',18);$('#play').setAttribute('aria-label','Play')}
}
function roadTime(t){
 pause()
 s.t=clamp(t,roadStart,END)
 request()
}
function roadPlay(){
 if(s.playing)pause()
 else{
  if(s.t>=END)s.t=roadStart
  s.playing=true;last=0
 }
 request()
}
function setCut(ms){
 pause()
 s.cutMs=clamp(ms,startMs,endMs)
 request()
}
function playCut(){
 if(s.playing)pause()
 else{
  if(s.cutMs>=endMs)s.cutMs=startMs
  s.playing=true;last=0
 }
 request()
}
function toggle(){
 if(!replay())return
 if(s.playing)pause()
 else{
  if(s.t>=playEnd())s.t=s.partSpan?partBounds(s,data)[0]:rangeStart(s)
  radio?.resume()
  s.playing=true;last=0;$('#play').innerHTML=icon('Pause',18);$('#play').setAttribute('aria-label','Pause')
 }
 request()
}
function seek(t){
 pause()
 if(fragment()){
  if(t>END&&!s.longFall){s.longFall=true;s.speed=30;timeline()}
  s.t=clamp(t,simStart,maxTime());request();return
 }
 s.t=clamp(t,START,END)
 if(s.page==='weather'&&s.t<sectionStart){
  s.range=1;s.cam='top';s.speed=defaultSpeed[1]
  page('flight')
 }
 let range=s.range
 while(range>0&&s.t<windows[range][1])range--
 if(range!==s.range){s.range=range;s.speed=defaultSpeed[range];layout()}
 request()
}
function step(dir){
 if(fragment()){
  const ts=steps(s,data)
  seek(dir<0?(ts.findLast(v=>v<s.t-.001)??simStart):(ts.find(v=>v>s.t+.001)??ts.at(-1)));return
 }
 const p=sample(data.rows,s.t)
 let i=clamp(p.i+(dir>0?1:p.exact?-1:0),0,data.rows.length-1)
 seek(data.rows[i].t)
}
function page(id){
 pause()
 if(fromRoad(s))s.speed=1
 s.partSpan=''
 if(id!=='flight')s.compare=false
 s.cut=s.cutMs=0
 if(id==='fragments'){
  s.range=3;s.speed=1;s.longFall=false;s.layer='none';s.flashes=false
  const selected=casesFor(s,data)[s.piece-1]
  s.t=Math.min(END,selected.release+6)
 }else if(fragment()){
  s.t=Math.min(END,s.t);s.speed=1
 }
 if(id==='weather'){
  if(s.t<sectionStart)s.t=64096.99
  s.range=s.t<windows[2][1]?1:s.t<windows[3][1]?2:3
  s.layer='radar';s.flashes=true;s.speed=defaultSpeed[s.range]
 }else if(s.page==='weather'){s.layer='none';s.flashes=false}
 s.page=id;s.section='';s.cam=id==='weather'?'top':'orbit'
 document.body.classList.remove('expanded')
 layout()
 $('aside').scrollTop=0
 if(window.innerWidth<=800)window.scrollTo(0,0)
 if(id==='analysis'){$('#analysis').scrollTop=0}
}
function header(){
 $('header').innerHTML=`<div class="brand"><img src="./mark.svg" alt=""><div><strong>N722BD</strong><span>Learjet 60</span></div></div>
 <nav>${pages.map(([id,name,ico])=>`<button data-page="${id}" class="${id===s.page?'active':''}">${icon(ico,17)}${name}</button>`).join('')}</nav>
 <div class="utilities"><button class="status" data-source="official"><i></i> Preliminary</button><button class="sources" data-source="all">${icon('BookOpen',16)}<span>Sources</span></button>${btn('share','Share2','Copy link to this view')}</div>`
}
function layout(){
 if(s.page!=='flight')disconnectRadio()
 document.body.dataset.page=s.page
 $('main').hidden=s.page==='analysis';$('#analysis').hidden=s.page!=='analysis'
 header()
 if(s.page==='analysis'){syncControls(s);analysis(s,data);return}
 scene.enter()
 const model=s.page==='aircraft',site=s.page==='site',one=fragment()&&s.cam==='map'
 if(!one)s.mapAll=false
 $('#scene').classList.toggle('part-comparison',s.mapAll)
 $('#scene').classList.toggle('roadside',fromRoad(s))
 $('#scene').classList.toggle('cockpit',inCockpit(s)&&!scene.flat)
 const views=scene.unavailable?[]:[['orbit',s.page==='weather'&&!satelliteLayer(s)?'3D radar':'3D view','Box']]
 views.push(['top',scene.unavailable?'Map':'Top down','Map'],['follow',fragment()?'Follow part':'Follow','Focus'])
 if(s.page==='flight'&&!scene.unavailable)views.push(['cockpit','Cockpit','View'])
 if(fragment())views.push(['map','Part map','MapPin'])
 $('.view').innerHTML=model&&scene.unavailable?'':model?group([['orbit','3D model','Box'],['side','Side'],['front','Front'],['top','Top']],'cam',s.cam):
 focused(s)?group(scene.unavailable?[['top','Map','Map']]:[['orbit','3D view','Box'],['top','Overhead','Map']],'cam',scene.unavailable?'top':s.cam):
 site?group([['false','Recovery map','Map'],['true','Impact site','LocateFixed']],'close',String(s.close)):
 group(views,'cam',scene.unavailable&&s.cam==='orbit'?'top':s.cam)
 if(s.page==='flight'&&!scene.unavailable){
  $('.view .seg').insertAdjacentHTML('beforeend','<button data-action="roadside" title="View the last eight seconds from South Military Trail">'+icon('Eye',15)+'Roadside</button>')
 }
 if(cutActive(s)){
  $('.view').innerHTML=scene.flat?'':group([['orbit','3D','Box'],['side','Side'],['front','Rear'],['top',s.cut===7?'Under':'Top']],'cam',s.cam)
  $('.view').innerHTML+='<div class="scene-badges"><button class="model-badge" data-component="">'+icon('ChevronLeft',13)+' Full aircraft</button><span class="model-badge">Model · Group '+s.cut+'</span></div>'
 }
 if(focused(s))$('.view').innerHTML+='<div class="scene-badges"><button class="model-badge" data-close="false">'+icon('ChevronLeft',13)+' All locations</button><span class="model-badge">Group '+s.part+'</span></div>'
 if(site&&s.close&&!scene.unavailable)$('.view').innerHTML+=group([['orbit','3D'],['top','Overhead'],['street','Road view']],'cam',s.cam)
 if(replay()){
  const uncertainty=fragment()?'<button class="model-badge" data-action="modelNotes">'+icon('Info',13)+' Simulation · timing uncertain</button>':s.page==='flight'&&s.shedding?'<div class="cloud-control"><button class="model-badge" data-action="modelNotes">'+icon('Info',13)+'<span id="release-count"></span></button><button class="model-badge" data-check="shedding" aria-label="Hide simulated fragments" title="Hide simulated fragments">'+icon('X',13)+'</button></div>':''
  const pose=!scene.flat&&s.cam!=='top'&&(s.cam==='follow'||inCockpit(s)||useRoll(s))?'<button class="model-badge" id="pose-mode" data-action="attitude" title="Compare orientation assumptions">'+icon('Plane',13)+'<span></span></button>':''
  const cloud=!scene.flat&&(s.cam==='follow'||inCockpit(s))?'<div class="cloud-control"><button class="model-badge" data-action="toggleCloud" title="Toggle illustrative HRRR cloud and precipitation" aria-pressed="'+((inCockpit(s)?s.deckClouds:s.clouds)&&s.daylight)+'">'+icon('CloudRain',14)+'<span id="cloud-state"></span></button><button class="model-badge" data-study="clouds" aria-label="How are clouds estimated?" title="How are clouds estimated?">'+icon('Info',14)+'</button></div>':''
  const showAll=one?'<button class="model-badge" data-action="pairMap" aria-pressed="'+s.mapAll+'">'+icon('Map',13)+(s.mapAll?'Group '+s.piece+' only':'All 8')+'</button>':''
  const scale=one&&!s.mapAll?'<button class="model-badge" data-action="mapEnd">'+icon(s.mapEnd?'Route':'LocateFixed',13)+(s.mapEnd?'Full path':'Compare landing')+'</button>':''
  const note=one?'<button class="model-badge" data-action="modelNotes">'+icon('Info',13)+(s.mapAll?' Model · '+fmt(recoveryVector(casesFor(s,data)[s.piece-1]).distance/1000,2)+' km to dot':' Model · group '+s.piece)+'</button>':uncertainty
  if(note||pose||cloud)$('.view').innerHTML+='<div class="scene-badges">'+note+showAll+scale+pose+cloud+'</div>'
  if(s.compare)$('.view').innerHTML+=orderSwitcher(s)
 }
 if(scene.unavailable)$('.view').innerHTML+='<button class="model-badge flat-note" data-action="planInfo">'+icon('Info',12)+' 2D · WebGL unavailable</button>'
 $('.tools').innerHTML=`<button class="square compass" data-action="north" title="Face north" aria-label="Face north" ${model?'hidden':''}><span class="north"><b>N</b><i></i></span></button>
 ${model?'':btn('layers','Layers','Map layers')}
 <div class="zoom">${btn('in','Plus','Zoom in')+btn('out','Minus','Zoom out')}</div>
 ${btn('reset','Scan','Reset view')+btn('expand',document.body.classList.contains('expanded')?'Minimize':'Maximize','Toggle wide view')}`
 if(cutActive(s)&&scene.flat)$('.tools').innerHTML=btn('expand',document.body.classList.contains('expanded')?'Minimize':'Maximize','Toggle wide view')
 $('.legend').innerHTML=model?'<span>Drag to rotate · Scroll to zoom</span>':site?s.close?'<span class="swatch field">Main debris field</span><span>Approximate extent</span>':'<span class="swatch parts">Recovered part</span><span class="swatch site">Impact</span>':
 '<span class="swatch path">Flight path</span><span class="swatch site">Impact site</span><button data-action="attitude">1:1 aircraft · illustrative attitude '+icon('Info',13)+'</button>'
 if(fragment())$('.legend').innerHTML='<span class="swatch path">Aircraft</span><span class="swatch speed">Modelled</span><span class="swatch target">Recovery</span>'
 if(fragment()&&s.cam==='follow')$('.legend').innerHTML='<span class="swatch speed" id="follow-caption"></span>'
 if(s.page==='weather'&&s.layer==='radar'&&s.cam==='orbit'&&s.curtain)$('.legend').innerHTML='<span class="swatch path">Flight path</span><button class="slice-info" data-action="rays">KAMX · 17:45:48 UTC '+icon('Info',13)+'</button>'
 if(scene.flat&&model)$('.legend').innerHTML='<span>Plan illustration · '+(s.component==='elevator'?'Left elevator':s.component==='aileron'?'Ailerons':s.component==='fin'?'Right fin below tail':'17.90 × 13.34 m')+'</span>'
 if(scene.flat&&replay()&&!fragment())$('.legend').innerHTML='<span class="swatch path">Flight path</span><span class="swatch site">Impact site</span><span>Position symbol</span>'
 if(scene.flat&&fragment())$('.legend').innerHTML='<span class="swatch path">Aircraft</span><span class="swatch speed">Modelled</span><span class="swatch target">Recovery</span>'
 if(isMRMS(s))$('.legend').innerHTML='<span class="swatch path">Flight path</span><span id="mosaic-stamp"></span>'
 if(visibleLayer(s))$('.legend').innerHTML='<span id="sun-stamp"></span>'
 if(one&&s.mapAll)$('.legend').innerHTML='<span class="swatch path">Aircraft</span><span class="release-symbol">Model release</span><span class="swatch target">Recovery</span><span class="swatch site">Impact</span>'
 else if(one)$('.legend').innerHTML+='<span hidden class="map-key">White ring · size of map dot</span>'
 if(focused(s))$('.legend').innerHTML='<span>White ring · size of map dot</span>'+(recoveryArea(s,data).show?'<span class="swatch speed">Model landing</span>':'')
 else if(site&&s.siteTrack)$('.legend').innerHTML+='<span class="swatch speed">Ground track</span>'
 if(cutActive(s))$('.legend').innerHTML=scene.flat?'<span>Model · displacement from reference</span>':'<span>Constant velocity · fixed attitude</span>'
 if(inCockpit(s)&&!scene.flat)$('.legend').innerHTML='<div id="pilot-views" class="flight-ui dark"></div>'
 $('.scale').hidden=inCockpit(s)&&!scene.flat||model&&(!cutActive(s)||scene.flat)
 $('.credit').textContent=model?'':s.range===0&&!site?'Natural Earth · USGS / USDA':'USGS / USDA · NAIP'
 $('#layer-menu').hidden=true
 $('#timeline').hidden=!replay()
 cutBar(s)
 roadBar(s,data)
 if(fromRoad(s))roadViews(s,scene.flat)
 if(cutActive(s))cutTelemetry(s,data)
 if(replay())timeline()
 panel(s,data)
 if(fromRoad(s))roadTelemetry(s,data)
 request()
}
function timeline(){
 s.partSpan=partWindow(s,data)
 const detailed=!!s.partSpan
 $('#part-times').hidden=!detailed
 $('#timeline').classList.toggle('time-detail',detailed)
 $('.plot').hidden=detailed
 if(detailed){
  plot.clearMarkers()
 }else plotParts()
 $('.tip').hidden=true
 const weather=s.page==='weather'
 $('.chart-head').innerHTML=`<div class="keys">${weather?'<b>'+(isMRMS(s)?'MRMS':'Radar')+' section · dBZ</b>':''}<button class="swatch path ${s.altLine||weather?'':'off'}" data-check="altLine">GNSS <span>altitude</span> (ft)</button>
 ${weather?'':'<button class="swatch speed '+(s.speedLine?'':'off')+'" data-check="speedLine">Groundspeed (kt)</button>'}
 <button class="swatch pressure ${s.pressure?'':'off'}" data-check="pressure">Baro <span>(ft)</span></button></div>
 ${group(windows.map(([name],i)=>[i,weather&&i===1?(isMRMS(s)?'Full section':'All rays'):name]).slice(weather?1:0),'range',s.range)}`
 if(fragment())$('.chart-head').innerHTML=fragmentHeader(s)
 const seg=$('.chart-head .seg')
 if(detailed){
  seg.querySelector('.active')?.classList.remove('active')
  $('.chart-head').firstElementChild.outerHTML=partTitle()
 }
 seg.insertAdjacentHTML('beforeend','<button data-action="partTimes" aria-pressed="'+detailed+'" class="pt-switch '+(detailed?'active':'')+'" title="Show each modelled separation on its own timeline row">'+icon('SquareStack',12)+'Part times</button>')
 $('.transport').innerHTML=`
 <div class="player">${btn('back','SkipBack','Previous ADS-B fix','',16)}<button id="play" data-action="play" aria-label="${s.playing?'Pause':'Play'}">${icon(s.playing?'Pause':'Play',18)}</button>${btn('next','SkipForward','Next ADS-B fix','',16)}
 <button id="clock" data-action="records" title="Go to a time or browse all ADS-B records" aria-label="Go to a time or browse all ADS-B records"></button><button id="zone" data-action="utc" title="Switch between local and UTC">${s.utc?'UTC':'EST'}${icon('ChevronDown',12)}</button>
 <label class="speed-control"><select aria-label="Playback speed">${speeds.map(v=>'<option '+(s.speed===v?'selected':'')+' value="'+v+'">'+v+'×</option>').join('')}</select>${icon('ChevronDown',13)}</label></div>
 ${s.page==='flight'?'<button id="atc-open" data-action="radio" aria-haspopup="dialog" aria-label="ATC audio and timing" title="ATC radio excerpts · Off">'+icon('Radio',15)+'ATC<span> audio</span></button>':''}
 <div class="dateline">${icon('CalendarDays',15)}1 Nov 2026 <span>·</span> Greenacres, FL</div>
 ${btn('csv','Download','Download the 833 replay samples as CSV')}`
 if(fragment()){
  const jump=$('#clock')
  jump.dataset.action='modelNotes'
  jump.title='Model clock and assumptions'
  jump.setAttribute('aria-label',jump.title)
  for(const [name,title] of [['back','Previous model event'],['next','Next model event'],['csv','Download model trajectories as CSV']]){
   let b=$('.transport [data-action="'+name+'"]')
   b.title=title;b.setAttribute('aria-label',title)
   if(name==='csv')b.dataset.action='modelCSV'
  }
  $('.dateline').innerHTML='<button class="text-link" data-action="fromRelease">'+icon('RotateCcw',14)+' Play from first release</button>'
 }
 $('.speed-control select').onchange=e=>{s.speed=+e.target.value;radio?.stop();if(s.speed===1)radio?.resume();request()}
}
function layers(){
 const menu=$('#layer-menu')
 const list=fragment()?[['daylight','Natural colour'],['labels','Place names'],['inset','Aircraft detail inset'],['showAll','All groups'],['fallLines','Predicted paths'],['buildings','3D buildings']]:s.page==='site'?[['siteTrack','ADS-B ground track'],['daylight','Natural colour'],['buildings','3D buildings'],['labels','Place names']]:[['daylight','Natural colour'],['labels','Place names'],['inset','Aircraft detail inset'],['buildings','3D buildings'],['curtain','Altitude curtain'],['points','ADS-B fixes'],['debris','Recovery points'],['flashes','Lightning · 60 s']]
 if(focused(s))list.shift()
 if(s.page==='weather'&&!satelliteLayer(s))list.find(row=>row[0]==='curtain')[1]=isMRMS(s)&&s.echo?'3D echo surface':'3D radar section'
 if(replay())list.splice(3,0,[fragment()?'fragmentRoll':'roll','Modelled bank'])
 if(s.page==='flight')list.splice(5,0,['releases','Modelled separations'],['shedding','Animate fragments'])
 if(replay())list.splice(1,0,['clouds','HRRR clouds · Follow'])
 if(inCockpit(s))list.splice(0,list.length,['deckRoll','Modeled bank'],['deckClouds','HRRR clouds'],['deckScreens','Reconstructed displays'],['buildings','3D buildings'],['releases','Separation markers'])
 if(scene.flat)for(let i=list.length-1;i>=0;i--){
  const key=list[i][0]
  if(['clouds','inset','buildings','roll','fragmentRoll','curtain','deckRoll','deckClouds','deckScreens'].includes(key)||s.cam==='map'&&['showAll','fallLines'].includes(key))list.splice(i,1)
 }
 menu.innerHTML=(inCockpit(s)?'<h3>Pilot view</h3>':'<h3>Map layers</h3>')+(s.page==='site'&&!scene.flat?group([['orbit','3D view'],['top','Top down']],'cam',s.cam):'')+list.map(([k,n])=>`<button class="check-row" data-check="${k}">${n}<i class="switch ${s[k]?'on':''}"></i></button>`).join('')+(s.page==='flight'&&!inCockpit(s)?group([['none','Clear'],['radar','Radar'],['infrared','IR'],['visible','Visible']],'layer',s.layer):'')+(s.page==='flight'&&s.layer!=='none'?'<p>See Weather for scales and scan times.</p>':'')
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
 const rawRate=p.rate==null?'—':fmt(p.rate)+' ft/min · '+(p.flags&4?'GNSS':'baro')
 dialog('Position details',`<div class="readout">
 <p>${clock(s.t,s.utc,true)} ${s.utc?'UTC':'EST'} · ${p.exact?'Archived ADS-B fix':'Interpolated between '+clock(data.rows[p.i].t,s.utc,true)+' and '+clock(b.t,s.utc,true)}</p>
 ${kv('Latitude',p.lat.toFixed(6)+'° N')+kv('Longitude',(-p.lon).toFixed(6)+'° W')+kv('GNSS height · WGS84',fmt(p.geo)+' ft')+kv('Pressure altitude',fmt(p.baro)+' ft'+(p.t>=64163.06?' · held':''))+kv('Groundspeed',fmt(p.gs,1)+' kt')+kv('Track · true',fmt(p.track,1)+'°')+kv('Derived vertical speed',fmt(m.vr)+' ft/min')+kv('Ground-path angle',m.slope==null?'—':fmt(m.slope,1)+'°')+kv('Last rate field',rawRate)+kv('Last reported NIC',p.nic??'—')+kv('Last squawk',p.squawk??'—')}
 ${qualitySummary(p,s.utc)}
 ${warn('Decimal places preserve the source values or interpolation. They do not imply survey accuracy. The flight-path angle differs from body pitch.')}
 <div class="records-foot"><button class="text-link" data-action="records">${icon('Clock3',14)} Find a time or fix</button>${sourceLink('track')}</div></div>`)
}
function download(){
 const a=document.createElement('a')
 const lines=data.rows.map(p=>[clock(p.t,true,true),clock(p.t,false,true),p.lat,p.lon,p.geo,p.baro,p.gs,p.track,p.rate,p.flags&4?'geom':'baro',p.grate,p.nic,p.squawk,Number(p.t>=64163.06),motion(data.rows,p.t).vr?.toFixed(1),p.flags,p.qualityTime==null?'':clock(p.qualityTime,true,true),...qualityValues(p)].join(','))
 const blob=new Blob([['UTC,EST,latitude,longitude,GNSS_ft,baro_ft,GS_kt,track_deg,rate_fpm,rate_source,geom_rate_fpm,last_NIC,last_squawk,pressure_held,derived_GNSS_5s_fpm,readsb_flags,extended_record_UTC,'+accuracyFields.map(([k])=>'record_'+k).join(','),...lines].join('\r\n')],{type:'text/csv'})
 a.href=URL.createObjectURL(blob);a.download='N722BD-20261101-adsb-lol-ODbL.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function share(){
 const url=location.href.split('#')[0]+bookmark(s,data)
 try{await navigator.clipboard.writeText(url);toast('Link copied')}catch{dialog('Share this view','<input readonly value="'+url+'">')}
}
function modelCSV(){
 const text=['scenario,recovery_group,release_utc_s,elapsed_s,east_m,north_m,above_site_m,beta_kg_m2,landing_miss_m,model_utc,model_latitude,model_longitude,approx_recovery_latitude,approx_recovery_longitude,release_basis,glide_delay_s,glide_bearing_true,glide_lift_drag,beta_after_kg_m2,change_after_s,glide_duration_s,beta_glide_kg_m2,plate_shape,plate_loading_kg_m2,plate_incidence_degrees,plate_aligned_outside_glide,extra_cd']
 for(const a of casesFor(s,data)){
  const hit=parts[a.id-1]
  for(const p of a.path){
   const [dt,x,y]=p
   text.push([s.run,a.id,a.release,...p,a.beta,a.miss,clock(a.release+dt,true,true),(ORIGIN[0]+y/110798).toFixed(6),(ORIGIN[1]+x/99584).toFixed(6),hit.lat.toFixed(5),hit.lon.toFixed(5),a.shared?'group_fit':a.switchDelay!=null?'shared_fit':a.forced?'fixed':'fitted',a.delay,a.toward,a.ratio,a.betaAfter,a.switchDelay,a.ratio?(a.duration??+(a.touch-a.release-a.delay).toFixed(3)):null,a.glideBeta,a.plate,a.plate?a.sigma:null,a.plate?a.angle:null,a.aligned,a.addedDrag].join(','))
  }
 }
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([text.join('\r\n')],{type:'text/csv'}))
 a.download='N722BD-modelled-fragments-'+s.run+'.csv'
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function toggleDeck(k){
 if(!['deckRoll','deckClouds','deckScreens'].includes(k))return
 s[k]=!s[k]
 syncControls(s)
 if(k==='deckClouds')$('[data-action="toggleCloud"]')?.setAttribute('aria-pressed',String(s[k]))
 if(!$('#layer-menu').hidden)layers()
 request()
}
function toggleCloud(){
 if(inCockpit(s)){toggleDeck('deckClouds');return}
 s.clouds=!(s.clouds&&s.daylight&&s.cam==='follow')
 if(s.clouds){
  s.daylight=true
  s.cam='follow'
 }
 layout()
}
const actions={
 modelCSV,toggleCloud,
 radio:()=>radioDialog($('#atc-open')),
 deckPlay(){
  pause()
  openCockpit(s,END-8)
  timeline();scene.reset();toggle()
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 fixComparison(){pause();releaseComparison(s,data,dialog)},
 flightEvents(){pause();eventComparison(s,data,dialog)},
 partTimes(){
  pause()
  if(inCockpit(s))s.cam='orbit'
  if(s.partSpan){s.partSpan='';s.speed=1}
  else openParts(s,data,'fit',false)
  layout()
 },
 roadside(){
  const t=s.t>=roadStart&&s.t<=END?s.t:END
  s.area=false;s.close=true
  if(s.page!=='site')page('site')
  pause()
  openRoad(s,t)
  s.daylight=s.buildings=true
  layout();scene.reset();$('aside').scrollTop=0
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 roadPlay,roadBack:()=>roadTime(roadFix(data.rows,s.t,-1)),roadNext:()=>roadTime(roadFix(data.rows,s.t,1)),
 roadZone(){s.utc=!s.utc;layout()},
 roadFlight(){page('flight')},
 roadParts(){page('flight');openParts(s,data,'90',false);layout()},
 roadLocate(){s.locateJet=!s.locateJet;roadViews(s,scene.flat);request()},
 roadRoll(){
  s.roll=!s.roll
  const b=$('[data-action="roadRoll"]')
  b.setAttribute('aria-pressed',s.roll)
  b.querySelector('.switch').classList.toggle('on',s.roll)
  request()
 },
 cutPlay:playCut,cutNext:()=>setCut(Math.round(s.cutMs)+5),cutBack:()=>setCut(Math.round(s.cutMs)-5),
 pairMap(){
  pause()
  const {partSpan,t,speed}=s
  if(!fragment()){
   page('fragments')
   Object.assign(s,{partSpan,t,speed})
  }
  s.mapAll=!(s.cam==='map'&&s.mapAll)
  s.mapEnd=false;s.cam='map'
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 mapEnd(){
  s.mapEnd=!s.mapEnd
  $('.release-hide')?.click()
  layout();scene.reset()
 },
 planInfo(){
  pause()
  dialog('2D map',`<p>The browser did not provide a WebGL 2 graphics context. The map, observations and timeline use the same data as the 3D replay.</p>
  <p>Drag to pan and use the zoom controls, pinch or scroll. The arrow marks position and ground track. Its size is symbolic. On the Part map, select the predicted landing to jump to that moment. Select Recovery to open the approximate NTSB location.</p>
  <p>To try 3D again, check hardware acceleration and reload in a WebGL 2 browser.</p>`)
 },
 questions(){pause();questionDialog(dialog)},
 mapExport(){pause();mapExport(s,data,dialog)},
 logParts(){
  if(s.compare)s.compare=false
  s.shedding=!s.shedding
  if(s.shedding)s.releases=true
  else s.partSpan=''
  layout()
 },
 sequence(){
  pause()
  if(inCockpit(s))s.cam='orbit'
  if(s.compare){s.compare=false;layout();return}
  if(!validAlternative(s.run))s.run='latePair'
  if(s.page!=='flight'||s.t<simStart){s.t=64109;s.speed=1}
  s.range=3;s.shedding=s.releases=s.compare=true
  if(![1,5].includes(s.piece))s.piece=1
  if(s.speed>3)s.speed=1
  if(s.page!=='flight')page('flight')
  else layout()
  scene.reset()
 },
 changeReplay(){replayChange(s,data['motion-change']);page('flight')},
 sequencePlay(){
  pause();s.range=3;s.speed=1;s.t=simStart
  layout();scene.reset();toggle()
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 baseLog(){
  s.run='main';s.compare=false;s.releases=s.shedding=true
  pause();layout()
 },
 groundCompare(){pause();siteCompare(s,data,dialog)},
 rays(){pause();beamDialog(s,data,dialog)},
 attitude(){pause();poseDialog(s,data,dialog)},
 modelNotes(){pause();modelNotes(data,dialog)},
 fromRelease(){
  pause();s.speed=1;s.longFall=false
  s.t=Math.max(simStart,Math.min(...casesFor(s,data).map(a=>a.release))-2)
  timeline();toggle()
 },
 elevatorStudy(){page('analysis');goSection('elevator')},
 back:()=>step(-1),next:()=>step(1),play:toggle,utc(){s.utc=!s.utc;timeline();panel(s,data);request()},
 in:()=>scene?.magnify(1.3),out:()=>scene?.magnify(1/1.3),reset:()=>scene?.reset(),north:()=>scene?.north(),
 layers(){let m=$('#layer-menu');if(m.hidden)layers();else m.hidden=true},
 impact(){s.area=false;s.close=true;page('site')},expand(){document.body.classList.toggle('expanded');layout()},
 records(){pause();records(s,data,dialog,t=>{
  if(!replay()||fragment())page('flight')
  seek(t)
 })},
 sample:sampleDialog,dismiss:()=>$('dialog').close(),share,csv:download
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!e.target.closest('#layer-menu')&&b?.dataset.action!=='layers')$('#layer-menu').hidden=true
 if(!b)return
 const d=b.dataset
 if(d.action){actions[d.action]?.();return}
 if(d.alternative&&s.compare){
  if(!validAlternative(d.alternative))return
  pause()
  const focus=b.closest('.view')?'.view':'#order-panel'
  const scroll=$('#order-panel').scrollTop
  s.run=d.alternative
  if(![1,5].includes(s.piece))s.piece=1
  layout()
  $('#order-panel').scrollTop=scroll
  $(focus+' [data-alternative="'+s.run+'"]').focus({preventScroll:true})
  return
 }
 if(d.moment||d.releasePair){
  if(d.releasePair)s.piece=+d.releasePair
  else if(![1,5].includes(s.piece))s.piece=1
  seek(d.moment?+d.moment:casesFor(s,data)[s.piece-1].release)
  if(innerWidth<=800&&d.releasePair)window.scrollTo(0,0)
  return
 }
 if(d.observations){pause();observationsDialog(s,data,dialog,d.observations);return}
 if(d.source){pause();sourceDialog(d.source,dialog);return}
 if(d.page){page(d.page);return}
 if(d.cutPart){
  pause()
  const id=+d.cutPart
  if(s.page==='flight'||s.page==='weather')s.fragmentRoll=s.roll
  s.piece=id
  s.component=cutTag(id)
  s.t=casesFor(s,data)[id-1].release
  if(s.page!=='aircraft')page('aircraft')
  s.cut=id;s.cutMs=0;s.cam='orbit'
  layout();scene.reset();$('aside').scrollTop=0
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.roadTime!=null){roadTime(+d.roadTime);return}
 if(d.roadSouth!=null||d.roadTrack!=null){
  if(d.roadSouth!=null)s.south=d.roadSouth==='1'
  if(d.roadTrack!=null)s.trackJet=d.roadTrack==='1'
  layout();scene.reset();return
 }
 if(d.cutTime!=null){setCut(+d.cutTime);return}
 if(d.cutJump){
  s.roll=s.fragmentRoll
  s.piece=+d.cutJump
  s.range=3;s.speed=1;s.releases=s.shedding=true
  s.t=casesFor(s,data)[s.piece-1].release
  page('flight');return
 }
 if(d.airReplay){
  s.piece=+d.airReplay
  s.layer='none';s.flashes=false;s.showAll=true
  s.t=casesFor(s,data)[s.piece-1].release
  page('flight')
  openParts(s,data,'focus')
  layout();scene.reset()
  return
 }
 if(d.loadTime){
  s.aeroTime=+d.loadTime
  s.aeroBias=0;s.aeroSeconds=5;s.aeroPlot='q'
  page('analysis');goSection('loads');return
 }
 if(d.cloudTime){
  s.t=+d.cloudTime
  s.clouds=s.daylight=true;s.layer='none';s.flashes=false
  s.range=s.t>=windows[3][1]?3:s.t>=windows[2][1]?2:1;s.speed=1
  page('flight');s.cam='follow';layout();scene?.reset();return
 }
 if(d.area){
  if(!focused(s))s.siteFit=d.fit==='1'
  s.part=+d.area;s.area=true;s.close=false
  if(s.page==='site'&&s.cam==='top'){layout();scene.reset();$('aside').scrollTop=0;if(innerWidth<=800)window.scrollTo(0,0)}
  else page('site')
  return
 }
 if(d.areaRelease){
  s.piece=+d.areaRelease;s.range=3;s.speed=1;s.releases=s.shedding=true
  s.t=casesFor(s,data)[s.piece-1].release;page('flight');return
 }
 if(d.groupJump){
  pause()
  const play=b.id==='group-play'
  s.run=d.groupRun;s.piece=+d.groupJump;s.shedding=s.releases=s.showAll=true
  s.range=3;s.speed=1;s.longFall=false;s.layer='none';s.flashes=false
  s.t=casesFor(s,data)[s.piece-1].release
  page('flight')
  if(play){
   s.t=Math.max(simStart,s.t-1.2);s.cam='follow';s.roll=true;s.speed=.5
   layout();scene?.reset();toggle()
  }
  return
 }
 if(d.study){
  if(d.releaseAir)s.piece=+d.releaseAir
  if($('dialog').open)$('dialog').close()
  if(d.study==='groups'&&s.page!=='analysis'){
   const a=casesFor(s,data)[0]
   s.groupWeather=a.weather||(s.run==='forecast'?'forecast':'main')
   s.groupCount=a.limit||3
  }
  if(s.page!=='analysis')page('analysis')
  goSection(d.study);return
 }
 if(d.cam){
  if(d.cam==='cockpit')openCockpit(s)
  else s.cam=d.cam
  s.mapAll=s.mapEnd=false;layout();scene?.reset();return
 }
 if(d.mapTrial){
  pause()
  if(d.run){s.run=d.run;s.showAll=true}
  s.piece=+d.mapTrial
  if(!fragment())page('fragments')
  s.cam='map';s.mapAll=false;s.mapEnd=d.landing==='1';s.longFall=s.mapEnd;s.speed=1
  s.t=casesFor(s,data)[s.piece-1][s.mapEnd?'touch':'release']
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.partSpan&&partSpans.includes(d.partSpan)){
  pause();openParts(s,data,d.partSpan,false)
  timeline();request();return
 }
 if(d.fixTime){
  seek(+d.fixTime);return
 }
 if(d.fixShow){
  $('dialog').close()
  pause()
  s.piece=+d.fixShow
  openParts(s,data,'focus')
  s.t=+d.time
  if(partWindow(s,data)!=='focus')s.partSpan='90'
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.refJump!=null){
  $('dialog').close()
  const t=+d.refJump
  pause()
  const [lo,hi]=partBounds(s,data)
  if(t<lo||t>hi){openParts(s,data,'90',false);timeline()}
  seek(t);remember()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.laneJump){
  pause();s.piece=+d.laneJump;s.mapEnd=false
  s.t=casesFor(s,data)[s.piece-1].release
  if(fragment()&&s.cam==='map')layout()
  else{if(fragment())panel(s,data);request()}
  return
 }
 if(d.range!=null){
  s.partSpan=''
  pause();s.range=+d.range;s.speed=defaultSpeed[s.range]
  if(s.t<rangeStart(s)||s.t===END)s.t=rangeStart(s)
  if(!inCockpit(s)){if(s.range<2)s.cam='top';else if(s.page==='flight')s.cam='orbit'}
  layout();return
 }
 if(d.pose){
  s[inCockpit(s)?'deckRoll':fragment()?'fragmentRoll':'roll']=d.pose==='roll'
  if(s.cam==='top')s.cam='orbit'
  $('dialog').close();layout();return
 }
 if(d.check){
  if(d.check.startsWith('deck')){toggleDeck(d.check);return}
  if(d.check==='weatherParts'){
   s.weatherParts=!s.weatherParts
   layout()
   if(s.weatherParts&&innerWidth<=800)window.scrollTo(0,0)
   return
  }
  if(d.check==='clouds'){toggleCloud();return}
  if(d.check==='shedding'){
   const open=!$('#layer-menu').hidden
   actions.logParts()
   if(open)layers()
   return
  }
  s[d.check]=!s[d.check]
  if(d.check==='releases'&&s.partSpan){
   if(s.compare)s.compare=false
   layout();layers();return
  }
  if(d.check==='releases'&&s.compare){s.compare=false;layout();layers();return}
  if(cutActive(s)&&['cutHighlight','fragmentRoll'].includes(d.check)){
   b.setAttribute('aria-pressed',s[d.check])
   b.querySelector('.switch').classList.toggle('on',s[d.check])
   request();return
  }
  if(d.check==='daylight'&&!s.daylight&&s.clouds){s.clouds=false;layout();layers();return}
  if(['siteFit','siteTrack','roll','fragmentRoll','curtain'].includes(d.check)){
   if(['roll','fragmentRoll'].includes(d.check)&&s.cam==='top'&&s[d.check])s.cam='orbit'
   layout();if(d.check!=='siteFit')layers();return
  }
  if(['speedLine','pressure','altLine'].includes(d.check)){
   if(!s.altLine&&!s.pressure&&!s.speedLine)s.altLine=true
   timeline()
  }else if(!$('#layer-menu').hidden)layers()
  else {panel(s,data)}
  request();return
 }
 if(d.echo!=null){
  s.echo=+d.echo
  const needReset=s.cam!=='orbit'||!s.curtain
  s.cam='orbit';s.curtain=true
  layout()
  if(needReset)scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.visibleTime){
  pause();s.t=+d.visibleTime
  if(s.page!=='weather')page('weather')
  s.layer='visible';s.cam='top';s.range=1;s.speed=3
  if(d.visibleHeight!=null){s.visibleHeight=+d.visibleHeight;s.visibleFrame=d.pinFrame==null?-1:+d.pinFrame}
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.mosaicJump||d.releaseWeather){
  pause()
  if(d.releaseWeather){
   s.piece=+d.releaseWeather
   s.weatherParts=true
   s.t=casesFor(s,data)[s.piece-1].release
  }else s.t=+d.mosaicJump
  if(s.page!=='weather')page('weather')
  s.layer='mrms';s.cam='orbit';s.curtain=true;s.mosaicLevel=s.mosaicFrame=-1
  if(d.pinFrame!=null){
   s.mosaicFrame=+d.pinFrame;s.mosaicLevel=+d.pinLevel;s.echo=0
   s.partSpan='';s.weatherParts=false
  }
  s.range=s.t<windows[2][1]?1:s.t<windows[3][1]?2:3
  layout();scene.reset();return
 }
 if(d.layer){
  s.layer=d.layer
  layout();if(s.page==='flight')layers()
  if((s.layer==='radar'&&s.t<62990)||(s.layer==='infrared'&&s.t<63677))toast('No scan for this time. Select a later position.')
  request();return
 }
 if(d.jumpRelease){
  s.piece=+d.jumpRelease
  s.run='main';s.showAll=true
  page('fragments')
  seek(casesFor(s,data)[s.piece-1].release)
  return
 }
 if(d.sim){
  s.piece=+d.sim;s.run=d.run||'main';s.showAll=!d.run
  page('fragments')
  if(d.run){
   s.showAll=false;s.longFall=true;s.speed=30
   s.t=Math.max(...data.elevator.pair[d.run].map(q=>q.touch))
   layout()
  }
  return
 }
 if(d.span){
  s.partSpan=''
  pause();s.longFall=d.span==='long';s.speed=s.longFall?30:1
  s.t=Math.min(s.t,maxTime());timeline();request();return
 }
 if(d.liftReplay){
  s.run=d.plateRun||'glide165';s.piece=+d.liftReplay;s.showAll=false
  page('fragments')
  s.cam='follow';s.t=casesFor(s,data)[s.piece-1].release-1.5
  s.longFall=true;s.speed=5
  layout();scene.reset();toggle();return
 }
 if(d.liftBoundary!=null){
  const a=casesFor(s,data)[s.piece-1]
  if(!a.ratio)return
  pause()
  const t=liftBounds(a)[+d.liftBoundary]
  if(s.cam==='map')s.mapEnd=false
  s.longFall=true;s.speed=5
  s.t=t;layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.dragChange){
  const a=casesFor(s,data)[s.piece-1]
  if(a.switchDelay!=null){
   const t=a.release+a.switchDelay
   s.cam='follow';s.longFall=t>END;s.t=t;s.speed=.25
   pause();layout();scene?.reset()
   if(innerWidth<=800)window.scrollTo(0,0)
  }
  return
 }
 if(d.trial){
  if(s.cam==='map'&&d.trial==='release'&&s.mapEnd){s.mapEnd=false;layout();scene.reset()}
  const a=casesFor(s,data)[s.piece-1]
  if(d.trial==='release'){s.longFall=false;s.speed=1;timeline()}
  seek(a[d.trial]);return
 }
 if(d.echoRelease){
  s.mosaicLevel=-1
  $('#mosaic-level').value='-1'
  s.piece=+d.echoRelease
  seek(casesFor(s,data)[s.piece-1].release)
  $('aside').scrollTop=0
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.release||d.logRelease||d.overviewRelease){
  pause();if(s.cam==='map')s.mapEnd=false
  s.piece=+(d.release||d.logRelease||d.overviewRelease)
  if(d.logRelease||d.overviewRelease){
   if(s.range<2){s.range=3;s.speed=1;if(d.overviewRelease)s.cam='orbit'}
   s.releases=true
   layout()
   if(innerWidth<=800)window.scrollTo(0,0)
  }
  const a=casesFor(s,data)[s.piece-1]
  if(fragment()){
   if(s.cam==='map')layout()
   else {panel(s,data);timeline()}
  }
  seek(a.release)
  return
 }
 if(d.spread){pause();releaseRanges(s,data,dialog,+d.spread);return}
 if(d.watchJet){
  s.partSpan=''
  pause();s.piece=+d.watchJet;s.shedding=s.releases=true
  const a=casesFor(s,data)[s.piece-1]
  if(fragment())s.roll=s.fragmentRoll
  if(s.page!=='flight')page('flight')
  s.cam='follow';s.range=3;s.speed=.25;s.t=Math.max(simStart,a.release-1.2)
  layout();scene?.reset();toggle();return
 }
 if(d.rangeRun||d.watch||d.caseWatch){
  s.partSpan=''
  pause()
  if(d.rangeRun){
   s.run=d.rangeRun;s.piece=+$('#range-piece').value;s.showAll=true
   $('dialog').close()
  }else if(d.caseWatch){
   s.run=d.case;s.piece=+d.caseWatch;s.showAll=false
  }else s.piece=+d.watch
  const a=casesFor(s,data)[s.piece-1]
  if(!fragment())page('fragments')
  s.cam='follow';s.longFall=false;s.speed=.25;s.t=Math.max(simStart,a.release-1.2)
  layout();scene?.reset();toggle()
  return
 }
 if(d.piece){
  pause();s.piece=+d.piece
  if(s.page==='flight'){
   const t=s.t
   page('fragments');seek(t);return
  }
  if(s.cam==='map')s.mapEnd=false
  if(!b.classList.contains('fall-marker')&&!b.classList.contains('plan-pin')){
   s.t=casesFor(s,data)[s.piece-1].release;s.longFall=false;s.speed=1
  }
  if(s.cam==='map')layout()
  else {timeline();panel(s,data);request()}
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.event!=null){
  seek(events[+d.event][0])
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.seek!=null){
  if($('dialog').open)$('dialog').close()
  s.range=3;s.speed=1;s.t=clamp(+d.seek,START,END)
  const layer=s.layer
  page(d.to||'flight')
  if(d.slice){s.layer=layer;s.cam='orbit';s.curtain=true;s.echo=0;layout()}
  seek(s.t)
  return
 }
 if(d.filter){s.filter=d.filter;panel(s,data);request();return}
 if(d.part){s.part=+d.part
  if(focused(s)){layout();scene.reset()}
  else if(s.page==='site'&&!s.close){panel(s,data);request()}
  else{s.area=false;s.close=false;page('site')}
  return
 }
 if(d.close){s.area=false;s.siteFit=false;s.close=d.close==='true';page('site');return}
 if(d.component!==undefined){
  if(cutActive(s)){pause();s.cut=s.cutMs=0}
  s.component=d.component
  if(s.page==='aircraft'){s.cam='orbit';layout();request()}else page('aircraft')
 }
})
document.addEventListener('input',e=>{
 if(e.target.id==='sun-opacity'){
  s.visibleOpacity=e.target.valueAsNumber;$('#sun-opacity-label').textContent=s.visibleOpacity+'%'
  request();return
 }
 if(e.target.id==='road-time')roadTime(roadStart+e.target.valueAsNumber/100)
 if(e.target.id==='cut-time')setCut(e.target.valueAsNumber)
})
document.addEventListener('change',e=>{
 if(e.target.id==='road-speed'){s.speed=Number(e.target.value);return}
 if(e.target.id==='cut-model'){
  pause();s.run=e.target.value
  s.t=casesFor(s,data)[s.cut-1].release
  layout();scene.reset();return
 }
 if(e.target.id==='sun-frame'||e.target.id==='sun-height'){
  s[e.target.id==='sun-frame'?'visibleFrame':'visibleHeight']=Number(e.target.value)
  request();return
 }
 if(e.target.id==='mosaic-frame'||e.target.id==='mosaic-level'){
  s[e.target.id==='mosaic-frame'?'mosaicFrame':'mosaicLevel']=Number(e.target.value)
  request();return
 }
 if(e.target.id==='sim-model'){
  pause();s.run=e.target.value;s.t=Math.min(s.t,maxTime())
  s.showAll=!data.elevator.pair[s.run]
  if(s.partSpan)s.t=casesFor(s,data)[s.piece-1].release
  else if(data.elevator.pair[s.run]){
   if(![1,5].includes(s.piece))s.piece=1
   s.longFall=true;s.speed=30;s.t=Math.max(...data.elevator.pair[s.run].map(p=>p.touch))
  }else if(s.longFall&&s.t>END){s.t=simEnd(s,data)}
  if(s.cam==='map')layout()
  else {timeline();panel(s,data)}
  scene?.reset();request()
 }
})
window.addEventListener('keydown',e=>{
 if(e.target.closest('.flight-ui')||document.querySelector('#flight-controls [role="dialog"]'))return
 if(e.key==='Escape'&&!$('dialog').open){$('#layer-menu').hidden=true;if(document.body.classList.contains('expanded'))actions.expand()}
 if($('dialog').open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(fromRoad(s)){
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();roadPlay()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   const dir=e.key==='ArrowRight'?1:-1
   roadTime(e.shiftKey?roadFix(data.rows,s.t,dir):s.t+dir*.1)
  }
  return
 }
 if(cutActive(s)){
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();playCut()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   setCut(Math.round(s.cutMs)+(e.key==='ArrowRight'?5:-5))
  }
  return
 }
 if(!replay())return
 if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault()
  const dir=e.key==='ArrowRight'?1:-1
  if(e.shiftKey)step(dir);else seek(s.t+dir)
 }
})
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog'))e.target.close()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&radio){pause();remember()}
})
window.addEventListener('pagehide',()=>{if(radio){pause();disconnectRadio()}})
setFlightCommands((key,value)=>{
 if(key==='radio-open')return radioDialog(value)
 if(key==='radio-start')return playRadio(value)
 if(key==='radio-off')return disconnectRadio()
 if(key==='radio-volume')return radio?.volume(value)
 if(key==='pause'){pause();return}
 if(key==='option'){toggleDeck(value);return}
 if(key==='play'){actions.deckPlay();return}
 if(key==='attitude'){actions.attitude();return}
 if(key==='methods'){page('analysis');goSection('methods');return}
 if(key==='seat')s.deckRight=value
 if(key==='preset'&&deckViews.includes(value))s.deckView=value
 if(key==='cue'){
  pause()
  openCockpit(s,value)
  timeline()
  if(innerWidth<=800)window.scrollTo(0,0)
 }
 syncControls(s);scene.reset();request()
})
init().catch(err=>{console.error(err);$('#loading').hidden=false;$('#loading').innerHTML='The flight data could not be loaded. <button class="text-link">Reload this view</button>';$('#loading button').onclick=()=>location.reload()})
