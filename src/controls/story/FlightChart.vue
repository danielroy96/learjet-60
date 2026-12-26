<script setup>
import {computed,onBeforeUnmount,onMounted,ref,useTemplateRef} from 'vue'
import {clock} from '../../data.js'

// One time series plot for the whole story. It draws at the width it is given,
// so labels keep their size on a phone. Linked plots also accept a cursor.
const emit=defineEmits(['choose'])
const props=defineProps({
 label:{type:String,required:true},title:String,
 series:{type:Array,required:true},
 range:{type:Array,required:true},
 y:{type:Object,required:true},
 height:{type:Number,default:200},
 step:{type:Number,default:10},
 marks:{type:Array,default:()=>[]},
 shade:Object,utc:Boolean,cursor:Number
})
const host=useTemplateRef('host'),width=ref(720),at=ref(null)
const left=48,right=14,top=14,bottom=24
const xAt=t=>left+(t-props.range[0])/(props.range[1]-props.range[0])*(width.value-left-right)
const yAt=v=>top+(props.y.max-v)/(props.y.max-props.y.min)*(props.height-top-bottom)
const path=points=>points.map(([t,v])=>xAt(t).toFixed(1)+','+yAt(v).toFixed(1)).join(' ')
const times=computed(()=>{
 const [a,b]=props.range
 // Whole seconds of the clock, spaced to leave room for each label.
 const steps=[props.step,props.step*2,props.step*3,props.step*6]
 const step=steps.find(n=>(width.value-left-right)*n/(b-a)>76)??steps.at(-1)
 const list=[]
 for(let t=Math.ceil(a/step)*step;t<=b;t+=step)list.push(t)
 return list
})
const nearest=(points,t)=>points.reduce((a,b)=>Math.abs(b[0]-t)<Math.abs(a[0]-t)?b:a)
const main=computed(()=>props.series[0].points)
const value=(points,t)=>{
 const i=points.findIndex(p=>p[0]>=t)
 if(i<=0)return points.at(i)[1]
 const [a,b]=[points[i-1],points[i]]
 return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])
}
const placed=computed(()=>props.marks.map(m=>{
 const px=xAt(m.t),py=yAt(value(main.value,m.t))
 const [dx,dy,anchor]={above:[0,-13,'start'],right:[12,-3,'start'],left:[-12,13,'end'],low:[-13,2,'end']}[m.place]
 // Phones and tablets have room for the labels that matter most.
 const label=width.value<760?m.short??m.label:m.label
 return {...m,label,px,py,tx:px+dx,ty:py+dy,anchor}
}))
const selected=computed(()=>props.cursor??at.value)
const reading=computed(()=>selected.value==null?null:{
 t:selected.value,
 rows:props.series.map(s=>{const p=nearest(s.points,selected.value);return {...s,v:p[1],cy:yAt(p[1])}}),
 side:xAt(selected.value)>width.value/2?'right':'left'
})
function inspect(e){
 const box=host.value.getBoundingClientRect()
 const t=props.range[0]+(e.clientX-box.left-left)/(width.value-left-right)*(props.range[1]-props.range[0])
 const v=nearest(main.value,t)[0]
 if(props.cursor!=null){
  if(e.type==='pointerdown'||e.buttons===1)emit('choose',v)
 }else at.value=v
}
function key(e){
 const move={ArrowLeft:-1,ArrowRight:1}[e.key]
 if(!move)return
 e.preventDefault()
 const list=main.value,i=selected.value==null?(move>0?-1:list.length):list.findIndex(p=>p[0]===selected.value)
 const v=list[Math.min(list.length-1,Math.max(0,i+move))][0]
 if(props.cursor!=null)emit('choose',v)
 else at.value=v
}
let watcher
onMounted(()=>{
 watcher=new ResizeObserver(([entry])=>{if(entry.contentRect.width)width.value=Math.round(entry.contentRect.width)})
 watcher.observe(host.value)
 width.value=Math.round(host.value.clientWidth)||width.value
})
onBeforeUnmount(()=>watcher?.disconnect())
</script>

<template>
 <figure class="flight-chart">
  <figcaption v-if="title||series.length>1">
   <b v-if="title">{{title}}</b>
   <span v-if="series.length>1" class="chart-key"><span v-for="s in series" :key="s.name"><i :class="{dash:s.dash,dots:s.dots}" :style="{borderColor:s.color}"></i>{{s.name}}</span></span>
  </figcaption>
  <div ref="host" class="chart-host" :style="{height:height+'px'}" tabindex="0" role="group" :aria-label="label+' Use the left and right arrow keys to read values.'"
   @pointermove="inspect" @pointerdown="inspect" @pointerleave="at=null" @blur="at=null" @keydown="key">
   <svg :viewBox="`0 0 ${width} ${height}`" :width="width" :height="height" aria-hidden="true">
    <rect v-if="shade" :x="xAt(shade.from)" :y="top" :width="xAt(shade.to)-xAt(shade.from)" :height="height-top-bottom" class="chart-shade"/>
    <g v-for="v in y.ticks" :key="v"><path class="chart-grid" :d="`M${left} ${yAt(v)}H${width-right}`"/><text :x="left-8" :y="yAt(v)+4" text-anchor="end">{{y.format(v)}}</text></g>
    <text v-for="t in times" :key="t" :x="xAt(t)" :y="height-5" text-anchor="middle">{{clock(t,utc)}}</text>
    <polyline v-for="s in series.filter(v=>!v.dots)" :key="s.name" :points="path(s.points)" fill="none" :stroke="s.color" stroke-width="2" stroke-linejoin="round" :stroke-dasharray="s.dash?'5 4':null"/>
    <g v-for="s in series.filter(v=>v.dots)" :key="s.name" :fill="s.color" class="chart-observations">
     <circle v-for="[t,v] in s.points" :key="t" :cx="xAt(t)" :cy="yAt(v)" r="3.2" stroke="var(--ui-bg)" stroke-width="1.2"/>
    </g>
    <text v-if="shade?.label" class="chart-note" :x="xAt(shade.from)+8" :y="height-bottom-9">{{shade.label}}</text>
    <g v-for="m in placed" :key="m.t" class="chart-mark" :class="{model:m.model}">
     <circle :cx="m.px" :cy="m.py" r="5"/><text :x="m.tx" :y="m.ty" :text-anchor="m.anchor">{{m.label}}</text>
    </g>
    <g v-if="reading" class="chart-cursor"><path :d="`M${xAt(reading.t)} ${top}V${height-bottom}`"/><circle v-for="r in reading.rows" :key="r.name" :cx="xAt(reading.t)" :cy="r.cy" r="4.5" :fill="r.color"/></g>
   </svg>
   <div v-if="reading&&cursor==null" class="chart-tip" role="status" :style="reading.side==='left'?{left:xAt(reading.t)+12+'px'}:{right:width-xAt(reading.t)+12+'px'}">
    <time>{{clock(reading.t,utc,true)}} {{utc?'UTC':'EST'}}</time>
    <span v-for="r in reading.rows" :key="r.name"><i :style="{borderColor:r.color}"></i>{{r.name}} <b>{{(y.read??y.format)(r.v)}}</b></span>
   </div>
  </div>
 </figure>
</template>

<style>
.flight-ui .flight-chart{margin:0;min-width:0}
.flight-chart figcaption{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 18px;font-size:13px;margin-bottom:4px}
.flight-chart figcaption b{font-weight:560;color:var(--ui-text-highlighted)}
.chart-key{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--ui-text-muted);font-size:12px}
.chart-key>span{display:flex;align-items:center;gap:7px}
.flight-ui .chart-key i,.flight-ui .chart-tip i{width:14px;border-top:2px solid}
.flight-ui .chart-key i.dash{border-top-style:dashed}
.flight-ui .chart-key i.dots{width:7px;height:7px;border-radius:50%;border:3.5px solid}
.chart-host{position:relative;touch-action:pan-y;border-radius:6px}
.chart-host:focus-visible{outline:2px solid var(--amber);outline-offset:2px}
.chart-host svg{display:block;overflow:visible}
.chart-host text{font:12px 'Inter Variable',sans-serif;fill:#a4b6cb;font-variant-numeric:tabular-nums}
.chart-grid{stroke:#253343;stroke-width:1}
.chart-shade{fill:var(--amber);opacity:.09}
.chart-host text.chart-note{fill:#f4d3a1}
.chart-mark circle{fill:var(--amber);stroke:var(--ui-bg);stroke-width:2}
.chart-host .chart-mark text{fill:#e6edf6;font-size:12.5px;paint-order:stroke;stroke:var(--ui-bg);stroke-width:4px;stroke-linejoin:round}
.chart-mark.model circle{fill:var(--ui-bg);stroke:var(--cyan)}
.chart-host .chart-mark.model text{fill:#9fe6ea}
.chart-cursor path{stroke:#8ea3ba;stroke-width:1}
.chart-cursor circle{stroke:var(--ui-bg);stroke-width:2}
.chart-tip{position:absolute;top:8px;z-index:2;display:grid;gap:4px;padding:8px 11px;background:#0a141f;border:1px solid #3b5069;border-radius:7px;font-size:12px;color:var(--ui-text-muted);pointer-events:none;white-space:nowrap}
.chart-tip>span{display:flex;align-items:center;gap:7px}
.chart-tip b{margin-left:auto;padding-left:10px;font-weight:560;color:var(--ui-text-highlighted)}
</style>
