'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[],checks=[];
 page.on('pageerror',error=>errors.push(String(error)));
 page.on('console',message=>{if(message.type()==='error'&&/shader|GL_INVALID|THREE\./i.test(message.text()))errors.push(message.text());});
 const settled=()=>page.waitForFunction(()=>ThreeLab.consoleAudit().faceTextureLoaded&&ThreeLab.consoleAudit().cardRects.length===(ThreeLab.getView().hand||[]).length);
 try{
  await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html');await page.waitForFunction(()=>ThreeLab.ready);await settled();
  const ports=await page.evaluate(()=>({model:ThreeLab.consoleAudit(),ranks:ThreeLab.getView().hand.map(id=>GuobaoEngine.cards[id].rank)}));
  assert(ports.ranks.includes(0));assert.equal(ports.model.servicePorts,ports.ranks.filter(rank=>rank===0).length);
  const initial=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  await page.locator('[data-hi="0"]').click();await page.evaluate(()=>ThreeLab.pick(6));assert(await page.evaluate(()=>!!ThreeLab.getPreview()));assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),initial);await page.locator('#cancel').click();checks.push('3D手牌仍用原生按钮选取，预演/取消不改真实盘面');
  await page.evaluate(()=>ThreeLab.start('ai'));await settled();
  const baseline=await page.evaluate(()=>({console:ThreeLab.consoleAudit(),expected:ThreeLab.getView().hand.map(id=>GuobaoEngine.cards[id].rank)}));
  assert.equal(baseline.console.backend,'three-mesh');assert.equal(baseline.console.cards,5);assert.equal(baseline.console.ordinaryPorts,baseline.expected.reduce((a,b)=>a+b,0));assert.equal(baseline.console.servicePorts,baseline.expected.filter(x=>x===0).length);assert.equal(baseline.console.ribbonRuns,15);assert.equal(baseline.console.glassPanes,6);assert.equal(baseline.console.handGlassMetalFrames,0);assert.equal(baseline.console.handGlassIOR,1.46);assert.equal(baseline.console.inspectionWindows,5);assert.equal(baseline.console.housingLayers,20);assert(baseline.console.finalFasciaPreserved);assert(baseline.console.geometries>100);assert(Math.abs(baseline.console.cardRects[0].y-baseline.console.displayRect.y)<.1);assert.equal(await page.locator('.console-canvas').count(),1);
  checks.push('无框玻璃、分层仓体、实体插座/排线、独立牌名窗与分数表，桌面五牌完整显示');
  const card=await page.locator('[data-hi="0"]').boundingBox();
  await page.mouse.move(card.x+card.width*.85,card.y+card.height*.75);
  await page.waitForFunction(()=>ThreeLab.consoleAudit().inspectionLight>0);
  assert.equal(await page.evaluate(()=>ThreeLab.consoleAudit().geometries),baseline.console.geometries);
  const joint=await page.evaluate(()=>ThreeLab.consoleAudit().joint);
  assert.equal(joint.clamps,10);assert(joint.maxAngle<.00001);assert(joint.minEngagement>6);assert(joint.maxClearance<.01);assert.deepEqual(joint,baseline.console.joint);
  await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(0,0);
  await page.mouse.move(card.x+card.width*.85,card.y+card.height*.75);
  await page.waitForFunction(()=>ThreeLab.consoleAudit().inspectionLight===0);
  await page.emulateMedia({reducedMotion:'no-preference'});await page.mouse.move(0,0);
  checks.push('每牌两夹槽前后贴合、玻璃插入且与仓体平行；鼠标只移动光源，减少动态关闭跟随光');
  await page.locator('[data-hi="1"]').click();
  await page.waitForFunction(()=>{const r=ThreeLab.consoleAudit().cardRects;return r[1].width/r[0].width>1.25&&r[1].height/r[0].height>1.25;});
  assert(await page.locator('[data-hi="1"]').getAttribute('aria-pressed')==='true');
  checks.push('选牌宽高放大26%，模型与按钮共用实际边界');
  const stable=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  await page.locator('.lab-settings summary').click();await page.locator('#screen-tone').selectOption('amber');await page.locator('#screen-opacity').fill('60');await page.locator('#screen-opacity').dispatchEvent('input');await page.locator('.lab-settings summary').click();
  await page.waitForFunction(()=>ThreeLab.consoleAudit().phosphor==='amber'&&ThreeLab.consoleAudit().screenOpacity===.6);assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),stable);await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-console-amber.png')});
  await page.locator('.lab-settings summary').click();await page.locator('#screen-tone').selectOption('green');await page.locator('#screen-opacity').fill('86');await page.locator('#screen-opacity').dispatchEvent('input');await page.locator('.lab-settings summary').click();await page.waitForFunction(()=>ThreeLab.consoleAudit().phosphor==='green');await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-console.png')});checks.push('墨绿/暖棕隔行屏与透明度切换不改规则状态');
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('low');await page.waitForFunction(()=>ThreeLab.consoleAudit().lowQuality);assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),stable);await page.locator('#quality').selectOption('auto');await page.locator('.lab-settings summary').click();
  await page.setViewportSize({width:390,height:844});await settled();await page.locator('#hand').evaluate(e=>e.scrollLeft=e.scrollWidth);await page.waitForTimeout(80);const narrow=await page.evaluate(()=>ThreeLab.consoleAudit());assert(narrow.lowQuality);assert(narrow.joint.maxAngle<.00001&&narrow.joint.maxClearance<.01&&narrow.joint.minEngagement>6);assert(narrow.cards>0&&narrow.cards<6);assert(narrow.cardRects[4].x<390);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);await page.locator('[data-hi="4"]').click();await page.waitForFunction(()=>{const r=document.querySelector('.is-selected').getBoundingClientRect(),tray=document.querySelector('#hand').getBoundingClientRect();return r.right<=tray.right+1&&r.left>=tray.left;});await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-console-mobile.png'),fullPage:true});checks.push('窄屏自动低画质、真实模型随原生手牌滚动/裁切且无横向溢出');
  await page.setViewportSize({width:1440,height:960});
  for(let n=0;n<10;n++){await page.evaluate(()=>ThreeLab.start('recycle'));await page.waitForFunction(()=>ThreeLab.consoleAudit().cards===2);await page.evaluate(()=>ThreeLab.start('ai'));await page.waitForFunction(()=>ThreeLab.consoleAudit().cards===5);}
  const after=await page.evaluate(()=>ThreeLab.consoleAudit());assert(after.geometries<=baseline.console.geometries+3);assert(after.textures<=baseline.console.textures+1);checks.push('20次跨局面重建后控制台纹理与几何不累积');
  const beforeLoss=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));await page.evaluate(()=>ThreeLab.loseConsoleContext());await page.locator('#fallback').waitFor();await page.waitForTimeout(350);await page.locator('#restore-graphics').click();await page.waitForFunction(()=>document.getElementById('fallback').hidden&&!ThreeLab.consoleAudit().contextLost);await settled();assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),beforeLoss);checks.push('独立控制台WebGL中断恢复，真实对局与手牌保持');
  assert.deepEqual(errors,[]);const report={passed:true,checks,baseline:baseline.console,after,errors};fs.writeFileSync(path.join(__dirname,'three-lab-console-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
