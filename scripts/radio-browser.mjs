// The error-path test stays local. Pass --radio-stream to visual.mjs to
// exercise the reviewed public recording. Audio output is muted in both.
import assert from 'node:assert/strict'
import {exchanges} from '../src/radioTimeline.js'
const near=(x,y,err=1e-5)=>assert.ok(Math.abs(x-y)<err,x+' differs from '+y)

export async function inspectRadio(page,root,stream,snap=async()=>{}){
 const sources=[]
 const watch=r=>{if(r.url().startsWith('https://upload.wikimedia.org/'))sources.push(r.url())}
 page.on('request',watch)
 await page.addInitScript(()=>{
  window.audioActions=[]
  const connect=AudioNode.prototype.connect,start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop
  AudioNode.prototype.connect=function(to,...rest){
   if(to===this.context.destination){
    const mute=this.context.createGain()
    mute.gain.value=0
    connect.call(mute,to)
    return connect.call(this,mute,...rest)
   }
   return connect.call(this,to,...rest)
  }
  AudioBufferSourceNode.prototype.start=function(...args){
   window.audioActions.push(['start',this.context.currentTime,...args,this.playbackRate.value]);return start.apply(this,args)
  }
  AudioBufferSourceNode.prototype.stop=function(...args){
   window.audioActions.push(['stop',this.context.currentTime]);return stop.apply(this,args)
  }
 })
 const mask='https://upload.wikimedia.org/**'
 if(!stream)await page.route(mask,route=>route.fulfill({
  status:200,headers:{'access-control-allow-origin':'*'},contentType:'audio/mpeg',body:'replacement recording'
 }))
 await page.goto(root+'?atc#view=flight&t=64172.75',{waitUntil:'networkidle'})
 await page.locator('#atc-open').waitFor()
 for(const width of [1200,1051,891,801,620,451,431,420,414,390,381,375,355,320]){
  await page.setViewportSize({width,height:850})
  await page.waitForTimeout(140)
  const o=await page.evaluate(()=>{
   const b=s=>document.querySelector(s).getBoundingClientRect()
   return [document.documentElement.scrollWidth-innerWidth,b('.player').right-b('#atc-open').left,
    b('.transport [data-action=csv]').right-b('.transport').right]
  })
  assert.ok(o.every(n=>n<1),width+' transport overflow '+JSON.stringify(o))
 }
 const dialog=page.getByRole('dialog',{name:'Air traffic control audio'})
 const click=i=>page.click('[data-atc-play="'+i+'"]')
 await page.focus('#atc-open')
 await page.keyboard.press('Enter')
 await dialog.waitFor()
 await snap('radio-consent')
 assert.equal(sources.length,0)
 assert.match(await dialog.innerText(),/Distressing content/)
 await page.getByRole('slider',{name:'ATC volume'}).press('ArrowLeft')
 assert.equal(await dialog.locator('output').innerText(),'50%')
 await page.keyboard.press('Escape')
 await dialog.waitFor({state:'hidden'})
 await page.waitForFunction(()=>document.activeElement.id==='atc-open')
 assert.equal(sources.length,0)
 if(!stream){
  await page.click('#atc-open')
  await click(2)
  await dialog.locator('[role=alert]').waitFor()
  assert.equal(sources.length,2)
  assert.equal(await page.locator('#radio-status').count(),0)
  assert.equal(await page.getAttribute('#play','aria-label'),'Play')
  assert.deepEqual(await page.evaluate(()=>window.audioActions),[])
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  await page.unroute(mask)
  // Dismiss the player while a response is outstanding. A late result must
  // never enable audio in the background.
  let reply
  await page.route(mask,route=>{reply=()=>route.abort()})
  await page.click('#atc-open')
  const attempt=page.waitForRequest(mask)
  await click(0)
  await attempt
  await page.getByRole('button',{name:'Cancel'}).click()
  await dialog.waitFor({state:'hidden'})
  await reply()
  await page.unroute(mask)
  assert.equal(await page.locator('#radio-status').count(),0)
  assert.deepEqual(await page.evaluate(()=>window.audioActions),[])
 }else{
  await page.setViewportSize({width:1360,height:870})
  await page.click('.view [data-cam=cockpit]')
  await page.click('[data-radio-setup]')
  await dialog.waitFor()
  assert.equal(sources.length,0)
  await click(0)
  await page.locator('#radio-status').waitFor({timeout:30000})
  await page.waitForFunction(()=>document.querySelector('#radio-status')?.dataset.playing==='0'&&window.audioActions.length>=4)
  await snap('radio-first')
  await page.click('#play')
  const actions=()=>page.evaluate(()=>window.audioActions)
  const first=await actions()
  assert.equal(first.length,8)
  for(const [i,x] of exchanges.entries()){
   const [op,now,when,offset,duration,speed]=first[i]
   assert.equal(op,'start')
   assert.equal(first[i+4][0],'stop')
   near(when-now,(x.start-64079)+.025,.035)
   near(offset,x.from)
   near(duration,x.to-x.from)
   assert.equal(speed,1)
  }
  const loaded=sources.length
  assert.ok(loaded>=1&&loaded<=2)
  await page.click('#pilot-controls [data-pilot-time="64109"]')
  await page.click('#play')
  await page.waitForFunction(()=>window.audioActions.length>=11)
  await page.click('#radio-mute')
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'true')
  near((await actions())[8][3],54.8)
  await page.selectOption('.speed-control select','0.5')
  await page.waitForFunction(()=>document.querySelector('#radio-status').innerText.includes('Silent'))
  assert.equal((await actions()).at(-1)[0],'stop')
  await page.click('#radio-status')
  await click(2)
  await page.locator('#radio-status[data-playing="2"]').waitFor()
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'true')
  await page.click('#radio-mute')
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'false')
  assert.equal(await page.inputValue('.speed-control select'),'1')
  await page.click('#radio-skip')
  await page.locator('#radio-status[data-playing="3"]').waitFor()
  assert.match(await page.innerText('#clock'),/^12:49:0[2-9]/)
  await page.setViewportSize({width:390,height:870})
  await snap('radio-active')
  await page.click('#radio-off')
  assert.equal((await actions()).at(-1)[0],'stop')
  assert.equal(await page.locator('#radio-status').count(),0)
  assert.equal(sources.length,loaded)
  assert.doesNotMatch(page.url(),/([&#])(radio|atc|volume|listen)=/)
  await page.reload({waitUntil:'networkidle'})
  await page.locator('#atc-open').waitFor()
  assert.equal(sources.length,loaded)
  assert.equal(await page.locator('#radio-status').count(),0)
  assert.deepEqual(await actions(),[])
 }
 page.off('request',watch)
 await page.setViewportSize({width:1440,height:900})
 await page.goto(root,{waitUntil:'networkidle'})
 console.log(stream?'Four radio excerpts aligned at 1× with output muted':'No audio request before opt-in, changed recording rejected')
}
