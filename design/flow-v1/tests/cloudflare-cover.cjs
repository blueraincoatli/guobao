'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname,'../../..');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const origin = new URL(process.argv.slice(2).find(arg=>!arg.startsWith('--')) || 'http://127.0.0.1:18977').origin;
const options = {viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'no-preference'};

(async()=>{
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader']
  });
  try{
    const errors=[];
    const page=await browser.newPage(options);
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',res=>{if(res.status()>=400 && !res.url().endsWith('favicon.ico'))errors.push(res.url());});
    page.setDefaultTimeout(60000);
    const menu=page.frameLocator('#setup iframe');
    if(process.argv.includes('--buffer')){
      await page.route('**/intro-portrait.mp4',async route=>{
        await new Promise(resolve=>setTimeout(resolve,2500));
        await route.continue();
      });
    }
    if(process.argv.includes('--slow')){
      const session=await page.context().newCDPSession(page);
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:500000,uploadThroughput:150000});
    }
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden);
    assert.equal(await page.locator('.boot-cover video').count(),1);
    await page.waitForTimeout(2100);
    await page.screenshot({path:path.join(root,'.cache/intro-playing.png')});
    await menu.locator('[data-online-match]').waitFor();
    const times=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])));
    console.log(times);
    assert(times['guobao-intro-closed']-times['guobao-intro-playing']>=6900);
    for(const name of ['guobao-menu-ready','guobao-hand-previews','guobao-webgl-start']){
      assert(times[name]<times['guobao-intro-closed'],name+' should occur during the intro');
    }
    await page.waitForFunction(()=>performance.getEntriesByName('guobao-graphics-prepared').length>0);
    await page.evaluate(()=>{window.originalBoard=document.querySelector('#viewport canvas');});
    await menu.locator('[data-online-match]').click();
    await menu.locator('#create').click();
    await menu.locator('[data-action=start]:visible').first().waitFor();
    await page.waitForFunction(()=>performance.getEntriesByType('measure').some(m=>m.name.startsWith('guobao-card-decode:')));
    assert(await page.evaluate(()=>window.originalBoard && window.originalBoard===document.querySelector('#viewport canvas')));
    assert.equal(await page.locator('#viewport canvas:not(.fighter-light-field)').count(),1);
    assert.equal(await page.locator('.console-canvas').count(),1);
    assert.equal(await page.evaluate(()=>performance.getEntriesByName('guobao-hand-previews').length),1);
    assert.equal(await page.evaluate(()=>performance.getEntriesByName('guobao-webgl-start').length),1);
    await page.goto(origin+'/three-lab/index.html?menu=home');
    await menu.locator('[data-online-match]').waitFor();
    assert.equal(await page.locator('.boot-cover').count(),0);
    assert.deepEqual(errors,[]);
    await page.close();

    const early=await browser.newPage(options);
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    await early.route('**/intro-portrait.mp4',async route=>{await gate;await route.continue().catch(()=>{});});
    await early.goto(origin+'/',{waitUntil:'commit'});
    await early.locator('.boot-cover button').click({timeout:5000});
    await early.frameLocator('#setup iframe').locator('[data-online-match]').waitFor({timeout:3000});
    assert.equal(await early.locator('.boot-cover').count(),0);
    release();
    await early.unrouteAll({behavior:'wait'});
    // 已看过的旧标签打开新标签时，浏览器会把同源 sessionStorage 复制过去。
    await early.evaluate(()=>sessionStorage.setItem('guobao_three_boot_seen','1'));
    const newTab=early.waitForEvent('popup');
    await early.evaluate(url=>{window.open(url,'_blank');},origin+'/');
    const child=await newTab;
    await child.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden);
    assert.equal(await child.evaluate(()=>sessionStorage.getItem('guobao_three_boot_seen')),'1');
    await child.locator('.boot-cover button').click();
    await child.close();
    await early.bringToFront();
    await early.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await early.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden);
    await early.locator('.boot-cover button').click();
    await early.evaluate(()=>sessionStorage.removeItem('guobao_three_boot_seen'));
    let requested=false;
    early.on('request',req=>{if(req.url().includes('/intro-'))requested=true;});
    await early.reload({waitUntil:'domcontentloaded'});
    await early.frameLocator('#setup iframe').locator('[data-online-match]').waitFor();
    assert.equal(await early.locator('.boot-cover').count(),0);
    assert(!requested,'刷新不应再次下载开场视频');
    await early.close();
    if(process.argv.includes('--buffer')){
      const retry=await browser.newPage(options);
      await retry.route('**/intro-portrait.mp4',route=>route.abort());
      await retry.goto(origin+'/',{waitUntil:'domcontentloaded'});
      await retry.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden);
      await retry.waitForFunction(()=>document.querySelector('.boot-cover video')?.currentTime>.3);
      assert(await retry.locator('.boot-cover video').evaluate(v=>v.currentSrc.startsWith('blob:') && v.videoWidth>0),
        '正常视频不可用时应改播轻量版');
      await retry.locator('.boot-cover button').click();
      await retry.frameLocator('#setup iframe').locator('[data-online-match]').waitFor();
      assert.equal(await retry.evaluate(()=>sessionStorage.getItem('guobao_three_boot_seen')),null);
      await retry.unrouteAll();
      await retry.goto(origin+'/',{waitUntil:'domcontentloaded'});
      await retry.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden);
      await retry.close();
      const stalled=await browser.newPage(options);
      await stalled.route('**/intro*.mp4',route=>route.abort());
      await stalled.goto(origin+'/',{waitUntil:'domcontentloaded'});
      const tryAgain=stalled.getByRole('button',{name:'开场加载较慢，点击重试'});
      await tryAgain.waitFor({timeout:10000});
      assert.equal(await stalled.locator('#setup[open]').count(),0);
      await stalled.unrouteAll();
      await tryAgain.click();
      await stalled.waitForFunction(()=>document.querySelector('.boot-cover video')?.currentTime>.3);
      await stalled.close();
    }
    console.log('封面播放、卡图预载、跨页面复用、再次进入与弱网跳过通过');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
