// The error-path test stays local. Pass --radio-stream to visual.mjs to
// exercise the reviewed public recording. Audio output is muted in both.
import assert from 'node:assert/strict'
import {exchanges,playbackStart,replayTime,segments} from '../src/radioTimeline.js'
import {pick,valueOf} from './controls.mjs'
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
 const warning=page.getByRole('dialog',{name:'Content warning'})
 const playing=page.locator('#play[aria-label=Pause]')
 const start=async tag=>{
  await page.goto(root+'?atc-'+tag+'#view=flight&t=64109.25',{waitUntil:'networkidle'})
  await page.locator('#play').waitFor()
 }
 await start('silent')
 const before=await page.textContent('#clock')
 await page.keyboard.press('Space')
 await warning.waitFor()
 await snap('radio-warning')
 assert.match(await warning.innerText(),/distressing/)
 assert.equal(await page.textContent('#clock'),before)
 assert.equal(sources.length,0)
 await page.keyboard.press('Escape')
 await warning.waitFor({state:'hidden'})
 assert.equal(await page.getAttribute('#play','aria-label'),'Play')
 await page.setViewportSize({width:320,height:720})
 await page.click('#play')
 await warning.waitFor()
 await snap('radio-mobile')
 await warning.getByRole('button',{name:'Play muted'}).click()
 await playing.waitFor()
 await page.waitForFunction(t=>document.querySelector('#clock').textContent!==t,before)
 await playing.click()
 await page.reload({waitUntil:'networkidle'})
 await page.click('#play')
 await playing.click()
 assert.equal(sources.length,0)
 assert.deepEqual(await page.evaluate(()=>window.audioActions),[])
 await page.click('#atc-open')
 await page.getByRole('button',{name:'Play with ATC audio'}).waitFor()
 await page.keyboard.press('Escape')
 await page.getByRole('dialog').waitFor({state:'hidden'})
 await page.evaluate(()=>localStorage.removeItem('n722bd.atc.volume'))
 await start('sound')
 await page.click('#play')
 await warning.getByRole('button',{name:'Play with ATC audio'}).click()
 if(stream){
  await page.locator('#radio-status[data-playing="2"]').waitFor()
  await playing.click()
  near(replayTime(await page.evaluate(()=>window.audioActions[0][3])),64109.25)
  await start('return')
  await page.click('#play')
  await page.locator('#radio-status[data-playing="2"]').waitFor()
  await page.click('#radio-mute')
  await page.reload({waitUntil:'networkidle'})
  const requests=sources.length
  await page.click('#play')
  await playing.click()
  assert.equal(sources.length,requests)
 }else{
  await page.waitForFunction(()=>document.querySelector('[data-slot=viewport]').textContent.includes('ATC unavailable'))
  await playing.click()
  assert.equal(sources.length,2)
  assert.deepEqual(await page.evaluate(()=>window.audioActions),[])
  // Switching to mute while the recording is pending must start immediately.
  let abort
  const hold=route=>{abort=()=>route.abort()}
  await page.route(mask,hold)
  const pending=page.waitForRequest(mask)
  await page.click('#play')
  await pending
  await page.locator('#radio-controls').getByRole('button',{name:'Play muted'}).click()
  await abort()
  await page.unroute(mask,hold)
  await page.waitForFunction(t=>document.querySelector('#clock').textContent!==t,await page.textContent('#clock'))
  await playing.click()
  assert.deepEqual(await page.evaluate(()=>window.audioActions),[])
  assert.equal(await page.locator('#radio-status').count(),0)
 }
 await page.evaluate(()=>localStorage.removeItem('n722bd.atc.volume'))
 sources.length=0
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
  await page.waitForFunction(()=>document.querySelector('#radio-status')?.dataset.playing==='0'&&window.audioActions.length>=7)
  await snap('radio-first')
  await page.click('#play')
  const actions=()=>page.evaluate(()=>window.audioActions)
  const first=await actions()
  assert.equal(first.length,14)
  for(const [i,x] of segments.entries()){
   const [op,now,when,offset,duration,speed]=first[i]
   assert.equal(op,'start')
   assert.equal(first[i+7][0],'stop')
   near(when-now,(x.start-playbackStart(exchanges[0]))+.025,.035)
   near(offset,x.from)
   near(duration,x.to-x.from)
   assert.equal(speed,1)
  }
  const loaded=sources.length
  assert.ok(loaded>=1&&loaded<=2)
  await page.click('#pilot-controls [data-pilot-time="64109"]')
  await page.click('#play')
  await page.waitForFunction(()=>window.audioActions.length>=20)
  await page.click('#radio-mute')
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'true')
  near(replayTime((await actions())[14][3]),64109)
  await pick(page,'#play-speed','0.5')
  await page.waitForFunction(()=>document.querySelector('#radio-status').innerText.includes('Silent'))
  assert.equal((await actions()).at(-1)[0],'stop')
  await page.click('#radio-status')
  await click(3)
  await page.locator('#radio-status[data-playing="3"]').waitFor()
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'true')
  await page.click('#radio-mute')
  assert.equal(await page.getAttribute('#radio-mute','aria-pressed'),'false')
  assert.equal(await valueOf(page,'#play-speed'),'1')
  await page.click('#radio-skip')
  await page.locator('#radio-status[data-playing="4"]').waitFor()
  assert.match(await page.innerText('#clock'),/^12:48:5[3-9]/)
  // The last calls outlast the flight clock, then end without a restart.
  await page.click('#radio-status')
  await click(7)
  await page.waitForFunction(()=>document.querySelector('#play').getAttribute('aria-label')==='Play'&&document.querySelector('#clock').textContent.startsWith('12:49:33'))
  await page.locator('#radio-status[data-playing="7"]').waitFor()
  assert.doesNotMatch(await page.innerText('#radio-status'),/Paused/)
  await page.waitForTimeout(2500)
  assert.equal(await page.getAttribute('#radio-status','data-playing'),'7')
  await snap('radio-after')
  assert.notEqual((await actions()).at(-1)[0],'stop')
  await page.click('#radio-status')
  assert.equal((await actions()).at(-1)[0],'stop')
  await click(5)
  await page.locator('#radio-status[data-playing="5"]').waitFor()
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
 console.log(stream?'Whole radio clip aligned at 1× with output muted':'No audio request before opt-in, changed recording rejected')
}
