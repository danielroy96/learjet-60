import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {readInput,coreData,names,sourcePath,gridBytes} from '../src/inputs.js'

test('all reconstruction inputs can be decoded as a single consistent revision',async()=>{
 const sample=Object.fromEntries(names.map(k=>[k,JSON.parse(readFileSync('public/'+sourcePath(k)))]))
 const data=await coreData(Response.json(sample))
 assert.equal(data['recovery-check'].groups.length,8)
 assert.equal(data.drift.scenarios.main.length,8)
 assert.equal(data.a9ab17.trace.at(-1)[0],64172.75)
 await assert.rejects(coreData(Response.json({...data,drift:null})),/Incomplete/)
})
test('network errors, HTML and short weather files are retried without reusing cached failures',async()=>{
 const calls=[],wait=[]
 const request=async (path,options)=>{
  calls.push([path,options.cache])
  switch(calls.length){
   case 1:throw new Error('Disconnected')
   case 2:return new Response('Missing',{status:404})
   case 3:return new Response('<html>old revision</html>')
   case 4:return new Response(new Uint8Array(256))
   default:return new Response(new Uint8Array(640*512))
  }
 }
 const bytes=await readInput('data/radar.bin',gridBytes,request,ms=>wait.push(ms))
 assert.equal(bytes.length,640*512)
 assert.equal(calls.length,5)
 assert.deepEqual(calls[0],['./data/radar.bin',undefined])
 assert.ok(calls.slice(1).every(([,cache])=>cache==='reload'))
 assert.equal(new Set(calls.map(c=>c[0])).size,5)
 assert.ok(calls.slice(1).every(([url])=>url.startsWith('./data/radar.bin?retry=')))
 assert.equal(wait.length,4)
 await assert.rejects(readInput('missing',coreData,async()=>new Response('bad json'),()=>{}),/Could not load missing/)
})
