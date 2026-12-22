<script setup>
import {computed} from 'vue'
import {radioVolume} from '../radioPreference.js'
import {speeds} from '../../view.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'

const {s,playback}=defineProps({s:Object,playback:Object})
const fragments=computed(()=>s.page==='fragments')
const step=computed(()=>fragments.value?'model event':'ADS-B fix')
const clockLabel=computed(()=>fragments.value?'Model clock and assumptions':'Go to a time or browse all ADS-B records')
const download=computed(()=>fragments.value?'Download model trajectories as CSV':'Download the 833 replay samples as CSV')
</script>

<template>
 <UFieldGroup class="player app-group" role="group" aria-label="Playback">
  <ActionButton class="square" data-action="back" icon="SkipBack" :size="16" :aria-label="'Previous '+step" :title="'Previous '+step"/>
  <ActionButton id="play" data-action="play" :icon="playback.playing?'Pause':'Play'" :size="18" :aria-label="playback.playing?'Pause':'Play'"/>
  <ActionButton class="square" data-action="next" icon="SkipForward" :size="16" :aria-label="'Next '+step" :title="'Next '+step"/>
  <ActionButton id="clock" :data-action="fragments?'modelNotes':'records'" :title="clockLabel" :aria-description="clockLabel">
   {{playback.time.slice(0,8)}}<span>{{playback.time.slice(8)}}</span>
  </ActionButton>
  <ActionButton id="zone" data-action="utc" title="Switch between local and UTC">
   {{s.utc?'UTC':'EST'}}<UiIcon name="ChevronDown" :size="12"/>
  </ActionButton>
  <label class="speed-control">
   <select :value="s.speed" aria-label="Playback speed">
    <option v-for="speed in speeds" :key="speed" :value="speed">{{speed}}×</option>
   </select>
   <UiIcon name="ChevronDown" :size="13"/>
  </label>
 </UFieldGroup>
 <ActionButton v-if="s.page==='flight'" id="atc-open" data-action="radio" aria-haspopup="dialog"
  aria-label="ATC audio and timing" :title="radioVolume===0?'ATC audio · Muted':'ATC audio and timing'" :icon="radioVolume===0?'VolumeX':'Radio'" :size="15">ATC<span> audio</span></ActionButton>
 <div class="dateline">
  <ActionButton v-if="fragments" class="text-link" data-action="fromRelease" icon="RotateCcw" :size="14">
   Play from first release
  </ActionButton>
  <template v-else><UiIcon name="CalendarDays" :size="15"/>1 Nov 2026 <span>·</span> Greenacres, FL</template>
 </div>
 <ActionButton class="square" :data-action="fragments?'modelCSV':'csv'" icon="Download" :size="17"
  :title="download" :aria-label="download"/>
</template>
