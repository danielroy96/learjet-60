<script setup>
import {computed,ref} from 'vue'
import {clock,fmt} from '../../data.js'
import {both} from '../../story.js'
import Segment from '../shared/Segment.vue'
import TextAction from '../shared/TextAction.vue'
import LinkRow from '../shared/LinkRow.vue'
import Reference from '../shared/Reference.vue'

// Closest landing for each elevator group at seven release times.
const {file,utc}=defineProps({file:Object,utc:Boolean})
const names=['High point','End of the pressure peak','Mayday call','Overspeed call','Turn steepening','Later in the turn','Rapid descent']
const modes=[['base','Original winds'],['suite','Best of 17 cases']]
const mode=ref('base')
const rows=computed(()=>file.fixed.map((row,i)=>({t:row.t,name:names[i],miss:row[mode.value]})))
const longest=Math.max(...file.fixed.flatMap(row=>row.base))
const high=file.fixed[0],later=file.fixed[5]
const [middle,outer]=file.wide[0].targets.map(t=>t.first)
const zone=utc?'UTC':'EST',at=t=>clock(t,utc)
const method='https://github.com/danielroy96/learjet-60/blob/main/docs/fragment-method.md'
</script>

<template>
 <p><b>Later releases land closer.</b> With gravity and drag alone, pieces released at the high point land {{both(high.base,'km')}} from where they were found. Pieces released at {{at(later.t)}} {{zone}} land {{both(later.base)}} away.</p>
 <div class="times-tools">
  <span class="times-key"><span><i/>1 · Middle</span><span><i class="outer"/>5 · Outboard</span></span>
  <Segment field="release-winds" aria-label="Wind cases" :items="modes" :value="mode" @select="mode=$event"/>
 </div>
 <table class="times-table">
  <caption>Distance from the recovery point · m</caption>
  <thead><tr><th scope="col">Release · {{zone}}</th><th scope="col">Closest landing for each group</th></tr></thead>
  <tbody>
   <tr v-for="row in rows" :key="row.t">
    <th scope="row"><time>{{at(row.t)}}</time><span>{{row.name}}</span></th>
    <td><div v-for="(m,i) in row.miss" :key="i" :class="{outer:i}"><i :style="{'--share':m/longest}"/><b>{{fmt(m)}}</b></div></td>
   </tr>
  </tbody>
 </table>
 <p>The 17 cases include the original winds. The others hold the winds from 17 or 18 UTC, add a steady wind of 2 or 5 m/s, or add a side force of 15% of drag. Each group may use a different case, so these are the most favourable results.</p>
 <h3>How much extra wind would an early release need?</h3>
 <p>A constant extra wind toward the south-east would have to reach {{middle.speed}} m/s for the middle section and {{outer.speed}} m/s for the outboard pieces to land within 500 m. It would have to last for {{fmt(middle.duration/60)}} and {{fmt(outer.duration/60)}} minutes. The airport radar gives little support for a wind like that.</p>
 <LinkRow><TextAction data-study="wind">Compare the airport radar winds</TextAction><Reference :href="method">Simulation method</Reference><Reference href="./data/elevator.json">Numerical results</Reference></LinkRow>
</template>

<style>
.times-tools{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 18px;margin:20px 0 8px}
.times-key{display:flex;gap:16px;font-size:12px;color:var(--ui-text-muted)}
.times-key>span{display:flex;align-items:center;gap:7px}
.flight-ui .times-key i{width:14px;height:7px;border-radius:3px;background:var(--amber)}
.flight-ui :is(.times-key i.outer,.times-table .outer i){background:var(--cyan)}
.times-table{width:100%;border-collapse:collapse;font-size:12.5px}
.times-table caption{text-align:start;font-size:13px;font-weight:560;color:var(--ui-text-highlighted);padding-bottom:6px}
.times-table thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.times-table tr{border-top:1px solid var(--ui-border)}
.times-table tbody th{width:176px;padding:9px 14px 9px 0;text-align:start;font-weight:400;color:var(--ui-text-muted)}
.times-table th time{display:block;font:12.5px var(--mono);color:var(--ui-text-highlighted)}
.times-table td{padding:9px 0}
.times-table td div{display:flex;align-items:center;gap:9px;min-height:18px}
.flight-ui .times-table td i{flex:none;width:max(2px,calc((100% - 58px)*var(--share)));height:7px;border-radius:0 4px 4px 0;background:var(--amber);transition:width .18s}
.times-table td b{font-weight:530;color:var(--ui-text);font-variant-numeric:tabular-nums}
@media(max-width:560px){.times-table tbody th{width:122px}}
</style>
