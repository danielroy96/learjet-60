<script setup>
import {computed} from 'vue'
import {radioVolume} from '../radioPreference.js'
import {speeds} from '../../view.js'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'
import ReplaySelect from '../shared/ReplaySelect.vue'
import TextAction from '../shared/TextAction.vue'

const {s,playback}=defineProps({s:Object,playback:Object})
const fragments=computed(()=>s.page==='fragments')
const step=computed(()=>fragments.value?'model event':'ADS-B fix')
const clockLabel=computed(()=>fragments.value?'Model clock and assumptions':'Go to a time or browse all ADS-B records')
const download=computed(()=>fragments.value?'Download model trajectories as CSV':'Download the 833 replay samples as CSV')
const rates=speeds.map(speed=>[speed,speed+'×'])
</script>

<template>
 <div class="player" role="group" aria-label="Playback">
  <IconButton data-action="back" icon="SkipBack" side="top" :label="'Previous '+step" :kbds="['shift','arrowleft']"/>
  <UTooltip :text="playback.playing?'Pause':'Play'" :kbds="['space']" :content="{side:'top'}">
   <UButton id="play" type="button" data-action="play" color="primary" variant="solid" :icon="glyph(playback.playing?'Pause':'Play')"
    :aria-label="playback.playing?'Pause':'Play'"/>
  </UTooltip>
  <IconButton data-action="next" icon="SkipForward" side="top" :label="s.page==='flight'?'Next fix or modelled impact':'Next '+step" :kbds="['shift','arrowright']"/>
  <UTooltip :text="clockLabel" :content="{side:'top'}">
   <UButton id="clock" type="button" color="neutral" variant="ghost" :data-action="fragments?'modelNotes':'records'" :aria-description="clockLabel">
    {{playback.time.slice(0,8)}}<span>{{playback.time.slice(8)}}</span>
   </UButton>
  </UTooltip>
  <UTooltip text="Switch between local and UTC" :content="{side:'top'}">
   <UButton id="zone" type="button" size="xs" color="neutral" variant="ghost" data-action="utc">{{s.utc?'UTC':'EST'}}</UButton>
  </UTooltip>
  <ReplaySelect id="play-speed" class="speed-control" accessible-name="Playback speed" size="xs" :items="rates" :value="s.speed"/>
 </div>
 <UTooltip v-if="s.page==='flight'" :text="radioVolume===0?'ATC audio · Muted':'ATC audio and timing'" :content="{side:'top'}">
  <UButton id="atc-open" type="button" size="sm" color="secondary" variant="subtle" data-action="radio" aria-haspopup="dialog"
   aria-label="ATC audio and timing" :icon="glyph(radioVolume===0?'VolumeX':'Radio')">ATC<span> audio</span></UButton>
 </UTooltip>
 <div class="dateline">
  <TextAction v-if="fragments" data-action="fromRelease" icon="RotateCcw" leading>Play from first release</TextAction>
  <template v-else><component :is="glyph('CalendarDays')"/>1 Nov 2026 <span>·</span> Greenacres, FL</template>
 </div>
 <IconButton :data-action="fragments?'modelCSV':'csv'" icon="Download" side="top" :label="download"/>
</template>
