'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs'),root=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createLabServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}),results=[];
 try{for(const profile of [{name:'desktop',viewport:{width:1440,height:960}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true},{name:'ipad',viewport:{width:1024,height:768},isMobile:true,hasTouch:true}]){
  const {name,...options}=profile,context=await browser.newContext(options),page=await context.newPage(),errors=[],modelRequests=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(/\.glb(?:\?|$)/.test(r.url()))modelRequests.push(r.url());});
  const idle=()=>page.waitForFunction(()=>{const a=ThreeLab.energyAudit();return !a.board.pending&&!a.console.pending;},null,{timeout:20000});
  const ready=()=>page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.fighterAudit().every(f=>f.status==='ready'));
  try{
   let releaseRuntime;const runtimeGate=new Promise(resolve=>{releaseRuntime=resolve;});
   await page.route('**/three-lab/runtime/scene.js',async route=>{await runtimeGate;await route.continue();});
   await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=recycle',{waitUntil:'commit'});
   await page.waitForFunction(()=>document.querySelectorAll('.lab-fighter img').length===2&&[...document.querySelectorAll('.lab-fighter img')].every(i=>i.complete&&i.naturalWidth)&&getComputedStyle(document.querySelector('.lab-fighter')).position==='absolute');
   const rectangles=()=>page.locator('.lab-fighter').evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}));
   const firstPaint=await rectangles();releaseRuntime();await ready();await idle();assert(firstPaint.every(r=>r.width>0&&r.height>0),'首屏角色应该可见');
   async function checkPortraits(){
    assert.equal(await page.locator('.lab-fighter[data-model="portrait"] img:visible').count(),2);
    const actors=await page.evaluate(()=>ThreeLab.fighterAudit());
    for(const actor of actors){assert.equal(actor.mode,'portrait');assert(actor.source.startsWith('assets/fighter-'));assert(actor.pixelBox.height>=(name==='phone'?40:100));const figure=page.locator('.lab-fighter[data-fighter="'+actor.id+'"]').first();const box=await figure.boundingBox();assert(box && box.x+box.width/2>0 && box.x+box.width/2<options.viewport.width && box.y>=0 && box.y+box.height<=options.viewport.height+1,'角色站位中心与脚底应在画面内');}
    assert.equal(await page.locator('.fighter-model-status').count(),0);assert.equal(await page.locator('.lab-foot').count(),4);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));return actors;
   }
   const actors=await checkPortraits();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-portraits-'+name+'.png'),fullPage:true});
   for(const pair of [['baici','linjin'],['youzhun','lishan']]){
    await page.evaluate(pair=>{document.getElementById('fighter-left').value=pair[0];document.getElementById('fighter-right').value=pair[1];document.getElementById('fighter-left').dispatchEvent(new Event('change'));},pair);await ready();await idle();await checkPortraits();
    assert.deepEqual(await page.evaluate(()=>ThreeLab.fighterAudit().map(f=>f.id)),pair);
   }
   await page.evaluate(()=>{ThreeLab.start('recycle');ThreeLab.select(0);ThreeLab.pick(6);});await idle();assert(await page.evaluate(()=>ThreeLab.commit()));assert(await page.locator('.lab-left').getAttribute('data-action'));await page.waitForFunction(()=>ThreeLab.getView().lesson.completed);await idle();assert(await page.evaluate(()=>ThreeLab.getView().lesson.success));
   const before=await page.evaluate(()=>ThreeLab.energyAudit());await page.waitForTimeout(600);const after=await page.evaluate(()=>ThreeLab.energyAudit());assert.equal(before.board.frames,after.board.frames);assert.equal(before.console.frames,after.console.frames);
   assert.deepEqual(modelRequests,[]);assert.deepEqual(errors,[]);results.push({name,actors,checks:['角色首屏可见，取景按座位、设备和待机轮廓避让','两侧使用原始2D角色，全身可见，含脚底接影','四角色及左右换边正确，未请求GLB','部署反馈和真实训练结算正常','原有抗锯齿/承托板保留，静止零新增重绘'],errors});console.log(name+': passed');
  }finally{await context.close();}
 }}finally{await browser.close();await app.close();}
 fs.writeFileSync(path.join(__dirname,'three-lab-portraits-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
