<script setup>
import {modifier,palette} from './state.js'

const groups=[
 ['Anywhere',[
  ['Search views, moments and questions',[modifier,'K']],
  ['Close a panel, or leave the wide view',['escape']]
 ]],
 ['Replay',[
  ['Play or pause',['space']],
  ['Back or forward one second',['arrowleft','arrowright']],
  ['Previous or next recorded fix',['shift','arrowleft'],['shift','arrowright']]
 ]],
 ['Roadside and slow motion',[
  ['Step a tenth of a second, or 5 ms',['arrowleft','arrowright']]
 ]]
]
const gestures=[
 ['Rotate or pan','Drag the scene'],
 ['Zoom','Scroll or pinch'],
 ['Scrub','Drag along the timeline']
]
</script>

<template>
 <UModal v-model:open="palette.help" title="Shortcuts and gestures" description="Keys act on the replay while no field has focus"
  :ui="{content:'shortcut-dialog',overlay:'flight-shade'}">
  <template #body>
   <section v-for="[title,rows] in groups" :key="title">
    <h3>{{title}}</h3>
    <div v-for="[label,...sets] in rows" :key="label" class="shortcut">
     <span>{{label}}</span>
     <span><span v-for="(keys,i) in sets" :key="i"><UKbd v-for="key in keys" :key="key" :value="key"/></span></span>
    </div>
   </section>
   <section>
    <h3>Mouse and touch</h3>
    <div v-for="[label,how] in gestures" :key="label" class="shortcut"><span>{{label}}</span><b>{{how}}</b></div>
   </section>
  </template>
 </UModal>
</template>

<style>
.flight-ui .shortcut-dialog{width:min(480px,94vw);max-width:none;z-index:99}
.shortcut-dialog h3{margin:0 0 4px;font-size:12px;color:var(--ui-text-muted);font-weight:550}
.shortcut-dialog section+section{margin-top:18px}
.shortcut{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:8px 0;border-bottom:1px solid var(--ui-border);font-size:13px}
.shortcut>span:last-child{display:flex;gap:10px;flex:none}
.shortcut>span:last-child>span{display:inline-flex;gap:3px}
.shortcut b{font-weight:500;color:var(--ui-text-muted)}
</style>
