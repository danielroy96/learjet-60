<script setup>
import {computed} from 'vue'
import {options} from '../../drift.js'
import ActionButton from '../shared/ActionButton.vue'
import UiIcon from '../shared/UiIcon.vue'

const props=defineProps({run:String})
const model=computed(()=>options.find(([key])=>key===props.run)?.[1])
</script>

<template>
 <ActionButton class="log-case" data-page="fragments" title="Change fragment model">
  <span>Model · {{model}}</span><UiIcon name="ChevronRight" :size="13"/>
 </ActionButton>
</template>
