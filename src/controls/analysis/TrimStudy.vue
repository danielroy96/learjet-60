<script setup>
import {computed,toRef} from 'vue'
import {fmt,clock} from '../../data.js'
import {trimRows,trimSchedules,trimDelays} from '../../trimSignal.js'
import {onsetEffects} from '../../onset.js'
import Segment from '../shared/Segment.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'
import TextAction from '../shared/TextAction.vue'

const props=defineProps({input:Object,startup:Array,settings:Object,utc:Boolean})
const mode=toRef(props.settings,'trimSchedule'),effect=toRef(props.settings,'trimEffect')
const delay=toRef(props.settings,'trimDelay'),pattern=toRef(props.settings,'trimPattern')
const rows=computed(()=>trimRows(props.input,mode.value,effect.value,delay.value))
const active=computed(()=>rows.value.find(v=>v.id===pattern.value))
const bands=computed(()=>{
 const p=active.value
 return [['Motion',p.runs,'var(--cyan)'],['Possible alert',p.cues,'var(--amber)'],['Public radio clip',p.clip,'#aaa0dc']]
})
const begin=Math.floor(props.input.start),span=props.input.stop-begin
const pct=x=>100*x/span+'%'
const place=([a,b])=>({left:pct(a-begin),width:pct(b-a)})
const stamp=t=>clock(t,props.utc,true)
const secs=t=>fmt(t,2)+' s'
const travel=([a,b])=>fmt(a,2)===fmt(b,2)?'≈ '+fmt(a,2)+'°':fmt(a,2)+'–'+fmt(b,2)+'°'
const startupRows=computed(()=>[0,.025,.05,.075].map(loss=>({
 loss,
 cells:['brief','closely_spaced'].map(id=>{
  if(loss)return props.startup.find(x=>x.mode===mode.value&&x.loss===loss&&x.id===id)
  const ref=rows.value.find(x=>x.id===id)
  return {adaptive:ref.adaptive,count:ref.runs.length}
 })
})))
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/trim-signal.md'
</script>

<template>
 <div class="trim-study">
  <p><strong>The flight path alone could not distinguish steady trim from repeated movements.</strong> A usable cockpit recording could help. These are conditional predictions. The NTSB has yet to publish a recorder result or establish that the stabilizer moved.</p>
  <div class="trim-options">
   <span>Velocity times</span>
   <Segment aria-label="Velocity times" field="trim-schedule" :items="trimSchedules" :value="mode" @select="mode=$event"/>
   <span>Other changes</span>
   <Segment aria-label="Other changes" field="trim-effect" :items="onsetEffects" :value="effect" @select="effect=$event"/>
   <span>Alert delay</span>
   <Segment aria-label="Alert delay" field="trim-delay" :items="trimDelays" :value="delay" @select="delay=$event"/>
  </div>

  <section class="trim-panel" aria-live="polite">
   <div class="trim-title"><h3>{{active.label}}</h3><span>{{clock(begin,utc)}}–{{clock(input.stop,utc)}} {{utc?'UTC':'EST'}}</span></div>
   <div class="trim-line" v-for="[name,blocks,colour] in bands" :key="name">
    <div>{{name}}<span v-if="name==='Motion'">{{active.runs.length}} {{active.runs.length===1?'movement':'movements'}} · {{secs(active.motion)}}</span>
     <span v-else-if="name==='Possible alert'">{{secs(active.signal)}} total</span>
     <span v-else>{{secs(active.overlap)}} of possible alert overlap</span>
    </div>
    <div class="trim-track" :style="{'--trim-color':colour}">
     <span v-for="b in blocks" :key="b[0]" :style="place(b)" :title="stamp(b[0])+'–'+stamp(b[1])"/>
     <i :style="{left:pct(input.call-begin)}"/>
    </div>
   </div>
   <div class="trim-axis"><span v-for="v in [0,5,10,15,20,25,30]" :key="v" :style="{left:pct(v)}">{{v}}s</span></div>
   <div class="trim-key">Mayday · {{clock(input.call,utc)}} {{utc?'UTC':'EST'}}</div>
   <p class="fine">Possible alert at the reported call time and one second either side</p>
   <div class="trim-calls">
    <div v-for="(value,i) in active.atCall" :key="i">{{clock(input.call-1+i,utc)}} <b :class="{match:value}">{{value?'Yes':'No'}}</b></div>
   </div>
   <p class="fine">Movement starts at {{stamp(active.start)}}. <template v-if="active.off">The model repeats {{fmt(active.on,3)}} s of movement and {{fmt(active.off,3)}} s at rest.</template> Travel within the fit is {{travel(active.travel)}} under the assumed effectiveness limits. <template v-if="active.partial">The programmed run extends beyond the fitted interval. Later movement is excluded.</template></p>
  </section>

  <table>
   <caption>Select a movement pattern. Alert duration is the time beyond the selected delay.</caption>
   <thead><tr><th scope="col">Pattern</th><th scope="col">Fit score</th><th scope="col">Motion (s)</th><th scope="col">Alert (s)</th></tr></thead>
   <tbody><tr v-for="r in rows" :key="r.id" :class="{current:r.id===pattern}">
    <th scope="row"><button type="button" :aria-pressed="r.id===pattern" :data-trim-pattern="r.id" @click="pattern=r.id">{{r.label}}</button></th>
    <td>{{fmt(r.adaptive,2)}}</td><td>{{fmt(r.motion,2)}}</td><td>{{fmt(r.signal,2)}}</td>
   </tr></tbody>
  </table>
  <p class="fine">The first three intermittent patterns allow pauses of 0.3–3 s. The last case keeps 0.1–0.2 s movements and permits 0.1–0.3 s pauses. A smaller score means closer agreement with the same observations. Small differences do not rank causes.</p>
  <h3>What a recording could establish</h3>
  <p>In all six continuous fits, the modeled indication includes the reported start of the Mayday call at either delay. The calculations assume operating equipment, flaps at 3° or less and a detector that resets at each pause. The two delays come from different historical manual descriptions. Actual detector behavior and motor response are unknown.</p>
  <p class="trim-bound" v-if="active.off">This fit uses {{fmt(100*active.limit,1)}}% of the maximum assumed product of movement rate and effectiveness. The model reaches its commanded rate instantly. The ability of the installed system to execute this sequence has not been demonstrated.</p>
  <p class="fine">The purple bar shows retained portions of the edited ATC clip. It includes controller transmissions and pauses. Only a keyed microphone could pick up cockpit sounds on the crew’s radio transmission. Silence on that channel cannot rule out trim movement. A trim indication alone would establish neither its direction nor the source of a command.</p>
  <template v-if="effect==='full'">
   <h3>Does motor startup time matter?</h3>
   <p>The test below removes time from each 0.1–0.2 s command and adds it to the pause. Each row is refitted with the selected velocity timing. At 75 ms lost per start, retaining a close fit requires shorter pauses and many more movements. The actual startup delay is unknown.</p>
   <table class="startup-results">
    <caption>Fit score and number of movements by command spacing</caption>
    <thead><tr><th scope="col">Lost per start</th><th scope="col">Pause 0.3–3 s</th><th scope="col">Pause 0.1–0.3 s</th></tr></thead>
    <tbody><tr v-for="r in startupRows" :key="r.loss">
     <th scope="row">{{Math.round(1000*r.loss)}} ms</th>
     <td v-for="(cell,i) in r.cells" :key="i">{{fmt(cell.adaptive,2)}} <span>({{cell.count}})</span></td>
    </tr></tbody>
   </table>
  </template>
  <LinkRow><TextAction data-study="onset">Other pitch mechanisms</TextAction><Reference :href="method">Method and limits</Reference><Reference href="./data/trim-signal.json">Fitted parameters</Reference></LinkRow>
 </div>
</template>

<style>
.trim-study{container-type:inline-size}
.trim-options{display:grid;grid-template-columns:max-content max-content;align-items:center;justify-items:start;gap:8px 14px;font-size:13px;color:var(--ui-text-muted)}
.flight-ui .trim-panel{margin:18px 0;padding:16px 18px;background:var(--ui-bg-muted);border:1px solid var(--ui-border);border-radius:12px}
.flight-ui .trim-title,.trim-line>div:first-child{display:flex;justify-content:space-between;align-items:baseline;gap:4px 10px;flex-wrap:wrap;font-size:13px}
.flight-ui .trim-title h3{margin:0}
.trim-title span,.trim-line span,.trim-axis,.trim-calls{font-variant-numeric:tabular-nums;color:var(--soft)}
.trim-line{margin:14px 0 0}
.trim-track{position:relative;margin-top:6px;height:17px;background:var(--ui-bg);border-radius:3px}
.trim-track span{position:absolute;top:2px;bottom:2px;background:var(--trim-color)}
.trim-track i{position:absolute;top:-3px;bottom:-3px;width:2px;background:white;box-shadow:0 0 0 1px #15212e}
.trim-axis{position:relative;margin-top:5px;height:20px;font-size:12px}
.trim-axis span{position:absolute;transform:translateX(-50%)}
.trim-axis span:first-child{transform:none}
.trim-key{font-size:12px;text-align:end}
.trim-key:before{display:inline-block;content:'';height:12px;width:2px;background:white;vertical-align:middle;margin-right:6px}
.trim-calls{display:grid;grid-template-columns:repeat(3,1fr);font-size:13px;gap:5px;text-align:center}
.trim-calls div{background:var(--ui-bg);border-radius:6px;padding:7px}
.trim-calls b{display:block;color:var(--ui-text)}
.trim-calls b.match{color:var(--amber)}
.flight-ui .trim-study table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:13px}
.flight-ui .trim-study :is(caption,th,td){white-space:normal;line-height:1.4;text-align:end;padding:6px}
.flight-ui .trim-study caption,.flight-ui .trim-study th:first-child{text-align:start;padding-left:0}
.flight-ui .trim-study tbody th:first-child{padding-left:0;text-align:start}
.flight-ui .trim-study tbody th button{justify-content:flex-start}
.flight-ui .startup-results td span{color:var(--soft)}
.flight-ui .trim-study tbody tr{border-top:1px solid var(--ui-border)}
.flight-ui .trim-study button[data-trim-pattern]{text-align:start;padding:7px 4px;color:var(--cyan);width:100%;cursor:pointer;font-weight:500}
.flight-ui .trim-study button[aria-pressed=true][data-trim-pattern]{color:var(--amber);font-weight:630}
.flight-ui .trim-study .current{background:var(--ui-bg-muted)}
@container(max-width:590px){
 .trim-options{display:flex;flex-direction:column;align-items:stretch;gap:5px}
 .flight-ui .trim-panel{padding:12px 9px}
 .flight-ui .trim-options .seg{display:flex;flex-wrap:wrap;gap:2px}
 .flight-ui .trim-options .seg button{flex:1;justify-content:center;white-space:normal;font-size:12px}
 .flight-ui .trim-study table,.trim-calls,.trim-line>div:first-child{font-size:12px}
 .flight-ui .trim-study :is(th,td){padding:4px}
 .trim-calls div{padding:6px 1px}
 .trim-axis{font-size:11px}
}
</style>
