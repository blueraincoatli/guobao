'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs');
const root=path.resolve(__dirname,'../../..'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createLabServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}),results=[];
 try{for(const profile of [{name:'desktop',viewport:{width:1440,height:960}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:3},{name:'ipad-landscape',viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
  const {name,...options}=profile,context=await browser.newContext(options),page=await context.newPage(),errors=[],checks=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|THREE\./i.test(m.text()))errors.push(m.text());});
  const energy=()=>page.evaluate(()=>ThreeLab.energyAudit());
  const idle=()=>page.waitForFunction(()=>{const a=ThreeLab.energyAudit();return !a.board.pending&&!a.console.pending;},null,{timeout:20000});
  try{
   await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.fighterAudit().every(f=>f.status==='ready'),null,{timeout:30000});await idle();
   const initial=await energy(),publicBefore=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
   if(profile.hasTouch){assert(initial.board.mobile&&initial.board.lowQuality&&initial.console.lowQuality);assert.equal(initial.board.targetFps,30);assert.equal(initial.console.targetFps,30);const ratio=name==='phone'?2:1.5;assert.equal(initial.board.pixelRatio,ratio);assert.equal(initial.console.pixelRatio,ratio);assert.equal(initial.board.ambientOcclusion,false);assert.equal(initial.board.shadowSize,512);assert.equal(initial.console.shadows,false);checks.push('手机/横屏iPad自动省电画质、高密度绘制、30帧上限、关闭AO/手牌阴影');}
   await page.waitForTimeout(1200);const settled=await energy();assert.equal(settled.board.frames,initial.board.frames);assert.equal(settled.console.frames,initial.console.frames);assert.equal(settled.board.shadowUpdates,initial.board.shadowUpdates);checks.push('静止1.2秒棋盘/控制台零重绘、阴影零更新');
   await page.evaluate(()=>{ThreeLab.select(0);ThreeLab.pick(6);});await page.waitForFunction(n=>ThreeLab.energyAudit().board.frames>n,initial.board.frames);await idle();
   assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),publicBefore);assert(await page.evaluate(()=>!!ThreeLab.getPreview()));checks.push('空闲后选牌/预演主动唤醒且不修改真实盘面');
   await page.evaluate(()=>ThreeLab.cancel());await idle();const cancelled=await energy();await page.waitForTimeout(500);assert.equal((await energy()).board.frames,cancelled.board.frames);checks.push('取消预演后再次进入零重绘');
   const start=Date.now(),beforeAction=await energy();await page.evaluate(()=>{ThreeLab.select(0);ThreeLab.pick(6);ThreeLab.commit();});await page.waitForFunction(()=>ThreeLab.getView().lesson.completed);await idle();const afterAction=await energy(),duration=(Date.now()-start)/1000;
   assert(await page.evaluate(()=>ThreeLab.getView().lesson.success));assert.equal(await page.evaluate(()=>ThreeLab.getView().board[5].card.power),3);assert(afterAction.board.frames>beforeAction.board.frames);
   assert((afterAction.board.frames-beforeAction.board.frames)/duration<=afterAction.board.targetFps+3);checks.push('落牌/成长/动画完整结算，绘制频率不超过上限并自动停绘');
   const beforeHide=await energy();await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));ThreeLab.start('wiring');});await page.waitForTimeout(300);
   const hidden=await energy();assert.equal(hidden.board.frames,beforeHide.board.frames);assert.equal(hidden.console.frames,beforeHide.console.frames);assert(hidden.board.paused&&!hidden.board.pending&&!hidden.console.pending);
   await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));});await page.waitForFunction(n=>ThreeLab.energyAudit().board.frames>n,beforeHide.board.frames);await idle();checks.push('模拟后台停止全部渲染，恢复后正确重绘');
   if(name==='desktop'){
    const stable=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));await page.evaluate(()=>ThreeLab.loseContext());await page.locator('#fallback').waitFor();await page.waitForTimeout(300);await page.locator('#restore-graphics').click();await page.waitForFunction(()=>document.getElementById('fallback').hidden);await idle();assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),stable);
    await page.evaluate(()=>ThreeLab.loseConsoleContext());await page.locator('#fallback').waitFor();await page.waitForTimeout(300);await page.locator('#restore-graphics').click();await page.waitForFunction(()=>document.getElementById('fallback').hidden);await idle();assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),stable);checks.push('棋盘/控制台分别丢失及恢复WebGL上下文后可重绘');
   }
   await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-energy-'+name+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);results.push({name,checks,idleFrameDelta:{board:settled.board.frames-initial.board.frames,console:settled.console.frames-initial.console.frames},initial,afterAction,animationSeconds:duration,errors});console.log(name+' '+checks.length+' checks passed');
  }finally{await context.close();}
 }}finally{await browser.close();await app.close();}
 fs.writeFileSync(path.join(__dirname,'three-lab-energy-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
