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
    await page.goto(entry);
    const menu=page.frameLocator('#setup iframe');
    await menu.locator('[data-eh-mode="ai"]').click();
    await menu.locator('[data-action="start"]:visible').first().click();
    const curtain=page.locator('#battle-loading');
    await curtain.waitFor();
    await page.waitForFunction(()=>document.querySelector('#battle-loading progress').value>0);
    assert.match(await curtain.innerText(),/准备卡面与字体/);
    assert(await page.locator('#lab').evaluate(n=>n.inert));
    release();
    await curtain.waitFor({state:'hidden',timeout:60000});
    assert(await page.locator('#hand [data-hi]').first().isEnabled());
    assert(!requested.some(url=>/\/assets\/parts-[^/]+\.png$/.test(url)));
    assert(!requested.some(url=>url.includes('/assets/boot/')));
    await page.route('**/cards-v3/c01.webp',route=>route.abort());
    await page.goto(entry+'?scenario=wiring');
    await page.locator('#reload-game').waitFor();
    assert.match(await page.locator('#fallback-message').innerText(),/卡面载入失败/);
    await page.unrouteAll({behavior:'wait'});
    await page.locator('#reload-game').click();
    await page.locator('#battle-loading').waitFor({state:'hidden',timeout:60000});
    await page.waitForFunction(()=>window.ThreeLab?.getView()?.lesson?.id==='wiring');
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
