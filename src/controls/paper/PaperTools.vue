<script setup>
import {computed} from 'vue'
import {studyPages} from '../../studyMetrics.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'

const props=defineProps({id:String,utc:Boolean})
const emit=defineEmits(['print','zone'])
const isStudy=computed(()=>props.id==='independent-report')
const section=computed(()=>isStudy.value?'report':'methods')
</script>

<template>
 <ActionButton icon="Download" :size="15" href="./N722BD-study.pdf" external download="N722BD-study.pdf"
  title="Complete study and default calculations, EST">Study PDF · {{studyPages}} pages</ActionButton>
 <ActionButton icon="FileText" :data-print-study="id" @click="emit('print',id)">Print this section</ActionButton>
 <ActionButton :data-study="isStudy?'methods':'report'">
  {{isStudy?'Calculation record':'Independent study'}}<UiIcon name="ArrowRight" :size="14"/>
 </ActionButton>
 <ActionButton icon="Clock3" :size="14" :data-report-zone="section" title="Switch between EST and UTC"
  @click="emit('zone',section)">{{utc?'UTC':'EST'}}</ActionButton>
</template>
