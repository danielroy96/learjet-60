<script setup>
import {ratings} from '../../confidence.js'
</script>

<template>
 <dl class="rating-list" aria-label="How sure this study is of each claim">
  <div v-for="r in ratings" :key="r.id" :data-rating="r.id"><dt>{{r.claim}}</dt><dd><b>{{r.level}}</b>{{r.why}}</dd></div>
 </dl>
</template>

<style>
.flight-ui .rating-list{margin:0 0 14px;container-type:inline-size}
.rating-list>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);gap:4px 18px;padding:9px 0;border-top:1px solid var(--ui-border)}
.rating-list dt{font-size:13px;font-weight:560;color:var(--ui-text-highlighted)}
.rating-list dd{margin:0;font-size:13px;line-height:1.5;color:var(--ui-text-muted)}
.flight-ui .rating-list dd b{display:block;font-size:13px;font-weight:560;color:#f3c082;margin:0}
@container(max-width:460px){.rating-list>div{grid-template-columns:minmax(0,1fr)}}
</style>
