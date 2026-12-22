<script setup>
import {icons} from '../../ui.js'
defineProps({name:{type:String,required:true},size:{type:[String,Number],default:16}})
</script>

<template>
 <svg aria-hidden="true" :width="size" :height="size" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <component v-for="([tag,attrs],i) in icons[name]" :key="i" :is="tag" v-bind="attrs"/>
 </svg>
</template>
