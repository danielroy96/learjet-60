import {$,$$,icon,link} from './ui.js'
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
   <div data-control="lift-weather"></div>
   <div>Delay before glide<div data-control="lift-wait"></div></div>
   <div>Maximum β · kg/m²<div data-control="lift-beta"></div></div>
  </div>
  <label class="slider">Glide time allowed per group <output id="lift-limit"></output>
   <span data-control="lift-limit-slider"></span>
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
export function bindDuration(s,d,ui){
 const file=d['glide-duration']
 const wind=ui.menu('lift-weather','Wind field',glideWinds,s.liftWind)
 const slider=ui.range('lift-limit-slider','Glide time allowed per group',{min:0,max:glideCaps.length-1,step:1,value:glideCaps.indexOf(s.liftCap)})
 ui.choice('lift-wait','Delay before glide',[[0,'None'],[15,'15 s']],s.liftWait,value=>{s.liftWait=value;update()})
 ui.choice('lift-beta','Maximum β · kg/m²',[[100,'100'],[300,'300']],s.liftBeta,value=>{s.liftBeta=value;update()})
 const zone=s.utc?'UTC':'EST'
 const limits=[[0,'Drag only'],[120,'120 s'],[undefined,'First early fit'],[null,'Until landing']]
 $('#lift-stops').innerHTML=limits.map(([,text],i)=>`<button data-lift-stop="${i}">${text}</button>`).join('')
 function update(){
  const cases=compareDuration(s,file)
  const idx=file.durations.indexOf(s.liftCap)
  slider.value=idx
  $('#lift-limit').textContent=durationsLabel(s.liftCap)
  slider.setAttribute('aria-valuetext',durationsLabel(s.liftCap))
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
 update()
}
