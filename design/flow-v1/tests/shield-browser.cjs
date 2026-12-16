'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../../.cache/mobile-qa/node_modules/playwright');
const {createServer}=require('../server.cjs');
(async()=>{
  const server=createServer({host:'127.0.0.1',port:0}),addr=await server.listen(),origin='http://127.0.0.1:'+addr.port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  const out=path.resolve(__dirname,'../../../.cache/shield-checks');
  fs.mkdirSync(out,{recursive:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|THREE\./i.test(m.text()))errors.push(m.text());});
  const snap=name=>page.screenshot({path:path.join(out,name+'.png')});
  try{
    await page.goto(origin+'/three-lab/index.html?scenario=surge');
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    const badge=page.locator('[data-block-tile="2"]');
    for(const [mode,width,height] of [['no-preference',1440,900],['reduce',390,844]]){
      await page.emulateMedia({reducedMotion:mode});await page.setViewportSize({width,height});
      await page.evaluate(()=>ThreeLab.start('surge'));
      await page.waitForFunction(()=>!ThreeLab.energyAudit().board.pending);
      assert.equal(await badge.count(),0);await snap('idle-'+width);
      await page.evaluate(()=>{ThreeLab.select(1);ThreeLab.pick(6);});
      await page.waitForFunction(()=>!ThreeLab.energyAudit().board.pending);
      await snap('preview-'+width);
      assert.match(await badge.innerText(),/抵挡 2/);
      assert.match(await page.locator('#status').textContent(),/上路屏蔽装甲抵挡 2 点伤害/);
      assert.equal(await page.evaluate(()=>ThreeLab.getPreview().board[2].card.power),3);
      await page.evaluate(()=>ThreeLab.cancel());assert.equal(await badge.count(),0);
      const visible=await page.evaluate(()=>{ThreeLab.select(1);ThreeLab.pick(6);ThreeLab.commit();return document.querySelector('[data-block-tile="2"]')?.dataset.phase;});
      assert.equal(visible,'commit');
      if(width===1440){await page.waitForTimeout(225);await snap('impact');}
      await page.locator('#ending:visible').waitFor();
      assert.equal(await badge.count(),0);
      assert.deepEqual(await page.evaluate(()=>ThreeLab.getView().result.total),[7,6]);
    }
    await page.setViewportSize({width:1280,height:800});
    await page.goto(origin+'/battle/index.html');await page.waitForFunction(()=>window.GuobaoLive?.getView());
    await page.evaluate(()=>GuobaoLive.start({mode:'ai',practice:'surge'}));
    await page.locator('[data-hand-index="1"]').click();
    const lost=await page.locator('.effect-floater.is-loss').evaluateAll(labels=>labels.map(label=>{
      const slot=document.querySelector('[data-ti="'+label.dataset.effectTile+'"]').getBoundingClientRect();
      const rect=label.getBoundingClientRect();
      return rect.top>=slot.top && rect.bottom<=slot.bottom ? label.dataset.effectTile : 'overflow';
    }));
    assert.deepEqual(lost,['7','12']);
    await snap('2d');assert.equal(await page.locator('[data-ti="2"].has-shield .effect-cell-overlay').textContent(),'屏蔽生效');
    assert.deepEqual(errors,[]);console.log('盾牌常驻、预演抵挡、取消、确认、手机减少动态、2D 提示和 7 比 6 结算通过');
  }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
