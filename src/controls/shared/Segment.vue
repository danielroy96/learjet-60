<script setup>
import ActionButton from './ActionButton.vue'
const emit=defineEmits(['select'])
defineProps({items:{type:Array,required:true},field:{type:String,required:true},value:[String,Number,Boolean],bare:Boolean})
</script>

<template>
 <UFieldGroup role="group" class="app-group" :class="bare?'bare-options':'seg'">
  <ActionButton v-for="[id,label,icon,title] in items" :key="id" :title="title" :aria-description="title"
   v-bind="{['data-'+field]:String(id)}" :aria-pressed="value===id" :class="{active:value===id}"
   @click="emit('select',id)" :icon="icon" :size="15">{{label}}</ActionButton>
  <slot/>
 </UFieldGroup>
</template>
