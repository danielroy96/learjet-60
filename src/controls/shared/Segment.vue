<script setup>
import {glyph} from './glyph.js'
const emit=defineEmits(['select'])
defineProps({
 items:{type:Array,required:true},field:{type:String,required:true},
 value:[String,Number,Boolean],bare:Boolean,size:{type:String,default:'sm'}
})
</script>

<template>
 <UFieldGroup role="group" :size="size" :class="bare?'bare-options':'seg'">
  <UTooltip v-for="[id,label,icon,title] in items" :key="id" :text="title" :disabled="!title">
   <UButton type="button" :aria-description="title" v-bind="{['data-'+field]:String(id)}"
    :aria-pressed="value===id" :class="{active:value===id}" :icon="glyph(icon)"
    :color="value===id?'primary':'neutral'" :variant="value===id?'subtle':'ghost'"
    @click="emit('select',id)">{{label}}</UButton>
  </UTooltip>
  <slot/>
 </UFieldGroup>
</template>
