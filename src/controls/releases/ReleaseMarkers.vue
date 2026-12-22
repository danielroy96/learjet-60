<script setup>
import ActionButton from '../shared/ActionButton.vue'

defineProps({items:{type:Array,required:true}})
const emit=defineEmits(['preview','choose'])
</script>

<template>
 <!-- The chart loop owns the past/current classes, stacking order and
      aria-pressed state. Keep these nodes stable across tip changes. -->
 <template v-for="item in items" :key="item.id">
  <svg class="release-guide" :data-release-guide="item.id" aria-hidden="true">
   <rect v-for="(band,i) in item.bands" :key="i" class="release-window" v-bind="band"/>
   <path :d="'M'+item.x+',22 L'+item.ax+',38'"/>
   <path stroke-dasharray="2,3" :d="'M'+item.ax+',38 V'+item.ay"/>
   <circle :cx="item.ax" :cy="item.ay" r="3.3"/>
  </svg>
  <ActionButton class="release-point" :data-release="item.id" :style="{left:item.x+'px'}" :aria-label="item.label"
   @pointerenter="$event.pointerType==='mouse'&&emit('preview',item.id)"
   @focus="$event.currentTarget.matches(':focus-visible')&&emit('preview',item.id)"
   @pointerleave="emit('preview',0)" @blur="emit('preview',0)" @click="emit('choose')">
   <span>{{item.id}}</span>
  </ActionButton>
 </template>
</template>
