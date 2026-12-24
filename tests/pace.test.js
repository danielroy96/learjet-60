import test from 'node:test'
import assert from 'node:assert/strict'
import {createPace,steps} from '../src/pace.js'
import {say,reveal,put} from '../src/quietDom.js'

// Play for some seconds on a screen whose frame time depends on the resolution.
function play(pace,cost,seconds,from=0){
 let now=from,share=1
 while(now<from+seconds*1000){share=pace(now,true);now+=Math.max(1,Math.ceil(cost(share)/16.7))*16.7}
 return {now,share}
}
test('a fast screen keeps its full resolution',()=>{
 assert.equal(play(createPace(),()=>9,60).share,1)
})
test('a slow screen gives up pixels until frames arrive on time, and rests in full detail',()=>{
 const pace=createPace(),{now,share}=play(pace,k=>26*k*k,5)
 assert.ok(share<1&&26*share*share<16.7,'share '+share)
 assert.equal(pace(now,false),1)
 assert.equal(pace(now+5000,true),share)
})
test('resolution stays where fewer pixels do not help',()=>{
 const pace=createPace(),{share}=play(pace,()=>30,12)
 assert.equal(share,1)
})
test('one pause for loading does not lower the resolution',()=>{
 const pace=createPace();let now=0
 for(let i=0;i<600;i++){now+=i>60&&i<72?60:16.7;assert.equal(pace(now,true),1)}
})
test('nothing is measured while a view loads',()=>{
 const pace=createPace();let now=0
 for(let i=0;i<300;i++){now+=50;assert.equal(pace(now,null),1)}
})
test('the resolution returns after the load has gone',()=>{
 const pace=createPace(),{now,share}=play(pace,k=>24*k*k,5)
 assert.ok(share<1)
 assert.equal(play(pace,()=>8,90,now).share,steps[0])
})
test('readouts write to the page only when a value changes',()=>{
 let writes=0
 const node={nodeType:3,get data(){return this.v},set data(v){this.v=v;writes++},v:'12'}
 const el={firstChild:node,lastChild:node,get hidden(){return this.h},set hidden(v){this.h=v;writes++},h:false,style:{left:'4px'}}
 say(el,12);reveal(el,true);assert.equal(writes,0)
 say(el,'13');reveal(el,false);assert.equal(writes,2)
 assert.equal(node.data,'13');assert.equal(el.hidden,true)
 put(el,'left','5px');assert.equal(el.style.left,'5px')
})
