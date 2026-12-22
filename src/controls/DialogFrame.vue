<script setup>
import ActionButton from './shared/ActionButton.vue'
defineProps({title:String,body:Object,options:Object})
</script>

<template>
 <div class="dialog-head">
  <h2 id="evidence-title">{{title}}</h2>
  <ActionButton class="square" icon="X" :size="17" title="Close" aria-label="Close" data-action="dismiss"/>
 </div>
 <component :is="body" v-bind="options"/>
</template>
