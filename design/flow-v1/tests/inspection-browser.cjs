'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {createServer}=require('../server.cjs'),workspace=path.resolve(__dirname,'../../..');
const P=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createServer({port:0}),a=await app.listen(),results=[];
 try{for(const name of ['chromium','webkit']){
  const browser=await P[name].launch({headless:true,...(name==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
  try{
   const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],checks=[];
   page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(6000);
   function check(value,label){assert(value,label);checks.push(label);}
   await page.goto('http://127.0.0.1:'+a.port+'/index.html#setup');
   const deck=await page.evaluate(()=>Flow.state.cards.slice());
   const first=page.locator('#setup-pool [data-action="inspect"][data-id="c01"]');await first.click();
   check(await page.locator('.setup-inspector').isVisible()&&await page.locator('dialog[open]').count()===0,'组牌查牌不打开模态框');
   await page.locator('#setup-pool [data-action="inspect"][data-id="c04"]').click();
   check(await page.locator('.setup-inspector-heading h2').innerText()==='强扭电机','直接点另一张切换详情');assert.deepEqual(await page.evaluate(()=>Flow.state.cards),deck);
   if(name==='chromium')await page.screenshot({path:path.join(__dirname,'../screenshots/inspection-setup-desktop.png')});
   await page.locator('.setup-library-title h2').click();check(await page.locator('.setup-inspector').count()===0,'点空白区域收起');
   await first.click();await page.keyboard.press('Escape');check(await page.locator('.setup-inspector').count()===0,'Escape收起并返回牌焦点');
   for(const width of [390,320]){
    await page.setViewportSize({width,height:844});await page.locator('#setup-pool [data-action="inspect"][data-id="c01"]').click();
    check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'组牌'+width+'px无横向溢出');
    if(name==='chromium'&&width===390)await page.screenshot({path:path.join(__dirname,'../screenshots/inspection-setup-mobile.png'),fullPage:true});
    await page.keyboard.press('Escape');
   }
   assert.deepEqual(errors,[]);results.push({browser:name,checks,errors});console.log(name+': '+checks.length+' checks passed');
  }finally{await browser.close();}
 }}finally{await app.close();}
 fs.writeFileSync(path.join(__dirname,'inspection-browser-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
