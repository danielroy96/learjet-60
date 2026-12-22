<script setup>
import {deckViews} from '../cockpit.js'
defineProps({value:String})
defineEmits(['select'])
</script>

<template>
 <UFieldGroup size="xs" role="group" aria-label="Pilot view framing" class="view-options">
  <UButton v-for="item in deckViews" :key="item" :data-view-preset="item"
   :aria-pressed="value===item" :color="value===item?'primary':'neutral'" :variant="value===item?'subtle':'outline'"
   :label="item[0].toUpperCase()+item.slice(1)" @click="$emit('select',item)"/>
 </UFieldGroup>
</template>
