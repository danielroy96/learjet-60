<script setup>
import {computed,useAttrs} from 'vue'
import UiIcon from './UiIcon.vue'

// Rows, chart ticks and cards whose layout belongs to one view. They keep
// Nuxt UI's button behaviour, focus handling and tooltip, while app-action
// leaves their spacing and colour to the dashboard styles. Ordinary actions
// use UButton, TextAction, IconButton or SceneBadge instead.
defineOptions({inheritAttrs:false})
const props=defineProps({icon:String,size:{type:[Number,String],default:16},title:String})
const attrs=useAttrs()
const description=computed(()=>attrs['aria-description']??(props.title&&props.title!==attrs['aria-label']?props.title:undefined))
</script>

<template>
 <UTooltip :text="title" :disabled="!title">
  <UButton type="button" variant="link" color="neutral" class="app-action" v-bind="$attrs" :aria-description="description">
   <UiIcon v-if="icon" :name="icon" :size="size"/><slot/>
  </UButton>
 </UTooltip>
</template>
