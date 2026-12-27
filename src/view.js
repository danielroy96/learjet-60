import {siteCases,siteDistributions,siteEvents} from './elevatorSites.js'
import {loadFields} from './tailLoad.js'
import {markFields} from './wingMark.js'
import {partialFields} from './partialLoss.js'
import {tailFields} from './tailPlan.js'
import {trimSchedules,trimDelays,trimPatterns} from './trimSignal.js'
import {onsetIds,onsetInputs,onsetEffects,onsetChannels} from './onset.js'
import {trialStart,trialEnd} from './elevatorTiming.js'
import {START,END,PEAK,clamp,windows,sectionStart} from './data.js'

import {readRecovery,recoveryDefaults} from './recoveryView.js'
import {inCockpit,seated,deckViews,openCockpit,takeSeat} from './cockpit.js'
import {calculationTime,calculationSpans,energyEnds,energyWidths,tipCaps} from './studyMetrics.js'
import {canEndAtSite,IMPACT,limitImpactView,replayEnd} from './impact.js'
import {bankStart,bankEnd,bankCall} from './bank.js'
import {liftStart,liftEnd,liftLow} from './liftHistory.js'
import {pitchStart,pitchEnd,pitchLow} from './pitchModel.js'
import {acousticWinds,stationIds} from './acoustics.js'
import {fromRoad,openRoad} from './observer.js'
import {openParts,partSpans,partWindow} from './partTimes.js'
import {plateModels,loadCaps,rules as plateRules} from './plateGlide.js'
import {normaliseChange,changeChannels,changeWidths} from './motionChange.js'
import {heights} from './visible.js'
import {validAlternative} from './sequence.js'
import {calls} from './guidance.js'
import {glideWinds,glideCaps} from './glideDuration.js'
import {cutTag,surfaces,startMs,endMs} from './separation.js'
import {sectionFor} from './questions.js'
import {whichClimb} from './flightLevels.js'
import {climbEnd,climbWindows,climbPairs} from './climb.js'
import {atmospheres} from './pressure.js'
import {gapMethods,gapWindows} from './gap.js'
import {loadStart,loadEnd} from './operating.js'
import {casesFor,simStart,options} from './drift.js'
const cameras={
 flight:['orbit','top','follow','cockpit'],
 fragments:['orbit','top','follow','map'],
 weather:['top','orbit','follow'],
 aircraft:['orbit','top','front','side','cockpit'],
 site:['orbit','top','street','ground'],
 analysis:['orbit']
}
export const speeds=[.25,.5,1,2,3,5,10,30,60,120,300]
export const defaultSpeed=[120,30,3,1]
const defaults={
 ...recoveryDefaults,
 deckView:'wide',deckRight:false,deckRoll:true,deckScreens:true,deckClouds:true,
 measureCrater:false,debrisView:false,contact:false,page:'flight',cam:'orbit',south:false,levelRoad:false,trackJet:false,locateJet:true,t:64126.43,range:3,playing:false,speed:1,utc:false,inset:true,
 points:false,daylight:true,clouds:true,flashId:'19-47986',optStep:0,labels:true,curtain:true,layer:'none',debris:false,flashes:false,
 plateGroup:5,plateElapsed:null,plateRule:'original',plateLoad:32,plateModel:'square',
 changeTime:64149.5,changeWidth:6,changeChannel:'height',
 cloudHeight:14700,cloudRadius:5,
 visibleFrame:-1,visibleHeight:0,visibleOpacity:100,
 heightFix:64166.14,airRange:'timing',rayIndex:15,areaHeight:11,areaFrame:5,areaDbz:18,mosaicLevel:-1,mosaicFrame:-1,echo:0,weatherParts:false,nearMinutes:5,guidance:'crest',
 cut:0,cutMs:0,cutHighlight:true,
 bankTime:bankCall,bankAngle:60,bankArchive:'fr24',bankLimit:1,
 liftTime:liftLow,pitchTime:pitchLow,trialTime:64095,trialMass:'broad',
 loadChoice:'-0.22',loadPage:'motion',loadMode:'gap',loadChannel:'vertical',loadTilt:'1',loadMix:'0',
 markMethod:'front',markInput:'new',markScan:'0.02',
 cutShape:'centralSpan',cutLevel:'weak',cutModel:'loaded',cutSchedule:'gap',cutChannel:'vertical',cutTilt:'1',cutRoll:'100',cutLoad:'nominal',
 cutPage:'plan',cutProfile:'central',cutMatch:'Span',cutMass:'8750',cutWeight:'loaded',cutFeed:'archive',cutDelay:'0',turnFeed:'granular',cellPath:'line',
 tailSchedule:'gap',tailCut:'elevator',tailSpeed:'0.74',tailSpacing:'3.1',tailBalance:'0.15',
 pairSite:'figure',pairDist:'broad',pairEvent:'lift',pairMiddle:50,pairOutboard:50,
 trimSchedule:'gap',trimEffect:'full',trimPattern:'continuous',trimDelay:'0.25',
 onsetMode:'gap',onsetEffect:'full',onsetCase:'step',onsetField:'grate',
 energyFrame:'earth',energySpan:5,energyTime:null,energyLeg:0,
 legTime:64094.95,climbTime:14.95,climbCut:14.95,climbSpan:8,climbPair:2,climbShift:0,gapSource:'fr',
 groupCount:3,groupWeather:'main',groupRadius:500,
 atmosphere:'hourly',pressureSpan:'dive',pressureLag:0,pressureTime:64094.95,
 liftCap:165,liftBeta:300,liftWait:15,liftWind:'analysis',
 dragLaw:'plate',dragTiming:'any',dragMode:'lowerDrag',dragCap:300,
 tipCap:300,tipFine:false,tipCrest:false,
 soundWind:'mean',soundObs:'asos',soundSite:'NMS01',
 videoCut:160,videoView:'clip',videoLevel:0,
 imageSouth:false,imageLevel:false,imageRoll:false,imageShutter:60,
 gapMethod:'track',gapWindow:2.5,gapStep:0,gapGravity:false,gapBias:0,
 section:'',calcTime:64149.5,calcSpan:5,kickSpeed:2,kickCap:300,kickShared:false,pairGroup:1,pairTime:null,pairZoom:false,forceBin:2,aeroTime:64119,aeroBias:0,aeroSeconds:5,aeroPlot:'mach',sweep:6,product:'z',filter:'all',component:'',part:1,area:false,siteFit:false,close:false,siteTrack:true,buildings:true,
 partSpan:'',piece:1,compare:false,run:'main',mapAll:false,mapEnd:false,longFall:false,showAll:true,fallLines:true,
 speedLine:true,altLine:true,pressure:false,snap:false,releases:true,shedding:false,roll:true,wingFit:true,fragmentRoll:true
}
// `dash` stays out of the defaults, and exists only while that view is chosen.
const flags=[...Object.keys(defaults).filter(k=>typeof defaults[k]==='boolean'&&k!=='playing'),'dash']
export function initialView(){
 return {...defaults}
}
export function readView(hash,data=null){
 const h=new URLSearchParams(hash.replace(/^#/,''))
 const s=initialView()
 if(Object.hasOwn(cameras,h.get('view')))s.page=h.get('view')
 if(s.page==='analysis')s.section=sectionFor(h.get('section')??'')
 readRecovery(s,h,data)
 if(/^[1-8]$/.test(h.get('groupCount')))s.groupCount=+h.get('groupCount')
 if(h.get('groupWeather')==='forecast')s.groupWeather='forecast'
 if([250,500,1000].includes(+h.get('groupRadius')))s.groupRadius=+h.get('groupRadius')
 if(/^(?:[0-9]|[12][0-9]|3[0-2])$/.test(h.get('mosaicLevel')))s.mosaicLevel=+h.get('mosaicLevel')
 if(/^[0-6]$/.test(h.get('mosaicFrame')))s.mosaicFrame=+h.get('mosaicFrame')
 if(['1','5','15','30'].includes(h.get('nearMinutes')))s.nearMinutes=+h.get('nearMinutes')
 if(calls.some(([id])=>id===h.get('guidance')))s.guidance=h.get('guidance')
 if(['18','30','40','50'].includes(h.get('echo')))s.echo=+h.get('echo')
 if(whichClimb(+h.get('legTime')))s.legTime=+(+h.get('legTime')).toFixed(2)
 if(['fr','rt','exchange'].includes(h.get('gapSource')))s.gapSource=h.get('gapSource')
 if(h.get('climbTime')&&Number.isFinite(+h.get('climbTime')))s.climbTime=+clamp(+h.get('climbTime'),0,climbEnd).toFixed(2)
 if([13.34,13.81,14.95,14.96].includes(+h.get('climbCut')))s.climbCut=+h.get('climbCut')
 if(climbWindows.includes(+h.get('climbSpan')))s.climbSpan=+h.get('climbSpan')
 if(climbPairs.includes(+h.get('climbPair')))s.climbPair=+h.get('climbPair')
 if(/^[0-3]$/.test(h.get('climbShift')))s.climbShift=+h.get('climbShift')
 if(atmospheres.some(([k])=>k===h.get('atmosphere')))s.atmosphere=h.get('atmosphere')
 if(['all','held','dive'].includes(h.get('pressureSpan')))s.pressureSpan=h.get('pressureSpan')
 if(h.has('pressureTime')&&Number.isFinite(+h.get('pressureTime')))s.pressureTime=clamp(+h.get('pressureTime'),END-300,END)
 if(Number.isFinite(+h.get('pressureLag')))s.pressureLag=clamp(Math.round(+h.get('pressureLag')),-10,10)
 if(h.get('liftCap')?.trim()){
  const v=h.get('liftCap')==='null'?null:+h.get('liftCap')
  if(glideCaps.includes(v))s.liftCap=v
 }
 if(h.get('liftBeta')==='100')s.liftBeta=100
 if(h.get('liftWait')==='0')s.liftWait=0
 if(glideWinds.some(([id])=>id===h.get('liftWind')))s.liftWind=h.get('liftWind')
 if(['plate','thinPlate','free','fixed'].includes(h.get('dragLaw')))s.dragLaw=h.get('dragLaw')
 if(['any','sameDelay','first15'].includes(h.get('dragTiming')))s.dragTiming=h.get('dragTiming')
 if(['lowerDrag','higherDrag','either'].includes(h.get('dragMode')))s.dragMode=h.get('dragMode')
 if([100,300,10000].includes(+h.get('dragCap')))s.dragCap=+h.get('dragCap')
 if(tipCaps.includes(+h.get('tipCap')))s.tipCap=+h.get('tipCap')
 if(h.get('soundObs')==='metar')s.soundObs='metar'
 if(acousticWinds.includes(h.get('soundWind')))s.soundWind=h.get('soundWind')
 if(stationIds.includes(h.get('soundSite')))s.soundSite=h.get('soundSite')
 if(['clip','north','south'].includes(h.get('videoView')))s.videoView=h.get('videoView')
 if([130,145,160,175].includes(+h.get('videoCut')))s.videoCut=+h.get('videoCut')
 if(h.get('videoLevel')==='1')s.videoLevel=1
 if(['0','500','120','60','30'].includes(h.get('imageShutter')))s.imageShutter=+h.get('imageShutter')
 if(gapMethods.some(([id])=>id===h.get('gapMethod')))s.gapMethod=h.get('gapMethod')
 if(gapWindows.includes(+h.get('gapWindow')))s.gapWindow=+h.get('gapWindow')
 if([-50,-25,25,50].includes(+h.get('gapBias')))s.gapBias=+h.get('gapBias')
 if(Number.isFinite(+h.get('gapStep')))s.gapStep=clamp(Math.round(+h.get('gapStep')),-1000,1000)
 if(/^[0-5]$/.test(h.get('kickSpeed')))s.kickSpeed=+h.get('kickSpeed')
 if([100,300,10000].includes(+h.get('kickCap')))s.kickCap=+h.get('kickCap')
 if(h.get('pairGroup')==='5')s.pairGroup=5
 if(h.get('pairTime')&&Number.isFinite(+h.get('pairTime')))s.pairTime=clamp(+h.get('pairTime'),START,68400)
 if(h.get('bankArchive')==='open')s.bankArchive='open'
 if(h.get('bankLimit')==='0')s.bankLimit=0
 for(const [key,low,high] of [['bankTime',bankStart,bankEnd],['bankAngle',-90,110]]){
  const v=+h.get(key)
  if(h.get(key)?.trim()&&v>=low&&v<=high)s[key]=Math.round(v*10)/10
 }
 if(h.get('liftTime')?.trim()&&+h.get('liftTime')>=liftStart&&+h.get('liftTime')<=liftEnd)s.liftTime=Math.round(2*h.get('liftTime'))/2
 for(const k of ['pairMiddle','pairOutboard']){
  const v=h.get(k)
  if(v?.trim()&&Number.isInteger(+v)&&+v>=0&&+v<=100)s[k]=+v
 }
 for(const [k,items] of [...Object.entries(loadFields),...Object.entries(markFields),...Object.entries(tailFields),...Object.entries(partialFields),['tailSchedule',trimSchedules],['pairSite',siteCases],['pairDist',siteDistributions],['pairEvent',siteEvents]]){
  if(items.some(([id])=>id===h.get(k)))s[k]=h.get(k)
 }
 if(onsetIds.includes(h.get('onsetCase')))s.onsetCase=h.get('onsetCase')
 for(const [k,items] of [['trimSchedule',trimSchedules],['trimEffect',onsetEffects],['trimPattern',trimPatterns],['trimDelay',trimDelays],['onsetMode',onsetInputs],['onsetEffect',onsetEffects],['onsetField',onsetChannels]]){
  if(items.some(([id])=>id===h.get(k)))s[k]=h.get(k)
 }
 if(h.get('trialMass')==='weighted')s.trialMass='weighted'
 const trialTime=Number(h.get('trialTime'))
 if(Number.isInteger(trialTime)&&trialTime>=trialStart&&trialTime<=trialEnd)s.trialTime=trialTime
 if(h.get('pitchTime')?.trim()&&+h.get('pitchTime')>=pitchStart&&+h.get('pitchTime')<=pitchEnd)s.pitchTime=Math.round(2*h.get('pitchTime'))/2
 if(h.get('energyFrame')==='air')s.energyFrame='air'
 if(energyWidths.includes(+h.get('energySpan')))s.energySpan=+h.get('energySpan')
 const leg=+h.get('energyLeg')
 if(Number.isInteger(leg)&&leg>=0&&leg<energyEnds.length-1)s.energyLeg=leg
 if(h.get('energyTime')&&Number.isFinite(+h.get('energyTime'))){
  const t=+h.get('energyTime')
  if(t>=energyEnds[s.energyLeg]&&t<energyEnds[s.energyLeg+1]&&(!data?.rows||data.rows.some(p=>p.t===t)))s.energyTime=t
 }
 if(/^[0-5]$/.test(h.get('forceBin')))s.forceBin=+h.get('forceBin')
 if(calculationSpans.includes(+h.get('calcSpan')))s.calcSpan=+h.get('calcSpan')
 if(h.get('calcTime')?.trim()&&Number.isFinite(+h.get('calcTime')))s.calcTime=calculationTime(+h.get('calcTime'))
 if(h.get('aeroPlot')==='q')s.aeroPlot='q'
 if([3,5,8,10,15].includes(+h.get('aeroSeconds')))s.aeroSeconds=+h.get('aeroSeconds')
 if(h.has('aeroBias')&&Number.isFinite(+h.get('aeroBias')))s.aeroBias=clamp(Math.round(+h.get('aeroBias')),-30,30)
 if(h.get('aeroTime')&&Number.isFinite(+h.get('aeroTime')))s.aeroTime=clamp(Math.round(+h.get('aeroTime')*20)/20,loadStart,loadEnd)
 if(h.has('sweep')&&/^([0-9]|1[0-2])$/.test(h.get('sweep')))s.sweep=+h.get('sweep')
 if(/^(18|19)-[0-9]{1,5}$/.test(h.get('flashId')))s.flashId=h.get('flashId')
 if(/^[0-9]{1,3}$/.test(h.get('optStep')))s.optStep=+h.get('optStep')
 if(h.get('product')==='v')s.product='v'
 const views=cameras[s.page]
 s.cam=views.includes(h.get('cam'))?h.get('cam'):views[0]
 if(h.has('t')&&h.get('t').trim()&&Number.isFinite(+h.get('t')))s.t=clamp(+h.get('t'),START,replayEnd(s))
 if(h.has('range'))s.range=clamp(parseInt(h.get('range'),10)||0,0,3)
 while(s.range&&s.t<windows[s.range][1])s.range--
 if(s.page==='weather'){
  if(s.t<sectionStart)s.t=PEAK
  if(s.t<windows[2][1]||s.range<1)s.range=1
  s.layer=h.get('layer')==='mrms'?'mrms':'radar';s.flashes=true
 }
 if(s.page==='fragments'){
  s.range=3
  s.t=h.get('t')?.trim()&&Number.isFinite(+h.get('t'))?clamp(+h.get('t'),simStart,68_400):64154
 }
 if(h.has('piece'))s.piece=clamp(parseInt(h.get('piece'),10)||1,1,8)
 if(options.some(([id])=>id===h.get('run')))s.run=h.get('run')
 if(h.has('part'))s.part=clamp(parseInt(h.get('part'),10)||1,1,8)
 if(['elevator','aileron','fin','fins'].includes(h.get('component')))s.component=h.get('component')
 if(h.get('filter')==='atc')s.filter='atc'
 if(['radar','infrared','visible'].includes(h.get('layer')))s.layer=h.get('layer')
 if(/^[0-3]$/.test(h.get('visibleFrame')))s.visibleFrame=+h.get('visibleFrame')
 if(h.get('heightFix')&&Number.isFinite(+h.get('heightFix'))&&+h.get('heightFix')>=64163.06&&+h.get('heightFix')<=END)s.heightFix=+h.get('heightFix')
 if(h.get('airRange')==='slope')s.airRange='slope'
 if(/^([0-9]|1[0-9]|2[0-6])$/.test(h.get('rayIndex')))s.rayIndex=+h.get('rayIndex')
 if([10,11,12].includes(+h.get('areaHeight')))s.areaHeight=+h.get('areaHeight')
 if([18,25,30].includes(+h.get('areaDbz')))s.areaDbz=+h.get('areaDbz')
 if(/^[1-6]$/.test(h.get('areaFrame')))s.areaFrame=+h.get('areaFrame')
 if(h.get('plateGroup')==='1')s.plateGroup=1
 if(h.get('plateElapsed')?.trim()&&Number.isFinite(+h.get('plateElapsed'))){
  const v=+Math.max(0,+h.get('plateElapsed')).toFixed(3)
  const trials=data?.['plate-replay']
  const limit=trials?Math.max(...Object.values(trials).flat().filter(a=>a.id===s.plateGroup).map(a=>a.fall)):480
  s.plateElapsed=v>=limit?null:v
 }
 if(plateRules.includes(h.get('plateRule')))s.plateRule=h.get('plateRule')
 if(loadCaps.includes(+h.get('plateLoad')))s.plateLoad=+h.get('plateLoad')
 if(plateModels.some(([name])=>name===h.get('plateModel')))s.plateModel=h.get('plateModel')
 if(h.get('changeTime')?.trim()&&Number.isFinite(+h.get('changeTime')))s.changeTime=normaliseChange(+h.get('changeTime'))
 if(changeWidths.includes(+h.get('changeWidth')))s.changeWidth=+h.get('changeWidth')
 if(changeChannels.includes(h.get('changeChannel')))s.changeChannel=h.get('changeChannel')
 if(h.get('cloudHeight')?.trim()&&heights.includes(+h.get('cloudHeight')))s.cloudHeight=+h.get('cloudHeight')
 if([5,10,15].includes(+h.get('cloudRadius')))s.cloudRadius=+h.get('cloudRadius')
 if(heights.includes(+h.get('visibleHeight')))s.visibleHeight=+h.get('visibleHeight')
 if(+h.get('visibleOpacity')>=15&&+h.get('visibleOpacity')<=100)s.visibleOpacity=Math.round(+h.get('visibleOpacity')/5)*5
 for(const flag of flags)if(h.has(flag))s[flag]=h.get(flag)==='1'
 if(!s.dash)delete s.dash
 else s.south=s.trackJet=s.levelRoad=false
 if(s.page!=='fragments'||s.cam!=='map')s.mapAll=false
 if(s.mapAll)s.mapEnd=false
 if(s.page!=='flight')s.compare=false
 if(s.compare){
  if(!validAlternative(s.run))s.run='latePair'
  s.releases=s.shedding=true
  if(!h.has('t'))s.t=64109
 }
 if(s.page==='aircraft'&&surfaces.includes(+h.get('cut'))){
  s.piece=s.cut=+h.get('cut')
  s.component=cutTag(s.cut)
  s.cutMs=clamp(Math.round(Number(h.get('ms'))||0),startMs,endMs)
  if(s.cam==='cockpit')s.cam='orbit'
  if(data)s.t=casesFor(s,data)[s.piece-1].release
 }
 if(s.close)s.area=false
 if(s.page==='site'&&!s.close&&s.cam==='street')s.cam='orbit'
 s.speed=speeds.includes(+h.get('speed'))?+h.get('speed'):defaultSpeed[s.range]
 if(data&&['flight','fragments','weather'].includes(s.page)&&/^[1-8]$/.test(h.get('release'))){
  s.piece=+h.get('release')
  s.t=casesFor(s,data)[s.piece-1].release
  if(s.page==='weather')s.weatherParts=true
  else{
   if(s.range<2)s.range=3
   s.releases=true
  }
 }
 if(partSpans.includes(h.get('partSpan'))&&['flight','fragments','weather'].includes(s.page)){
  if(data){
   const speed=s.speed
   openParts(s,data,h.get('partSpan'),!h.has('t'))
   if(h.has('speed'))s.speed=speed
   s.partSpan=partWindow(s,data)
  }else s.partSpan=h.get('partSpan')
 }
 if(deckViews.includes(h.get('deckView')))s.deckView=h.get('deckView')
 if(inCockpit(s))openCockpit(s)
 if(seated(s))takeSeat(s)
 if(s.trackJet)s.levelRoad=false
 if(fromRoad(s)){
  const t=h.get('t')?.trim()?Number(h.get('t')):null
  openRoad(s,t,+h.get('speed'))
 }
 // Links shared before 24 December 2026 put contact at 64173.11. Inspection
 // links carry `contact` and keep their exact time.
 if(canEndAtSite(s)&&!s.contact&&Math.abs(s.t-64173.11)<.001)s.t=IMPACT
 limitImpactView(s)
 if(s.page==='fragments'&&s.t>IMPACT)s.longFall=true
 if(!s.altLine&&!s.pressure&&!s.speedLine)s.altLine=true
 return s
}
export function writeView(s,data=null){
 const h=new URLSearchParams({view:s.page,t:s.t.toFixed(s.page==='fragments'?3:2),range:s.range})
 const d=readView(h.toString())
 for(const k of ['cam','deckView','component','part','filter','layer','speed','piece','run','partSpan','section','calcTime','calcSpan','plateGroup','plateElapsed','plateRule','plateLoad','plateModel','changeTime','changeWidth','changeChannel','cloudHeight','cloudRadius','visibleFrame','visibleHeight','visibleOpacity','heightFix','airRange','rayIndex','areaHeight','areaFrame','areaDbz','mosaicFrame','mosaicLevel','echo','nearMinutes','guidance','legTime','climbTime','climbCut','climbSpan','climbPair','climbShift','gapSource','groupCount','groupWeather','groupRadius','atmosphere','pressureSpan','pressureTime','pressureLag','dragLaw','dragTiming','dragMode','dragCap','tipCap','liftCap','liftBeta','liftWait','liftWind','soundWind','soundObs','soundSite','videoView','videoCut','videoLevel','imageShutter','gapMethod','gapWindow','gapStep','gapBias','kickSpeed','kickCap','pairGroup','pairTime','forceBin','bankTime','bankAngle','bankArchive','bankLimit','liftTime','pitchTime','trialTime','trialMass',...Object.keys(loadFields),...Object.keys(markFields),...Object.keys(tailFields),...Object.keys(partialFields),'tailSchedule','pairSite','pairDist','pairEvent','pairMiddle','pairOutboard','onsetMode','onsetEffect','onsetCase','onsetField','trimSchedule','trimEffect','trimPattern','trimDelay','energyLeg','energyFrame','energySpan','energyTime','aeroTime','aeroBias','aeroSeconds','aeroPlot','sweep','product','flashId','optStep',...flags]){
  if(s[k]!==d[k])h.set(k,typeof s[k]==='boolean'?Number(s[k]):s[k])
 }
 if(s.page==='analysis')for(const [key,value] of Object.entries(recoveryDefaults)){
  if(s[key]!=null&&s[key]!==value)h.set(key,s[key])
 }
 if(s.partSpan==='focus'||fromRoad(s))h.set('speed',s.speed)
 if(s.page==='aircraft'&&s.cut){
  h.set('cut',s.cut);h.set('ms',Math.round(s.cutMs))
 }
 const markers=s.page==='weather'?s.weatherParts:s.page==='fragments'||s.page==='flight'&&s.releases&&s.range>=2
 if(data&&markers&&Math.abs(s.t-casesFor(s,data)[s.piece-1].release)<.001){
  h.set('release',s.piece)
  h.delete('t')
 }
 return '#'+h.toString()
}
// One accident date. The user sees the same time convention on the log and the plot.
export function parseClock(input,utc){
 const fields=input.trim().match(/^([01]?\d|2[0-3]):?([0-5]\d)(?::?([0-5]\d)(?:[.,](\d{1,2}))?)?$/)
 if(!fields)return null
 const [,hh,mm,ss='0',ff='0']=fields
 return (+hh+(utc?0:5))*3600+mm*60+Number(ss)+Number('0.'+ff)
}
export function nearestFix(rows,t){
 let a=0,b=rows.length-1
 while(a+1<b){
  const i=Math.floor((a+b)/2)
  if(rows[i].t>t)b=i
  else a=i
 }
 return t-rows[a].t<=rows[b].t-t?rows[a]:rows[b]
}
