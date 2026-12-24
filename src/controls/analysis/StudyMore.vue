<script setup>
import {questions,studies} from '../../questions.js'
import LinkList from '../shared/LinkList.vue'

// Other studies about the same part of the flight.
const {study}=defineProps({study:String})
const items=questions.flatMap(([,rows])=>rows)
 .filter(([key])=>key!==study&&studies.get(key)===studies.get(study))
 .map(([key,label,note])=>({icon:'ChartNoAxesCombined',label,note,'data-study':key}))
</script>

<template><LinkList v-if="items.length" class="study-more" title="More on this part of the flight" :items="items"/></template>

<style>
.flight-ui .study-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 14px;margin-top:34px}
.flight-ui .study-more h3{grid-column:1/-1;font-size:15px}
@media(max-width:760px){.flight-ui .study-more{grid-template-columns:1fr}}
</style>
