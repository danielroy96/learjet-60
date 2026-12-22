import {$,$$,icon,link,group} from './ui.js'
import {clock,fmt} from './data.js'
export const glideCaps=[0,15,30,60,75,90,120,135,150,165,180,195,210,240,270,300,330,360,390,420,480,600,900,1200,null]
export const glideWinds=[['analysis','Hourly HRRR'],['forecast','17 UTC forecast'],['radar','Radar-adjusted wind']]
const durationsLabel=t=>t==null?'To ground':t===0?'Drag only':fmt(t)+' s'
const source='https://github.com/danielroy96/learjet-60/blob/main/docs/glide-duration.md'

export function compareDuration(s,file){
 const index=file.durations.indexOf(s.liftCap)
 return ['crest','later'].map(launch=>{
  const r=file.rows.find(row=>row.launch===launch&&row.wind===s.liftWind&&row.wait===s.liftWait&&row.cap===s.liftBeta)
  const both=r.miss[index].every(v=>v<=file.radius)
  return {launch,both,r,first:file.durations[r.firstIndex],miss:r.miss[index],low:r.first[index]}
 })
}
export function durationCard(){
 return `<details id="duration-test" class="limits-check">
  <summary>How long would the pieces have to glide?</summary>
  <p>We let each group take its own direction, lift and drag. With the same choices at both release times, how close can each group land? Each test starts with the jet’s estimated velocity. Gravity and drag continue after lift ends.</p>
  <div class="duration-options">
   <label>Wind field<select id="lift-weather">${glideWinds.map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
   <div>Delay before glide${group([[0,'None'],[15,'15 s']],'lift-wait',15)}</div>
   <div>Maximum β · kg/m²${group([[100,100],[300,300]],'lift-beta',300)}</div>
  </div>
  <label class="slider">Glide time allowed per group <output id="lift-limit"></output>
   <input id="lift-limit-slider" type="range" min="0" max="${glideCaps.length-1}" step="1">
  </label>
  <div class="pressure-jumps" id="lift-stops"></div>
  <p class="fine">The two columns answer separate questions. How close can the piece land? What is the least lift that gets it within 500 m?</p>
  <div id="duration-table"></div>
  <div class="duration-key"><span>Fits within 500 m</span><span>Misses by more</span></div>
  <p class="fine">Each strip runs from drag only to lift permitted until landing. Every square is one tested time limit. The steps differ in duration. A piece may stop gliding earlier. The white line marks your selection.</p>
  <p id="duration-result" aria-live="polite"></p>
  <p class="fine">A minimum lift-to-drag ratio (L/D) of 0.00 means a fit with drag alone. The closest landing can use more lift. β = mass / (drag coefficient × reference area). The 500 m threshold compares cases and carries no probability.</p>
  <h3>Replay the 165 s example</h3>
  <p>This example uses hourly winds, a 15 s delay and up to 165 s of lift. It picks the lowest tested L/D that gets each group within 500 m. Both need the highest β tested here. The middle section glides for 139 s until it lands. The outboard group loses lift at 4,671 m above the site and falls for a further 63 s. Rotating both directions 2° right increases its miss from 493 to 663 m.</p>
  <div class="duration-replays">
   <button data-lift-replay="1">${icon('Play',14)}1 · Middle section</button>
   <button data-lift-replay="5">${icon('Play',14)}5 · Outboard section</button>
  </div>
  <p class="fine">This is one fitted alternative. The release times, directions and ability to sustain lift are unknown. An earlier fracture or control problem could precede either separation.</p>
  <button class="text-link" data-study="plate">Compare tumbling with edge-on flight ${icon('ArrowRight',14)}</button>
  <p class="fine">${link(source,'Method, controls and caveats')} · ${link('./data/glide-duration.json','Results and replay paths')}</p>
 </details>`
}

const ratioLabel=r=>r==null?'No fit':fmt(r,2)
const limitLabel=v=>v===0?'drag alone':v===null?'gliding to the ground':'up to '+fmt(v)+' s of lift'
export function bindDuration(s,d){
 const file=d['glide-duration'],wind=$('#lift-weather'),slider=$('#lift-limit-slider')
 const zone=s.utc?'UTC':'EST'
 const buttons=[...$$('[data-lift-beta]'),...$$('[data-lift-wait]')]
 const limits=[[0,'Drag only'],[120,'120 s'],[undefined,'First early fit'],[null,'Until landing']]
 $('#lift-stops').innerHTML=limits.map(([,text],i)=>`<button data-lift-stop="${i}">${text}</button>`).join('')
 function update(){
  const cases=compareDuration(s,file)
  const idx=file.durations.indexOf(s.liftCap)
  wind.value=s.liftWind
  slider.value=idx
  $('#lift-limit').textContent=durationsLabel(s.liftCap)
  slider.setAttribute('aria-valuetext',durationsLabel(s.liftCap))
  for(const b of buttons){
   const active=+(b.dataset.liftBeta??b.dataset.liftWait)===(b.dataset.liftBeta?s.liftBeta:s.liftWait)
   b.classList.toggle('active',active)
   b.setAttribute('aria-pressed',active)
  }
  $$('[data-lift-stop]').forEach((b,i)=>{
   const value=i===2?cases[0].first:limits[i][0]
   b.classList.toggle('active',value===s.liftCap)
   b.onclick=()=>{s.liftCap=value;update()}
  })
  $('#duration-table').innerHTML=cases.map(({launch,both,r,miss,low})=>`
   <section data-lift-launch="${launch}">
    <div><b>${launch==='crest'?'At the high point':'During the descent'}</b><time>${clock(file.times[launch],s.utc,true)} ${zone}</time></div>
    <div class="duration-metric duration-head"><span>Group</span><strong>Best miss</strong><small>Min L/D to fit</small></div>
    ${['1 · Middle','5 · Outboard'].map((name,n)=>`
     <div class="duration-metric"><span>${name}</span>
      <strong class="${miss[n]<=file.radius?'pass':''}">${fmt(miss[n])} m</strong>
      <small>${ratioLabel(low[n])}</small>
     </div>
     <div class="duration-line" aria-hidden="true">${r.miss.map((m,i)=>`<i title="${durationsLabel(file.durations[i])} · ${fmt(m[n])} m" class="${m[n]<=file.radius?'pass':''} ${idx===i?'chosen':''}"></i>`).join('')}</div>`).join('')}
    <div class="duration-verdict">${both?'Both groups fit':miss.every(m=>m>file.radius)?'Neither group fits':'One group fits'}<span>Drag alone misses by ${fmt(r.miss[0][0])} m and ${fmt(r.miss[0][1])} m</span></div>
   </section>`).join('')
  $('#duration-result').innerHTML=`For the early release, the first tested allowance that fits both locations is <b>${limitLabel(cases[0].first)}</b>. The later release fits with <b>${limitLabel(cases[1].first)}</b>. We chose the later time using the recovery locations, so it has an advantage. These tests cannot establish when either piece broke free.`
 }
 wind.onchange=()=>{s.liftWind=wind.value;update()}
 slider.oninput=()=>{s.liftCap=file.durations[+slider.value];update()}
 for(const b of buttons)b.onclick=()=>{
  if(b.dataset.liftBeta)s.liftBeta=+b.dataset.liftBeta
  else s.liftWait=+b.dataset.liftWait
  update()
 }
 update()
}
