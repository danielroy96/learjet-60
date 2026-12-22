import {clock,fmt} from './data.js'
import {$,$$,group,link,icon} from './ui.js'

const base='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const dist=n=>n<1000?fmt(n)+' m':fmt(n/1000,2)+' km'
const phaseLabels=['Top of climb','Overspeed call','Steepening turn','During turn','Shared fit']
export function impulseStudy(data){
 return `<details id="impulse-test">
 <summary>What if the pieces gained speed or changed direction as they broke free?</summary>
 <p>The main model gives each piece the aircraft’s velocity. Here we allow an extra push in any direction at separation. Wind, gravity and drag act afterwards. This test assumes no sustained lift.</p>
 <div class="kick-options">
  <div><label for="kick-speed">Largest initial velocity change <output id="kick-value"></output></label>
  <input id="kick-speed" type="range" min="0" max="5" step="1">
  <div id="kick-ticks"></div></div>
  <div><label for="kick-cap">Maximum mass per drag area</label>
   <select id="kick-cap"><option value="100">100 kg/m² · narrower range</option><option value="300">300 kg/m² · base range</option><option value="10000">10,000 kg/m² · extreme test</option></select></div>
 </div>
 <div class="section-title"><h3>Velocity change for the two groups</h3>
 ${group([['free','Independent'],['common','Identical']],'kick-mode','free')}</div>
 <div id="kick-report"></div>
 <p class="fine">Each row shows the larger of the two landing errors after choosing the best allowed combination. We tried discrete speeds in ${data.directions} directions at ${data.scan.times.length} times. The 500 m comparison distance is illustrative. None of the velocity changes or drag values was measured.</p>
 <p class="fine">${link(base+'separation-speed.md','Method and checks')} · ${link('./data/separation-speed.json','Results and timing windows')} · ${link(base+'control-surfaces.md','Elevator construction')}</p>
 </details>`
}
export function comparisonFor(d,index,limit,mode){
 const get=t=>t.cases[index].rows.find(q=>q.cap===limit)
 return {current:d.scan.tests[index].rows.find(q=>q.cap===limit)[mode],
         cases:d.tests.map(r=>({time:r.time,miss:get(r)[mode]})),
         check:get(d.crestCheck)[mode]}
}
export function bindImpulse(s,d){
 const slider=$('#kick-speed'),cap=$('#kick-cap')
 const data=d['separation-speed']
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 slider.value=s.kickSpeed;cap.value=s.kickCap
 $('#kick-ticks').innerHTML=data.scan.tests.map(({ceiling},i)=>'<button data-kick-index="'+i+'">'+ceiling+'</button>').join('')
 const update=()=>{
  const which=s.kickShared?'common':'free'
  const {current,cases,check}=comparisonFor(data,s.kickSpeed,s.kickCap,which)
  const speed=data.scan.tests[s.kickSpeed].ceiling
  const active=(sel,check)=>$$(sel).forEach(b=>{
   b.setAttribute('aria-pressed',String(check(b)))
   b.classList.toggle('active',check(b))
  })
  active('[data-kick-index]',b=>+b.dataset.kickIndex===s.kickSpeed)
  active('[data-kick-mode]',b=>b.dataset.kickMode===which)
  slider.setAttribute('aria-valuetext',speed+' metres per second')
  $('#kick-value').textContent=speed+' m/s'
  const ranges=current.within.map(([a,b])=>time(a)+(a===b?'':' – '+time(b))).join(' or ')
  const best=time(current.release)
  const mode=which==='common'?'Both groups get the same velocity change.':'Each group can choose its own velocity change.'
  const headline=check<=500?'One tested crest release fits both sites.':'No tested crest release fits both sites within 500 m.'
  $('#kick-report').innerHTML=`
   <p class="fine">${mode} Each can respond differently to drag. Select a time to inspect the jet’s position. The 3D animation keeps its original release assumptions.</p>
   <div class="kick-grid">
   <div class="kick-misses">${cases.map(({time:t,miss},i)=>`<button data-seek="${t}"><span>${phaseLabels[i]}<time>${time(t)}</time></span>
    <i><em style="width:${Math.max(.5,100*miss/13000)}%"></em></i><output>${dist(miss)}</output></button>`).join('')}</div>
   <div class="kick-fits"><span>Best shared release · ${zone}</span>
   <button data-seek="${current.release}">${best} ${icon('ArrowRight',15)}</button>
   <p>Larger miss · ${dist(current.miss)}</p>
   <span>Both within 500 m · ${zone}</span><time>${ranges||'No sampled time'}</time>
   </div></div>
   <p><b>${headline}</b> A finer check with ${data.crestCheck.directions} directions puts the worse of the two crest misses at ${dist(check)}. The extreme drag range allows a fragment to retain much more of its initial motion. These are sensitivity tests. We have no evidence of a large push at separation.</p>`
 }
 slider.oninput=()=>{s.kickSpeed=slider.valueAsNumber;update()}
 cap.onchange=()=>{s.kickCap=+cap.value;update()}
 $$('[data-kick-index]').forEach(b=>b.onclick=()=>{slider.value=b.dataset.kickIndex;slider.oninput()})
 $$('[data-kick-mode]').forEach(b=>b.onclick=()=>{s.kickShared=b.dataset.kickMode==='common';update()})
 update()
}
