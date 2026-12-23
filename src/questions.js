// Selector and parent in the sticky section bar. These identifiers are also
// shared via the URL, including for details that are closed on first load.
export const details=new Map([
 ['report',['#independent-report','sequence']],
 ['methods',['#calculation-record','sequence']],
 ['groups',['#groups-test','sequence']],
 ['turning',['#turning-test','elevator']],
 ['windfit',['#wind-fit','elevator']],
 ['split',['#split-test','elevator']],
 ['motion',['#motion-check','elevator']],
 ['weights',['#weights-test','elevator']],
 ['impulse',['#impulse-test','elevator']],
 ['drag',['#drag-test','elevator']],
 ['glide',['#glide-test','elevator']],
 ['duration',['#duration-test','elevator']],
 ['plate',['#plate-test','elevator']],
 ['crest',['#climb-test','forces']],
 ['capability',['#capability-test','forces']],
 ['lift',['#lift-test','forces']],
 ['pitch',['#pitch-test','forces']],
 ['energy',['#energy-test','forces']],
 ['bank',['#bank-test','forces']],
 ['profile',['#descent-profile','forces']],
 ['forcechecks',['#force-compare','forces']],
 ['exposure',['#release-air','loads']],
 ['pressure',['#pressure-test','clock']],
 ['gap',['#gap-test','clock']],
 ['video',['#video-test','clock']],
 ['silhouette',['#silhouette-test','clock']],
 ['offset',['#clock-check','clock']],
 ['airport',['#airport-test','clock']],
 ['quality',['#receiver-check','clock']],
 ['heights',['#height-messages','clock']],
 ['nearby',['#nearby-test','weather']],
 ['guidance',['#guidance-test','weather']],
 ['lightning',['#optical-test','weather']],
 ['visible',['#sun-study','clouds']],
 ['area',['#echo-area','radar']],
 ['rays',['#radar-clock','radar']],
 ['forecast',['#forecast-test','wind']]
])

// Keep display text and optional search terms separate. All displayed strings
// are local editorial copy. The user's query is never interpolated into markup.
export const questions=[
 ['Independent accident study',[
  ['report','What findings does the evidence support?','Read factual information, analysis, limitations and references.','independent report pdf print conclusions causes accident study'],
  ['methods','How were the values calculated?','Inspect equations and worked examples at a selected flight time.','calculations methodology mathematical formulas pressure velocity height rate distance report worksheet pdf']
 ]],
 ['Sequence and separation',[
  ['sequence','What is the most likely sequence?','Compare the climb, descent, turn and evidence of damage.','cause loss of control timeline order'],
  ['elevator','Did the left elevator come off before the dive?','Follow the two groups from the top of the climb or from the descent.','cause failure trigger 1 5 control surface separation first early late'],
  ['motion','Does the flight path show when a piece came off?','Compare motion before and after the modelled elevator releases.','adsb motion change track descent speed sudden timing separation curve'],
  ['groups','Which fragments could have separated together?','Show timing ranges for all eight groups and replay shared times.','timeline fragments parts pieces releases recovery wreckage debris when'],
  ['glide','Could the pieces have glided from the high point?','Try different delays, directions and durations of lift.','early elevator sustained glide'],
  ['duration','How long would the pieces have to glide?','Compare two release times and replay the shorter glides.','elevator 165 lift duration wind delay refit'],
  ['plate','How much does the orientation of a falling piece matter?','Compare gliding, tumbling and extra drag in 3D.','elevator plate mass area angle glide beta coefficients square losses aligned skin'],
  ['turning','Could the pieces turn without a preset heading?','Vary lift direction and compare the two recovery areas from an early or later release.','turning glide lift bank elevator tilt aircraft controls duration'],
  ['windfit','Do the same fragments fit three wind fields?','Replay both elevator groups in three weather reconstructions at seven trial times.','elevator glide forecast radar wind uncertainty timing delay lift recovery sites'],
  ['split','Could one elevator section have split later?','Follow a single piece through a glide, a second fracture and two landings.','two stages division parent assembly breakup release'],
  ['weights','What if one section carried a balance weight?','Test the outboard mass and a later split of a larger piece.','tip split elevator drag beta β'],
  ['drag','Does changing drag allow earlier separation?','Compare steady drag with a change in orientation.','elevator tumbling wind plate skin'],
  ['impulse','What if the pieces gained speed at separation?','Vary the change in velocity when the pieces broke free.','impulse ejection elevator release direction'],
  ['unknown','What remains unresolved?','Check which measurements are missing from the public record.','cause control inputs missing evidence']
 ]],
 ['Flight and aircraft',[
  ['capability','Could N722BD reach FL370?','Compare the actual climb over Texas with the attempt over Florida.','performance altitude flight levels pressure capability thrust stabilizer ice'],
  ['crest','Was the climb already slowing at the high point?','Compare the reported rate with the slope of pressure altitude.','vertical climb descent peak high timing fl370'],
  ['forces','Did the descent begin before the turn?','Inspect the direction of the estimated force in six intervals.','acceleration support g load gravity turn bank'],
  ['lift','Did the wing stall, or did lift fade over many seconds?','Follow lift and drag through the dive and compare eleven upset models.','stall lift drag aerodynamic coefficient downdraft gust trim pitch control elevator cause initiating upset load factor recovery'],
  ['pitch','What could have pushed the nose down?','Compare trim, sudden failures and gusts with the first 23 seconds of the upset.','pitch attitude stabiliser stabilizer trim runaway elevator loss jam gust updraft downdraft autopilot nose down cause turbulence speed'],
  ['energy','How much height loss was offset by increasing speed?','Compare the initial descent and turn using geometric heights and velocity messages.','energy kinetic potential speed thrust drag vertical velocity'],
  ['bank','What does the reported 60° bank establish?','Compare the direction of specific force with an assumed roll and check five successive velocity reports.','bank angle 60 degree turn roll aircraft attitude force radio clipping orientation'],
  ['profile','Did the descent steepen continuously?','Compare the brief change in trajectory angle during the right turn using five vertical measurements.','descent rate shallowing speed pitch recovery turn'],
  ['forcechecks','How sensitive is the force estimate?','Compare time windows and flight data channels.','smoothing acceleration force sensitivity'],
  ['loads','How fast was the jet moving through the air?','Compare speed limits and estimated dynamic pressure along the path.','mach true airspeed cas overspeed load vmo mmo'],
  ['exposure','How did dynamic pressure change between releases?','Compare pressure and Mach at all eight times and check the effect of tracking limits.','loads separation fragments dynamic pressure airspeed elevator forces q kPa timeline'],
  ['trace','Why does the descent appear to level off?','Scrub the heights and descent rates and change the averaging window.','frozen altitude pressure 8750 32640 plateau vertical speed']
 ]],
 ['Tracking and timing',[
  ['clock','When did the last position arrive?','Compare the published times and distance to the impact point.','time clocks tracking adsb'],
  ['video','What does the video show before impact?','Measure apparent motion, compare roadside camera angles and assess claims about airframe damage.','dashcam footage camera angle photo video wing missing tail elevator fracture separation crater road appearance'],
  ['silhouette','Could a camera resolve the elevator sections?','Compare simulated silhouettes with two sections fitted and removed at five exposure settings.','video motion blur image camera silhouette elevator shutter apparent damage frame speed bank'],
  ['gap','Where could the jet have gone after the last fix?','Project the last motion down to the surveyed ground elevation.','impact ground height crash site gap final angle flight path'],
  ['offset','Should the radio calls shift by 9.25 seconds?','Compare NTSB markers with the track and check the radio recording against the published call times.','atc mayday air traffic control audio time subtitles captions clip alignment'],
  ['airport','Can airport noise monitors identify the impact time?','Compare ten stations with expected sound arrival times on both clocks.','publicvue passur pbi djt noise sound microphone acoustic arrival impact time'],
  ['quality','Which tracking reports can we trust?','Compare archives and inspect the reported navigation integrity.','adsb adsb.lol fr24 flightradar24 realtraffic gps nic signals radar position quality'],
  ['heights','Why did the altitude stick at 8,750 ft?','Match direct GNSS heights and missing pressure fields on three receiver clocks.','direct geometric position integrity nic 0 freeze altitude pressure realtraffic flightradar24 altitude rates saturation 7825'],
  ['pressure','Why did the two altitudes disagree?','Compare geometric and pressure heights with weather models and balloons.','baro pressure altitude gnss frozen fl370 8750 hold']
 ]],
 ['Weather and radar',[
  ['weather','What was happening in the storm near the climb?','Compare radar returns at different heights and explore lift in a level turn.','turbulence stall bank ice weather storm'],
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
