<script setup>
import {computed} from 'vue'
import {glyph} from './glyph.js'

const props=defineProps({
 icon:{type:String,default:'ArrowRight'},
 size:{type:[Number,String],default:'sm'},
 color:{type:String,default:'primary'},
 variant:{type:String,default:'link'},
 leading:Boolean
})
const picture=computed(()=>glyph(props.icon))
</script>

<template>
 <UButton type="button" :color="color" :variant="variant" :size="typeof size==='string'?size:'xs'" class="link-action"
  :leading-icon="leading?picture:undefined" :trailing-icon="leading?undefined:picture">
  <slot/>
 </UButton>
</template>

<style>
/* Links in running text and in a column share one left edge. */
.flight-ui .link-action{text-align:start}
.flight-ui .link-action:not(.boxed){padding-inline:0}
</style>
