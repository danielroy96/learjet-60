<script setup>
import {computed} from 'vue'
import {clock,fmt,parts} from '../../data.js'
import {options,shortNames} from '../../drift.js'
import {loadStart,loadEnd} from '../../operating.js'
import {comparingParts} from '../../partMap.js'
import {surfaces} from '../../separation.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'
import Facts from '../shared/Facts.vue'
import Reference from '../shared/Reference.vue'
import {estimateFor} from '../../newStudies.js'
import {fragmentSummary} from './fragmentSummary.js'
import PanelTitle from '../shared/PanelTitle.vue'
import PanelNote from '../shared/PanelNote.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import LinkList from '../shared/LinkList.vue'
import LinkRow from '../shared/LinkRow.vue'
import {modelGroup} from '../shared/modelGroups.js'
import {glyph} from '../shared/glyph.js'
import TextAction from '../shared/TextAction.vue'
import GlideNotes from './GlideNotes.vue'

const props=defineProps({s:Object,data:Object})
const estimate=computed(()=>estimateFor('doubts',props.data))
const selection=computed(()=>fragmentSummary(props.s,props.data))
const a=computed(()=>selection.value.a)
const target=computed(()=>selection.value.target)
const spread=computed(()=>selection.value.spread)
const places=computed(()=>[
 {icon:'LocateFixed',label:'Inspect recovery area',note:'Aerial photo and terrain close-up','data-area':a.value.id,'data-fit':'1'},
 {icon:'MapPin',label:'Open the recovery map',note:'All eight locations in the NTSB figure','data-part':a.value.id},
 ...target.value.component?[{icon:'Plane',label:'Inspect on aircraft',note:'Where the piece belongs on the airframe','data-component':target.value.component}]:[]
])
const background=[
 {icon:'Info',label:'How the model works',note:'Inputs, method and limits','data-action':'modelNotes'},
 {icon:'ArrowUpDown',label:'Did the elevator come off first?',note:'Timing evidence for groups 1 and 5','data-action':'elevatorStudy'},
 {icon:'Download',label:'Download map data',note:'Paths and locations as GeoJSON','data-action':'mapExport'}
]
const pair=computed(()=>props.data.elevator.pair[props.s.run])
</script>

<template>
 <div class="scroll-pad frag-panel">
  <PanelTitle icon="SquareStack" title="Fragment model"><UBadge color="secondary" variant="subtle" size="sm">Hypothesis</UBadge></PanelTitle>
  <p>Eight recovery sites are documented. Release times and paths are estimates.</p>
  <ReplaySelect id="sim-model" class="sim-select" label="Model assumptions"
   :items="options" :group="modelGroup" :value="s.run"/>
  <p v-if="pair" class="forced-note">Groups 1 and 5 leave together at {{selection.stamp(pair[0].release)}} {{selection.zone}}. Other groups retain the base timing.</p>
  <TextAction v-if="s.run==='forecast'" data-study="forecast">Compare the two weather runs</TextAction>
  <p v-if="a.shared" class="forced-note">The model fits all eight sites using {{a.limit}} release {{a.limit===1?'time':'times'}}. The shaded range requires every site sharing the selected time to fit within 500 m.</p>
  <div class="releases">
   <div class="frag-head"><span>Recovery group</span><span>Model time · {{selection.zone}}</span></div>
   <ActionButton v-for="f in selection.order" :key="f.id" class="select-row piece-row" :class="{active:f.id===s.piece}"
    :aria-pressed="f.id===s.piece" :data-piece="f.id" :title="'Select '+parts[f.id-1].name+' and show the model release'">
    <i>{{f.id}}</i><span>{{shortNames[f.id-1]}}</span><time>{{selection.stamp(f.release)}}</time>
   </ActionButton>
  </div>
  <div class="frag-actions">
   <UButton type="button" size="sm" color="primary" variant="subtle" class="first-release" data-action="fromRelease" :icon="glyph('Play')">Play from first release</UButton>
   <UButton type="button" size="sm" color="neutral" variant="outline" data-study="groups" :icon="glyph('ChartNoAxesCombined')">Compare times</UButton>
  </div>
  <p class="fine release-main">The timeline shows one simulated sequence. The <TextAction data-study="estimate" icon="">main estimate</TextAction> allows for errors in the wind, positions and drag. The median first release is {{clock(estimate.first[1],s.utc)}} {{selection.zone}}, between {{clock(estimate.first[0],s.utc)}} and {{clock(estimate.first[2],s.utc)}}.</p>
  <div class="frag-current">
   <h3>{{a.id}} · {{target.name}}</h3>
   <div id="part-readout"/>
   <TextAction v-if="surfaces.includes(s.piece)" class="inspect-cut" :data-cut-part="s.piece" :size="13">
    <UiIcon name="Focus" :size="14"/> Inspect the first 0.1 s
   </TextAction>
   <template v-if="comparingParts(s)">
    <p>Match a cyan diamond to the gold recovery dot with the same number. Select either number to jump to the model release. Dashed paths show predicted motion ahead of the clock.</p>
    <TextAction data-action="pairMap">Inspect group {{a.id}} alone</TextAction>
   </template>
   <template v-else-if="s.cam==='map'">
    <p>The dashed line shows the projected path. The white ring at close zoom represents the printed recovery dot, about 35 m in radius. The actual location error is unknown.</p>
    <div class="release-watch">
     <TextAction :data-watch="s.piece" leading icon="Play" :size="13">Watch separation</TextAction>
     <TextAction :data-watch-jet="s.piece" icon="">Stay with jet</TextAction>
    </div>
   </template>
   <div class="jump-pair">
    <UButton type="button" size="sm" color="secondary" variant="soft" data-trial="release" :trailing-icon="glyph('ArrowRight')">Release</UButton>
    <UButton type="button" size="sm" color="secondary" variant="soft" data-trial="touch" :trailing-icon="glyph('ArrowRight')">Landing</UButton>
   </div>
   <Facts :rows="selection.release"/>
   <template v-if="a.switchDelay!=null">
    <p>The model starts broadside. When tumbling begins at +{{a.switchDelay}} s, β rises to {{fmt(a.betaAfter,2)}} kg/m². The timing of that change is fitted.</p>
    <LinkRow>
     <TextAction data-drag-change="1">Jump to drag change</TextAction>
     <TextAction data-study="drag">Compare drag assumptions</TextAction>
    </LinkRow>
   </template>
   <template v-if="s.cam==='map'">
    <Facts :rows="selection.recovery"/>
    <p class="fine">Straight-line ground distance from the model release to the approximate NTSB dot. The landing miss uses the end of the simulated path.</p>
   </template>
   <p>{{target.detail}}</p>
   <TextAction v-if="a.release>=loadStart&&a.release<=loadEnd" :data-load-time="a.release">Air loads at release</TextAction>
   <GlideNotes v-if="a.ratio" :a="a"/>
   <p v-if="a.id===5||a.id===3">
    <template v-if="a.id===5">The tip contains a lead balance weight, about 3 kg by our estimate. The report does not say if either piece kept it. The base fit needs an unusually high mass for its drag area, which a piece with the lead would have.</template>
    <template v-else>A simple tumbling sheet of the published skin gauges gives roughly 4.6–9.3 kg/m² at low speed. The base fit gives 4.16 kg/m². Curvature, fittings and motion could change it.</template>
    {{' '}}<Reference href="https://github.com/danielroy96/learjet-60/blob/main/docs/control-surfaces.md">Construction notes</Reference>
   </p>
   <PanelNote v-if="a.edge">This fit reached the drag parameter limit. The solution is especially sensitive to assumptions.</PanelNote>
   <PanelNote v-if="a.timeEdge">This fit reached the end of the archive. No later releases were tested.</PanelNote>
   <h3>Which times fit?</h3>
   <TextAction :data-spread="a.id" icon="ChartNoAxesCombined">Compare timing ranges</TextAction>
   <p>{{selection.timing}}</p>
   <p>Across the {{spread.total}} standard variable-drag cases, {{spread.count}} can land within 500 m.
    <template v-if="spread.count">Their earliest and latest releases are {{selection.stamp(spread.first)}} and {{selection.stamp(spread.last)}} {{selection.zone}}.</template>
    These limits describe the tested cases only.</p>
  </div>
  <LinkList :title="'Group '+a.id+' in other views'" :items="places"/>
  <LinkList title="About the model" :items="background"/>
 </div>
</template>

<style>
/* The link sits inside a sentence. */
.flight-ui .release-main .link-action{padding-block:0;font-size:inherit;line-height:inherit;vertical-align:baseline}
</style>
