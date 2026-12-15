'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createLabServer}=require('../../three-lab/tools/serve-lab.cjs'),root=path.resolve(__dirname,'../../..');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const identity=d=>Object.fromEntries(['model','size','cardId','power','wire','facing','rank','nameHash','scoreHash','counts'].map(k=>[k,d[k]]));
(async()=>{
 const app=createLabServer({port:0}),address=await app.listen(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']}),results=[];
 try{for(const profile of [{name:'desktop',viewport:{width:1440,height:960}},{name:'phone',viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2},{name:'ipad',viewport:{width:1024,height:768},isMobile:true,hasTouch:true,deviceScaleFactor:2}]){
  const {name,...options}=profile,context=await browser.newContext(options),page=await context.newPage(),errors=[],checks=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader|GL_INVALID|THREE\./i.test(m.text()))errors.push(m.text());});
  const idle=()=>page.waitForFunction(()=>{const a=ThreeLab.energyAudit();return !a.board.pending&&!a.console.pending;},null,{timeout:20000});
  try{
   await page.goto('http://127.0.0.1:'+address.port+'/three-lab/index.html?scenario=recycle');await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.fighterAudit().every(f=>f.status==='ready'),null,{timeout:30000});await idle();
   for(const example of [{scenario:'wiring',hi:0,ti:6},{scenario:'counter',hi:0,ti:6},{scenario:'recycle',hi:0,ti:6},{scenario:'recycle',hi:1,ti:0,wire:'down'}]){
    await page.evaluate(e=>{ThreeLab.start(e.scenario);ThreeLab.select(e.hi);},example);
    if(example.wire)await page.locator('#wire').selectOption(example.wire);await idle();
    const before=await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),held=await page.evaluate(e=>ThreeLab.consoleAudit().deviceModels.find(d=>d.cardId===ThreeLab.getView().hand[e.hi]),example);assert(held);
    await page.evaluate(e=>ThreeLab.pick(e.ti),example);await idle();
    const preview=await page.evaluate(ti=>ThreeLab.cardDeviceAudit().cards.find(d=>d.ti===ti),example.ti);assert(preview);assert.deepEqual(identity(preview),identity(held));assert.equal(preview.artHash,held.artHash,'同一牌主的手牌与预演应显示相同插画和范围');
    assert.equal(await page.evaluate(()=>JSON.stringify(ThreeLab.getPublicView())),before);
    assert(preview.bounds.max[0]-preview.bounds.min[0]<1.7&&preview.bounds.max[2]-preview.bounds.min[2]<2.1);assert(preview.batches<preview.sourceParts);
    if(example.scenario==='recycle'&&!example.wire){const core=await page.evaluate(()=>ThreeLab.cardDeviceAudit().cards.find(d=>d.cardId==='c33'));assert.equal(core.power,4);if(name==='desktop')await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-shared-card-preview.png'),fullPage:true});}
    assert(await page.evaluate(()=>ThreeLab.commit()));await page.waitForFunction(()=>ThreeLab.getView().phase!=='animating');await idle();
    const placed=await page.evaluate(ti=>ThreeLab.cardDeviceAudit().cards.find(d=>d.ti===ti),example.ti);assert.deepEqual(identity(placed),identity(held));assert.equal(placed.artHash,preview.artHash);
    if(example.wire)assert.equal(placed.power,2);
    if(example.scenario==='recycle'&&!example.wire)await page.screenshot({path:path.join(__dirname,'../screenshots/three-lab-shared-card-'+name+'.png'),fullPage:true});
    checks.push(example.scenario+(example.wire?'飞线':'')+'：手牌/预演/落牌的模型、插画范围、牌名与读数完全一致');
   }
   await page.evaluate(()=>ThreeLab.start('replay:corebreak'));await page.waitForFunction(()=>ThreeLab.getPublicView().board.some(t=>t.card?.owner===1&&t.card.wire));await idle();
   const mirrored=await page.evaluate(()=>ThreeLab.cardDeviceAudit().cards.filter(d=>d.facing===-1));assert(mirrored.length);for(const card of mirrored){assert.equal(card.model,'gb-card-device-v1');assert(card.batches<card.sourceParts);}checks.push('敌方公开牌同款硬件，范围按牌主镜像，飞线保留');
   await page.evaluate(()=>ThreeLab.start('hand-ports'));await idle();const rank3=await page.evaluate(()=>ThreeLab.consoleAudit().deviceModels.find(d=>d.rank===3));assert(rank3);assert.equal(rank3.counts.ordinaryPorts,3);checks.push('三级牌保留三个实体接口及共用总成');
   for(const scenario of ['wiring','counter','recycle','replay:corebreak']){await page.evaluate(s=>ThreeLab.start(s),scenario);await idle();}
   await page.evaluate(()=>ThreeLab.start('recycle'));await idle();const baseline=await page.evaluate(()=>({board:ThreeLab.diagnostics(),hand:ThreeLab.consoleAudit()}));
   for(let i=0;i<8;i++){await page.evaluate(()=>ThreeLab.start('replay:corebreak'));await idle();await page.evaluate(()=>ThreeLab.start('recycle'));await idle();}
   const after=await page.evaluate(()=>({board:ThreeLab.diagnostics(),hand:ThreeLab.consoleAudit(),devices:ThreeLab.cardDeviceAudit()}));
   assert(after.board.geometries<=baseline.board.geometries+1);assert(after.board.textures<=baseline.board.textures+1);assert(after.hand.geometries<=baseline.hand.geometries+1);assert(after.hand.textures<=baseline.hand.textures+1);assert(after.devices.cache.templates<=8);assert.equal(after.devices.cache.live,after.devices.cards.length);checks.push('多次换装/回放/重开后资源不累积，最多8类硬件模板');
   const frames=await page.evaluate(()=>ThreeLab.energyAudit());await page.waitForTimeout(650);const still=await page.evaluate(()=>ThreeLab.energyAudit());assert.equal(still.board.frames,frames.board.frames);assert.equal(still.console.frames,frames.console.frames);checks.push('共用实体卡牌静止后仍为零新增重绘');
   assert.deepEqual(errors,[]);results.push({name,checks,heldModel:rank3,drawCalls:after.hand.drawCalls,errors});console.log(name+': '+checks.length+' checks passed');
  }finally{await context.close();}
 }}finally{await browser.close();await app.close();}
 fs.writeFileSync(path.join(__dirname,'three-lab-card-consistency-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
