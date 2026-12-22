<script setup>
import {glyph} from './glyph.js'

// A titled set of destinations. Each entry is one full-width target with
// room for a line that says what the reader will find there.
defineProps({title:String,items:{type:Array,required:true}})
</script>

<template>
 <nav class="link-list" :aria-label="title">
  <h3 v-if="title">{{title}}</h3>
  <UButton v-for="{icon,label,note,...attrs} in items" :key="label" type="button" block color="neutral" variant="ghost"
   :leading-icon="glyph(icon)" :trailing-icon="glyph(attrs['data-source']?'ArrowUpRight':'ChevronRight')" v-bind="attrs"
   :ui="{base:'text-start gap-3 px-2.5 py-2 items-center',leadingIcon:'size-4 text-secondary',trailingIcon:'size-3.5 ms-auto text-muted'}">
   <span class="link-text"><b>{{label}}</b><small v-if="note">{{note}}</small></span>
  </UButton>
 </nav>
</template>

<style>
.flight-ui .link-list{display:flex;flex-direction:column;align-items:stretch;gap:2px;height:auto;margin:18px -10px 0}
.flight-ui .link-list h3{margin:0 10px 6px}
.flight-ui .link-text{min-width:0;display:grid;gap:2px}
.flight-ui .link-text b{font-size:13px;font-weight:530;color:var(--ui-text-highlighted)}
.flight-ui .link-text small{font-size:11.5px;line-height:1.4;font-weight:400;color:var(--ui-text-muted);white-space:normal}
</style>
