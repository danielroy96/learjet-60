<script setup>
// How firmly a statement is known. Findings and chapters share these labels,
// so a reader can tell a record from a simulation.
const kinds={
 recorded:['Recorded','neutral','From tracking data, radio calls or the NTSB’s preliminary report'],
 estimated:['Estimated','secondary','Calculated from tracking data and a weather model'],
 modelled:['Modelled · exact time uncertain','primary','From simulations that depend on unknown properties of the pieces'],
 open:['Not established','neutral','The public evidence does not settle this']
}
defineProps({kind:{type:String,required:true}})
</script>

<template>
 <UTooltip :text="kinds[kind][2]"><UBadge size="sm" :color="kinds[kind][1]" :variant="kind==='modelled'||kind==='estimated'?'subtle':'outline'" class="evidence-badge">{{kinds[kind][0]}}</UBadge></UTooltip>
</template>
