<script setup>
defineProps({rows:Array})
</script>

<template>
 <div v-for="[label,value] in rows" :key="label" class="kv">
  <span>{{label}}</span><b>{{value}}</b>
 </div>
</template>
