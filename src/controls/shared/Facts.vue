<script setup>
import {minus} from '../../ui.js'
defineProps({rows:Array})
</script>

<template>
 <div v-for="[label,value] in rows" :key="label" class="kv">
  <span>{{label}}</span><b>{{minus(value)}}</b>
 </div>
</template>
