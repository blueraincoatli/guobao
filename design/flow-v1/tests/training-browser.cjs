'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'../../../.cache/mobile-qa/node_modules/playwright');
const {createServer}=require('../server.cjs');
(async()=>{
  const server=createServer({host:'127.0.0.1',port:0}),addr=await server.listen(),origin='http://127.0.0.1:'+addr.port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  const page=await browser.newPage({viewport:{width:1366,height:768},reducedMotion:'reduce'}),errors=[];
  const out=path.resolve(__dirname,'../../../.cache/training-checks');
  fs.mkdirSync(out,{recursive:true});page.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(15000);
  const snap=async name=>page.screenshot({path:path.join(out,name+'.png')});
  const ui=page.frameLocator('#setup iframe');
  try{
    await page.goto(origin+'/three-lab/index.html?menu=home');
    await ui.locator('[data-eh-route=practice]').click();
    await ui.locator('[data-topic=puzzle]').click();
    await snap('puzzles');
    const ledger=()=>page.evaluate(()=>JSON.stringify(GuobaoProfile.campaign()));
    const initial=JSON.parse(await ledger());
    await ui.locator('[data-lesson=margin]').click();
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    for(const [id,hi,ti,scores] of [['margin',0,1,[9,9]],['margin',1,1,[10,9]],['salvage',0,6,[7,6]],['surge',1,6,[7,6]]]){
      if(await page.evaluate(()=>ThreeLab.getView().lesson.id)!==id)await page.evaluate(id=>ThreeLab.start(id),id);
      await page.evaluate(([hi,ti])=>{ThreeLab.select(hi);ThreeLab.pick(ti);ThreeLab.commit();},[hi,ti]);
      await page.locator('#ending:visible').waitFor();
      const result=await page.evaluate(()=>ThreeLab.getView());
      assert.deepEqual(result.result.total,scores);assert.equal(result.lesson.success,scores[0]>scores[1]);
      assert.equal(await page.locator('#ending-breakdown .score-row').count(),3);
      if(id==='margin'&&hi===0){await snap('draw');await page.locator('#ending-again').click();}
    }
    assert.match(await page.locator('#ending-record').innerText(),/屏蔽装甲/);
    const before=await ledger();
    const rewarded=JSON.parse(before);
    assert.deepEqual(rewarded.transactions.pop(),{id:'training:puzzle',dust:0,cards:['c26']});
    assert.deepEqual(rewarded,initial);
    await page.locator('#ending-edit').click();
    assert.match(await ui.locator('.training-prize').innerText(),/已领取/);
    await ui.locator('[data-topic=map]').click();
    await snap('maps');
    for(const width of [390,320]){
      await page.setViewportSize({width,height:800});
      assert(await ui.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await snap('maps-'+width);
    }
    await page.setViewportSize({width:1366,height:768});
    await ui.locator('[data-training-slot]').selectOption('starter');
    await ui.locator('[data-lesson=reactor]').click();
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    const map=await page.evaluate(()=>ThreeLab.getView());
    assert.equal(map.trainingMap.id,'reactor');assert.equal(map.board[6].pawns,3);
    assert.equal(map.fighters[1],'lishan');assert.equal(map.hand.length,5);
    await snap('reactor');
    for(let i=0;i<25;i++){
      await page.waitForFunction(()=>{const v=ThreeLab.getView();return v.phase==='ended'||v.phase==='playing'&&!v.turn;});
      if(await page.evaluate(()=>ThreeLab.getView().phase==='ended'))break;
      await page.locator('#pass').click();
    }
    await page.locator('#ending:visible').waitFor();
    assert.equal(await ledger(),before);
    await page.locator('#ending-again').click();
    assert.equal(await page.evaluate(()=>ThreeLab.getView().trainingMap.id),'reactor');
    await page.goto(origin+'/index.html#practice');
    await page.locator('[data-topic=puzzle]').click();
    await page.locator('[data-lesson=surge]').click();
    const frame=page.frameLocator('.battle-route iframe');
    await frame.locator('[data-hand-index="1"]').click();
    await frame.locator('.placement-ghost>.card-face').click();
    await frame.locator('[data-lesson-retry]').waitFor();
    assert.match(await frame.locator('.live-result-box').innerText(),/7 : 6/);
    await page.locator('#battle-back').click();
    await page.locator('[data-topic=map]').click();await page.locator('[data-lesson=divide]').click();
    await frame.locator('[data-hand-index="0"]').waitFor();
    assert.equal(await frame.locator('body').evaluate(()=>GuobaoLive.getView().trainingMap.id),'divide');
    assert.equal(await ledger(),before);assert.deepEqual(errors,[]);console.log('3D训练场、三道残局与平局重试、电脑地图结算重开、手机宽度、2D入口与档案隔离通过');
  }catch(e){await snap('failure');throw e;}finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
