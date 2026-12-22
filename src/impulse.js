import {clock,fmt} from './data.js'
import {$,link,icon} from './ui.js'

const base='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const dist=n=>n<1000?fmt(n)+' m':fmt(n/1000,2)+' km'
const phaseLabels=['Top of climb','Overspeed call','Steepening turn','During turn','Shared fit']
export function impulseStudy(data){
 return `<details id="impulse-test">
 <summary>What if the pieces gained speed or changed direction as they broke free?</summary>
 <p>The main model gives each piece the aircraft’s velocity. Here we allow an extra push in any direction at separation. Wind, gravity and drag act afterwards. This test assumes no sustained lift.</p>
 <div class="kick-options">
  <div><label for="kick-speed">Largest initial velocity change <output id="kick-value"></output></label>
  <span data-control="kick-speed"></span>
  <div id="kick-ticks"><div data-control="kick-index"></div></div></div>
  <div><div data-control="kick-cap"></div></div>
 </div>
 <div class="section-title"><h3>Velocity change for the two groups</h3>
 <div data-control="kick-mode"></div></div>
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
export function bindImpulse(s,d,ui){
 const data=d['separation-speed']
 const slider=ui.range('kick-speed','Largest initial velocity change',{min:0,max:data.scan.tests.length-1,step:1,value:s.kickSpeed})
 const cap=ui.menu('kick-cap','Maximum mass per drag area',[
  [100,'100 kg/m² · narrower range'],[300,'300 kg/m² · base range'],[10000,'10,000 kg/m² · extreme test']
 ],s.kickCap)
 const zone=s.utc?'UTC':'EST',time=t=>clock(t,s.utc,true)
 const ticks=data.scan.tests.map(({ceiling},i)=>[i,String(ceiling)])
 const setTick=ui.choice('kick-index','Initial velocity change in metres per second',ticks,s.kickSpeed,value=>{
  s.kickSpeed=value
  slider.value=value
  update()
 },{bare:true})
 const update=()=>{
  const which=s.kickShared?'common':'free'
  const {current,cases,check}=comparisonFor(data,s.kickSpeed,s.kickCap,which)
  const speed=data.scan.tests[s.kickSpeed].ceiling
  setTick(s.kickSpeed)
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
 ui.choice('kick-mode','Velocity change for the two groups',[['free','Independent'],['common','Identical']],s.kickShared?'common':'free',value=>{
  s.kickShared=value==='common'
  update()
 })
 update()
}
