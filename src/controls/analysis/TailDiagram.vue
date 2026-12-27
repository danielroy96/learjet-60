<script setup>
import {fmt} from '../../data.js'
defineProps({outline:Object,area:Number,body:Object})
const pts=a=>a.map(p=>p.join(',')).join(' ')
const marker=b=>'translate('+(-276*b.relative)+' '+((150+98*b.relative-2316*b.arm/17.9)*17.9/2316*276/2.24)+')'
</script>
<template>
    <svg viewBox="-309 -70 618 403" role="img" :aria-label="'Learjet 60 horizontal tail in plan view. Shaded cut of '+fmt(area,2)+' square meters.'">
     <defs>
      <pattern id="tail-cut-lines" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
       <rect width="10" height="10" fill="#674624"/><path d="M0 0V10" stroke="var(--amber)" stroke-width="3"/>
      </pattern>
     </defs>
     <path d="M-276 -22V-42H276V-22" stroke="#7d98b1" fill="none"/>
     <text y="-17" text-anchor="middle">4.48 m</text>
     <polygon v-for="id in ['intact','left']" :key="id" :points="pts(outline[id])" stroke="#adcdda" fill="#284559" stroke-width="2"/>
     <polyline :points="pts(outline.original)" fill="none" stroke="#a6c3ce" stroke-width="2"/>
     <polyline :points="pts(outline.original.map(([s,t])=>[-s,t]))" fill="none" stroke="#a6c3ce" stroke-dasharray="5 3" stroke-width="2"/>
     <polygon :points="pts(outline.piece)" fill="url(#tail-cut-lines)" stroke="var(--amber)" stroke-width="3"/>
     <g v-if="body" :transform="marker(body)" stroke="#fff" stroke-width="2" fill="#112439">
      <circle r="10"/><path d="M0 -8V8 M-8 0H8"/>
     </g>
     <path d="M0 0V245" stroke="#b2cada" stroke-dasharray="7 8"/>
     <text x="-148" y="306" text-anchor="middle" fill="var(--amber)">Left</text>
     <text x="148" y="306" text-anchor="middle">Right</text>
    </svg>
</template>
