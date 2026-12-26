import './style.css'
import './cockpit.css'
import './impact.css'
import {IMPACT,atImpact,limitImpactView,showCrater,replayEnd,recordPoint,reviewStart,reviewTime} from './impact.js'
import {renderHeader,renderSceneControls,renderTimelineControls,renderLayers,renderImpact,setClock,setPlaying} from './controls/shell/index.js'
import {inCockpit,onDeck,deckViews,openCockpit,takeSeat} from './cockpit.js'
import {setFlightCommands,syncControls,openRadioDialog,radioDisplay,radioLoading,notify} from './flightUi.js'
import {openDialog,closeDialog,cancelPendingDialog,isModalOpen} from './controls/dialog.js'
import {bindPalette,openPalette,openShortcuts} from './controls/palette/state.js'
import {fromRoad,openRoad,roadStart,roadFix} from './observer.js'
import {startArrival,advanceArrival} from './arrival.js'
import {dashcam} from './dashcam.js'
import {advanceAftermath,aftermathEnd,sinceContact,startAftermath} from './aftermath.js'
import {roadBar,cutBar} from './controls/site/index.js'
import {roadTelemetry} from './observerPanel.js'
import {cutActive,cutTag,cutTelemetry,startMs,endMs} from './separation.js'
import {loadInputs} from './inputs.js'
import {prepareScan} from './scans.js'
import {initialView,readView,defaultSpeed,nearestFix} from './view.js'
import {prepareVisible} from './visible.js'
import {prepareMRMS} from './mrms.js'
import {withGlides,simRange,simEnd,casesFor,steps,liftBounds,simStart} from './drift.js'
import {ORIGIN,sample,motion,derive,clock,windows,sectionStart,rangeStart,END,START,clamp,events,parts} from './data.js'
import {$} from './ui.js'
import {panel,telemetry} from './panels.js'
import {focused} from './recoveryArea.js'
import {renderView} from './renderView.js'
import {prepareRadio} from './radioAudio.js'
import {radioVolume,saveRadioVolume} from './controls/radioPreference.js'
import {validAlternative} from './sequence.js'
import {partBounds,openParts,partWindow,partSpans} from './partTimes.js'
import {partTimeline} from './controls/lanes/index.js'
import {chart} from './chart.js'
import {replayChange} from './motionChange.js'
import {showChapter,currentSection} from './guide.js'
import {bindHistory,bookmark} from './history.js'
import {qualityValues,accuracyFields} from './quality.js'
import {hideAnalysis,showAnalysis} from './controls/analysis/load.js'
const data={}
const s=initialView()
let radio=null,connecting=null
const still=matchMedia('(prefers-reduced-motion: reduce)')
let scene,plot,plotParts,remember,highlighted=null,pending=false,last=0
const fragment=()=>s.page==='fragments'
const replay=()=>['flight','weather','fragments'].includes(s.page)
const maxTime=()=>fragment()?simRange(s,data):replayEnd(s)
const playEnd=()=>s.partSpan?partBounds(s,data)[1]:maxTime()
async function init(){
 const url=new URL(location.href)
 if(url.searchParams.has('retry-build')&&[...document.querySelectorAll('link[rel="stylesheet"]')].every(l=>l.sheet)){
  url.searchParams.delete('retry-build')
  history.replaceState(history.state,'',url.href)
 }
 Object.assign(data,await loadInputs())
 data.rows=derive(data.a9ab17.trace)
 data.elevator=withGlides(data.elevator,data['glide-check'],data['changing-drag'],data['glide-duration'],data['plate-replay'],data['turning-glide'])
 scene=renderView($('#scene'),data,s,request,layout)
 $('#loading').hidden=true
 const highlight=location=>{if(location!==highlighted){highlighted=location;request()}}
 plot=chart(data,s,t=>seek(s.snap&&!fragment()&&t<=END?Math.max(rangeStart(s),nearestFix(data.rows,t).t):t),request,highlight,()=>!!radio)
 plotParts=partTimeline(data,s,seek,highlight,()=>remember())
 loadHash()
 const visits=bindHistory(s,data,loadHash)
 remember=visits.remember
 bindPalette({s,data,replay,webgl:()=>!$('#scene').classList.contains('no-webgl'),run:command=>visits.track(()=>paletteRun(command))})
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
let told=0
function request(){if(!pending){pending=true;requestAnimationFrame(frame)}}
function frame(now){
 pending=false
 if(cutActive(s)&&s.playing){
  if(last)s.cutMs=Math.min(endMs,s.cutMs+Math.min(200,now-last)*.01)
  last=now
  if(s.cutMs>=endMs){pause();remember()}
  else request()
 }else if(s.playing){
  const audioTime=radio?.time(s.t,s.speed,playEnd(),s.page==='flight'&&!s.partSpan)
  if(audioTime!=null)s.t=audioTime
  else if(last)s.t+=Math.min(.2,(now-last)/1000)*s.speed
  if(fragment()&&!s.partSpan&&!s.longFall&&s.t>IMPACT){
   s.longFall=true;s.speed=30
   timeline()
   notify('Modelled impact reached','Modelled drift continues at 30×','i-lucide-timer')
  }
  const over=s.t-IMPACT
  s.t=Math.min(playEnd(),s.t)
  last=now
  if(s.t>=playEnd()){
   pause(true)
   followRadio()
   // Carry the motion straight through contact and on to the site. The
   // clock has ended. The presentation and the controller's calls run on.
   if(atImpact(s)&&!still.matches){
    s.arrival=startArrival(s.speed,over,scene.flat?0:s.dash?dashcam.end:undefined)
    s.after=startAftermath(s.arrival.rate,s.arrival.model)
    last=now
    request()
   }
   remember()
  }
  else request()
 }else if(s.arrival||s.after?.playing){
  // Let a slow frame lengthen the glide instead of skipping part of it.
  const step=last?Math.min(1/20,(now-last)/1000):0
  const running=!s.after||advanceAftermath(s.after,step)
  if(s.arrival&&!advanceArrival(s.arrival,step,sinceContact(s)))s.arrival=null
  if(!running)s.after=null
  last=now
  request()
 }
 if(s.page==='analysis')return
 // Nobody can read figures that change with every frame. While time runs,
 // refresh the panels and the chart together, about 16 times a second.
 const running=s.playing||s.arrival||s.after?.playing,readout=!running||now-told>=60||now<told
 if(readout)told=now
 prepareScan(data,s,request)
 prepareMRMS(data,s,request)
 prepareVisible(data,s,request)
 if(replay()){
  if(s.partSpan&&partWindow(s,data)!==s.partSpan)timeline()
  if(readout){if(s.partSpan)plotParts();else plot()}
 }
 limitImpactView(s)
 renderImpact(s,scene.flat)
 if(showCrater(s))closeLayers()
 scene?.draw(replay()?highlighted:null)
 if(!readout)return
 if(cutActive(s))cutTelemetry(s,data)
 if(fromRoad(s))roadTelemetry(s,data)
 if(replay()){
  const p=recordPoint(data.rows,s.t),m=p.projected?p:motion(data.rows,s.t)
  telemetry(s,data,p,m)
  if(radio)radioDisplay(s,true,radio.after())
  // Publish a new clock reading together with the scene and panel data.
  setClock(clock(s.t,s.utc,true))
 }
}
function cancelConnection(){
 if(!connecting)return
 connecting.abort()
 connecting=null
 radioLoading(false)
 setPlaying(false)
}
function disconnectRadio(){
 cancelConnection()
 if(!radio)return
 radio.close()
 radio=null
 radioDisplay(s,false)
 request()
}
function radioDialog(caller){
 pause()
 if(s.page==='flight'&&caller?.isConnected)openRadioDialog(caller,s.t)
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
// The controller kept calling after the last position. Any pause, seek or
// change of view stops the recording. A light timer keeps the label current.
function followRadio(){
 const t=radio?.after()
 if(!radio||s.playing)return
 radioDisplay(s,true,t)
 if(t!=null)setTimeout(followRadio,200)
}
function pause(ended=false){
 s.arrival=null
 cancelConnection()
 s.playing=false;last=0
 if(radio){
  if(ended===true)radio.finish();else radio.stop()
  radioDisplay(s,true,radio.after())
 }
 setPlaying(false)
}
function roadTime(t){
 pause()
 s.contact=false
 s.t=clamp(t,roadStart,IMPACT)
 request()
}
function roadPlay(){
 if(s.playing)pause()
 else{
  if(s.t>=IMPACT){pause();s.contact=false;s.t=roadStart}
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
function startPlayback(){
 s.arrival=null
 s.contact=false
 if(s.t>=playEnd())s.t=s.partSpan?partBounds(s,data)[0]:rangeStart(s)
 radio?.resume()
 s.playing=true;last=0;setPlaying(true)
 request()
}
// Hold the flight clock at the selected position until the audio is ready.
// Pause, seek and navigation all cancel the pending start.
async function startFlight(volume){
 if(s.page!=='flight'||document.hidden)return
 cancelConnection()
 if(!volume){startPlayback();return}
 const controller=connecting=new AbortController()
 radioLoading(true)
 setPlaying(true)
 const limit=setTimeout(()=>controller.abort(),12000)
 try{
  const player=await prepareRadio(volume,controller.signal)
  if(connecting!==controller){player.close();return}
  radio=player
 }catch{
  if(connecting!==controller)return
  notify('ATC unavailable. Playing muted.','Open ATC audio to retry.','i-lucide-volume-x','warning')
 }finally{
  clearTimeout(limit)
  if(connecting===controller){connecting=null;radioLoading(false)}
 }
 startPlayback()
}
function toggle(){
 if(!replay())return
 if(s.playing||connecting){pause();request();return}
 if(s.page!=='flight'||radio){startPlayback();return}
 if(radioVolume.value===null){openRadioDialog($('#play'),s.t,'radio-warning');return}
 startFlight(radioVolume.value)
}
function seek(t){
 pause()
 s.contact=false
 if(fragment()){
  if(t>IMPACT&&!s.longFall){s.longFall=true;s.speed=30;timeline()}
  s.t=clamp(t,simStart,maxTime());request();return
 }
 s.t=clamp(t,START,maxTime())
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
 if(s.page==='flight'&&(s.t>END||s.t===END&&dir>0)){
  seek(dir<0?END:IMPACT);return
 }
 const p=sample(data.rows,s.t)
 let i=clamp(p.i+(dir>0?1:p.exact?-1:0),0,data.rows.length-1)
 seek(data.rows[i].t)
}
function page(id,section=''){
 pause()
 s.contact=false
 if(id!=='flight'&&id!=='fragments')s.t=Math.min(END,s.t)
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
 s.page=id;s.section=section;s.cam=id==='weather'?'top':'orbit'
 document.body.classList.remove('expanded')
 if(id==='analysis')$('#analysis').scrollTop=0
 if(window.innerWidth<=800)window.scrollTo(0,0)
 layout()
 $('aside').scrollTop=0
}
function layout(){
 cancelPendingDialog()
 if(s.page!=='flight')disconnectRadio()
 document.body.dataset.page=s.page
 $('main').hidden=s.page==='analysis';$('#analysis').hidden=s.page!=='analysis'
 closeLayers()
 renderHeader(s)
 if(s.page==='analysis'){syncControls(s);showAnalysis(s,data);return}
 hideAnalysis()
 scene.enter()
 const model=s.page==='aircraft',site=s.page==='site',one=fragment()&&s.cam==='map'
 if(!one)s.mapAll=false
 $('#scene').classList.toggle('part-comparison',s.mapAll)
 $('#scene').classList.toggle('roadside',fromRoad(s))
 $('#scene').classList.toggle('cockpit',onDeck(s)&&!scene.flat)
 renderSceneControls(s,data,scene)
 $('.scale').hidden=onDeck(s)&&!scene.flat||model&&(!cutActive(s)||scene.flat)
 $('.credit').textContent=model?'':s.range===0&&!site?'Natural Earth · USGS / USDA':'USGS / USDA · NAIP'
 $('#timeline').hidden=!replay()
 cutBar(s)
 roadBar(s,data)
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
 // Clear the outgoing chart here. The next frame draws the new lanes,
 // scene markers and clock together, even when only the scale changed.
 if(detailed)plot.clearMarkers()
 else plotParts()
 $('.tip').hidden=true
 renderTimelineControls(s)
}
function layers(){
 renderLayers(s,scene)
 $('[data-action="layers"]')?.setAttribute('aria-expanded','true')
}
function closeLayers(restoreFocus=false){
 const menu=$('#layer-menu')
 if(menu.hidden)return
 menu.hidden=true
 const trigger=$('[data-action="layers"]')
 trigger?.setAttribute('aria-expanded','false')
 if(restoreFocus)trigger?.focus({preventScroll:true})
}
// The evidence browser loads with the first panel that needs it. Later
// panels replace the body in place, from one reference to the next.
function show(id,options={state:s,data}){
 pause()
 openDialog(id,options)
}
function download(){
 const a=document.createElement('a')
 const lines=data.rows.map(p=>[clock(p.t,true,true),clock(p.t,false,true),p.lat,p.lon,p.geo,p.baro,p.gs,p.track,p.rate,p.flags&4?'geom':'baro',p.grate,p.nic,p.squawk,Number(p.t>=64163.06),motion(data.rows,p.t).vr?.toFixed(1),p.flags,p.qualityTime==null?'':clock(p.qualityTime,true,true),...qualityValues(p)].join(','))
 const blob=new Blob([['UTC,EST,latitude,longitude,GNSS_ft,baro_ft,GS_kt,track_deg,rate_fpm,rate_source,geom_rate_fpm,last_NIC,last_squawk,pressure_held,derived_GNSS_5s_fpm,readsb_flags,extended_record_UTC,'+accuracyFields.map(([k])=>'record_'+k).join(','),...lines].join('\r\n')],{type:'text/csv'})
 a.href=URL.createObjectURL(blob);a.download='N722BD-20261101-adsb-lol-ODbL.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
async function share(){
 const url=location.href.split('#')[0]+bookmark(s,data)
 try{await navigator.clipboard.writeText(url);notify('Link copied','It opens this view at the same time.','i-lucide-check')}catch{show('share',{link:url})}
}
function modelCSV(){
 const text=['scenario,recovery_group,release_utc_s,elapsed_s,east_m,north_m,above_site_m,beta_kg_m2,landing_miss_m,model_utc,model_latitude,model_longitude,approx_recovery_latitude,approx_recovery_longitude,release_basis,glide_delay_s,glide_bearing_true,glide_lift_drag,beta_after_kg_m2,change_after_s,glide_duration_s,beta_glide_kg_m2,plate_shape,plate_loading_kg_m2,plate_incidence_degrees,plate_aligned_outside_glide,extra_cd,lift_tilt_deg']
 for(const a of casesFor(s,data)){
  const hit=parts[a.id-1]
  for(const p of a.path){
   const [dt,x,y]=p
   text.push([s.run,a.id,a.release,...p,a.beta,a.miss,clock(a.release+dt,true,true),(ORIGIN[0]+y/110798).toFixed(6),(ORIGIN[1]+x/99584).toFixed(6),hit.lat.toFixed(5),hit.lon.toFixed(5),a.shared?'group_fit':a.switchDelay!=null?'shared_fit':a.forced?'fixed':'fitted',a.delay,a.toward,a.ratio,a.betaAfter,a.switchDelay,a.ratio?(a.duration??+(a.touch-a.release-a.delay).toFixed(3)):null,a.glideBeta,a.plate,a.plate?a.sigma:null,a.plate?a.angle:null,a.aligned,a.addedDrag,a.tilt].join(','))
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
 toImpact(){
  closeDialog()
  pause()
  if(!fromRoad(s)&&s.page!=='flight')page('flight')
  s.partSpan='';s.t=IMPACT;s.contact=s.measureCrater=s.debrisView=false;s.after=null
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 // Show the whole field and let the modelled pieces fly again.
 debrisView(){
  pause()
  s.measureCrater=false
  s.debrisView=!s.debrisView
  s.after=s.debrisView&&!still.matches?startAftermath():null
  last=0
  request()
  remember()
 },
 debrisPlay(){
  if(s.after?.playing)s.after.playing=false
  else if(s.after&&s.after.t<aftermathEnd)s.after.playing=true
  else s.after=startAftermath()
  last=0
  request()
 },
 impactMeasure(){s.arrival=s.after=null;s.debrisView=false;s.measureCrater=!s.measureCrater;scene.reset();request()},
 impactView(){
  pause()
  s.t=IMPACT
  s.contact=!s.contact
  if(s.contact&&s.page==='flight'&&!scene.flat&&!['follow','cockpit'].includes(s.cam)){
   s.cam='follow'
   layout()
  }
  request()
 },
 impactReplay(){
  pause()
  s.contact=s.measureCrater=s.debrisView=false;s.after=null;s.t=reviewStart;s.speed=.25;s.partSpan=''
  if(!fromRoad(s)){
   s.range=3
   if(!inCockpit(s))s.cam='follow'
  }
  layout();scene.reset()
  if(fromRoad(s))roadPlay()
  else toggle()
 },
 reviewFix(){pause();s.t=END;request()},
 lastFix(){if(fromRoad(s))roadTime(END);else seek(END)},
 radio:()=>radioDialog($('#atc-open')),
 seat(){
  if(s.page!=='aircraft')page('aircraft')
  takeSeat(s);layout();scene.reset()
 },
 // The same seat in the replay, at its current time.
 seatFlight(){page('flight');openCockpit(s);layout();scene.reset()},
 deckPlay(){
  pause()
  openCockpit(s,END-8)
  timeline();scene.reset();toggle()
  if(innerWidth<=800)window.scrollTo(0,0)
 },
 fixComparison:()=>show('fixComparison'),
 flightEvents:()=>show('flightEvents'),
 partTimes(){
  pause()
  if(inCockpit(s))s.cam='orbit'
  if(s.partSpan){s.partSpan='';s.speed=1}
  else openParts(s,data,'fit',false)
  layout()
 },
 roadside(){
  const t=s.t>=roadStart&&s.t<IMPACT?s.t:roadStart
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
 roadLocate(){s.locateJet=!s.locateJet;renderSceneControls(s,data,scene);request()},
 roadRoll(){
  s.roll=!s.roll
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
 planInfo:()=>show('plan',{missing:scene.unavailable==='files'}),
 questions:()=>show('questions',{selected:currentSection()}),
 mapExport:()=>show('mapExport'),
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
 retryScan(){if(data.scan?.failed){data.scan=null;request()}},
 groundCompare:()=>show('groundCompare',{state:s,data,initial:s.debrisView?'debris':undefined}),
 wingCompare:()=>show('groundCompare',{state:s,data,initial:'angles'}),
 videoEvidence:()=>show('groundCompare',{state:s,data,initial:'video'}),
 rays:()=>show('rays'),
 attitude:()=>show('attitude'),
 modelNotes:()=>show('modelNotes',{data}),
 fromRelease(){
  pause();s.speed=1;s.longFall=false
  s.t=Math.max(simStart,Math.min(...casesFor(s,data).map(a=>a.release))-2)
  timeline();toggle()
 },
 elevatorStudy(){page('analysis','elevator')},
 back:()=>step(-1),next:()=>step(1),play:toggle,utc(){s.utc=!s.utc;timeline();panel(s,data);request()},
 in:()=>scene?.magnify(1.3),out:()=>scene?.magnify(1/1.3),reset:()=>scene?.reset(),north:()=>scene?.north(),
 layers(e){
  if(!$('#layer-menu').hidden){closeLayers();return}
  layers()
  if(e?.detail===0)$('#layer-menu button')?.focus({preventScroll:true})
 },
 impact(){s.area=false;s.close=true;page('site')},expand(){document.body.classList.toggle('expanded');layout()},
 records(){show('records',{state:s,data,onSeek:t=>{
  if(!replay()||fragment())page('flight')
  seek(t)
 }})},
 sample:()=>show('sample'),share,film:()=>show('film',{}),csv:download,sources:()=>show('sources',{initial:'all'}),palette(){pause();openPalette()},shortcuts:openShortcuts
}
// The command palette reaches the same transitions as the visible controls.
function paletteRun({page:id,action,study,event,release,layer,cam}){
 if(id)page(id)
 else if(study){if(s.page!=='analysis'||!showChapter(study))page('analysis',study)}
 else if(event!=null){
  if(!['flight','weather'].includes(s.page))page('flight')
  seek(events[event][0])
 }else if(release){
  s.piece=release
  if(!fragment())page('fragments')
  if(s.cam==='map')s.mapEnd=false
  s.t=casesFor(s,data)[release-1].release;s.longFall=false;s.speed=1
  layout();request()
 }else if(layer){
  if(s.page!=='weather')page('weather')
  s.layer=layer;layout();request()
 }else if(cam){
  if(s.page!=='flight')page('flight')
  if(cam==='cockpit')openCockpit(s)
  else s.cam=cam
  s.mapAll=s.mapEnd=false;layout();scene?.reset()
 }else actions[action]?.()
 if(!action&&innerWidth<=800)window.scrollTo(0,0)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!e.target.closest('#layer-menu')&&b?.dataset.action!=='layers')closeLayers()
 if(!b)return
 const d=b.dataset
 if(d.action){actions[d.action]?.(e);return}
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
 if(d.observations){show('observations',{state:s,data,initial:d.observations});return}
 if(d.source){show('sources',{initial:d.source});return}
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
 if(d.roadProjection!=null){
  closeDialog()
  s.south=d.roadProjection==='south'
  s.levelRoad=d.level==='1';s.trackJet=false
  s.t=END
  if(d.imageRoll!=null){
   s.roll=d.imageRoll==='1'
   // The silhouette experiment holds the last estimate throughout the exposure.
   if(s.roll)s.wingFit=false
   s.t=data['elevator-image'].t0
  }
  actions.roadside()
  return
 }
 if(d.roadTime!=null){roadTime(+d.roadTime);return}
 if(d.roadSouth!=null||d.roadTrack!=null){
  if(d.roadSouth!=null){
   s.south=d.roadSouth==='1'
   if(d.roadSouth==='2')s.dash=true;else delete s.dash
  }
  if(d.roadTrack!=null){
   s.trackJet=d.roadTrack==='1'
   s.levelRoad=d.roadTrack==='2'
  }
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
  page('analysis','loads');return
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
  closeDialog()
  if(d.study==='groups'&&s.page!=='analysis'){
   const a=casesFor(s,data)[0]
   s.groupWeather=a.weather||(s.run==='forecast'?'forecast':'main')
   s.groupCount=a.limit||3
  }
  if(s.page!=='analysis'||!showChapter(d.study))page('analysis',d.study)
  return
 }
 if(d.cam){
  if(d.cam==='cockpit'){if(s.page==='aircraft')takeSeat(s);else openCockpit(s)}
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
  closeDialog()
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
  closeDialog()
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
  if(s.t<rangeStart(s)||s.t>=maxTime())s.t=rangeStart(s)
  if(!inCockpit(s)){if(s.range<2)s.cam='top';else if(s.page==='flight')s.cam='orbit'}
  layout();return
 }
 if(d.contactRoll!=null||d.inspectEnd){
  closeDialog()
  pause()
  if(s.page!=='flight')page('flight')
  if(d.contactRoll!=null){
   s.roll=d.contactRoll==='1'
   if(s.roll)s.wingFit=d.wingFit==='1'
  }
  s.cam=scene.flat?'top':'follow'
  s.range=3;s.partSpan='';s.t=d.inspectEnd==='fix'?END:IMPACT
  s.contact=true;s.measureCrater=false
  layout();scene.reset()
  if(innerWidth<=800)window.scrollTo(0,0)
  return
 }
 if(d.pose){
  s[inCockpit(s)?'deckRoll':fragment()?'fragmentRoll':'roll']=d.pose==='roll'
  if(s.cam==='top')s.cam='orbit'
  closeDialog();layout();return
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
  if((s.layer==='radar'&&s.t<62990)||(s.layer==='infrared'&&s.t<63677))notify('No scan for this time','Select a later position.','i-lucide-cloud-off','warning')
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
 if(d.liftReplay||d.liftMoment){
  s.run=d.plateRun||'glide165';s.piece=+(d.liftMoment||d.liftReplay);s.showAll=false
  page('fragments')
  s.cam='follow';s.longFall=true;s.speed=5
  s.t=d.liftMoment?clamp(+d.modelAt,simStart,maxTime()):casesFor(s,data)[s.piece-1].release-1.5
  layout();scene.reset()
  if(!d.liftMoment)toggle()
  return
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
   s.cam='follow';s.longFall=t>IMPACT;s.t=t;s.speed=.25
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
  s.piece=+d.echoRelease
  panel(s,data)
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
 if(d.spread){show('spread',{state:s,data,initial:+d.spread});return}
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
   closeDialog()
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
  closeDialog()
  s.range=3;s.speed=1;s.t=clamp(+d.seek,START,IMPACT)
  const layer=s.layer
  page(d.to||'flight')
  if(d.slice){s.layer=layer;s.cam='orbit';s.curtain=true;s.echo=0;layout()}
  seek(s.t)
  return
 }
 if(d.flightPanel){
  if((d.flightPanel==='elevator')!==!!s.compare)actions.sequence()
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
 if(e.target.id==='debris-time'){
  const t=e.target.valueAsNumber
  s.after=t<aftermathEnd?{...startAftermath(1,t),playing:false}:null
  request()
  return
 }
 if(e.target.id==='impact-time'){
  pause()
  s.t=reviewTime(e.target.valueAsNumber)
  request()
  return
 }
 if(e.target.id==='road-time')roadTime(roadStart+e.target.valueAsNumber/100)
 if(e.target.id==='cut-time')setCut(e.target.valueAsNumber)
})
document.addEventListener('change',e=>{
 if(e.target.id==='play-speed'){
  s.speed=Number(e.target.value)
  // Commit the menu choice to Vue as well as the clock. An ATC cue or
  // impact replay can then restore the original rate in both places.
  renderTimelineControls(s)
  radio?.stop()
  if(s.speed===1)radio?.resume()
  request();return
 }
 if(e.target.id==='road-speed'){
  s.speed=Number(e.target.value)
  roadBar(s,data)
  request();return
 }
 if(e.target.id==='cut-model'){
  pause();s.run=e.target.value
  s.t=casesFor(s,data)[s.cut-1].release
  layout();scene.reset();return
 }
 if(e.target.id==='sun-frame'||e.target.id==='sun-height'){
  s[e.target.id==='sun-frame'?'visibleFrame':'visibleHeight']=Number(e.target.value)
  // The menu compares against its last rendered value on a later reset.
  panel(s,data);request();return
 }
 if(e.target.id==='mosaic-frame'||e.target.id==='mosaic-level'){
  s[e.target.id==='mosaic-frame'?'mosaicFrame':'mosaicLevel']=Number(e.target.value)
  panel(s,data)
  $('#wxdata').dataset.ready='0'
  request();return
 }
 if(e.target.id==='sim-model'){
  pause();s.run=e.target.value;s.t=Math.min(s.t,maxTime())
  s.showAll=!data.elevator.pair[s.run]
  if(s.partSpan)s.t=casesFor(s,data)[s.piece-1].release
  else if(data.elevator.pair[s.run]){
   if(![1,5].includes(s.piece))s.piece=1
   s.longFall=true;s.speed=30;s.t=Math.max(...data.elevator.pair[s.run].map(p=>p.touch))
  }else if(s.longFall&&s.t>IMPACT){s.t=simEnd(s,data)}
  if(s.cam==='map')layout()
  else {timeline();panel(s,data)}
  scene?.reset();request()
 }
})
// Arrow keys with a modifier belong to the browser and the system, for
// example Command and Left for the previous page. Widgets with their own
// keyboard pattern keep every key while they have focus.
const widgets='#pilot-controls,#pilot-views,#radio-controls,[role=switch],[role=slider]:not(canvas),[role=combobox],[role=listbox],[role=dialog]'
window.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
  e.preventDefault()
  if(!isModalOpen()){pause();openPalette()}
  return
 }
 if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='Escape'&&!$('#layer-menu').hidden&&!isModalOpen()){
  e.preventDefault()
  closeLayers(true)
  return
 }
 if(isModalOpen()||e.target.closest(widgets))return
 if(e.key==='Escape'&&document.body.classList.contains('expanded'))actions.expand()
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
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
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&(radio||connecting)){pause();remember()}
})
window.addEventListener('pagehide',()=>{if(radio||connecting){pause();disconnectRadio()}})
setFlightCommands((key,value)=>{
 if(key==='radio-open')return radioDialog(value)
 if(key==='radio-choice'){
  saveRadioVolume(value)
  return startFlight(value)
 }
 if(key==='radio-start')return playRadio(value)
 if(key==='radio-off')return disconnectRadio()
 if(key==='radio-volume')return radio?.volume(value)
 if(key==='pause'){pause();return}
 if(key==='option'){toggleDeck(value);return}
 if(key==='play'){actions.deckPlay();return}
 if(key==='attitude'){actions.attitude();return}
 if(key==='flight'){actions.seatFlight();return}
 if(key==='methods'){page('analysis','methods');return}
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
