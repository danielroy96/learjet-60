<script setup>
import UiIcon from './UiIcon.vue'

defineProps({icon:String,title:String,size:{type:Number,default:18}})
</script>

<template>
 <div class="section-title">
  <UiIcon :name="icon" :size="size"/><h2>{{title}}</h2>
  <slot/>
 </div>
</template>
