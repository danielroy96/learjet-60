// The analysis page tells the story in this order. Each chapter is a heading on
// the page. A study is supporting detail, and opens in a view of its own.
export const chapters=[
 ['sequence','Summary'],['weather','Weather'],['climb','Climb'],['descent','Descent'],['speed','Speed'],
 ['elevator','Elevator'],['final','Last seconds'],['cause','Cause'],['unknown','Next steps']
]
const under=(chapter,...keys)=>keys.map(key=>[key,chapter])
export const studies=new Map([
 ...under('sequence','report','methods'),
 ...under('weather','lightning','guidance','nearby','clouds','visible','radar','area','rays','sweeps','records'),
 ...under('climb','capability','crest'),
 ...under('descent','pitch','onset','stability','partial','loss','trim','lift','forces','profile','energy'),
 ...under('speed','easing','loads','exposure','bank'),
 ...under('elevator','releases','estimate','separate','sites','groups','motion','turning','windfit','assembly','split','weights','impulse','drag','glide','duration','plate','wind','forecast'),
 ...under('final','heights','pressure','quality','offset','airport','gap','video','silhouette','imprint')
])
// Sections that earlier links and bookmarks can still name.
const moved={trace:'heights',clock:'final',forcechecks:'forces'}
export const isChapter=key=>chapters.some(([id])=>id===key)
export function sectionFor(key){
 const id=Object.hasOwn(moved,key)?moved[key]:key
 return isChapter(id)||studies.has(id)?id:''
}

// Keep display text and optional search terms separate. All displayed strings
// are local editorial copy. The user's query is never interpolated into markup.
export const questions=[
 ['Independent accident study',[
  ['report','What findings does the evidence support?','Read factual information, analysis, limitations and references.','independent report pdf print conclusions causes accident study'],
  ['methods','How were the values calculated?','Inspect equations and worked examples at a selected flight time.','calculations methodology mathematical formulas pressure velocity height rate distance report worksheet pdf']
 ]],
 ['Sequence and separation',[
  ['sequence','What happened to N722BD?','The main findings and the last 93 seconds of the flight.','cause loss of control timeline order'],
  ['elevator','When did the left elevator pieces come off?','Compare the recovery sites with releases at the high point and during the descent.','cause failure trigger 1 5 control surface separation first early late'],
  ['releases','Which release times land closest?','Seven release times, with the original winds and the best of 17 cases.','miss distance scan wind bias side force sensitivity elevator early later'],
  ['sites','What do the two elevator sites show on their own?','Vary sustained glide, mass assumptions and the outboard recovery position.','glide weights sensitivity figures two recoveries fracture sequence early separation middle outboard sites evidence'],
  ['separate','Could one elevator section have separated early?','Test the middle and outboard groups independently and compare them with a shared interval.','elevator separation first sequence cause time release onset loss middle outboard mass likelihood'],
  ['estimate','When did the eight groups separate?','One estimate for every recovery site, with shared wind and the option to glide.','timeline wreckage debris release range uncertainty sequence order weight mass lead balance'],
  ['motion','Does the flight path show when a piece came off?','Compare motion before and after the modelled elevator releases.','adsb motion change track descent speed sudden timing separation curve'],
  ['groups','Which fragments could have separated together?','Show timing ranges for all eight groups and replay shared times.','timeline fragments parts pieces releases recovery wreckage debris when'],
  ['glide','Could the pieces have glided from the high point?','Try different delays, directions and durations of lift.','early elevator sustained glide'],
  ['duration','How long would the pieces have to glide?','Compare two release times and replay the shorter glides.','elevator 165 lift duration wind delay refit'],
  ['plate','How much does the orientation of a falling piece matter?','Compare gliding, tumbling and extra drag in 3D.','elevator plate mass area angle glide beta coefficients square losses aligned skin'],
  ['turning','Could the pieces turn without a preset heading?','Vary lift direction and compare the two recovery areas from an early or later release.','turning glide lift bank elevator tilt aircraft controls duration'],
  ['windfit','Do the same fragments fit three wind fields?','Replay both elevator groups in three weather reconstructions at seven trial times.','elevator glide forecast radar wind uncertainty timing delay lift recovery sites'],
  ['assembly','Could the recovered sections have flown together?','Compare a fitted glide with free rotation and later separation using the same estimated masses.','elevator cause descent delayed split weight drag balance recovery flight'],
  ['split','Could one elevator section have split later?','Follow a single piece through a glide, a second fracture and two landings.','two stages division parent assembly breakup release'],
  ['weights','What if the pieces had more drag or a balance weight?','Test the outboard mass and a later split of a larger piece.','tip split elevator drag beta β'],
  ['drag','Does changing drag allow earlier separation?','Compare steady drag with a change in orientation.','elevator tumbling wind plate skin'],
  ['impulse','What if the pieces gained speed at separation?','Vary the change in velocity when the pieces broke free.','impulse ejection elevator release direction'],
  ['cause','What could have started the descent?','Weigh turbulence, ice and pitch control against the evidence.','cause stall gust recovery chapman'],
  ['unknown','What evidence could settle it?','The records and examinations that could answer the open questions.','control inputs missing evidence unresolved']
 ]],
 ['Flight and aircraft',[
  ['climb','Why did the climb stop?','The aircraft came within 1,550 ft of its assigned altitude, then descended.','fl370 fl350 altitude climb'],
  ['descent','Did the descent begin before the turn?','Height and direction of travel in the first 21 seconds.','fell turn spiral dive track'],
  ['speed','Did the aircraft exceed its speed limit?','Estimated Mach number against the published limit.','overspeed mach vmo mmo fast'],
  ['capability','Could N722BD reach FL370?','Compare the actual climb over Texas with the attempt over Florida.','performance altitude flight levels pressure capability thrust stabilizer ice'],
  ['crest','Was the climb already slowing at the high point?','Compare the reported rate with the slope of pressure altitude.','vertical climb descent peak high timing fl370 missing interval receiver gap clock alignment Hermite horizontal positions RealTraffic Flightradar24 ADS-B Exchange'],
  ['forces','How much upward force did the aircraft have?','Inspect the direction of the estimated force in six intervals.','acceleration support g load gravity turn bank smoothing sensitivity'],
  ['lift','Did the wing stall, or did lift fade over many seconds?','Follow lift and drag through the dive and compare eleven upset models.','stall lift drag aerodynamic coefficient downdraft gust trim pitch control elevator cause initiating upset load factor recovery'],
  ['trim','Could the cockpit recorder distinguish trim movements?','Compare the predicted trim alert with the timing of the Mayday call.','CVR alert clicks clicker intermittent continuous stabilizer stabiliser audio Mayday recorder control motion cockpit pulse signal'],
  ['loss','Can elevator loss explain the whole sequence?','Test a weakly stable aircraft against the onset, subsequent descent and recovery locations.','initial restoring slope moment elevator loss pitch thrust control load causation'],
  ['partial','What if part of the left elevator remained attached?','Vary the missing area and mass, then check the predicted pitch response and turn against the observations.','loss shift mass loading CG extent inboard roll left elevator pitch bank ground track'],
  ['stability','Could losing one elevator remove pitch stability?','Compare the Learjet 60 tail outline with the change needed to reproduce the descent.','vortex lattice horizontal stabilizer stabiliser margin moment control damage'],
  ['onset','Could a sudden failure explain the descent?','Compare pitch models with individual messages through the archive gap.','elevator sudden gradual steps stability solver velocity timing trim control'],
  ['pitch','What could have pushed the nose down?','Compare trim, sudden failures and gusts with the first 23 seconds of the upset.','pitch attitude stabiliser stabilizer trim runaway elevator loss jam gust updraft downdraft autopilot nose down cause turbulence speed'],
  ['easing','What reduced the nose-down effect?','Compare trim, elevator, air and sudden changes after the first 21 seconds.','pitch trim reversal pull up recovery mach tuck stick puller autopilot stabiliser stabilizer'],
  ['energy','How much height loss was offset by increasing speed?','Compare the initial descent and turn using geometric heights and velocity messages.','energy kinetic potential speed thrust drag vertical velocity'],
  ['bank','What does the reported 60° bank establish?','Compare the direction of specific force with an assumed roll and check five successive velocity reports.','bank angle 60 degree turn roll aircraft attitude force radio clipping orientation'],
  ['profile','Did the descent steepen continuously?','Compare the brief change in trajectory angle during the right turn using five vertical measurements.','descent rate shallowing speed pitch recovery turn'],
  ['loads','How fast was the jet moving through the air?','Compare speed limits and estimated dynamic pressure along the path.','mach true airspeed cas overspeed load vmo mmo'],
  ['exposure','How did dynamic pressure change between releases?','Compare pressure and Mach at all eight times and check the effect of tracking limits.','loads separation fragments dynamic pressure airspeed elevator forces q kPa timeline']
 ]],
 ['Tracking and timing',[
  ['final','What happened in the last seconds?','The final altitude reports, the last position and the crater.','last call impact final position 8750 clock'],
  ['video','What does the video show before impact?','Measure apparent motion, compare roadside camera angles and assess claims about airframe damage.','dashcam footage camera angle photo video wing missing tail elevator fracture separation crater road appearance'],
  ['imprint','What does the right wing impression establish?','Compare projected contact points, the NTSB heading and fitted bank angles.','imprint impression mark heading 011 orientation pitch road bank right winglet ground contact'],
  ['silhouette','Could a camera resolve the elevator sections?','Compare simulated silhouettes with two sections fitted and removed at five exposure settings.','video motion blur image camera silhouette elevator shutter apparent damage frame speed bank'],
  ['gap','Where could the jet have gone after the last fix?','Project the last motion down to the surveyed ground elevation.','impact ground height crash site gap final angle flight path'],
  ['offset','Should the radio calls shift by 9.25 seconds?','Compare NTSB markers with the track and check the radio recording against the published call times.','atc mayday air traffic control audio time subtitles captions clip alignment'],
  ['airport','Can airport noise monitors identify the impact time?','Compare ten stations with expected sound arrival times on both clocks.','publicvue passur pbi djt noise sound microphone acoustic arrival impact time'],
  ['quality','Which tracking reports can we trust?','Compare archives and inspect the reported navigation integrity.','adsb adsb.lol fr24 flightradar24 realtraffic gps nic signals radar position quality'],
  ['heights','Why did the altitude stick at 8,750 ft?','Match direct GNSS heights and missing pressure fields on three receiver clocks.','frozen plateau 32640 direct geometric position integrity nic 0 freeze altitude pressure realtraffic flightradar24 altitude rates saturation 7825'],
  ['pressure','Why did the two altitudes disagree?','Compare geometric and pressure heights with weather models and balloons.','baro pressure altitude gnss frozen fl370 8750 hold']
 ]],
 ['Weather and radar',[
  ['weather','What was the weather like before the climb?','Crew reports, radar, lightning and growing swings in vertical speed.','turbulence ice weather storm rain'],
  ['clouds','Was the aircraft inside cold cloud?','Compare the satellite and forecast model at the jet’s altitude.','ice icing clouds temperature infrared hrrr'],
  ['nearby','Did another aircraft measure turbulence nearby?','Check nearby flights and aircraft weather reports at comparable heights.','turbulence madis noaa edr other aircraft acars tcas acas collision coverage'],
  ['lightning','How close was the nearest lightning?','Match optical flash centres to the moving aircraft.','strike goes glm thunderstorm'],
  ['guidance','Could the radar or models detect a gust?','Compare crew calls, radar sampling times and modelled turbulence.','doppler spectrum width gust velocity turbulence hrrr rap edr tke'],
  ['visible','What did the storm look like in daylight?','See four GOES-19 images at the high point and correct for cloud height.','visible light earth satellite clouds texture reflectance parallax red band 2 abi'],
  ['radar','Did the two weather radars agree?','Check beam heights and coverage, then compare the NOAA mosaic.','kamx kmlb melbourne miami nexrad mrms dbz echo top reflectivity 3D echo surface grid separation'],
  ['area','Was there already a high radar echo nearby?','Compare two radar maps and test whether moving the earlier pattern is enough to explain the change.','mrms dbz storm growth extent movement echo reflectivity weather height'],
  ['rays','When did the radar beams pass the high point?','Step through individual rays at the same location between two NOAA mosaic times.','kamx kmlb ktbw kbyx miami melbourne tampa key west radar ray times scan beam mrms clock latency'],
  ['sweeps','What did the airport radar see above the road?','Step through reflectivity and radial velocity scans.','tdjt tdwr doppler debris wind'],
  ['wind','Could local winds explain the recovery locations?','Compare radar wind estimates with the model.','elevator early drift hrrr'],
  ['forecast','What if we use an earlier forecast?','Compare fragment release times under two wind fields.','elevator forecast weather hrrr'],
  ['records','What did pilots and airports report?','Review observations and weather advisories near the flight.','metar taf pirep sigmet icing turbulence weather reports']
 ]]
]
const normalize=s=>s.toLowerCase().replaceAll(/ads[- ]b/g,'adsb').replaceAll(/(\d),(?=\d)/g,'$1').replaceAll(/[^a-z0-9β]+/g,' ').trim()
export function searchQuestions(query){
 const terms=normalize(query).split(/ +/).filter(Boolean)
 return questions.map(([title,rows])=>[title,rows.filter(([,q,a,termsForRow])=>{
  const content=normalize(q+' '+a+' '+termsForRow)
  return terms.every(term=>content.includes(term))
 })]).filter(([,rows])=>rows.length)
}
const answers=new Map(questions.flatMap(([,rows])=>rows.map(([key,...text])=>[key,text])))
export const questionFor=key=>answers.get(key)
