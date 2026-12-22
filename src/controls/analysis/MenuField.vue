<script setup>
import ReplaySelect from '../shared/ReplaySelect.vue'
defineOptions({inheritAttrs:false})
defineProps({field:Object})
</script>

<template>
 <ReplaySelect v-bind="$attrs" :value="field.value" :disabled="field.disabled"/>
</template>
