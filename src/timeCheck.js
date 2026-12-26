import {cues,uncutTime} from './radioTimeline.js'
import {clock,fmt,motion,rad,ORIGIN,sample} from './data.js'
import {$,$$,icon,link} from './ui.js'

// Map ground positions to pixels in the original 1,300 px-wide NTSB figures.
// The homographies are fitted to background features, excluding aircraft pins.
const transform = [
 [63.713217035,-.481343858,1192.043688685,.044429726,63.206035356,674.264898822,.000114069,-.000766961],
 [192.291170974,-.318420281,1189.411255222,-.021537242,192.002691901,322.960418066,.000214340,-.000586170],
 [243.254465355,-86.194442396,969.133312989,-.201385827,38.502472578,625.248298076,-.000089298,-.128701265]
]
export const markers = [
 [1,63360,210,984],[1,63420,288,1024],[1,63578,510,1016],[1,63600,584,999],[1,63660,620,974],
 [2,63849,87,701],[2,63969,522,357],[2,64003,647,257],[2,64029,736,182],[2,64080,946,151],
 [3,64109,807,540],[3,64119,862,544],[3,64143,980,579]
]
export function mapError(rows,[figure,t,u,v],offset=0){
 const {lat,lon}=sample(rows,t+offset)
 const [a,b,c,e,f,j,g,h]=transform[figure-1]
 const k=6378137*Math.cos(ORIGIN[0]*rad)/10000
 const x=k*(lon-ORIGIN[1])*rad
 const y=k*(Math.asinh(Math.tan(ORIGIN[0]*rad))-Math.asinh(Math.tan(lat*rad)))
 const d=g*x+h*y+1
 return Math.hypot(u-(a*x+b*y+c)/d,v-(e*x+f*y+j)/d)
}
export {cues}
// Pass uncutTime to compare the cues after restoring the removed passages.
export const cueOffsets=(anchor,position=u=>u)=>{
 const [when,start]=cues[anchor]
 return cues.map(([time,cue])=>+((position(cue)-position(start))-(time-when)).toFixed(1))
}
function cueComparison(s){
 return `<section id="cue-comparison">
 <h3>Can the public radio clip serve as a clock?</h3>
 <p>The precipitation report and Mayday are 29 seconds apart in the preliminary report. The corresponding caption cues are 16.4 seconds apart. The clip is edited. Matching it to an uncut copy of the same recording shows five removed passages, 12.4 seconds of them just before the Mayday. Pick an event to align with the report and compare the remaining calls.</p>
 <div class="cue-row cue-header"><span>Align on</span><span>NTSB · ${s.utc?'UTC':'EST'}</span><span>Clip time</span><span>As edited</span></div>
 ${cues.map(([t,cue,title],i)=>`<button data-cue="${i}" class="cue-row">
  <b>${title}</b><time>${clock(t,s.utc)}</time><span>${cue.toFixed(1)} s</span><output></output>
 </button>`).join('')}
 <p id="cue-summary" aria-live="polite"></p>
 <p class="fine">Negative means the caption comes earlier than the NTSB time after alignment. These are start times of community captions on an edited radio excerpt. Cue placement and the choice of words matched within each call affect the differences. This test leaves the replay clock unchanged. The optional ATC player restores the removed time and places the whole clip with one offset. Blue bars on the flight chart mark the calls. ${link('https://commons.wikimedia.org/w/index.php?oldid=1295347587','Caption timings · sensitive content')}</p>
 </section>`
}
export function clockCheck(s,d){
 const {windows,travel,velocity}=d['velocity-timing']
 const check=windows[3].later.trace
 const vertical=d['vertical-timing'].granular[3].earlier
 const pairs=d['rate-sources'].cases.main.geometric.all
 return `<div class="timing-test">
 <h3>Should all the calls move by 9.25 seconds?</h3>
 <p>We aligned the terrain in the NTSB maps with aerial imagery, then checked the positions marked for each call. In Figures 2 and 3, all eight markers match the track to within about two image pixels at the published times. Shifting every call earlier by 9.25 seconds misses by 39–50 pixels.</p>
 <p><b>The archive elapsed time agrees with the reported motion.</b> From the fix at ${clock(64143,s.utc)} to the final position, the archive spans ${fmt(travel.elapsed_s,2)} s. Using the report’s final timestamp alone would give 39 s. Integrating the two velocity series with an allowance for message age gives ${fmt(travel.granular.used_s,2)}–${fmt(travel.trace.used_s,2)} s. Neither series resolves the absolute time difference. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/last-position-time.md','Last position study')}</p>
 <details id="velocity-check"><summary>Why the position and speed can have different times</summary>
 <p>The last granular velocity matching the final track and speed appears about ${fmt(velocity.gap_s,2)} s before the last archive position after receiver alignment. The same row can contain fields of different ages.</p>
 <p>We fitted the effective age of archive velocities during the earlier turn, then compared three-second displacements after ${clock(64143,s.utc)}. Assigning velocities ${fmt(check.used_s,2)} s earlier reduced median position error from ${fmt(check.median_zero_m,1)} to ${fmt(check.median_used_m,1)} m. Error decreased in ${check.improved} of ${windows[3].later.count} overlapping windows. Both receivers depend on the same aircraft broadcasts.</p>
 <p><b>Vertical rates require a separate check.</b> Of ${pairs.granular} Flightradar24 rates, ${pairs.pairs} matched a unique RealTraffic geometric report by time. All ${pairs.equal} rates agreed. The other ${pairs.unmatched} could not be classified this way. These networks receive transmissions from the same aircraft.</p>
 <p>In ${vertical.count} overlapping intervals near descent onset, assigning the granular vertical rates ${fmt(vertical.horizontal.offset_s,2)} s earlier increased median height error from ${fmt(vertical.zero.median_m,1)} to ${fmt(vertical.horizontal.median_m,1)} m. The data did not establish a fixed correction for vertical rate. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/vertical-timing.md','Vertical rate comparison')}</p>
 <p class="fine">This test left the radio and position timestamps unchanged. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/velocity-timing.md','Velocity timing method')} · ${link('./data/velocity-timing.json','Numerical results')}</p>
 </details>
 <details id="clock-check"><summary>Try a different clock offset</summary>
 <div class="section-title"><h3>NTSB marker distance</h3><div data-control="shift"></div></div>
 <label class="slider">Shift radio times <output id="time-shift"></output><span data-control="clock-shift"></span></label>
 <div class="offset-charts">${[2,3].map(f=>`<section><b>Figure ${f} · ${s.utc?'UTC':'EST'}</b>${markers.filter(m=>m[0]===f).map(([,t])=>`<button class="offset-row" data-seek="${t}"><time>${clock(t,s.utc)}</time><i><em></em></i><span></span>${icon('ArrowUpRight',13)}</button>`).join('')}</section>`).join('')}</div>
 <p id="calling"></p>
 <p class="fine">Smaller distances agree better. Each figure has its own scale. Select a row to inspect the shifted position. The replay’s event log always uses the original times. The earlier overview in Figure 1 includes an approximate 17:40 UTC marker about 30 seconds from its closest position.</p>
 ${cueComparison(s)}
 </details>
 <h3>Can lightning set the clock?</h3>
 <p>Two tests tried, and neither could. Radio static in the public ATC clip did not line up with satellite lightning times, but the clip is too short and quiet to rule a shift out. Video from a second car covers the moments that both clocks predict, and shows no flash at either. It was probably too faint to see from the ground. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/lightning-clock.md','Radio test')} · ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/lightning-video.md','Video test')}</p>
 <p class="fine">The map comparison checks the NTSB illustrations. It cannot independently calibrate the audio or resolve the last fix. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/time-check.md','Measurements and method')}</p></div>`
}
export function bindClockCheck(data,ui){
 const input=ui.range('shift','Radio clock offset in seconds',{min:-12,max:12,step:.25,value:0},'clock-shift')
 const setOffset=ui.choice('shift','Radio timing presets',[[-9.25,'−9.25 s'],[0,'Published'],[9.25,'+9.25 s']],0,delta=>{
  input.value=delta
  update()
 })
 const align=index=>{
  const diffs=cueOffsets(index),worst=x=>Math.max(...x.map(Math.abs)).toFixed(1)
  $$('[data-cue]').forEach((btn,j)=>{
   btn.setAttribute('aria-pressed',index===j)
   const delta=diffs[j]
   btn.querySelector('output').textContent=index===j?'Aligned':(delta>0?'+':'−')+Math.abs(delta).toFixed(1)+' s'
  })
  $('#cue-summary').textContent='With '+cues[index][2].toLowerCase()+' aligned, the largest remaining difference is '+worst(diffs)+' s on the edited clip and '+worst(cueOffsets(index,uncutTime))+' s once the removed passages are restored.'
 }
 $$('[data-cue]').forEach(b=>b.onclick=()=>align(+b.dataset.cue))
 align(1)
 function update(){
  const delta=Number(input.value)
  $('#time-shift').textContent=(delta>0?'+':'')+delta.toFixed(2)+' s'
  input.setAttribute('aria-valuetext',$('#time-shift').textContent)
  setOffset(delta)
  $$('.offset-row').forEach((row,i)=>{
   const mark=markers[5+i],px=mapError(data.rows,mark,delta)
   row.dataset.seek=mark[1]+delta
   row.querySelector('em').style.width=Math.min(100,px/72*100)+'%'
   row.querySelector('span').textContent=px.toFixed(1)+' px'
  })
  const rate=t=>fmt(-motion(data.rows,t+delta).vr)
  $('#calling').innerHTML='At this offset the five-second GNSS estimates are <b>'+rate(64109)+'</b> and <b>'+rate(64119)+' ft/min</b> down at the two calls. The crew reported 8,000 to 10,000, then 20,000 ft/min. Indicated rates and GPS estimates can differ.'
 }
 input.oninput=update
 update()
}
