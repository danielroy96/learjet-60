<script setup>
import UiIcon from './UiIcon.vue'
// The dashboard theme supplies the spacing and state colours for actions.
// Keep all of Nuxt UI's focus, disabled, link and event handling.
defineProps({icon:String,size:{type:[Number,String],default:16}})
</script>

<template>
 <UButton type="button" variant="link" color="neutral" class="app-action">
  <UiIcon v-if="icon" :name="icon" :size="size"/><slot/>
 </UButton>
</template>
