'use strict';
const assert=require('node:assert/strict');

async function verifyLoading(browser,origin){
  const entry=origin+'/three-lab/index.html';
  const context=await browser.newContext({reducedMotion:'reduce',viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  try{
    const page=await context.newPage();
    const requested=[];
    page.on('request',req=>requested.push(new URL(req.url()).pathname));
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    await page.route('**/cards-v3/c01.webp',async route=>{await gate;await route.continue();});
    await page.route('**/cards-v3/c33.webp',route=>route.abort());
    await page.goto(entry+'?scenario=wiring',{waitUntil:'domcontentloaded'});
    const menu=page.frameLocator('#setup iframe');
    await page.locator('#battle-loading').waitFor({state:'hidden',timeout:60000});
    const first=page.locator('#hand [data-hi="0"]');
    assert(await first.isEnabled());await first.click();
    assert(await page.evaluate(()=>ThreeLab.pick(6)));
    assert(!requested.some(url=>url.endsWith('/c33.webp')));
    release();
    await page.unrouteAll({behavior:'wait'});
    await page.route('**/cards-v3/c01.webp',route=>route.abort());
    await page.reload();
    await page.locator('#battle-loading').waitFor({state:'hidden'});
    await page.locator('#quick-settings').click();
    await page.locator('#retry-art').waitFor();
    await page.unrouteAll({behavior:'wait'});await page.locator('#retry-art').click();
    await page.locator('#retry-art').waitFor({state:'hidden'});
    await page.waitForFunction(()=>['guobao-card-fetch:c01','guobao-card-decode:c01','guobao-webgl-first-frame'].every(name=>performance.getEntriesByName(name,'measure').length>0));
    await page.locator('#lab-settings summary').click();
    await first.click();assert(await page.evaluate(()=>ThreeLab.pick(6)));
    await page.locator('#confirm').click();await page.locator('#ending').waitFor();
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.goto(entry+'?intro=1');
    await page.waitForFunction(()=>document.querySelector('.boot-loading')?.hidden===true,{},{timeout:60000});
    assert(await page.locator('.boot-cover canvas').evaluate(c=>c.width*c.height<720*960+2000));
    await page.locator('.boot-cover button').click();
    await menu.locator('[data-eh-mode="ai"]').waitFor();
    console.log('实时开场、跳过、慢加载进度、失败重试与手机开局通过');
  }finally{await context.close();}
}
module.exports={verifyLoading};
