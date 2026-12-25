import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const {cases,repeat,sites}=read('public/data/position-error.json')
const shared=read('public/data/shared-release.json').cases
const OVERSPEED=64119,main=cases.main.first
const all=Object.values(cases),kind=k=>all.filter(c=>c.case[0]===k)

test('the plotted case matches the published estimate',()=>{
 shared.main.first.forEach((v,i)=>assert.ok(Math.abs(main[i]-v)<=1,`${i}`))
 assert.equal(sites.length,8)
})
test('every planned case is stored',()=>{
 assert.equal(all.length,159)
 for(const [k,n] of [['shift',48],['stretch',6],['turn',8],['site',96]])assert.equal(kind(k).length,n,k)
})
test('separate runs agree',()=>{
 for(const c of all)if(c.first)assert.ok(Math.abs(c.each[0][1]-c.each[1][1])<(c.strain>1.3?8:3),c.case.join(' '))
 for(const [k,c] of Object.entries(repeat))assert.ok(Math.abs(c.first[1]-cases[k].first[1])<2.1,k)
})
test('an error of 500 m leaves the first release within 5 s',()=>{
 for(const c of all)if(['shift','site'].includes(c.case[0])&&c.case.at(-2)===500)assert.ok(Math.abs(c.first[1]-main[1])<5,c.case.join(' '))
})
test('no comparison score is given where the bridge between two fits is unreliable',()=>{
 for(const c of all)if(c.first)assert.equal(c.fit===null,c.strain>1.5,c.case.join(' '))
})
