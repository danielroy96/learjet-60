import {END,fmt,sample,local,clock,rad,clamp} from './data.js'
import {$,$$,kv,link,icon} from './ui.js'

export const gapMethods=[['track','Last speed and track'],['turn','Continue the turn'],['chord','Recent positions']]
export const gapWindows=[1,2,2.5,3,5]
const xy=p=>{
 const [x,z]=local(p.lat,p.lon)
 return {e:x*1000,n:-z*1000}
}
const kt=1852/3600
// Continue only the short motion of a reference point, with no target information
// in the kinematics. The plane's orientation and first contact point are unknown.
export function gapModel(rows,ground,method='track',window=2.5,bias=0,gravity=false){
 const p=rows.at(-1),q=sample(rows,END-window),start=xy(p),old=xy(q)
 const down=(q.geo-p.geo)*.3048/window
 const h=(p.geo+bias)*.3048-ground
 const g=gravity?9.80665:0
 const duration=2*h/(down+Math.sqrt(down**2+2*g*h))
 const theta=method==='chord'?Math.atan2(start.e-old.e,start.n-old.n):p.track*rad
 const speed=method==='chord'?Math.hypot(start.e-old.e,start.n-old.n)/window:p.gs*kt
 const rate=method==='turn'?(((p.track-q.track+540)%360)-180)*rad/window:0
 const before=rows.at(-2).t-END
 const position=t=>{
  t=clamp(t,before,duration)
  if(t<0){
   const a=sample(rows,END+t)
   const at=xy(a)
   return {...at,h:(a.geo+bias)*.3048-ground,run:-Math.hypot(at.e-start.e,at.n-start.n)}
  }
  // A constant angular velocity gives a circular arc. A half-angle form
  // also covers very small turns without subtracting two nearby cosines.
  const half=t*rate/2
  const dist=speed*t*(half?Math.sin(half)/half:1)
  return {e:start.e+dist*Math.sin(theta+half),n:start.n+dist*Math.cos(theta+half),
          h:Math.max(0,h-down*t-.5*g*t*t),run:speed*t}
 }
 const end=position(duration)
 return {position,before,duration,h,speed,rate,down,end,start,miss:Math.hypot(end.e,end.n),
         separation:Math.hypot(start.e,start.n),track:(theta/rad+360)%360}
}

export function gapStudy(s){
 return `<details id="gap-test">
  <summary>How far could the jet travel after the last fix?</summary>
  <p>The final 325 ft geometric reading corresponds to about <b>122 m above site elevation</b>. The site lies roughly 44 m away horizontally. Drag the time control across the last two positions and a short projection. All dashed paths are hypothetical.</p>
  <div class="gap-controls">
   <div data-control="gap-method"></div>
   <div data-control="gap-window"></div>
   <div data-control="gap-bias"></div>
   <div data-control="gap-gravity"></div>
  </div>
  <div id="gap-figures"></div>
  <div class="gap-time">
   <div class="gap-buttons"><button data-gap="before">Previous fix</button><button data-gap="fix">Last fix</button><button data-gap="end">Site elevation</button></div>
   <label class="slider">Time from last fix <output id="gap-now"></output><span data-control="gap-time"></span></label>
   <div id="gap-read"></div>
  </div>
  <div id="gap-results"></div>
  <p>These estimates track a point. The aircraft was nearly 18 m long and could have struck the ground at a different point on the airframe. Position containment was lost. A tenth of a second at the last horizontal speed is about 12 m. The ground marks indicate a possible body heading, distinct from direction of travel.</p>
  <p class="fine">The dashed path stops at the reported site’s elevation. Its endpoint is free to miss the coordinate. The time it takes has no known relation to the 9.25 s difference between the two records. The aerial image predates the crash.</p>
  <p><b>How the replay reaches the road.</b> The assumed nose position is 8.46 m below the aircraft center. A remaining drop of 113.77 m at the second dashcam estimate of 283 m/s takes about 0.40 s. At the last reported groundspeed and track, the center would miss its modeled endpoint by 10.9 m.</p>
  <p>The replay gradually offsets the displayed aircraft during the last 7.11 s of archive time. The projection then holds 238.2 kt and 289.9° true through contact. This aligns the model with the site. The test above uses the original positions. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/final-gap.md#horizontal-registration','Position and velocity checks')}</p>
  <p><b>A second car’s dashcam suggests a slightly slower descent.</b> It follows the aircraft for the last 1.4 s and gives about 283 m/s downward, with a range of 267 to 296. The first dashcam, measured again, gives 279 or 293 m/s for the last tenth of a second, depending on how its sensor reads the picture. We first published 332 m/s, which was too high. The transponder averaged 295 m/s over its last 2 s. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/final-gap.md#check-against-the-second-camera','How it was measured')}</p>
  <p><b>The bank at contact is not settled.</b> The replay uses 60° to the right, with the nose about 6° off the path. That fits both dashcams, the wing mark and the last track best, but they allow about 48° to 80°. A second reading of the first dashcam supported a similar bank. Its rate of change was poorly constrained. The first dashcam alone fits best near 48°. Until 24 December 2026 the replay used 75°, chosen from the wing mark. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/zoom-bank.md','How we compared them')} · ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/final-roll.md','The second reading')}</p>
  <button class="text-link" data-action="toImpact">Inspect the crater model ${icon('ArrowRight',13)}</button>
  <p class="fine">${link('https://github.com/danielroy96/learjet-60/blob/main/docs/final-gap.md','Height, motion and limits')} · ${link('./data/site-height.json','NOAA conversion')} · <button class="text-link" data-seek="${END}">Last recorded fix ${icon('ArrowRight',13)}</button></p>
 </details>`
}
const overhead=p=>[144+2.4*p.e,122-2.4*p.n]
const profile=p=>[220+.84*p.run,288-.84*p.h]
function figure(m,plan){
 const proj=plan?overhead:profile
 const path=(start,end)=>Array.from({length:33},(_,i)=>(i?'L':'M')+proj(m.position(start+(end-start)*i/32)).join(' ')).join('')
 const [X,Y]=proj(m.position(0)),[x,y]=proj(m.end),[a,b]=proj(m.position(m.before))
 const background=plan?`
  <image href="./terrain/road.webp" x="-168" y="-286" width="672" height="864" preserveAspectRatio="none"/>
  <rect width="440" height="328" fill="#04101c" opacity=".38"/>
  <path d="M144 114v16m-8-8h16" stroke="#fff" stroke-width="2"/>
  <circle cx="144" cy="122" r="6" fill="none" stroke="white" stroke-width="1.5"/>
  <path d="M144 110V79" stroke="white"/>
  <text x="144" y="69" text-anchor="middle">NTSB site</text>
  <text x="405" y="28" text-anchor="middle">N</text>
  <path d="M405 34l-6 18 6-3 6 3Z" fill="white"/>
  <path d="M24 294v6h60v-6" stroke="white" stroke-width="2" fill="none"/>
  <text x="54" y="286" text-anchor="middle">25 m</text>
  <text x="420" y="302" text-anchor="end">Palm Beach County</text>`:`
  ${[0,50,100,150,200,250,300].map(h=>'<path stroke="#314254" d="M74 '+(288-h*.84)+'H420"/><text x="62" y="'+(293-h*.84)+'" text-anchor="end">'+h+' m</text>').join('')}
  <path d="M74 288H420" stroke="#8ca5b7" stroke-width="2"/>
  <text x="412" y="312" text-anchor="end">Site elevation</text>
  <path d="M220 32V288" stroke="#65788c" stroke-dasharray="3 6"/>
  <path d="M82 264v6h42v-6" stroke="white" fill="none"/>
  <text x="103" y="254" text-anchor="middle">50 m</text>`
 return `<section><h3>${plan?'Overhead · true north up':'Profile · equal horizontal and vertical scale'}</h3>
  <svg viewBox="0 0 440 328" role="img" aria-label="${plan?'North-up aerial image':'Side view of distance travelled and height'} with recorded and projected segments.">
   ${background}
   <path d="${path(m.before,0)}" fill="none" stroke="#7df5fb" stroke-width="3.2"/>
   <path d="${path(0,m.duration)}" fill="none" stroke="#ffc16d" stroke-dasharray="7 5" stroke-width="3.2"/>
   <circle cx="${a}" cy="${b}" r="4.5" fill="#7df5fb" stroke="#122433" stroke-width="1.6"/>
   <rect x="${x-4}" y="${y-4}" width="8" height="8" fill="#ffc16d" stroke="#221e20"/>
   <circle cx="${X}" cy="${Y}" r="5" fill="#7df5fb" stroke="#122433" stroke-width="1.6"/>
   <text x="${X+16}" y="${Y-7}">Last fix</text>
   <text x="${plan?x-14:x+9}" y="${plan?y+32:y-14}" text-anchor="${plan?'middle':'start'}" style="fill:#ffca85">Projected</text>
   <g id="gap-${plan?'map':'side'}-point"><circle r="10" fill="none" stroke="#0c1621" stroke-width="5"/><circle r="10" fill="none" stroke="#fff" stroke-width="2.5"/></g>
  </svg></section>`
}

export function bindGap(s,d,ui){
 ui.menu('gap-method','Horizontal motion',gapMethods,s.gapMethod)
 ui.menu('gap-window','Recent interval',gapWindows.map(n=>[n,n+' s']),s.gapWindow)
 ui.menu('gap-bias','Height offset',[-50,-25,0,25,50].map(n=>[n,(n>0?'+':'')+n+' ft']),s.gapBias)
 ui.menu('gap-gravity','Vertical motion',[[0,'Hold descent rate'],[1,'Add gravity alone']],Number(s.gapGravity))
 const details=$('#gap-test')
 const slider=ui.range('gap-time','Time from last fix',{min:-1000,max:1000,value:s.gapStep})
 const ground=+d['site-height'].result.t_z
 let m
 const update=()=>{
  const t=s.gapStep*(s.gapStep<0?-m.before:m.duration)/1000
  slider.value=s.gapStep
  const p=m.position(t)
  const stage=s.gapStep===-1000?'Previous fix':s.gapStep<0?'Interpolated':s.gapStep===0?'Last fix':'Projected'
  const stamp=stage+' · '+(t>0?'+':'')+fmt(t,3)+' s'
  $('#gap-now').textContent=stamp
  slider.setAttribute('aria-valuetext',stamp)
  $('#gap-map-point').setAttribute('transform','translate('+overhead(p).join(' ')+')')
  $('#gap-side-point').setAttribute('transform','translate('+profile(p).join(' ')+')')
  $('#gap-read').innerHTML=kv('Above site elevation',fmt(p.h,1)+' m')+kv('Horizontal offset from site',fmt(Math.hypot(p.e,p.n),1)+' m')
  $$('[data-gap]').forEach(b=>{
   const selected=s.gapStep===({before:-1000,fix:0,end:1000})[b.dataset.gap]
   b.setAttribute('aria-pressed',selected)
  })
 }
 const draw=()=>{
  if(!details.open)return
  m=gapModel(d.rows,ground,s.gapMethod,s.gapWindow,s.gapBias,s.gapGravity)
  $('#gap-figures').innerHTML=figure(m,true)+figure(m,false)
  const method=s.gapMethod==='turn'?'We hold the average recent ground-track change of '+fmt(m.rate/rad,1)+'°/s and the final horizontal speed.':s.gapMethod==='chord'?'We use the average horizontal velocity over the recent interval.':'We hold the last speed and ground track.'
  $('#gap-results').innerHTML=`<p>${method} At an initial descent rate of ${fmt(m.down)} m/s, the point reaches site elevation in <b>${fmt(m.duration,2)} s</b>, travelling ${fmt(m.end.run)} m horizontally. It finishes <b>${fmt(m.miss,1)} m</b> from the site coordinate.</p>
    <p class="fine">The last fix is at ${clock(END,s.utc,true)} ${s.utc?'UTC':'EST'}. The vertical estimate uses the change in geometric height over ${s.gapWindow} s. The optional offset shifts all heights equally. It tests sensitivity and sets no error bound. ${s.gapGravity?'The gravity test adds 9.81 m/s² downward with no vertical aerodynamic forces.':'Constant descent rate assumes zero net vertical acceleration.'}</p>`
  update()
 }
 const assign=(id,key,parse)=>{$('#gap-'+id).onchange=e=>{s[key]=parse(e.target.value);draw()}}
 assign('method','gapMethod',String)
 assign('window','gapWindow',Number)
 assign('bias','gapBias',Number)
 assign('gravity','gapGravity',v=>v==='1')
 slider.oninput=()=>{s.gapStep=slider.valueAsNumber;update()}
 $$('[data-gap]').forEach(b=>b.onclick=()=>{s.gapStep=({before:-1000,fix:0,end:1000})[b.dataset.gap];update()})
 details.ontoggle=draw
 draw()
}
