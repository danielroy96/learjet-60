// After npm run build, export a single, paginated edition of the two live
// documents with the default time, five-second window and EST time zone.
import {preview} from 'vite'
import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {studyPages} from '../src/studyMetrics.js'

const server=await preview({preview:{host:'127.0.0.1',port:4199}})
let browser
try{
 browser=await chromium.launch({channel:'chrome',headless:true})
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(server.resolvedUrls.local[0]+'#view=analysis&section=report',{waitUntil:'networkidle'})
 await page.waitForSelector('#independent-report[open]')
 await page.evaluate(async()=>{
  document.title='N722BD | Independent study of flight path and in-flight separation'
  document.querySelectorAll('.paper').forEach(el=>{
   el.open=true
   el.classList.add('printing')
  })
  document.body.classList.add('study-print')
  await document.fonts.load('20px "STIX Two Math"')
  await document.fonts.ready
 })
 assert.equal(await page.locator('#calculation-record .formula math').count(),27)
 assert.equal(await page.locator('#independent-report .formula math').count(),4)
 assert.equal(await page.locator('#study-files .paper-sheet').count(),studyPages)
 assert.equal(await page.locator('.projected-motion svg').count(),5)
 assert.deepEqual(errors,[])
 const bytes=await page.pdf({printBackground:true,format:'A4',tagged:true,outline:true,
  displayHeaderFooter:true,headerTemplate:'<span></span>',
  footerTemplate:'<div style="width:100%;margin:0 17mm;font:9px Arial;color:#475569;display:flex;justify-content:space-between"><span>learjet60.danroy.uk &nbsp; / &nbsp; N722BD &nbsp; / &nbsp; Independent analysis of preliminary evidence</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>'})
 const pages=bytes.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length
 assert.equal(pages,studyPages,'Review the report pagination before publishing it.')
 writeFileSync('public/N722BD-study.pdf',bytes)
 console.log('Wrote public/N722BD-study.pdf',bytes.length,'bytes')
}finally{
 await browser?.close()
 server.httpServer.close()
}
