'use strict';
const assert=require('node:assert/strict');

// 对本地静态包和公网域名使用同一个流程，从根网址开赛，避免只测开发服务器。
async function check3DEntry(browser,base){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
  const errors=[],loaded=new Set();
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    const url=new URL(response.url());
    if(url.origin!==new URL(base).origin)return;
    if(response.status()>=400)errors.push(response.status()+' '+url.pathname);
    else if(response.ok())loaded.add(url.pathname);
  });
  try{
    await page.goto(base+'/');
    const hosted=await page.locator('html[data-hosted]').count();
    await page.locator(hosted?'.boot-cover video':'.boot-cover canvas').waitFor();
    await page.waitForFunction(()=>document.querySelector('.boot-cover .boot-loading')?.hidden===true);
    const menu=page.frameLocator('#setup iframe');
    await menu.locator('[data-eh-mode="ai"]').click({timeout:90000});
    if(!hosted)assert.equal(await menu.locator('a[href="room.html"]').count(),0);
    const cards=menu.locator('#setup-pool .setup-device');
    await cards.first().waitFor();
    assert.equal(await cards.count(),48);
    await menu.locator('[data-action="start"]:visible').first().click();
    await page.locator('#local-opening').getByRole('button',{name:'确认出阵'}).click();
    await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.getView().phase==='playing',null,{timeout:90000});
    const widths=await page.evaluate(()=>[0,5,10].map(i=>{
      const corners=[...ThreeLab.tileCorners(i),...ThreeLab.tileCorners(i+4)];
      return Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x));
    }));
    assert(widths.every(w=>Math.abs(w-320)<1),'手机棋盘三排应等宽并横向展开');
    assert(loaded.has('/three-lab/runtime/scene.js'));
    if(hosted)assert(loaded.has('/compact/intro-portrait.mp4'));
    else for(const asset of ['foundry-radiance.webp','enclosure.webp','machining.webp','service-bay.jpg'])
      assert(loaded.has('/three-lab/assets/boot/'+asset),'开场资源未加载 '+asset);
    assert.deepEqual(errors,[]);
    return {widths,hand:await page.evaluate(()=>ThreeLab.getView().hand.length)};
  }finally{await page.close();}
}
module.exports={check3DEntry};
