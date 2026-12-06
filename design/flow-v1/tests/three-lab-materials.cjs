'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createServer}=require('../server.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|GL_INVALID|THREE\./i.test(m.text()))errors.push(m.text());});
 try{
  await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html');await page.waitForFunction(()=>window.ThreeLab?.ready);
  const surface=await page.evaluate(()=>ThreeLab.surfaceAudit()),geometry=await page.evaluate(()=>ThreeLab.geometryAudit()),board=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  assert(surface.depth>=1.5);assert.equal(surface.microTextures,2);
  for(const hex of surface.metalColors){const rgb=hex.match(/../g).map(x=>parseInt(x,16));assert(Math.max(...rgb)-Math.min(...rgb)<=8,'结构金属应保持中性枪灰');}
  assert.equal(surface.serviceModules.modules,15);assert.equal(surface.serviceModules.coveredTiles.length,6);assert.equal(surface.serviceModules.bareModules,9);assert(surface.serviceModules.transmission>.5);
  assert.equal(surface.markings.loaded,5);assert.equal(surface.markings.portSerials,15);assert(surface.markings.styles.includes('chinese-brush'));assert(surface.markings.wear.includes('fastener-oxidation'));
  assert(geometry.chassis.outlineSegments>20);assert(geometry.chassis.bevelSize>=.07);assert.equal(geometry.chassis.sidePods,4);assert.equal(geometry.chassis.openPerimeterLayers,2);
  assert.equal(surface.circuitAccents.coloredWireRuns,18);assert.equal(surface.circuitAccents.ledLenses,30);
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('high');await page.locator('#motion').check();await page.locator('#inspect').click();await page.locator('.lab-settings summary').click();await page.waitForTimeout(180);
  assert(await page.evaluate(()=>ThreeLab.diagnostics().ambientOcclusion));await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-socket-closeup.png')});
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('low');assert.equal(await page.evaluate(()=>ThreeLab.diagnostics().ambientOcclusion),false);await page.locator('.lab-settings summary').click();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-surface-low.png')});
  assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),board);
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('high');await page.locator('.lab-settings summary').click();await page.waitForTimeout(100);
  const warm=await page.evaluate(()=>ThreeLab.diagnostics());await page.evaluate(()=>ThreeLab.loseContext());await page.locator('#fallback').waitFor();await page.waitForTimeout(350);await page.locator('#restore-graphics').click();await page.waitForFunction(()=>document.getElementById('fallback').hidden);await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),board);const recovered=await page.evaluate(()=>ThreeLab.diagnostics());assert(recovered.textures<=warm.textures+1);assert(recovered.geometries<=warm.geometries+1);assert.deepEqual(errors,[]);
  const report={passed:true,checks:['1.56深舱与中性枪灰材质','6个透光保护罩与9个裸露元件模块','5张本地印刷/磨损贴花与15个端口编号','高/低画质材质与GTAO降级不改变公开盘面','后处理/透光材质上下文恢复与资源稳定','无Three/WebGL着色器错误'],surface,diagnostics:recovered,errors};fs.writeFileSync(path.join(__dirname,'three-lab-materials-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
