<script setup>
import {glyph} from './glyph.js'

// An icon alone needs a name for assistive technology and a visible hint
// for everyone else. Attributes such as data-action stay on the button.
defineOptions({inheritAttrs:false})
defineProps({
 icon:{type:String,required:true},
 label:{type:String,required:true},
 hint:String,kbds:Array,
 side:{type:String,default:'bottom'},
 variant:{type:String,default:'ghost'},
 color:{type:String,default:'neutral'},
 size:{type:String,default:'md'}
})
</script>

<template>
 <UTooltip :text="hint||label" :kbds="kbds" :content="{side}">
  <UButton v-bind="$attrs" type="button" square :icon="glyph(icon)" :aria-label="label"
   :color="color" :variant="variant" :size="size"><slot/></UButton>
 </UTooltip>
</template>
