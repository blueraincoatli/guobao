'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),server=createServer({port:0}),a=await server.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE}),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 try{
  await page.goto('http://127.0.0.1:'+a.port+'/index.html#home');const before=await page.evaluate(()=>JSON.stringify(GuobaoProfile.campaign()));
  await page.locator('[data-eh-route="practice"]').click();await page.locator('[data-lesson="wiring"]').waitFor();
  for(const [id,cid,ti]of [['wiring','c01',6],['counter','c14',6],['recycle','r01',6]]){
   await page.locator('[data-lesson="'+id+'"]').click();await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.GuobaoLive?.getView()?.lesson);
   const frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
   const snapshot=await frame.evaluate(()=>JSON.stringify(GuobaoLive.getView().board));
   let hi=await frame.evaluate(cid=>GuobaoLive.getView().hand.indexOf(cid),cid);await frame.locator('[data-hand-index="'+hi+'"]').click();
   assert(await frame.evaluate(()=>!!BattlePreview.getState().preview));await frame.evaluate(()=>BattlePreview.clearSelection());assert.equal(await frame.evaluate(()=>JSON.stringify(GuobaoLive.getView().board)),snapshot);
   await frame.locator('[data-hand-index="'+hi+'"]').click();if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==ti)await frame.locator('[data-ti="'+ti+'"]').click();
   if(id==='recycle')await page.screenshot({path:path.join(__dirname,'../screenshots/lesson-recycle-preview.png'),fullPage:true});
   await frame.locator('.placement-ghost > .card-face').click();await frame.waitForFunction(()=>GuobaoLive.getView().lesson.completed);assert(await frame.evaluate(()=>GuobaoLive.getView().lesson.success));
   await frame.locator('[data-lesson-retry]').click();await frame.waitForFunction(()=>GuobaoLive.getView().phase==='playing');assert.equal(await frame.evaluate(()=>JSON.stringify(GuobaoLive.getView().board)),snapshot);
   await page.locator('#battle-back').click();await page.locator('[data-lesson="'+id+'"]').waitFor();
  }
  assert.equal(await page.evaluate(()=>JSON.stringify(GuobaoProfile.campaign())),before);assert.deepEqual(errors,[]);
  await page.setViewportSize({width:320,height:780});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));console.log(JSON.stringify({passed:true,checks:'三个真实练习的选牌/预演/取消/确认/成功/重试/返回，无成长存档变更，320px',errors}));
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
