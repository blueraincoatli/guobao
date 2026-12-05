'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE}),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto('http://127.0.0.1:'+a.port+'/battle/index.html');await page.waitForFunction(()=>GuobaoLive.getView());await page.clock.install();
  await page.evaluate(()=>{GuobaoLive.start({mode:'pvp',seed:19});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();});
  const action=await page.evaluate(()=>{const v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,0,v.hand[hi],ti))return {type:'place',hi,ti};});
  assert(await page.evaluate(a=>GuobaoLive.act(a),action));assert.equal(await page.locator('#fighter-left').getAttribute('data-reaction'),'install');assert.equal(await page.locator('#fighter-left .public-rig [data-count="1"]').count(),1);
  await page.clock.runFor(1400);assert.equal(await page.locator('#fighter-left').getAttribute('data-reaction'),null);
  await page.evaluate(()=>{GuobaoLive.reveal();GuobaoLive.act({type:'pass'});GuobaoLive.reveal();GuobaoLive.act({type:'pass'});});
  assert(await page.locator('.finale-banner').isVisible());assert.equal(await page.locator('#fighter-left').getAttribute('data-finale'),'win');assert.equal(await page.locator('#fighter-right').getAttribute('data-finale'),'lose');
  await page.locator('.finale-banner button').click({force:true});await page.screenshot({path:path.join(__dirname,'../screenshots/finale-win.png'),fullPage:true});assert(await page.locator('.live-result').isVisible());assert((await page.locator('.live-result-box>strong').innerText()).includes(':'));
  await page.evaluate(()=>{GuobaoLive.start({mode:'pvp',seed:20,reducedMotion:true});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'pass'});GuobaoLive.reveal();GuobaoLive.act({type:'pass'});});await page.clock.runFor(1);
  assert(await page.locator('.live-result').isVisible());assert.equal(await page.locator('#fighter-left').getAttribute('data-finale'),'draw');assert.equal(await page.locator('#fighter-right').getAttribute('data-finale'),'draw');assert.equal(await page.locator('#fighter-left .fighter-art').evaluate(e=>getComputedStyle(e).animationName),'none');
  await page.evaluate(()=>GuobaoLive.start({mode:'ai',practice:'recycle'}));assert.equal(await page.locator('#fighter-left').getAttribute('data-finale'),null);await page.evaluate(()=>GuobaoLive.act({type:'place',hi:0,ti:6}));assert.equal(await page.locator('#fighter-left').getAttribute('data-reaction'),'remove');await page.clock.runFor(1400);
  await page.setViewportSize({width:320,height:780});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);
  console.log(JSON.stringify({passed:true,checks:['真实安装/出招/动画恢复','胜负姿态和跳过','减少动态平局即时结算','重新开局清除旧表现','真实献祭拆除','320px无溢出'],errors}));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
