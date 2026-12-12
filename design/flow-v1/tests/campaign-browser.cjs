'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),server=createServer({port:0}),address=await server.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],checks=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 const url='http://127.0.0.1:'+address.port+'/index.html';
 try{
  await page.goto(url+'#home');await page.evaluate(()=>{localStorage.setItem('starlane_save_v1',JSON.stringify({owned:GuobaoCampaign.starter,dust:500,deck:GuobaoCampaign.starter,wins:{},firstWin:{}}));localStorage.removeItem('guobao_campaign_v1');});await page.reload();
  await page.locator('[data-eh-route="challenge"]').click();await page.locator('[data-challenge]').first().waitFor();assert.equal(await page.locator('[data-challenge]').count(),4);
  await page.locator('[data-challenge="2"]').click();await page.locator('#setup-saved-deck').waitFor();assert.equal(await page.locator('#setup-saved-deck option').count(),7);
  await page.locator('[data-save-deck]').click();await page.locator('[name=name]').fill('夜巡小队');await page.getByRole('button',{name:'保存并使用'}).click();
  assert.equal(await page.locator('.setup-equipped-heading h2').innerText(),'夜巡小队');assert(await page.locator('[data-focus="pool-add-c33"]').isDisabled());
  await page.locator('.setup-start').click();await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow?.GuobaoLive?.getView());
  const frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
  assert.equal(await frame.evaluate(()=>GuobaoLive.getView().fighters[1]),'youzhun');
  await page.clock.install();await frame.locator('[data-live-action="ready"]').click();
  for(let n=0;n<90;n++){
   if(await page.evaluate(()=>Flow.getRoute()==='result'))break;
   const action=await frame.evaluate(()=>{const v=GuobaoLive.getView();if(v.phase==='playing'&&v.turn===0)return GuobaoEngine.analyzeAction(v,0,v.hand).action;return null;});
   if(action)assert(await frame.evaluate(a=>GuobaoLive.act(a),action));
   await page.clock.runFor(2300);
  }
  assert.equal(await page.evaluate(()=>Flow.getRoute()),'result');const reward=await page.evaluate(()=>Flow.state.result.reward);assert(reward&&reward.dust>0);checks.push('真实征战完整结算与发奖');
  const balance=await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign()));await page.evaluate(()=>Flow.go('result'));await page.clock.runFor(50);assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),balance);
  await page.reload();await page.locator('.result-scoreboard').waitFor();assert.deepEqual(await page.evaluate(()=>Flow.state.result.reward),reward);assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),balance);
  assert(await page.evaluate(()=>Flow.state.mode==='ai'&&Flow.state.campaign&&Flow.buildConfig().fighters[1]==='youzhun'));checks.push('刷新保留结算/奖励/征战对手且不重复发奖');
  await page.locator('[data-result-route="collection"]').click();await page.locator('[data-buy="c33"]').click();assert((await page.locator('.campaign-notice').innerText()).includes('余烬回收核'));await page.locator('[data-pack]').click();assert((await page.locator('.campaign-notice').innerText()).includes('获得'));checks.push('兑换与开包');
  await page.reload();assert((await page.locator('[data-buy="c33"]').innerText()).includes('已解锁'));await page.evaluate(()=>Flow.go('challenge'));await page.clock.runFor(50);await page.locator('[data-challenge="0"]').click();assert.equal(await page.locator('.setup-equipped-heading h2').innerText(),'夜巡小队');checks.push('刷新保留收藏与命名槽');
  await page.locator('[data-campaign-home]').count();await page.evaluate(()=>Flow.go('home'));await page.clock.runFor(50);await page.locator('[data-eh-mode="pvp"]').click();assert(await page.locator('[data-focus="pool-add-c33"]').isEnabled()===false); // 满15张时先移除，再验证不受收藏限制。
  await page.locator('[data-focus="deck-remove-c01"]').click();assert(await page.locator('[data-focus="pool-add-u02"]').isEnabled());checks.push('全卡自由试玩保留');
  await page.setViewportSize({width:320,height:780});await page.evaluate(()=>Flow.go('challenge'));await page.clock.runFor(100);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(__dirname,'../screenshots/campaign-mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(__dirname,'campaign-browser-results.json'),JSON.stringify({passed:true,checks,errors,reward},null,2));console.log(JSON.stringify({passed:true,checks,reward}));
 }finally{await browser.close();await server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
