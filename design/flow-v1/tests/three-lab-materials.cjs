'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{createLabServer:createServer}=require('../../three-lab/tools/serve-lab.cjs');
(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),app=createServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE,args:['--enable-unsafe-swiftshader']}),page=await browser.newPage({viewport:{width:1440,height:960}}),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|GL_INVALID|THREE\./i.test(m.text()))errors.push(m.text());});
 try{
  await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready);
  const surface=await page.evaluate(()=>ThreeLab.surfaceAudit()),geometry=await page.evaluate(()=>ThreeLab.geometryAudit()),board=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView()));
  assert(surface.depth>=1.5);assert.equal(surface.microTextures,2);
  // 已交付外壳 d637675 的枪灰底漆、明边、轨道与机加工接点。
  const finishes=['242628','8b9297','2e3032','7b8389','414345','767b80','7c8185','424446','969b9e'];
  assert.deepEqual([...new Set(surface.metalColors)].sort(),finishes.sort());
  assert.equal(surface.serviceModules.modules,15);assert.equal(surface.serviceModules.coveredTiles.length,6);assert.equal(surface.serviceModules.bareModules,9);assert(surface.serviceModules.transmission>.5);
  assert.equal(surface.markings.loaded,5);assert.equal(surface.markings.portSerials,15);assert(surface.markings.styles.includes('chinese-brush'));assert(surface.markings.wear.includes('fastener-oxidation'));
  assert(geometry.chassis.outlineSegments>20);assert(geometry.chassis.bevelSize>=.07);assert.equal(geometry.chassis.sidePods,4);assert.equal(geometry.chassis.openPerimeterLayers,2);
  assert.equal(surface.circuitAccents.coloredWireRuns,18);assert.equal(surface.circuitAccents.ledLenses,30);
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('high');await page.locator('#motion').check();await page.locator('[aria-controls="settings-advanced"]').click();await page.locator('#inspect').click();await page.locator('.lab-settings summary').click();await page.waitForTimeout(180);
  assert(await page.evaluate(()=>ThreeLab.diagnostics().ambientOcclusion));await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-socket-closeup.png')});
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('low');assert.equal(await page.evaluate(()=>ThreeLab.diagnostics().ambientOcclusion),false);await page.locator('.lab-settings summary').click();await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-surface-low.png')});
  assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),board);
  await page.locator('.lab-settings summary').click();await page.locator('#quality').selectOption('high');await page.locator('.lab-settings summary').click();await page.waitForTimeout(100);
  const warm=await page.evaluate(()=>ThreeLab.diagnostics());await page.evaluate(()=>ThreeLab.loseContext());await page.locator('#fallback').waitFor();await page.waitForTimeout(350);await page.locator('#restore-graphics').click();await page.waitForFunction(()=>document.getElementById('fallback').hidden);await page.waitForTimeout(150);
  assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),board);const recovered=await page.evaluate(()=>ThreeLab.diagnostics());assert(recovered.textures<=warm.textures+1);assert(recovered.geometries<=warm.geometries+1);assert.deepEqual(errors,[]);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=replay:flyline');
  await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.getPublicView().revision===ThreeLabReplays.find(r=>r.id==='flyline').motion.after.revision);
  const clipFor=tiles=>page.evaluate(indices=>{
    const corners=indices.flatMap(i=>ThreeLab.tileCorners(i)),xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
    const x=Math.floor(Math.min(...xs))-12,y=Math.floor(Math.min(...ys))-12;
    return {x,y,width:Math.ceil(Math.max(...xs))-x+12,height:Math.ceil(Math.max(...ys))-y+12};
  },tiles);
  await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-territory-light.png'),clip:await clipFor(Array.from({length:15},(_,i)=>i))});
  await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-bay-uplight.png'),clip:await clipFor([7,8])});
  const audit=()=>page.evaluate(()=>ThreeLab.feedbackAudit().bayLighting);
  const initial=await audit();assert(initial.visibleLamps>0&&initial.strength===.7);
  assert.equal(initial.shaftFaces,8);assert.equal(initial.hasCap,false);
  assert(initial.sourceDepth < -surface.depth && initial.shaftDepth > -initial.sourceDepth && initial.fadeEnd < 0);

  await page.locator('.lab-settings summary').click();await page.locator('[aria-controls="settings-advanced"]').click();await page.locator('#glow').uncheck();
  assert.equal((await audit()).visibleLamps,0);assert.equal((await audit()).strength,0);
  await page.locator('#glow').check();await page.locator('#fx-strength').fill('40');await page.locator('#fx-strength').dispatchEvent('input');
  assert.equal((await audit()).strength,.4);
  await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>ThreeLab.diagnostics().lowQuality);
  assert.deepEqual((await audit()).colors,initial.colors);assert.equal((await audit()).visibleLamps,initial.visibleLamps);
  assert.deepEqual(errors,[]);
  const report={passed:true,checks:['井道四壁及削角贯通、无底盖，隐藏的阵营光沿内壁向上衰减，窄屏与强度设置生效','1.56深舱与中性枪灰材质','6个透光保护罩与9个裸露元件模块','5张本地印刷/磨损贴花与15个端口编号','高/低画质材质与GTAO降级不改变公开盘面','后处理/透光材质上下文恢复与资源稳定','无Three/WebGL着色器错误'],surface,diagnostics:recovered,errors};fs.writeFileSync(path.join(__dirname,'three-lab-materials-results.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
 }finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
