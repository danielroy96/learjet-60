<script setup>
import ActionButton from './ActionButton.vue'
const emit=defineEmits(['select'])
defineProps({items:{type:Array,required:true},field:{type:String,required:true},value:[String,Number,Boolean]})
</script>

<template>
 <UFieldGroup role="group" class="seg app-group">
  <ActionButton v-for="[id,label,icon] in items" :key="id"
   v-bind="{['data-'+field]:String(id)}" :aria-pressed="value===id" :class="{active:value===id}"
   @click="emit('select',id)" :icon="icon" :size="15">{{label}}</ActionButton>
  <slot/>
 </UFieldGroup>
</template>
