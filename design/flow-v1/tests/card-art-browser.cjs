'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('../server.cjs'),root=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createServer({port:0}),address=await app.listen(),base='http://127.0.0.1:'+address.port;
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),results=[];
 try{for(const profile of [{name:'desktop',viewport:{width:1440,height:960}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true},{name:'ipad',viewport:{width:1024,height:768},isMobile:true,hasTouch:true}]){
  const {name,...options}=profile,context=await browser.newContext(options),page=await context.newPage(),errors=[],missing=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400&&r.url().includes('/cards-v3/'))missing.push(r.url());});
  try{
   await page.goto(base+'/index.html#setup');await page.locator('#setup-pool').waitFor();
   const cards=await page.evaluate(async()=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=384;const ctx=canvas.getContext('2d'),out=[];
    for(const c of FlowData.cards){const img=new Image();img.src=c.art;await img.decode();ctx.clearRect(0,0,384,384);ctx.drawImage(img,0,0);out.push({id:c.id,src:c.art,size:[img.naturalWidth,img.naturalHeight],cornerAlpha:ctx.getImageData(0,0,1,1).data[3]});}return out;
   });
   assert.equal(cards.length,48);assert.equal(new Set(cards.map(c=>c.src)).size,48);for(const c of cards){assert.equal(c.src,'assets/cards-v3/'+c.id+'.webp');assert.deepEqual(c.size,[384,384]);assert.equal(c.cornerAlpha,0);}
   await page.locator('#setup-pool [data-action="inspect"][data-id="c14"]').click();
   const setup=await page.locator('.setup-card-art img').evaluateAll(imgs=>imgs.map(i=>i.getAttribute('src')));assert(setup.length);assert(setup.every(src=>src.startsWith('assets/cards-v3/')));
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(__dirname,'../screenshots/card-art-setup-'+name+'.png'),fullPage:true});
   await page.goto(base+'/battle/index.html');await page.waitForFunction(()=>window.GuobaoLive?.getView());await page.evaluate(()=>GuobaoLive.start({mode:'ai',practice:'recycle'}));
   await page.waitForFunction(()=>document.querySelector('[data-hand-index="0"] img')?.getAttribute('src')==='../assets/cards-v3/r01.webp');
   assert.equal(await page.locator('[data-ti="5"] .field-card img').getAttribute('src'),'../assets/cards-v3/c33.webp');
   await page.locator('[data-hand-index="0"]').click();await page.locator('[data-ti="6"]').click();await page.screenshot({path:path.join(__dirname,'../screenshots/card-art-battle-'+name+'.png'),fullPage:true});
   await page.locator('#placement-ghost').click();await page.waitForFunction(()=>GuobaoLive.getView().board[6].card?.cid==='r01');
   assert.equal(await page.locator('[data-ti="6"] .field-card img').getAttribute('src'),'../assets/cards-v3/r01.webp');assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);results.push({name,cards:cards.length,checks:['48张独立新图载入且透明背景正常','牌库与详情使用新图','手牌/棋盘/预演及真实部署使用新图','无横向溢出或脚本/素材错误'],errors,missing});console.log(name+': passed');
  }finally{await context.close();}
 }}finally{await browser.close();await app.close();}
 fs.writeFileSync(path.join(__dirname,'card-art-browser-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
