import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const record=JSON.parse(readFileSync('public/data/elevator-records.json','utf8'))
const note=readFileSync('docs/elevator-records.md','utf8')
const {annual,candidateCodes,examples}=record
const count=values=>values.reduce((total,n)=>total+n,0)
const url=year=>record.source.replace('{year}',year)

test('the annual SDR screen reconciles row counts and preserves the reviewed model snapshot',()=>{
 assert.deepEqual([record.make,record.model],['LEAR','60LEAR'])
 assert.deepEqual(annual.map(y=>y.year),Array.from({length:34},(_,i)=>1993+i))
 assert.ok(annual.every(y=>y.rows>0&&y.rows>=y.modelRows&&y.modelRows>=y.candidateIds.length))
 assert.equal(count(annual.map(y=>y.rows)),record.rows)
 assert.equal(count(annual.map(y=>y.modelRows)),record.modelRows)
 const ids=annual.flatMap(y=>y.candidateIds)
 assert.equal(ids.length,record.candidateRows)
 assert.equal(new Set(ids).size,ids.length)
 assert.ok(ids.every(id=>/^[A-Z0-9]+$/.test(id)))
 assert.deepEqual([record.rows,record.modelRows,record.candidateRows],[1784478,794,105])
 assert.equal(record.modelSha256,'8a8a5feed85494a24839d719d137e804a0cf0b76fc63a3b90882743ff48973cc')
})

test('broad system codes and additional text matches account for every candidate',()=>{
 const codes=Object.entries(candidateCodes)
 assert.equal(count(Object.values(candidateCodes)),record.candidateRows)
 const totals=['22','27','55'].map(prefix=>count(codes.filter(([key])=>key.startsWith(prefix)).map(([,n])=>n)))
 assert.deepEqual(totals,[8,25,9])
 assert.equal(record.candidateRows-count(totals),63)
 assert.ok(!codes.some(([key])=>/^(273[01]|552[0-4]|5552)$/.test(key)))
 // The historical cable reference was filed as a fuel system discrepancy.
 assert.ok(annual.find(y=>y.year===1995).candidateIds.includes('95ZZZX1747'))
 assert.ok(candidateCodes['2820']>0)
})

test('stabilizer trim and autopilot pitch servo examples belong to separate aircraft',()=>{
 assert.deepEqual(examples,[
  {id:'G41A2025122800836',fileYear:2025,date:'2025-12-25',registration:'N975LV',serialField:'60127',jasc:'2740'},
  {id:'2026FA0000063',fileYear:2026,date:'2026-01-23',registration:'N420KV',serialField:'60197',jasc:'2210'}
 ])
 assert.equal(url(2026),'https://external.apic4e.faa.gov/sdrs/retrieve/SDR-2026.csv')
 for(const {id,fileYear,jasc} of examples){
  assert.ok(annual.find(y=>y.year===fileYear).candidateIds.includes(id))
  assert.ok(candidateCodes[jasc]>0)
  assert.ok(note.includes('['+id+']('+url(fileYear)+')'))
 }
 assert.ok(annual.at(-1).candidateIds.includes('2026F00142'))
 assert.ok(note.includes('[July 7, 2026 filing, 2026F00142]('+url(2026)+')'))
})
