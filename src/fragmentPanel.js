import {recoveryVector,comparingParts} from './partMap.js'
import {cutLink} from './separation.js'
import {clock,END,fmt,parts,clamp,sample} from './data.js'
import {loadStart,loadEnd} from './operating.js'
import {casesFor,liftPhase,liftBounds,simEnd,simRange,options,seconds,shortNames,positionAt,simStart,trialSpread} from './drift.js'
import {$,$$,icon,group,kv,warn,link} from './ui.js'

function glideNotes(a){
 if(!a.ratio)return ''
 const finite=a.duration!=null,stops=finite&&a.heightAtEnd>0
 const delay=a.delay?'After '+a.delay+' s':'From release'
 const end=stops?'for '+fmt(a.duration)+' s':'until landing'
 const detail=stops?' Gravity and drag alone act below '+fmt(a.heightAtEnd)+' m above the site.':''
 return `${a.plate?'<p><b>'+(a.aligned?'Aligned rectangular plate':a.addedDrag?'Square plate with added drag':'Low-drag square plate')+'.</b> The model uses '+fmt(a.sigma,1)+' kg per m² of face area. During lift at '+fmt(a.angle,3)+'°, β changes to '+fmt(a.glideBeta,1)+' kg/m². Outside that interval the piece '+(a.aligned?'stays aligned with the airflow.':'tumbles.')+' The orientation is illustrative.</p>':''}
  <p><b>Early-glide test.</b> ${delay} the model applies a lift-to-drag ratio of ${fmt(a.ratio,2)} toward ${a.toward}° true ${end}.${detail} Direction and motion are illustrative.</p>
  <div class="pressure-jumps">
   <button data-lift-boundary="0">Glide starts</button>
   <button data-lift-boundary="1">${stops?'Lift ends':'Glide to landing'}</button>
  </div>
  <p class="fine">The green line on the timeline marks the modelled glide.</p>
  <button class="text-link" data-study="${a.plate?'plate':finite?'duration':'glide'}">Test that assumption ${icon('ArrowRight',14)}</button>`
}
export function fragmentPanel(s,data){
 const paths=casesFor(s,data)
 const a=paths[s.piece-1]
 const target=parts[s.piece-1]
 const initial=sample(data.rows,a.release)
 const offset=recoveryVector(a)
 const zone=s.utc?'UTC':'EST'
 const h=(t)=>clock(t,s.utc,true)
 const windows=a.windows.map(([start,end])=>h(start)+' – '+h(end)).join(' or ')
 const all=trialSpread(data,s.piece-1)
 const order=paths.slice().sort((p,q)=>p.release-q.release||p.id-q.id)
 $('aside').innerHTML=`<div class="scroll-pad frag-panel">
  <div class="section-title">${icon('SquareStack',18)}<h2>Fragment model</h2><span class="type simulated">Hypothesis</span></div>
  <p>Eight recovery sites are documented. Release times and paths are estimates.</p>
  <label class="sim-select">Flight conditions
   <select aria-label="Fragment assumptions" id="sim-model">${options.map(([value,name])=>'<option value="'+value+'" '+(s.run===value?'selected':'')+'>'+name+'</option>').join('')}</select>
  </label>
  ${data.elevator.pair[s.run]?'<p class="forced-note">Groups 1 and 5 leave together at '+h(data.elevator.pair[s.run][0].release)+' '+zone+'. Other groups retain the base timing.</p>':''}
  ${s.run==='forecast'?'<button class="text-link" data-study="forecast">Compare the two weather runs '+icon('ArrowRight',14)+'</button>':''}
  ${a.shared?'<p class="forced-note">The model fits all eight sites using '+a.limit+' release '+(a.limit===1?'time':'times')+'. The shaded range requires every site sharing the selected time to fit within 500 m.</p>':''}
  <div class="releases">
   <div class="frag-head"><span>Recovery group</span><span>Model time · ${zone}</span></div>
   ${order.map(f=>`<button class="select-row piece-row ${f.id===s.piece?'active':''}" data-piece="${f.id}" title="Select ${parts[f.id-1].name} and show the model release">
    <i>${f.id}</i><span>${shortNames[f.id-1]}</span><time>${h(f.release)}</time></button>`).join('')}
  </div>
  <button class="text-link first-release" data-action="fromRelease">${icon('RotateCcw',13)} Play from first release</button>
  <button class="text-link" data-study="groups">Compare all eight times ${icon('ChartNoAxesCombined',14)}</button>
  <div class="frag-current">
   <h3>${a.id} · ${target.name}</h3>
   <div id="part-readout"></div>
   ${cutLink(s.piece)}
   ${comparingParts(s)?'<p>Match a cyan diamond to the gold recovery dot with the same number. Select either number to jump to the model release. Dashed paths show predicted motion ahead of the clock.</p><button class="text-link" data-action="pairMap">Inspect group '+a.id+' alone '+icon('ArrowRight',14)+'</button>':s.cam==='map'?'<p>The dashed line shows the projected path. The white ring at close zoom represents the printed recovery dot, about 35 m in radius. The actual location error is unknown.</p><div class="release-watch"><button class="text-link" data-watch="'+s.piece+'">'+icon('Play',13)+' Watch separation</button><button class="text-link" data-watch-jet="'+s.piece+'">Stay with jet</button></div>':''}
   <div class="jump-pair"><button data-trial="release">Release ${icon('ArrowRight',13)}</button><button data-trial="touch">Landing ${icon('ArrowRight',13)}</button></div>
   ${kv('Model release',initial.lat.toFixed(3)+'° N, '+(-initial.lon).toFixed(3)+'° W')+kv('Height at release',fmt(initial.geo)+' ft GNSS')+kv('Model fall time',seconds(a.touch-a.release))+kv('Landing miss',fmt(a.miss)+' m')+kv(a.plate?'Initial β':'Mass / drag area · β',fmt(a.beta,a.beta>30?0:1)+' kg/m²')}
   ${a.switchDelay!=null?'<p>The model starts broadside. When tumbling begins at +'+a.switchDelay+' s, β rises to '+fmt(a.betaAfter,2)+' kg/m². The timing of that change is fitted.</p><button class="text-link" data-drag-change="1">Jump to drag change '+icon('ArrowRight',14)+'</button><br><button class="text-link" data-study="drag">Compare drag assumptions '+icon('ArrowRight',14)+'</button>':''}
   ${s.cam==='map'?kv('Approx. recovery',target.lat.toFixed(3)+'° N, '+(-target.lon).toFixed(3)+'° W')+kv('Release to recovery',fmt(offset.distance/1000,2)+' km · '+(Math.round(offset.bearing)%360)+'° true')+'<p class="fine">Straight-line ground distance from the model release to the approximate NTSB dot. The landing miss uses the end of the simulated path.</p>':''}
   <p>${target.detail}</p>
   ${a.release>=loadStart&&a.release<=loadEnd?'<button class="text-link" data-load-time="'+a.release+'">Air loads at release '+icon('ArrowRight',14)+'</button>':''}
   ${glideNotes(a)}
   ${a.id===5||a.id===3?'<p>'+(a.id===5?'The tip contains balance weights. The report does not say if either piece retained one. The base fit needs an unusually high mass for its drag area.':'A simple tumbling sheet of the published skin gauges gives roughly 4.6–9.3 kg/m² at low speed. The base fit gives 4.16 kg/m². Curvature, fittings and motion could change it.')+' '+link('https://github.com/danielroy96/learjet-60/blob/main/docs/control-surfaces.md','Construction notes')+'</p>':''}
   ${a.edge?warn('This fit reached the drag parameter limit. The solution is especially sensitive to assumptions.'):''}
   ${a.timeEdge?warn('This fit reached the end of the archive. No later releases were tested.'):''}
   <h3>Which times fit?</h3>
   <button class="text-link" data-spread="${a.id}">Compare timing ranges ${icon('ChartNoAxesCombined',14)}</button>
   <p>${a.shared?(windows?(a.shared.length===1?'Group ':'Groups ')+a.shared.join(', ')+' can fit within 500 m at '+windows+' '+zone+'.':'No shared release time for this set fits within 500 m of every marker.'):a.switchDelay!=null?'Both elevator groups share the best time for this change in effective drag area. Their individual delays are fitted independently.':a.addedDrag?'The extra drag is applied to the same square-plate case without refitting either piece.':a.forced?a.ratio?'Release time fixed at the geometric high. The test fits glide direction, lift-to-drag ratio and drag response.':'Release time fixed for this comparison. Only the drag parameter varies.':windows?'In this run, a landing within 500 m is possible for releases at '+windows+' '+zone+'.':'No tested release in this run landed within 500 m of the marker.'}</p>
   <p>Across the 17 standard variable-drag cases, ${all.count} admit a fit within 500 m. Earliest and latest qualifying releases are ${h(all.first)} and ${h(all.last)} ${zone}. These are sensitivity limits for the tested cases.</p>
  </div>
  <button class="text-link" data-action="modelNotes">How the model works ${icon('Info',14)}</button><br>
  <button class="text-link" data-action="elevatorStudy">Did the elevator come off first? ${icon('ArrowRight',14)}</button><br>
  <button class="text-link" data-area="${a.id}" data-fit="1">Inspect recovery area ${icon('LocateFixed',13)}</button><br>
  <button class="text-link" data-part="${a.id}">Open the recovery map ${icon('MapPin',13)}</button><br>
  <button class="text-link" data-action="mapExport">Download map data ${icon('Download',13)}</button>
  ${target.component?'<br><button class="text-link" data-component="'+target.component+'">Inspect on aircraft '+icon('Plane',14)+'</button>':''}
 </div>`
}
export function fragmentTelemetry(s,data){
 const paths=casesFor(s,data)
 const a=paths[s.piece-1]
 const vec=positionAt(a,s.t)
 const title=!vec?'Release in '+seconds(a.release-s.t):s.t>=a.touch?'Model landing':fmt(vec[3]/.3048)+' ft above site'
 const stage=liftPhase(a,s.t)
 $('#part-readout').textContent=title+(stage?' · '+stage:'')+(a.switchDelay!=null&&vec&&s.t<a.touch?(s.t>=a.release+a.switchDelay?' · Tumbling':' · Broadside'):'')
 const caption=$('#follow-caption')
 if(caption){
  const elapsed=s.t-a.release
  caption.textContent=a.id+' · '+shortNames[s.piece-1]+' · '+(elapsed<0?'Release in '+seconds(-elapsed):s.t>=a.touch?'Model landing':seconds(elapsed)+' since release')+(stage?' · '+stage:'')
 }
 $$('.piece-row').forEach(el=>{
  const q=paths[+el.dataset.piece-1]
  el.classList.toggle('released',s.t>=q.release)
  el.classList.toggle('landed',s.t>=q.touch)
 })
 const m=$('#drift-phase')
 const n=paths.filter(a=>s.t>=a.release).length
 const down=paths.filter(a=>s.t>=a.touch).length
 m.textContent=s.t<=END?'Simulated releases · '+n+' of 8':'Track ended · '+(8-down)+' groups aloft'
}
export function modelNotes(data,dialog){
 const study=data.drift
 dialog('How the fragments are modelled',`<article>
 ${warn('This is an independent simulation. The NTSB has not reported a sequence of separations or a probable cause.')}
 <button class="text-link" data-study="groups">Which pieces could have come off together? ${icon('ArrowRight',14)}</button>
 <p>The numbered recovery groups follow Figure 4 of the preliminary report. The two outboard elevator pieces share one marker. The cyan markers travel along calculated trajectories. Gold targets mark approximate recovery locations. The aircraft disappears at the last recorded fix. In Fragments the model continues until the pieces reach the local ground plane.</p>
 <p>A fragment starts with the aircraft’s velocity. It falls under gravity and drag relative to the moving air. NOAA HRRR winds, temperature and density vary with location, height and time. A higher β means more mass per unit drag area. A lighter or broader fragment generally responds to wind more quickly.</p>
 <h3>How the times were selected</h3>
 <p>For the base model we tested 700 release positions over five minutes and 77 values of β from 1 to 300 kg/m². For each site the animation shows the tested combination with the smallest landing miss. The endpoints are left where the calculation put them. The assumed masses, fall dynamics and release points are unmeasured. Two fitted variables can explain two coordinates in many ways.</p>
 <p>Choose <b>Part times</b> for one row per recovery group. Select a name or diamond to jump to its estimated separation. Choose <b>4 s</b> to slow down and compare closely spaced releases. Pieces in the same recovery group share a time in the model.</p>
 <p>Touch or hover over a number on the timeline. The cyan route segment and shaded chart band show the release times in that run that can put the piece within 500 m of the recovery site. A dashed drop line connects the fitted release to its ground projection. The ring appears in the 3D and overhead views. Select a number to compare timing ranges or play its separation at quarter speed.</p>
 <p>Change the conditions to compare fixed β values, alternate weather, uniform wind offsets and directional lift tests. The 500 m screen helps compare runs. It is not a confidence interval. A coherent gust, a gliding surface, tumbling or later fragmentation can change the result.</p>
 <h3>What if a piece glided?</h3>
 <p>The early-glide cases hold a vertical plane fixed to a compass direction and apply lift in that plane perpendicular to the airflow. Two groups can fit their recovery markers even after an early release if both sustain a similar glide. This is a test of another possibility. No trajectory was measured.</p>
 <p>In the three plate examples, mass per face area stays fixed and drag changes during lift. The square plate tumbles outside that interval. The rectangular plate stays aligned with the airflow. This imposes an orientation that a real piece might never sustain.</p>
 <button class="text-link" data-study="plate">Check the plate assumptions ${icon('ArrowRight',14)}</button>
 <h3>One event or several?</h3>
 <p>With one shared release time and separate β values, the smallest possible worst miss in the base run was ${fmt(study.joint.main.all.minimax)} m. Allowing each piece its own side-force direction in the same weather reduced that to ${fmt(study.limits.varyLift.minimax)} m. Letting each piece also choose a different wind case reduced it to ${fmt(study.limits.varyAll.minimax)} m. The last test combines conflicting weather assumptions. A shared release cannot be excluded.</p>
 <p>Fragments with no known side or shape use schematic geometry. Identified skins and elevator sections show illustrative outlines, with no claim about the precise fractures or rotations. In Flight replay, choose Stay with jet on the timeline or turn on Animate fragments in Map layers. The camera stays with the aircraft and omits predicted future paths. Turn this layer off to restore the intact model. Watch separation follows the selected piece instead.</p>
 <p>Choose Slow motion on markers 1, 2, 5 or 7 to inspect the first 0.1 s relative to a straight-moving jet. The outlines, separation times and rotations are illustrative. ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/separation.md','Close-up method')}</p>
 <p>${link('https://github.com/danielroy96/learjet-60/blob/main/docs/fragment-method.md','Full method, inputs and validation')} · ${link('./data/drift.json','Trajectory data')}</p>
 <button class="text-link" data-source="official">Recovery sources ${icon('ArrowRight',14)}</button>
 </article>`)
}

export function fragmentHeader(s){
 return `<div class="keys fragment-keys"><span class="swatch path">Aircraft</span><span class="swatch speed">Group ${s.piece}</span><span id="drift-phase"></span></div>
 ${group([['short','Descent'],['long','Full drift']],'span',s.longFall?'long':'short')}`
}

// Same time and vertical datum for the eight falls and the final aircraft segment.
export function fragmentChart(ctx,data,s,{w,h,top,base,left,right}){
 const end=simRange(s,data)
 const X=t=>left+(t-simStart)/(end-simStart)*(w-left-right)
 const Y=m=>base-m/(40000*.3048)*(base-top)
 ctx.font='10px "IBM Plex Mono",monospace'
 ctx.textBaseline='middle'
 function stroke(x,y,a,b,c,width=1){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.lineWidth=width;ctx.strokeStyle=c;ctx.stroke()
 }
 ctx.setLineDash([3,4])
 ctx.textAlign='right'
 for(let ft=0;ft<=40000;ft+=h<120?20000:10000){
  const y=Y(ft*.3048)
  stroke(left,y,w-right,y,'#293543')
  ctx.fillStyle='#96a6b8';ctx.fillText(ft?ft/1000+'k':'0',left-7,y)
 }
 const step=[10,15,30,60,120,180,300,600].find(d=>(end-simStart)/d<(w-left-right)/68)||600
 ctx.textAlign='center'
 for(let t=Math.ceil(simStart/step)*step;t<=end;t+=step){
  const x=X(t)
  if(x>w-right-6)continue
  stroke(x,top,x,base,'#243041')
  ctx.fillStyle='#98a9bc';ctx.fillText(clock(t,s.utc),x,base+15)
 }
 ctx.setLineDash([])
 if(s.longFall){
  stroke(X(END),top,X(END),base,'#ffcc79a3')
  ctx.textAlign='left';ctx.fillStyle='#ffca7c';ctx.fillText('Last fix',X(END)+5,top+3)
 }
 const path=(points,color,width)=>{
  ctx.beginPath()
  points.forEach(([t,z],i)=>ctx[i?'lineTo':'moveTo'](X(t),Y(z)))
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 const dot=(t,z,c,r=3.5)=>{
  ctx.beginPath();ctx.arc(X(t),Y(z),r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()
 }
 ctx.save();ctx.beginPath();ctx.rect(left-4,top-8,w-left-right+8,base-top+12);ctx.clip()
 const tracks=casesFor(s,data)
 path([sample(data.rows,simStart),...data.rows.filter(p=>p.t>simStart)].map(p=>[p.t,(p.geo+76)*.3048]),'#ffb656',2)
 for(const a of [...tracks.filter(a=>a.id!==s.piece),tracks[s.piece-1]]){
  const focus=a.id===s.piece
  if(!focus&&!s.showAll&&!a.forced)continue
  path(a.path.map(q=>[a.release+q[0],q[3]]),focus?'#68f1f4':'#728da7a3',focus?2.2:1)
  dot(a.release,a.path[0][3],focus?'#78faff':'#9ebbd6',focus?4:2)
  if(focus&&a.ratio){
   const [start,stop]=liftBounds(a)
   const from=positionAt(a,start),to=positionAt(a,stop)
   const samples=a.path.filter(q=>a.release+q[0]>start&&a.release+q[0]<stop)
   path([[start,from[3]],...samples.map(q=>[a.release+q[0],q[3]]),[stop,to[3]]],'#b7f68e',2.8)
   for(const [t,q] of [[start,from],[stop,to]])if(t<=end){
    dot(t,q[3],'#101c29',5)
    dot(t,q[3],'#b7f68e',3.4)
   }
  }
  if(focus&&a.switchDelay!=null&&a.release+a.switchDelay<=end){
   const t=a.release+a.switchDelay,q=positionAt(a,t)
   const cx=X(t),cy=Y(q[3])
   ctx.save();ctx.translate(cx,cy);ctx.rotate(Math.PI/4);ctx.fillStyle='#d7b4ff';ctx.fillRect(-3,-3,6,6);ctx.restore()
  }
  const pos=positionAt(a,s.t)
  if(pos)dot(s.t,pos[3],focus?'#78faff':'#b3cbe1',focus?4:2)
 }
 ctx.restore()
 const x=X(s.t)
 stroke(x,top-9,x,base+1,'#f6f8ff',1.4)
 ctx.fillStyle='#f6f8ff';ctx.fillRect(x-4,2,8,8)
 if(s.t<=END)dot(s.t,(sample(data.rows,s.t).geo+76)*.3048,'#ffb656')
}
