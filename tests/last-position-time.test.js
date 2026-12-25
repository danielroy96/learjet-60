import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const out=read('public/data/last-position-time.json')
const trace=read('public/data/a9ab17.json')
const rows=trace.trace.map(r=>({t:(trace.timestamp+r[0])%86400,lat:r[1],lon:r[2],gs:r[4],h:r[10]})).filter(r=>r.t>=64143&&r.h!=null)
const end=rows.at(-1),check=out.speed_check

test('the difference is the one published in the time check',()=>{
 assert.equal(+end.t.toFixed(2),64172.75)
 assert.equal(end.h,325)
 assert.equal(out.difference_s,9.25)
})
test('positions and reported speeds need the time on the stamps',()=>{
 let need=0
 for(let i=1;i<rows.length;i++){
  const [a,b]=[rows[i-1],rows[i]]
  const n=(b.lat-a.lat)*110800,e=(b.lon-a.lon)*111320*Math.cos((a.lat+b.lat)/2*Math.PI/180)
  need+=Math.hypot(n,e)/((a.gs+b.gs)/2*.514444)
 }
 assert.ok(Math.abs(need-check.needed_s)<.01)
 assert.ok(Math.abs(check.missing_s)<1)
 assert.ok(Math.abs(check.last_10_s_missing_s)<1)
 assert.ok(Math.max(...check.earlier_range_s.map(Math.abs))<1)
})
test('the method finds a hidden gap in made-up data',()=>{
 assert.ok(Math.abs(check.synthetic_none_s)<.3)
 assert.ok(Math.abs(check.synthetic_hidden_9_25_s-9.25)<.3)
})
test('a late stamp on the last fix alone cannot give 50,000 ft/min',()=>{
 for(const w of out.descent_fpm.windows){
  assert.ok(w.last_fix_moved<50000,`${w.s}`)
  if(w.s<=20)assert.ok(w.archive>50000,`${w.s}`)
 }
 assert.ok(out.descent_fpm.comment_to_archive_end>50000)
 assert.ok(out.descent_fpm.comment_to_report_end<30000)
})
test('one-digit changes are common among wrong seconds',()=>{
 const digits=out.one_digit.values
 assert.ok(digits.includes(42))
 assert.equal(digits.length/out.one_digit.later_seconds,1/3)
})
