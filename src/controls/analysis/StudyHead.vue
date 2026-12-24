<script setup>
import {chapters,studies,questionFor} from '../../questions.js'
import {glyph} from '../shared/glyph.js'
import IconButton from '../shared/IconButton.vue'

const {study}=defineProps({study:String})
const parent=studies.get(study),title=chapters.find(([key])=>key===parent)[1]
const [question,note]=questionFor(study)
</script>

<template>
 <div class="study-bar">
  <UButton type="button" color="neutral" variant="outline" size="sm" :leading-icon="glyph('ChevronLeft')" :data-study="parent">Back to {{title}}</UButton>
  <UBadge color="neutral" variant="outline" size="sm" class="study-kind">Supporting detail</UBadge>
  <UButton type="button" size="sm" color="secondary" variant="subtle" class="guide-questions" :icon="glyph('Search')" data-action="questions">Questions</UButton>
  <IconButton class="study-share" size="sm" icon="Share2" label="Copy link to this study" data-action="share"/>
 </div>
 <h1 tabindex="-1">{{question}}</h1>
 <p class="lead">{{note}}</p>
</template>

<style>
.study-bar{display:flex;align-items:center;gap:12px}
/* The heading already asks the question that a lone summary would repeat. */
#analysis .study-view>article>details:only-child{margin:0;padding:0;border:0}
#analysis .study-view>article>details:only-child>summary{display:none}
.flight-ui .guide-questions:not(.guide *){margin-left:auto}
@media(max-width:560px){.study-kind{display:none}}
.report.study-view h1{font-size:clamp(23px,2.5vw,33px);line-height:1.2;margin:24px 0 8px}
.report.study-view h1:focus{outline:0}
.report.study-view .lead{font-size:15px;margin-bottom:22px}
</style>
