<script setup>
import {onBeforeUnmount,onMounted,useTemplateRef} from 'vue'
import {comparisonCard,bindComparison} from '../../comparePaths.js'
import {studyFields,clearStudyFields} from '../analysis/fields.js'

// The recovery map draws its own SVG while the reader scrubs. Vue supplies the
// empty host and releases the controls inside it.
const {state,data}=defineProps({state:Object,data:Object})
const host=useTemplateRef('host')
onMounted(()=>{
 host.value.innerHTML=comparisonCard()
 bindComparison(state,data,studyFields(host.value))
})
onBeforeUnmount(()=>clearStudyFields(host.value))
</script>

<template><div ref="host" class="pair-host"></div></template>
