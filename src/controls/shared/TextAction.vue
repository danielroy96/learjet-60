<script setup>
import ActionButton from './ActionButton.vue'
import UiIcon from './UiIcon.vue'

defineProps({
 icon:{type:String,default:'ArrowRight'},
 size:{type:Number,default:14},
 leading:Boolean
})
</script>

<template>
 <ActionButton class="text-link">
  <UiIcon v-if="leading" :name="icon" :size="size"/>
  <slot/>
  <UiIcon v-if="icon&&!leading" :name="icon" :size="size"/>
 </ActionButton>
</template>
