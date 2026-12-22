<script setup>
import {computed,ref,watch} from 'vue'

// The replay controller and the study charts listen for one change event and
// read the id and value of its target. The trigger is a real button, so it can
// carry both. Long lists get a filter, short ones a plain menu.
defineOptions({inheritAttrs:false})
const props=defineProps({
 id:{type:String,required:true},
 label:String,accessibleName:String,
 value:[Number,String],
 items:{type:Array,required:true},
 group:Function,
 disabled:Boolean,
 size:{type:String,default:'sm'},
 onPick:Function
})
const current=ref(String(props.value))
watch(()=>props.value,value=>{current.value=String(value)},{flush:'sync'})
const name=computed(()=>props.accessibleName||props.label)
// The filtered menu opens from a plain button, whose name has to include the
// text on it. A combobox announces its value separately.
const buttonName=computed(()=>name.value+': '+(props.items.find(([id])=>String(id)===current.value)?.[1]??''))
const searchable=computed(()=>props.items.length>12)
const options=computed(()=>{
 const list=props.items.map(([id,label])=>({label:String(label),value:String(id),group:props.group?.(id)}))
 if(!props.group)return list
 const groups=new Map()
 for(const item of list){
  if(!groups.has(item.group))groups.set(item.group,[{type:'label',label:item.group}])
  groups.get(item.group).push(item)
 }
 return [...groups.values()]
})
// Opening the keyboard over a phone's list hides most of the choices.
const touch=matchMedia('(pointer:coarse)').matches
const control=ref(null)
function pick(value){
 if(value==null||value===current.value)return
 current.value=value
 const target=control.value.triggerRef
 target.value=value
 props.onPick?.(value)
 target.dispatchEvent(new Event('change',{bubbles:true}))
}
</script>

<template>
 <UFormField :label="label" class="replay-select" v-bind="$attrs">
  <USelectMenu v-if="searchable" ref="control" :id="id" :value="current" :aria-label="buttonName" :disabled="disabled"
   :model-value="current" value-key="value" :items="options" :size="size" color="secondary"
   :search-input="{placeholder:'Filter',autofocus:!touch}" class="w-full" :ui="{content:'replay-options'}"
   @update:model-value="pick">
   <template #item-label="{item}"><span :data-option="item.value">{{item.label}}</span></template>
  </USelectMenu>
  <USelect v-else ref="control" :id="id" :value="current" :aria-label="name" :disabled="disabled"
   :model-value="current" :items="options" :size="size" color="secondary" class="w-full"
   :ui="{content:'replay-options'}" @update:model-value="pick">
   <template #item-label="{item}"><span :data-option="item.value">{{item.label}}</span></template>
  </USelect>
 </UFormField>
</template>

<style>
.flight-ui .replay-select{min-width:0}
.flight-ui .replay-options{max-width:min(92vw,420px)}
</style>
