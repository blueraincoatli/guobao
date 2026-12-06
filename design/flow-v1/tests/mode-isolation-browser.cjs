'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),a=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE}),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.goto('http://127.0.0.1:'+a.port+'/index.html#home');await page.locator('[data-eh-mode="pvp"]').click();await page.locator('.setup-start').click();await page.waitForFunction(()=>Flow.state.setupSeat===1);
  await page.locator('[data-action="fighter"][data-id="lishan"]').click();await page.locator('.setup-presets summary').click();await page.locator('[data-action="deck"][data-id="rebuild"]').click();
  const expected=await page.evaluate(()=>{Flow.rememberSeat();return {fighter:Flow.state.lineups[1].fighter,cards:Flow.state.lineups[1].cards};});
  await page.locator('[data-action="home"]').click();await page.locator('[data-eh-route="practice"]').click();await page.locator('[data-lesson="wiring"]').click();await page.locator('#battle-back').waitFor();await page.locator('#battle-back').click();await page.locator('[data-practice-home]').click();await page.locator('[data-eh-mode="pvp"]').click();await page.locator('[data-action="seat"][data-seat="1"]').click();
  assert.deepEqual(await page.evaluate(()=>({fighter:Flow.state.fighter,cards:Flow.state.cards})),expected,'练习不能覆盖双人第二席配置');
  await page.reload();await page.locator('[data-action="seat"][data-seat="1"]').click();assert.deepEqual(await page.evaluate(()=>({fighter:Flow.state.fighter,cards:Flow.state.cards})),expected,'刷新仍保留第二席配置');assert.deepEqual(errors,[]);
  console.log(JSON.stringify({passed:true,checks:['第二席配置进入练习','练习返回后双人配置不变','刷新保留第二席角色与牌组'],errors}));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
