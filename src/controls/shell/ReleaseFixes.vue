<script setup>
import {computed,nextTick,ref} from 'vue'
import {clock,fmt,parts} from '../../data.js'
import {options,shortNames} from '../../drift.js'
import {checkReleases} from '../../releaseFixes.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'

const {state,data}=defineProps({state:Object,data:Object})
const id=ref(state.piece)
const list=checkReleases(state,data)
const selected=computed(()=>list.find(item=>item.id===id.value))
const center=computed(()=>selected.value.center)
const positions=computed(()=>{
 const {left,center,right}=selected.value
 return [left,center,right].filter(Boolean)
})
const distances=computed(()=>selected.value.distances)
const stats=data['release-fixes']
const model=options.find(([key])=>state.run===key)?.[1]
const zone=state.utc?'UTC':'EST'
const stamp=t=>clock(t,state.utc,true)
const gap=p=>p.exact?'At fix':p.gap.toFixed(2)+' s'
const metres=x=>x==null?'—':x.toFixed(1)+' m'
const delay=index=>stats.delay_s[index].toFixed(3)+' s'
const source=row=>!row.exact?'Model':row===center.value?'Fix + model':'Fix '+(row.i+1)
const docs='https://github.com/danielroy96/learjet-60/blob/main/docs/receiver-check.md'

// Inspecting another group changes this comparison only. The replay stays
// at its previous position until a time in the upper table is selected.
async function choose(group,event){
 const button=event.currentTarget
 id.value=group
 await nextTick()
 const panel=button.closest('.dialog-inner')
 if(!panel)return
 button.focus({preventScroll:true})
 panel.scrollTop=0
}
</script>

<template>
 <article class="rf-compare">
  <p>Model · {{model}}</p>
  <h3>{{id}} · {{parts[id-1].name}}</h3>
  <p>
   <template v-if="center.exact">The modeled release time coincides with archived fix {{center.i+1}}.</template>
   <template v-else>The fixes are {{gap(center)}} apart. The jet moved about {{fmt(selected.across)}} m horizontally and {{fmt(Math.abs(selected.left.geo-selected.right.geo))}} ft vertically between them.</template>
   Select a position to open the four-second replay.
  </p>
  <div class="rf-position rf-heading"><span>Source</span><span>{{zone}}</span><span>Position</span><span>GNSS</span></div>
  <ActionButton v-for="row in positions" :key="row.t" class="rf-position" :class="{chosen:row===center}"
   :data-fix-show="id" :data-time="row.t" title="Show this time in the replay">
   <span>{{source(row)}}</span><time>{{stamp(row.t)}}</time>
   <span>{{row.lat.toFixed(5)}}° N<br>{{(-row.lon).toFixed(5)}}° W</span>
   <span>{{fmt(row.geo)}} ft</span><UiIcon name="ArrowUpRight" :size="12"/>
  </ActionButton>
  <p class="rf-note">
   <template v-if="center.nic===0">Position integrity was unknown at this time. </template>
   The receivers tracked the aircraft. The observations do not establish when a component separated.
  </p>
  <template v-if="center.t>=64161">
   <p>Five aircraft fixes match GNSS heights carried directly in RealTraffic’s decoded position messages. Cyan circles mark the matching fixes in the four-second view.</p>
   <ActionButton class="text-link" data-study="heights">Inspect the five direct heights <UiIcon name="ArrowRight" :size="14"/></ActionButton>
  </template>
  <ActionButton class="text-link" data-study="exposure" :data-release-air="id">
   Compare air loads at group {{id}} <UiIcon name="ArrowRight" :size="14"/>
  </ActionButton>
  <h3>Do the two tracks agree?</h3>
  <p v-if="distances[2]==null">The granular file ends before this release. Its path was not extrapolated.</p>
  <p v-else>
   The horizontal difference is <b>{{metres(distances[2])}}</b> after shifting the Flightradar24 clock forward by {{delay(2)}}.
   It is {{metres(distances[0])}} with the original clocks. Shifts of {{delay(1)}} and {{delay(3)}} give {{metres(distances[1])}} and {{metres(distances[3])}}, respectively.
  </p>
  <p>Choose a group. Gap is the interval between the adsb.lol fixes at its model time. Offset is the horizontal difference between the interpolated tracks after clock alignment.</p>
  <div class="rf-record rf-heading"><span>Group</span><span>{{zone}}</span><span>Gap</span><span>Offset</span></div>
  <ActionButton v-for="row in list" :key="row.id" class="rf-record" :data-fix-group="row.id"
   :aria-pressed="row.id===id" @click="choose(row.id,$event)">
   <span>{{row.id}} · {{shortNames[row.id-1]}}</span><time>{{stamp(row.center.t)}}</time>
   <span>{{gap(row.center)}}</span><span>{{metres(row.distances[2])}}</span>
  </ActionButton>
  <p class="fine">Both networks can receive the same broadcast. The offsets check replay consistency. They cannot establish position accuracy, component damage or the order of separation.</p>
  <details>
   <summary>How the clocks were aligned</summary>
   <p>
    From 17:48 UTC, {{stats.matches}} of {{stats.fixes}} aircraft fixes had a Flightradar24 position within two metres and one second.
    The median timestamp difference was used. The two other shifts are the 5th and 95th percentiles of the matched differences.
    They illustrate timing sensitivity. The replay clock is unchanged.
   </p>
   <a :href="docs" target="_blank" rel="noopener noreferrer">Method and sources <UiIcon name="ArrowUpRight" :size="14"/></a> ·
   <a href="./data/release-fixes.json" target="_blank" rel="noopener noreferrer">Comparison data <UiIcon name="ArrowUpRight" :size="14"/></a>
  </details>
 </article>
</template>
