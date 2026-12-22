import {clamp,clock,fmt,parts} from './data.js'
import {casesFor,options,shortNames} from './drift.js'
import {$,btn,icon,kv,link} from './ui.js'

export const surfaces=[1,5,2,7]
export const cutActive=s=>s.page==='aircraft'&&surfaces.includes(s.cut)
export const cutTag=id=>[1,5].includes(id)?'elevator':'fin'
export const startMs=-40,endMs=100
export function displacement(d,run,id,ms){
 const file=d.separation,seq=file.relativeMm[file.runs[run][id]]
 const t=clamp(ms,0,file.endMs)/file.stepMs
 const i=Math.min(seq.length-2,Math.floor(t))
 return seq[i].map((a,j)=>(a+(seq[i+1][j]-a)*(t-i))*.001)
}
export const measures=(d,s,t=s.cutMs)=>Math.hypot(...displacement(d,s.run,s.cut,t))
export const metres=v=>v<1?fmt(v*100,1)+' cm':fmt(v,2)+' m'
const stamp=ms=>(ms>0?'+':'')+Math.round(ms)+' ms'
export function cutLink(id,short=false){
 return surfaces.includes(id)?`<button class="text-link inspect-cut" data-cut-part="${id}">${icon('Focus',14)} ${short?'Slow motion · 0.01×':'Inspect the first 0.1 s'} ${icon('ArrowRight',13)}</button>`:''
}

export function cutPanel(s,d){
 const cases=casesFor(s,d),p=cases[s.cut-1],same=cases.filter(a=>a.id!==s.cut&&a.release===p.release)
 const other=same.filter(a=>surfaces.includes(a.id)).map(a=>a.id)
 const note=other.length?'The same model releases '+(other.length===1?'group ':'groups ')+other.join(', ')+' at this instant too. ':''
 const label={1:'Illustrative boundaries on the left elevator.',5:'Two pieces found together, shown as one.',2:'Right fin skin. The upper face is an illustration.',7:'Lower skin of the right fin. The outline is illustrative.'}[s.cut]
 const list=options.map(([value,label])=>`<option value="${value}" ${s.run===value?'selected':''}>${label}</option>`).join('')
 const t=clock(p.release,s.utc,true)+' '+(s.utc?'UTC':'EST')
 $('aside').innerHTML=`<div class="scroll-pad cut-panel">
   <div class="section-title">${icon('Focus',18)}<h2>Separation close-up</h2><span class="type simulated">Model</span></div>
   <p>The clock runs at one hundredth of normal speed. Drag across zero to see the illustrated part leave the aircraft.</p>
   <label class="sim-select">Fragment model<select id="cut-model">${list}</select></label>
   <h3>Identifiable surfaces · ${s.utc?'UTC':'EST'}</h3>
   ${surfaces.map(id=>`<button data-cut-part="${id}" class="select-row piece-row ${s.cut===id?'active':''}" aria-pressed="${s.cut===id}"><i>${id}</i><span>${shortNames[id-1]}</span><time>${clock(cases[id-1].release,s.utc,true)}</time></button>`).join('')}
   <div class="cut-data">
    <h3>${s.cut} · ${parts[s.cut-1].name}</h3>
    ${kv('Model release',t)}
    ${kv('Initial β',fmt(p.beta,2)+' kg/m²')}
    ${kv('Travel in 0.1 s',metres(measures(d,s,100)))}
    <p>${label} ${note}${p.edge?'This fit reached a boundary of the drag search. ':''}β is mass divided by the product of drag coefficient and reference area. Smaller values generally mean faster deceleration.</p>
   </div>
   <button class="check-row" data-check="cutHighlight" aria-pressed="${s.cutHighlight}">Highlight selected part<i class="switch ${s.cutHighlight?'on':''}"></i></button>
   <button class="check-row" data-check="fragmentRoll" aria-pressed="${s.fragmentRoll}">Estimate bank at release<i class="switch ${s.fragmentRoll?'on':''}"></i></button>
   <button class="text-link" data-cut-jump="${s.cut}">${icon('Route',14)} Show on flight timeline ${icon('ArrowRight',14)}</button><br>
   <button class="text-link" data-watch="${s.cut}">${icon('Play',14)} Follow the falling part</button><br>
   <button class="text-link" data-map-trial="${s.cut}">${icon('Map',14)} Compare the landing</button>
   <h3>What the distance means</h3>
   <p>The view moves at the jet’s estimated release velocity with the airframe held in its initial orientation. The distance compares the centre of the part with where it would be if still attached to this straight-moving reference.</p>
   <p>Each 5 ms sample comes from the selected flight-to-ground model. The camera widens as the gap grows. The aircraft and parts always share a scale. A fine amber line traces any hidden edges of the selected part.</p>
   <p>Release times, cuts and rotation are illustrative. No timed close-up was available. The calculation omits the jet’s wake, contact, airframe rotation and flex. Surfaces can overlap as a result. Groups 3, 4, 6 and 8 have no confirmed side or mounting point, so the close-up omits them.</p>
   ${link('https://github.com/danielroy96/learjet-60/blob/main/docs/separation.md','Method and checks')}
   <br><button class="text-link" data-component="">${icon('Plane',14)} Complete aircraft</button>
  </div>`
}
export function cutBar(s){
 const bar=$('#cutbar')
 bar.hidden=!cutActive(s)
 if(bar.hidden){bar.replaceChildren();return}
 bar.innerHTML=`<div class="cut-read">
   <b>Group ${s.cut} · ${shortNames[s.cut-1]}</b>
   <output id="cut-elapsed"></output><span id="cut-shift" title="Distance from the constant-velocity reference" aria-label="Distance from the constant-velocity reference"></span>
  </div>
  <div class="cut-scrub">
   <div class="cut-marks"><span>−40 ms</span><button data-cut-time="0">Release · 0</button><span>+50</span><span>+100 ms</span></div>
   <input aria-label="Milliseconds from modelled separation" type="range" id="cut-time" min="${startMs}" max="${endMs}" step="1" value="${s.cutMs}">
  </div>
  <div class="cut-buttons">
   ${btn('cutBack','SkipBack','Step back 5 milliseconds')}
   <button id="cut-play" data-action="cutPlay"></button>
   ${btn('cutNext','SkipForward','Step forward 5 milliseconds')}
   <span>0.01×</span>
   <button class="cut-reset" data-cut-time="0">${icon('LocateFixed',15)} At release</button>
   <button class="cut-return" data-cut-jump="${s.cut}">${icon('Route',15)} Timeline</button>
  </div>`
}
export function cutTelemetry(s,d){
 const input=$('#cut-time')
 const rounded=Math.round(s.cutMs)
 if(input.valueAsNumber!==rounded)input.value=rounded
 const name=stamp(rounded)+(rounded<0?' · Attached':rounded===0?' · Release':'')
 $('#cut-elapsed').textContent=name
 input.setAttribute('aria-valuetext',name)
 const f=(s.cutMs-startMs)*100/(endMs-startMs)
 input.style.setProperty('--elapsed',f+'%')
 $('#cut-shift').textContent=metres(measures(d,s))
 const play=$('#cut-play')
 if(play.dataset.active!==String(s.playing)){
  play.dataset.active=s.playing
  play.setAttribute('aria-label',s.playing?'Pause slow motion':'Play slow motion')
  play.innerHTML=icon(s.playing?'Pause':'Play',18)
 }
}

// For browsers without WebGL, display the same calculated displacement
// as a curve. The original plan drawing does not resolve the fin skins.
export function cutPlot(ctx,d,s,w,h){
 const top=143,left=51,right=w-30,bottom=h-64
 const peak=measures(d,s,endMs)||1
 const x=t=>left+(right-left)*(t-startMs)/(endMs-startMs)
 const y=v=>bottom-(bottom-top)*v/peak
 ctx.fillStyle='#111e2b';ctx.fillRect(0,0,w,h)
 ctx.font='11px "IBM Plex Mono",monospace'
 for(let j=0;j<5;j++){
  const a=peak*j/4
  ctx.fillStyle='#324357';ctx.fillRect(left,y(a),right-left,1)
  ctx.fillStyle='#bfd5eb';ctx.textAlign='right'
  ctx.fillText(fmt(a,peak<1?2:1),left-8,y(a)+3)
 }
 ctx.textAlign='left';ctx.fillText('metres',left,top-11)
 ctx.fillStyle='#ffb656';ctx.fillRect(x(0),top,1,bottom-top)
 ctx.textAlign='center'
 for(const t of [-40,0,50,100])ctx.fillText(t===0?'Release':t+' ms',x(t),bottom+18)
 ctx.beginPath()
 for(let t=startMs;t<=endMs;t++)ctx.lineTo(x(t),y(measures(d,s,t)))
 ctx.strokeStyle='#80dfe9';ctx.lineWidth=2;ctx.stroke()
 ctx.beginPath();ctx.arc(x(s.cutMs),y(measures(d,s)),5,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill()
}
