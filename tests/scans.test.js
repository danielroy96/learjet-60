import test from 'node:test'
import assert from 'node:assert/strict'
import {scanAt,prepareScan} from '../src/scans.js'
import {surfaceKey} from '../src/baseMap.js'
import {scanTimes,scanNames} from '../src/data.js'

test('radar and infrared maps switch at observation times, with no image before coverage',()=>{
 for(const [layer,names,times] of [['radar',scanNames,scanTimes],['infrared',['ir0','ir1'],[63677,63977]]]){
  const s={page:'weather',layer}
  assert.equal(scanAt({...s,t:times[0]-.01}),null)
  for(const [i,t] of times.entries()){
   assert.equal(scanAt({...s,t:t-.01})?.key,names[i-1])
   assert.deepEqual(scanAt({...s,t}),{key:names[i],time:t})
   assert.equal(scanAt({...s,page:'flight',t:t+1}).key,names[i])
   assert.equal(scanAt({...s,page:'site',t}),null)
  }
 }
})

test('an ordinary flight, satellite and MRMS views do not request other weather imagery',()=>{
 const data={}
 for(const [page,layer] of [['flight','none'],['analysis','radar'],['weather','visible'],['weather','mrms'],['fragments','radar']]){
  prepareScan(data,{page,layer,t:64100},assert.fail,assert.fail)
  assert.equal(data.scan,null)
 }
})

test('switching a map while a file loads never displays an old scan under a new label',async()=>{
 const data={},s={page:'weather',layer:'radar',t:64100}
 const pending=new Map()
 const load=path=>new Promise(resolve=>{
  assert.equal(pending.has(path),false)
  pending.set(path,resolve)
 })
 let draws=0
 const prepare=()=>prepareScan(data,s,()=>draws++,load)
 prepare()
 const first=data.scan
 assert.equal(surfaceKey(s,data),null)
 prepare()
 assert.equal(data.scan,first)
 s.layer='infrared'
 prepare()
 const infrared=data.scan
 pending.get('data/ir1.bin')(new Int8Array([20]))
 await infrared.ready
 assert.equal(surfaceKey(s,data),'ir1')
 assert.equal(draws,1)
 pending.get('data/radar.bin')(new Int8Array([15]))
 await first.ready
 assert.equal(draws,1)
 assert.equal(surfaceKey(s,data),'ir1')
 assert.equal(data.scan.values[0],20)
 s.layer='radar'
 assert.equal(surfaceKey(s,data),null)
 prepare()
 assert.equal(surfaceKey(s,data),'radar')
 assert.equal(data.scan.values[0],15)
 assert.equal(pending.size,2)
})

test('failure keeps the selected overlay empty, with one new attempt after a retry',async()=>{
 const data={},s={page:'flight',layer:'radar',t:64100}
 let attempts=0
 const request=()=>prepareScan(data,s,()=>{},async()=>{
  if(++attempts===1)throw new Error('Unavailable')
  return new Int8Array(640*512)
 })
 request()
 await data.scan.ready
 assert.ok(data.scan.failed)
 request()
 assert.equal(attempts,1)
 assert.equal(surfaceKey(s,data),null)
 data.scan=null
 request()
 await data.scan.ready
 assert.equal(attempts,2)
 assert.equal(surfaceKey(s,data),'radar')
})
