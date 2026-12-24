import test from 'node:test'
import assert from 'node:assert/strict'
import {createPace,steps} from '../src/pace.js'
import {say,reveal,put} from '../src/quietDom.js'
import {boxOf,holesIn,packIndex,inset} from '../src/nestedGround.js'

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
test('a scene that grows heavier returns to fewer pixels after a trial at full resolution',()=>{
 const pace=createPace(),light=play(pace,()=>23,1)
 // Now 50 ms at full resolution and 33 ms at the lowest.
 const {share}=play(pace,k=>20+30*k*k,20,light.now)
 assert.equal(share,steps.at(-1))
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

test('ground squares hidden by a finer photograph are left out, and no others',()=>{
 const columns=10,rows=8,box=[0,0,10,8],whole=new Uint32Array(6*columns*rows).map((_,i)=>i)
 const covers=[[2.5,1,6.2,4],[5,3,9,7.5],[-3,-3,-1,-1]],holes=holesIn(box,columns,rows,covers)
 const out=whole.slice(),n=packIndex(whole,out,columns,rows,holes)
 const kept=new Set(Array.from(out.subarray(0,n)).map(i=>Math.floor(i/6)))
 assert.equal(n,6*kept.size)
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
  const hidden=covers.some(([w,a,e,s])=>i>=w&&i+1<=e&&j>=a&&j+1<=s)
  assert.equal(kept.has(j*columns+i),!hidden,i+','+j)
 }
 assert.equal(packIndex(whole,out,columns,rows,[]),whole.length)
 assert.deepEqual(out,whole)
 assert.deepEqual(inset([0,0,10,20],.1),[1,2,9,18])
 assert.deepEqual(boxOf({geometry:{parameters:{width:4,height:2}},position:{x:1,z:5}}),[-1,4,3,6])
})
