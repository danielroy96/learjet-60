import {fmt,clock} from './data.js'
import {icon,$,$$,kv,link,group} from './ui.js'
import {seconds} from './drift.js'

const repo='https://github.com/danielroy96/learjet-60/blob/main/docs/'
const pairText=a=>a.map(v=>fmt(v)).join(' / ')+' m'
export function glideCard(){
 return `<details id="glide-test" class="limits-check">
  <summary>Could both pieces have glided from the top of the climb?</summary>
  <p>We tested what would happen if both pieces could sustain lift and settle into a glide. Some weighted plates can glide, depending on balance and shape. Nobody has established how these pieces actually fell.</p>
  <p>Both groups leave at the highest geometric fix. Pick how long they fall under drag alone before they start gliding. The model then searches for a shared glide direction and lift-to-drag ratio. It can choose different mass per drag area (β) for each group.</p>
  <div class="section-title"><h3>Time before glide</h3>${group([[0,'Immediate'],[15,'15 s'],[60,'60 s']],'glide','15')}</div>
  <div id="glide-results"></div>
  <div class="study equal">
   <section>
    <h3>How much does direction matter?</h3>
    <p>Change the common direction while holding the other fitted values fixed.</p>
    <label class="slider">Glide toward <output id="glide-heading"></output><input id="glide-turn" type="range" min="0" max="6" step="1" value="3"></label>
    <div id="glide-errors"></div>
   </section>
   <section>
    <h3>What if the glide ends?</h3>
    <p>Switch off lift after a set time and let both pieces tumble for the rest of the fall.</p>
    <label class="slider">Lift duration <output id="glide-span"></output><input id="glide-duration" type="range" min="0" max="5" step="1" value="2"></label>
    <div id="glide-cut"></div>
   </section>
  </div>
  <p id="glide-radar"></p>
  <button class="text-link" data-study="duration">What if we fit new directions and shorter glides? ${icon('ArrowRight',14)}</button>
  <p class="fine">We searched 40 lift-to-drag ratios, 72 directions and 77 β values per delay. The fitted glide has more adjustable parameters than the ordinary fall. It requires sustained lift in a fixed vertical plane. A close match shows that an early release is possible within that model. It cannot establish how probable it was.</p>
  <p class="fine">${link(repo+'glide.md','Calculation and checks')} · ${link('./data/glide-check.json','Glide fits')} · ${link('./data/glide-sensitivity.json','Sensitivity')} · ${link('./data/glide-weather.json','Radar wind refit')}</p>
 </details>`
}
export function bindGlide(s,d){
 const n=$('#glide-turn'),v=$('#glide-duration')
 let current=1
 const results=(id,a)=>{
  $(id).innerHTML=kv('1 · Mid-section miss',fmt(a[0])+' m')+kv('5 · Outboard miss',fmt(a[1])+' m')
 }
 function update(){
  const check=d['glide-sensitivity'][current]
  const model=d['glide-check'].tests[current]
  const delta=check.direction[+n.value]
  const turn=model.pair[0].toward+delta.offset
  $('#glide-heading').textContent=turn+'° true'
  n.setAttribute('aria-valuetext',turn+'° true')
  results('#glide-errors',delta.miss)
  const cut=check.cut[+v.value]
  $('#glide-span').textContent=cut?seconds(cut.seconds):'To landing'
  v.setAttribute('aria-valuetext',$('#glide-span').textContent)
  results('#glide-cut',cut?cut.miss:check.ref)
 }
 function activate(i){
  current=i
  n.value=3;v.value=2
  const test=d['glide-check'].tests[i],adjusted=d['glide-weather'][i].pair
  const [a,b]=test.pair
  const run='glide'+test.delay
  $$('[data-glide]').forEach(btn=>{
   btn.classList.toggle('active',+btn.dataset.glide===test.delay)
   btn.setAttribute('aria-pressed',+btn.dataset.glide===test.delay)
  })
  const stamp=clock(a.release,s.utc,true)+' '+(s.utc?'UTC':'EST')
  $('#glide-results').innerHTML=`<p>Best shared fit for release at ${stamp} with a glide toward <b>${a.toward}° true</b> at a lift-to-drag ratio of <b>${fmt(a.ratio,2)}</b>.</p>
   <div class="pair-cards">${[a,b].map(p=>'<section><h3>'+p.id+' · '+(p.id===1?'Mid-section':'Outboard')+'</h3>'+kv('Landing miss',fmt(p.miss)+' m')+kv('Glide duration',seconds(p.touch-p.release-test.delay))+kv('β',fmt(p.beta,1)+' kg/m²')+'</section>').join('')}</div>
   <button class="text-link" data-sim="1" data-run="${run}">Compare these landings in 3D ${icon('ArrowRight',14)}</button>`
  $('#glide-radar').innerHTML='The same fitted trajectories with the airport radar wind adjustment miss by '+pairText(d['glide-sensitivity'][i].radar)+'. Searching again in those winds gives '+pairText(adjusted.map(p=>p.miss))+' at '+adjusted[0].toward+'° and a lift-to-drag ratio of '+fmt(adjusted[0].ratio,2)+'. Both sets of misses list the middle section first.'
  update()
 }
 $$('[data-glide]').forEach((btn,i)=>btn.onclick=()=>activate(i))
 n.oninput=v.oninput=update
 activate(1)
}
