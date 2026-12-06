'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE}),page=await browser.newPage({viewport:{width:320,height:780}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 try{
  await page.addInitScript(()=>{if(!localStorage.getItem('recovery-test-seeded')){localStorage.setItem('guobao_campaign_v1','{truncated');localStorage.setItem('recovery-test-seeded','1');}});
  await page.goto('http://127.0.0.1:'+address.port+'/index.html#home');await page.locator('[data-eh-mode="ai"]').waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_campaign_v1')),'{truncated');
  await page.locator('[data-eh-route="challenge"]').click();await page.locator('[data-recovery-message]').waitFor();assert((await page.locator('[data-recovery-message]').innerText()).includes('原文已保留'));
  const downloadPromise=page.waitForEvent('download');await page.locator('[data-recovery-export]').click();const download=await downloadPromise,exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'));assert.equal(exported.campaignRaw,'{truncated');
  await page.locator('[data-recovery-free]').click();await page.locator('.setup-page').waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_campaign_v1')),'{truncated');
  await page.evaluate(()=>Flow.go('challenge'));await page.locator('[data-recovery-import]').waitFor({state:'attached'});await page.locator('[data-recovery-import]').setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(exported))});await page.waitForFunction(()=>document.querySelector('[data-recovery-message]').textContent.includes('损坏原文'));
  const good=await page.evaluate(()=>{const b=JSON.parse(GuobaoProfile.backup());b.campaign=GuobaoCampaign.migrate({dust:320,owned:GuobaoCampaign.starter,deck:GuobaoCampaign.starter});delete b.campaignRaw;return b;});
  await page.locator('[data-recovery-import]').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(good))});await page.locator('[data-challenge="0"]').waitFor();assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),320);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_campaign_recovery_v1'))[0].raw),'{truncated');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));assert.deepEqual(errors,[]);console.log(JSON.stringify({passed:true,checks:['损坏档案仍进首页','恢复页导出原文','全卡自由试玩可进入','坏备份拒绝且好备份恢复','320px无溢出'],errors}));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
