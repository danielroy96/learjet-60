// Test only the local production build in a throwaway browser context.
import {chromium,webkit} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
const server=await preview({preview:{host:'127.0.0.1',port:4193}})
const isWebkit=process.argv.includes('--webkit')
const browser=isWebkit?await webkit.launch({headless:true}):await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
let failures=[]
page.on('pageerror',err=>{if(!failures.length)console.log(err);failures.push(String(err))})
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,300))})
page.setDefaultTimeout(15000)
const prefix=isWebkit?'wk-':''
async function snap(name){
 await page.waitForTimeout(450)
 await page.screenshot({timeout:30000,path:'/tmp/lj-'+prefix+name+'.png'})
 console.log(name,await page.locator('body').evaluate(el=>[el.scrollWidth,el.scrollHeight,document.querySelector('#loading')?.hidden]))
}
try{
 await page.goto(server.resolvedUrls.local[0],{waitUntil:'networkidle'})
 await snap('desktop')
 assert.equal(await page.locator('#loading').isVisible(),false)
 if(process.argv.includes('--glide')){
  const click=s=>page.locator(s).first().click()
  await page.goto(server.resolvedUrls.local[0]+'#view=analysis&section=glide',{waitUntil:'networkidle'})
  await page.locator('#glide-test[open]').waitFor()
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900})
   for(const delay of [60,0,15]){
    await click('[data-glide="'+delay+'"]')
    for(const i of [0,3,6]){
     await page.locator('#glide-turn').fill(String(i))
     await page.locator('#glide-duration').fill(String(Math.min(i,5)))
     if(delay===15&&i===3)assert.match(await page.innerText('#glide-errors'),/77 m/)
    }
    assert.ok(await page.locator('#analysis').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Glide overflow at '+width)
   }
   await page.locator('#glide-results').evaluate(e=>e.scrollIntoView({block:'center'}))
   await snap('glide-'+width)
  }
  await page.setViewportSize({width:1440,height:900})
  await click('#glide-results [data-run="glide15"]')
  await page.waitForFunction(()=>document.querySelector('#sim-model')?.value==='glide15')
  await snap('glide-map')
  await click('[data-release="1"]')
  await click('[data-watch="1"]')
  await page.waitForFunction(()=>document.querySelector('#play')?.getAttribute('aria-label')==='Pause')
  await click('#play')
  await page.goto(server.resolvedUrls.local[0]+'#view=fragments&cam=follow&run=glide15&piece=5&t=64155',{waitUntil:'networkidle'})
  await snap('glide-follow')
  await page.goto(server.resolvedUrls.local[0]+'#view=flight',{waitUntil:'networkidle'})
 }
 if(process.argv.includes('--guide')){
  const go=async key=>{
   await page.goto(server.resolvedUrls.local[0]+'#view=analysis&section='+key,{waitUntil:'networkidle'})
   await page.locator('.guide').waitFor()
  }
  await go('wind')
  const visible=async s=>{
   await page.waitForTimeout(180)
   const a=await page.locator(s).first().boundingBox()
   const b=await page.locator('.guide').boundingBox()
   assert.ok(a.y>=b.y+b.height-3&&a.y<300,'Unexpected anchor position '+s+' '+JSON.stringify({a,b}))
  }
  for(const width of [1440,1052,800,390,320]){
   await page.setViewportSize({width,height:900})
   await go('elevator')
   await visible('#elevator-study')
   if(width>1050)await page.click('.guide [data-section="wind"]')
   else await page.selectOption('.guide select','wind')
   await visible('#wind-study')
   await page.selectOption('#wind-volume','1')
   await page.locator('#wind-height').fill('26')
   assert.match(await page.innerText('#wind-read'),/35,000 ft/)
   assert.match(await page.innerText('#wind-read'),/3.4 m\/s/)
   assert.ok(await page.locator('#analysis').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Analysis overflow '+width)
   await snap('wind-'+width)
   await go('weights')
   await visible('.limits-check:not(#glide-test)')
   await page.locator('.limits-map').waitFor()
   await go('quality')
   await visible('#receiver-check')
   await page.locator('.coverage-stats').waitFor()
   await go('radar')
   await visible('.radar-study')
  }
  await page.setViewportSize({width:1440,height:900})
  await page.goto(server.resolvedUrls.local[0]+'#view=flight',{waitUntil:'networkidle'})
 }
 if(process.argv.includes('--quality')){
  const click=s=>page.locator(s).first().click()
  await click('nav [data-page="analysis"]')
  await click('#receiver-check summary')
  for(const width of [1440,320]){
   await page.setViewportSize({width,height:900})
   for(const [i,median] of [[0,'9.1'],[1,'8.9'],[2,'7.6'],[3,'9.5']]){
    await click('[data-coverage="'+i+'"]')
    assert.ok((await page.innerText('.coverage-stats')).includes(median+' m'))
   }
   await page.locator('#receiver-check').evaluate(el=>el.scrollIntoView({block:'center'}))
   await snap('quality-'+width)
   assert.ok(await page.locator('#analysis').evaluate(e=>e.scrollWidth<=e.clientWidth+1))
  }
  await click('#receiver-check [data-seek="64165.64"]')
  await click('[data-action="sample"]')
  await click('.quality-details summary')
  await page.locator('.quality-details').evaluate(el=>el.scrollIntoView({block:'center'}))
  assert.match(await page.innerText('.quality-details'),/0 · unknown/)
  await snap('quality-detail')
  await click('[data-action="dismiss"]')
  const download=page.waitForEvent('download')
  await click('[data-action="csv"]')
  const stream=await (await download).createReadStream()
  let csv=''
  for await(const chunk of stream)csv+=chunk.toString()
  const lines=csv.split('\r\n').map(l=>l.split(','))
  assert.equal(lines.length,834)
  assert.equal(lines.at(-1)[lines[0].indexOf('extended_record_UTC')],'17:49:31.64')
  assert.equal(lines.at(-1)[lines[0].indexOf('record_nic')],'0')
  assert.ok(lines.every(l=>l.length===lines[0].length))
  await page.setViewportSize({width:1440,height:900})
  await page.reload({waitUntil:'networkidle'})
 }
 if(process.argv.includes('--limits')){
  const click=s=>page.locator(s).first().click()
  await click('nav [data-page="analysis"]')
  await click('.limits-check:not(#glide-test) summary')
  await page.locator('.limits-map').waitFor()
  const set=async v=>page.locator('#cap-index').evaluate((node,v)=>{node.value=v;node.dispatchEvent(new Event('input'))},v)
  for(const width of [1440,720,390,320]){
   await page.setViewportSize({width,height:920})
   for(const mode of ['crest','shared']){
    await click('[data-release-test="'+mode+'"]')
    for(const i of [0,1,2,3,4,5,6]){
     await set(i)
     const result=await page.innerText('#limit-result')
     if(i===2)assert.match(result,/No shared release/)
     if(i===3)assert.match(result,mode==='crest'?/10,767 m/:/180 m/)
     if(i===6)assert.match(result,mode==='crest'?/5,207 m/:/127 m/)
     assert.ok(await page.locator('#analysis').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Overflow at '+width+' '+mode+' '+i)
     if([320,1440].includes(width)&&[0,3,6].includes(i)){
      await page.locator('.limit-layout').evaluate(el=>el.scrollIntoView({block:'center'}))
      await snap('limits-'+mode+'-'+width+'-'+i)
     }
    }
   }
  }
  await set(3)
  await click('#limit-result [data-sim]')
  await page.waitForFunction(()=>document.querySelector('#sim-model').value==='latePair')
  await page.setViewportSize({width:1440,height:900})
  await page.goto(server.resolvedUrls.local[0]+'#view=flight&run=main',{waitUntil:'networkidle'})
  await page.locator('nav [data-page="flight"].active').waitFor()
 }
 if(process.argv.includes('--ranges')){
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:860})
   await page.goto(server.resolvedUrls.local[0]+'#view=flight&piece=1&t=64148&utc='+(width===390?1:0),{waitUntil:'networkidle'})
   await page.locator('.release-guide.compare .release-window').waitFor()
   await snap('range-press-'+width)
   assert.match(await page.innerText('.window-note'),/49:05.50.*49:10.75/)
   await page.click('.release-tip [data-spread]')
   assert.equal(await page.locator('.range-run[data-range-run]').count(),20)
   await page.selectOption('#range-piece','5')
   for(const size of ['wide','near','windows']){
    await page.click('[data-tolerance="'+size+'"]')
    await page.locator('.range-run.chosen .fit').waitFor()
    assert.ok(await page.locator('.dialog-inner').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Timing windows too wide')
   }
   await snap('range-view-'+width)
   await page.click('[data-range-run="west"]')
   await page.waitForFunction(()=>document.querySelector('#sim-model')?.value==='west')
   await page.click('#play')
   assert.equal(await page.inputValue('.speed-control select'),'0.25')
  }
  await page.setViewportSize({width:1440,height:900})
  await page.goto(server.resolvedUrls.local[0]+'#view=flight',{waitUntil:'networkidle'})
 }
 if(process.argv.includes('--releases')){
  const click=s=>page.locator(s).first().click()
  const choose=i=>click('[data-release="'+i+'"]')
  const aligned=async()=>{
   const labels=await page.locator('.release-strip > button').evaluateAll(nodes=>nodes.map(el=>{
    const {x,right}=el.getBoundingClientRect()
    return [x,right]
   }).sort((a,b)=>a[0]-b[0]))
   assert.equal(labels.length,9)
   for(let i=1;i<labels.length;i++)assert.ok(labels[i][0]>=labels[i-1][1]-.6,'Overlapping labels '+JSON.stringify(labels))
  }
  await aligned()
  await choose(5)
  await page.waitForFunction(()=>document.querySelector('#clock').textContent==='12:49:10.00')
  await snap('point')
  await click('[data-watch="5"]')
  await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label')==='Pause')
  await snap('watch')
  await click('#play')
  assert.equal(await page.inputValue('.speed-control select'),'0.25')
  await choose(6)
  await page.waitForFunction(()=>document.querySelector('#clock').textContent==='12:49:26.25')
  await click('[data-cam="orbit"]')
  await page.selectOption('#sim-model','earlyPair')
  await choose(1)
  await page.locator('.release-tip').getByText('Same time as group 5').waitFor()
  await snap('tie')
  assert.equal(await page.locator('.release-point.active').count(),2)
  const download=page.waitForEvent('download')
  await click('[data-action="modelCSV"]')
  const stream=await (await download).createReadStream()
  let text=''
  for await (const chunk of stream)text+=chunk.toString()
  assert.ok(text.split('\r\n').length>200)
  assert.match(text,/\nearlyPair,1,64094\.95,/)
  for(const width of [320,390,520,820,1360]){
   await page.setViewportSize({width,height:830})
   for(let size of ['short','long']){
    await click('[data-span="'+size+'"]')
    await page.waitForTimeout(175)
    await aligned()
   }
   if(width===320){
    await choose(5)
    await snap('point-m')
   }
  }
  await page.goto(server.resolvedUrls.local[0]+'#view=fragments&run=latePair&piece=5&t=64149.25',{waitUntil:'networkidle'})
  await page.waitForFunction(()=>document.querySelector('#sim-model').value==='latePair')
  assert.equal(await page.locator('.release-point.active').count(),2)
  await snap('linked')
  await click('nav [data-page="flight"]')
 }
 if(process.argv.includes('--records')){
  const click=sel=>page.locator(sel).first().click()
  const log=kind=>click('[data-weather-type="'+kind+'"]')
  await click('nav [data-page="analysis"]')
  await click('#clock-check summary')
  await click('[data-shift="-9.25"]')
  await page.locator('#calling').getByText('2,734',{exact:true}).waitFor()
  await page.locator('.timing-test').evaluate(el=>el.scrollIntoView())
  await snap('offset')
  await click('[data-shift="0"]')
  assert.ok((await page.locator('#calling').textContent()).includes('10,863'))
  const b=await page.locator('.beam-bars').textContent()
  assert.ok(b.includes('39,189 ft28.5')&&b.includes('11,681 ft47'))
  await click('.wx-study [data-observations="reports"]')
  await snap('pirep')
  await log('advisories')
  await snap('sigmet')
  await log('minutes')
  await snap('station')
  await page.locator('#station-time').fill('90')
  await page.waitForFunction(()=>document.querySelector('#station-metrics').textContent.includes('33 kt'))
  await page.setViewportSize({width:360,height:794})
  for(const k of ['minutes','observations','forecasts','advisories','reports']){
   await log(k)
   await snap('obs-'+k)
   assert.ok(await page.locator('.dialog-inner').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
  }
  await click('#weather-content [data-seek]')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.startsWith('12:45:00'))
  await page.locator('aside [data-observations="minutes"]').click()
  await page.waitForFunction(()=>document.querySelector('#wx-browser output').textContent.includes('17:45 UTC'))
  await click('[data-action="dismiss"]')
  await page.setViewportSize({width:1440,height:900})
  await click('nav [data-page="flight"]')
 }
 if(process.argv.includes('--pose')){
  const click=s=>page.locator(s).first().click()
  const go=async hash=>{await page.goto(server.resolvedUrls.local[0]+hash);await page.waitForTimeout(225)}
  await go('#view=flight&cam=follow&t=64143&roll=1')
  await click('#pose-mode')
  await page.locator('dialog').getByText('83° right',{exact:true}).first().waitFor()
  await snap('attitude')
  await click('[data-pose="track"]')
  await page.locator('#pose-mode').getByText('Flight path · No roll').waitFor()
  await click('#pose-mode');await click('[data-pose="roll"]')
  await snap('bank')
  for(const [piece,release] of [[1,64148],[5,64150],[7,64166.5]]){
   for(const dt of [-.5,.18,.5,2]){
    await go('#view=fragments&cam=follow&piece='+piece+'&t='+(release+dt))
    await snap('part-'+piece+'-'+dt)
   }
  }
  await go('#view=flight')
 }
 if(process.argv.includes('--radar')){
  const click=s=>page.locator(s).first().click()
  await click('nav [data-page="weather"]')
  await click('.view [data-cam="orbit"]')
  await snap('radar-slice')
  await click('aside [data-action="rays"]')
  await click('[data-radartime="64094.95"]')
  await snap('radar-crest')
  const cards=await page.locator('#ray-cards').textContent()
  assert.ok(cards.includes('74 s later')&&cards.includes('199 s earlier'))
  await page.locator('#ray-time').fill('63600')
  await click('#ray-jump button')
  await page.waitForFunction(()=>document.querySelector('#chart').getAttribute('aria-valuemin')==='63600')
  await snap('radar-wide')
  await click('[data-range="3"]')
  await click('aside [data-action="rays"]')
  await click('[data-radartime="64172.75"]')
  await page.setViewportSize({width:340,height:800})
  await snap('radar-phone')
  await click('#ray-jump button')
  await snap('radar-end')
  await page.setViewportSize({width:1440,height:900})
  await click('nav [data-page="analysis"]')
  await page.locator('.radar-study').evaluate(el=>el.scrollIntoView())
  await snap('radar-study')
  await click('nav [data-page="flight"]')
 }
 if(process.argv.includes('--all')){
 for(let name of ['weather','site','aircraft','analysis','flight']){
  await page.click('nav [data-page="'+name+'"]')
  await snap(name)
  if(name==='site'){
   await page.click('.view [data-close="true"]')
   await page.waitForTimeout(800);await snap('local')
   await page.click('.view [data-cam="street"]');await snap('road')
   await page.click('[data-action="groundCompare"]')
   await page.click('[data-slope-time="5"]')
   assert.equal(await page.textContent('#ground-slope .angle'),'67.9°')
   await snap('slope')
   await page.click('[data-action="dismiss"]')
   await page.click('.view [data-cam="top"]');await snap('survey')
  }
 }
 await page.setViewportSize({width:1280,height:720});await snap('small')
 await page.setViewportSize({width:390,height:844});await snap('mobile')
 }
 if(process.argv.includes('--model')){
  const click=sel=>page.locator(sel).first().click()
  await click('nav [data-page="fragments"]')
  await page.locator('#part-readout').waitFor()
  await snap('fragments')
  await click('[data-cam="top"]')
  await snap('model-top')
  await click('[data-piece="5"].piece-row')
  await click('[data-cam="follow"]')
  await snap('model-release')
  await click('[data-action="next"]')
  await snap('model-part')
  await click('[data-cam="orbit"]')
  await click('[data-span="long"]')
  const bounds=await page.locator('#chart').boundingBox()
  await page.mouse.click(bounds.x+bounds.width*.43,bounds.y+bounds.height/2)
  await snap('model-late')
  await click('aside .piece-row[data-piece="1"]')
  await click('[data-trial="touch"]')
  await snap('model-landed')
  await page.selectOption('#sim-model','fixed20')
  await snap('model-alternative')
  await click('[data-action="modelNotes"]')
  await snap('model-notes')
  await click('[data-action="dismiss"]')
  await click('nav [data-page="flight"]')
  await page.setViewportSize({width:390,height:844})
  await click('nav [data-page="fragments"]')
  await snap('model-m')
  await page.setViewportSize({width:1440,height:900})
  await click('nav [data-page="flight"]')
  await snap('model-exit')
  await click('nav [data-page="analysis"]')
  await snap('sequence')
  await page.locator('#elevator-study').evaluate(el=>el.scrollIntoView())
  await click('[data-miss="suite"]');await snap('comparison')
  await click('[data-run="earlyPair"]')
  await snap('early')
  await page.selectOption('#sim-model','latePair')
  await snap('late')
  await click('nav [data-page="analysis"]')
  await page.locator('#aero-plot').evaluate(el=>el.parentElement.scrollIntoView())
  await snap('q')
  await click('nav [data-page="flight"]')
 }
 if(process.argv.includes('--flow')){
  const click=selector=>page.locator(selector).first().click()
  const action=name=>click('[data-action="'+name+'"]')
  await page.setViewportSize({width:1360,height:820})
  await click('#clock')
  await page.fill('#go-time','12:49:32.30')
  await snap('records')
  await click('[data-mode="ground"]')
  await snap('taxi')
  await click('[data-mode="replay"]')
  await page.fill('#go-time','12:49:32.29')
  await click('#snap')
  await click('#jump button')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='900')
  await click('#clock')
  await click('#snap')
  await page.fill('#go-time','124846.43')
  await click('#jump button')
  await click('[data-range="0"]')
  await snap('full')
  await click('[data-range="1"]');await snap('fl')
  await click('[data-range="2"]');await snap('five')
  await click('[data-range="3"]')
  await click('[data-cam="follow"]');await snap('follow')
  await click('[data-cam="orbit"]')
  const chart=await page.locator('#chart').boundingBox()
  await page.mouse.move(chart.x+chart.width/3,chart.y+20)
  await page.mouse.down();await page.mouse.move(chart.x+chart.width-1,chart.y+30,{steps:5});await page.mouse.up()
  await page.locator('#geo').getByText('325',{exact:true}).waitFor()
  await snap('end')
  await action('back')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='900')
  await action('next');await action('sample');await snap('sample')
  await click('dialog [data-source="track"]')
  await page.fill('.source-summary input','GNSS')
  await snap('sources');await action('dismiss')
  await click('button[data-action="utc"]')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.startsWith('17:49:32'))
  await action('play')
  await page.waitForFunction(()=>document.querySelector('#clock').textContent.startsWith('17:48'))
  await action('play')
  await action('layers')
  await click('[data-check="points"]')
  await click('[data-check="debris"]')
  await click('[data-layer="radar"]')
  await snap('layers')
  await action('layers')
  await click('nav [data-page="weather"]')
  await click('aside [data-layer="infrared"]')
  await snap('infrared')
  await click('nav [data-page="site"]')
  await click('.view [data-close="false"]')
  await click('aside [data-part="5"]')
  await click('aside [data-component="elevator"]');await snap('highlight')
  await click('nav [data-page="analysis"]')
  await click('[data-series="rate"]')
  await snap('rate')
  await click('#calc [data-seek]')
  await page.waitForFunction(()=>document.querySelector('#geo').textContent==='5,073')
  for(let width of [320,390,768,820,960,1024,1280,1600]){
   await page.setViewportSize({width,height:820})
   for(let name of ['flight','fragments','weather','site','aircraft','analysis']){
    await click('nav [data-page="'+name+'"]')
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('body,header,main,#timeline,.chart-head,.transport,.panel-link,aside,.scroll-pad,.report')].filter(o=>o.clientWidth&&o.scrollWidth>o.clientWidth+2).map(o=>[o.className||o.tagName,o.scrollWidth-o.clientWidth]))
    if(overflow.length)console.log('Overflow',width,name,overflow)
    if(width===390)await snap('m-'+name)
   }
  }
 }
 assert.deepEqual(failures,[])
}finally{await browser.close();server.httpServer.close()}
