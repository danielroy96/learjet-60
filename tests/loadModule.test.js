import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {load,restart,reloadKey,reloadGap} from '../src/loadModule.js'

const page=(stored=null)=>{
 const kept=new Map(stored==null?[]:[[reloadKey,String(stored)]]),visited=[]
 return {visited,kept,location:{href:'https://example.test/?atc=1#view=flight',replace:url=>visited.push(url)},
  sessionStorage:{getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)}}
}
const online=async()=>({ok:true})

test('a missing file is requested again until it arrives',async()=>{
 const waits=[]
 let tries=0
 const module=await load(async()=>{if(++tries<3)throw new Error('404');return 'scene'},async ms=>waits.push(ms))
 assert.equal(module,'scene')
 assert.deepEqual(waits,[300,1000])
 tries=0
 await assert.rejects(load(async()=>{tries++;throw new Error('gone')},async()=>{}),/gone/)
 assert.equal(tries,4)
})

test('the page reloads once and keeps its view',async()=>{
 const p=page()
 assert.equal(await restart('#view=site&t=64172.75',p,online),true)
 const url=new URL(p.visited[0])
 assert.equal(url.hash,'#view=site&t=64172.75')
 assert.equal(url.searchParams.get('atc'),'1')
 assert.ok(url.searchParams.has('retry-build'))
 assert.equal(await restart('#view=site',p,online),false)
 assert.equal(p.visited.length,1)
 assert.equal(await restart('#view=site',page(Date.now()-reloadGap-1),online),true)
})

test('it stays on the page without a connection or without storage',async()=>{
 const p=page()
 assert.equal(await restart('#',p,async()=>{throw new Error('offline')}),false)
 assert.equal(await restart('#',p,async()=>({ok:false})),false)
 assert.equal(p.kept.size,0)
 const closed={...page(),sessionStorage:{getItem(){throw new Error('blocked')}}}
 assert.equal(await restart('#',closed,online),false)
 assert.equal(p.visited.length+closed.visited.length,0)
})

test('the first page shares the same guard',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
 assert.ok(html.includes("'"+reloadKey+"'")&&html.includes('<'+reloadGap))
})
