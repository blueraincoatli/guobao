'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs'),root=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createLabServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}),results=[];
 try{for(const profile of [{name:'desktop',viewport:{width:1440,height:960}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{name:'ipad',viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
  if(process.env.CLEAN_PROFILE&&process.env.CLEAN_PROFILE!==profile.name)continue;
  const {name,...options}=profile,context=await browser.newContext(options),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|THREE\.|framebuffer/i.test(m.text()))errors.push(m.text());});
  const idle=()=>page.waitForFunction(()=>{const a=ThreeLab.energyAudit();return !a.board.pending&&!a.console.pending;},null,{timeout:30000});
  try{
   await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.fighterAudit().every(f=>f.status==='ready'),null,{timeout:30000});await idle();
   const prefix=process.env.CLEAN_BASELINE?'before':'after';await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-clean-'+prefix+'-'+name+'.png'),fullPage:true});
   if(process.env.CLEAN_BASELINE){results.push({name,baseline:true});continue;}
   const audit=await page.evaluate(()=>({energy:ThreeLab.energyAudit(),covers:ThreeLab.geometryAudit().occupiedCovers,view:ThreeLab.getPublicView()}));
   for(const a of [audit.energy.board.antialias,audit.energy.console.antialias]){assert.equal(a.fxaa,true);assert(a.samples<=4);assert(a.width>0&&a.height>0);if(profile.hasTouch)assert.equal(a.samples,0);else if(a.availableSamples>=4)assert.equal(a.samples,4);}
   const occupied=audit.view.board.flatMap((t,i)=>t.card?[i]:[]);assert.deepEqual(audit.covers.tiles,occupied);assert.equal(audit.covers.opaque,true);
   await page.evaluate(()=>{ThreeLab.select(0);ThreeLab.pick(6);});await idle();
   const preview=await page.evaluate(()=>({covers:ThreeLab.geometryAudit().occupiedCovers.tiles,cards:ThreeLab.getPreview().board.flatMap((t,i)=>t.card?[i]:[]),view:ThreeLab.getPublicView()}));assert.deepEqual(preview.covers,preview.cards);assert.deepEqual(preview.view,audit.view);
   await page.evaluate(()=>ThreeLab.cancel());await idle();assert.deepEqual(await page.evaluate(()=>ThreeLab.geometryAudit().occupiedCovers.tiles),occupied);
   await page.locator('#quick-settings').click();
   for(const quality of ['low','high','auto']){await page.selectOption('#quality',quality);await idle();const a=await page.evaluate(()=>ThreeLab.energyAudit());assert(a.board.antialias.fxaa&&a.console.antialias.fxaa);if(quality==='low')assert.equal(a.board.antialias.samples,0);}
   await page.locator('#lab-settings').evaluate(details=>{details.open=false;});await idle();
   const settled=await page.evaluate(()=>ThreeLab.energyAudit());await page.waitForTimeout(600);const still=await page.evaluate(()=>ThreeLab.energyAudit());assert.equal(still.board.frames,settled.board.frames);assert.equal(still.console.frames,settled.console.frames);
   assert.deepEqual(errors,[]);results.push({name,checks:['棋盘及手牌最终FXAA、桌面支持时4倍MSAA、移动默认不启用MSAA','承托板只覆盖有牌格，预演/取消同步且不改真实盘面','画质切换后抗锯齿仍有效，静止零重绘'],audit:{board:audit.energy.board.antialias,console:audit.energy.console.antialias,covers:audit.covers},errors});console.log(name+': passed');
  }catch(error){console.error(JSON.stringify({name,errors,state:await page.evaluate(()=>({ready:window.ThreeLab?.ready,fallback:document.getElementById('fallback-message')?.textContent,fighters:window.ThreeLab?.fighterAudit?.()})).catch(()=>null)}));throw error;}finally{await context.close();}
 }}finally{await browser.close();await app.close();}
 if(!process.env.CLEAN_BASELINE)fs.writeFileSync(path.join(__dirname,'three-lab-clean-render-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
