<script setup>
// The replay controller delegates native change events. A real <select>
// also keeps the system picker available on narrow touch screens.
defineProps({
 id:{type:String,required:true},
 label:String,accessibleName:String,
 value:[Number,String],
 items:{type:Array,required:true}
})
</script>

<template>
 <label>{{label}}
  <select :id="id" :aria-label="accessibleName" :value="value">
   <option v-for="[id,title] in items" :key="id" :value="id">{{title}}</option>
  </select>
 </label>
</template>
