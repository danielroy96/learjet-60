<script setup>
import {computed} from 'vue'
import {clock,fmt} from '../../data.js'
import {minus} from '../../ui.js'

// Lowest and highest vertical speed in each interval, on one shared scale.
const {rows,utc}=defineProps({rows:Array,utc:Boolean})
const limit=1400
const bars=computed(()=>rows.map(({start,end,rate})=>({
 key:start,time:clock(start,utc).slice(0,5)+' to '+clock(end,utc).slice(0,5),
 left:50+50*rate.lo/limit,width:50*(rate.hi-rate.lo)/limit,
 low:minus(fmt(rate.lo)),high:'+'+fmt(rate.hi)
})))
</script>

<template>
 <figure class="swing-bars">
  <figcaption><b>Vertical speed swings before the climb</b><span>ft/min, lowest to highest</span></figcaption>
  <div v-for="b in bars" :key="b.key" class="swing-row">
   <time>{{b.time}}</time>
   <div class="swing-track" aria-hidden="true"><i :style="{left:b.left+'%',width:b.width+'%'}"></i></div>
   <b>{{b.low}} to {{b.high}}</b>
  </div>
 </figure>
</template>

<style>
.flight-ui .swing-bars{margin:0}
.swing-bars figcaption{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 18px;font-size:13px;margin-bottom:8px}
.swing-bars figcaption b{font-weight:560;color:var(--ui-text-highlighted)}
.swing-bars figcaption span{color:var(--ui-text-muted);font-size:12px}
.swing-row{display:grid;grid-template-columns:104px 1fr 128px;align-items:center;gap:14px;min-height:32px;font-size:12.5px}
.swing-row time{font:12.5px 'Inter Variable',sans-serif;color:var(--ui-text-muted)}
.swing-row>b{font-weight:530;text-align:right;font-variant-numeric:tabular-nums}
.swing-track{position:relative;height:10px}
.swing-track:before{content:'';position:absolute;inset:-9px auto -9px 50%;border-left:1px solid #4a5f77}
.swing-track i{position:absolute;inset-block:0;background:var(--amber);border-radius:4px}
@media(max-width:560px){
 .swing-row{grid-template-columns:1fr auto;gap:5px 12px;padding-block:7px}
 .swing-track{grid-column:1/-1;grid-row:2}
}
</style>
