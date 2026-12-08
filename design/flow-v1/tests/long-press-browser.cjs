'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('../server.cjs'),root=path.resolve(__dirname,'../../..');
const P=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
(async()=>{
 const app=createServer({port:0}),address=await app.listen(),results=[];
 try{for(const engine of ['chromium','webkit']){
  const browser=await P[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
  try{for(const viewport of [{width:390,height:844},{width:768,height:1024},{width:1024,height:768},{width:1440,height:900}]){
   const context=await browser.newContext({viewport,hasTouch:true,isMobile:viewport.width<1100}),page=await context.newPage(),errors=[],checks=[];
   page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(6000);
   try{
    await page.goto('http://127.0.0.1:'+address.port+'/battle/index.html');await page.waitForFunction(()=>window.GuobaoLive?.getView());await page.clock.install();
    const cdp=engine==='chromium'&&viewport.width<1100?await context.newCDPSession(page):null;
    async function point(selector){const el=page.locator(selector);await el.scrollIntoViewIfNeeded();const b=await el.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};}
    async function down(p){if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:p.x,y:p.y}]});else{await page.mouse.move(p.x,p.y);await page.mouse.down();}}
    async function up(){if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.mouse.up();}
    async function move(p){if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:p.x,y:p.y}]});else await page.mouse.move(p.x,p.y);}
    function check(ok,label){assert(ok,label);checks.push(label);}
    await page.evaluate(()=>GuobaoLive.start({mode:'ai',practice:'recycle'}));
    check(await page.locator('#inspect-toggle').count()===0,'不需要查牌模式开关');
    await page.locator('[data-ti="5"]').tap();check(await page.locator('#field-inspection').isHidden(),'短点场上牌不弹详情');
    await page.locator('[data-hand-index="0"]').tap();
    const before=await page.evaluate(()=>({view:GuobaoLive.getView(),selected:BattlePreview.getState().selected,picked:BattlePreview.getState().pickedTile,preview:BattlePreview.getState().preview}));
    const boardBox=await page.locator('.board-frame').boundingBox();
    for(const [ti,title] of [[5,'余烬回收核'],[6,'前推驱动']]){
     const p=await point('[data-ti="'+ti+'"]');await down(p);await page.clock.runFor(250);
     check(await page.locator('#field-inspection').isHidden(),'短按阶段不显示 '+ti);
     await page.clock.runFor(200);
     check(await page.locator('#field-inspection').isVisible(),'长按显示功能 '+ti);
     check(await page.locator('#field-inspection-title').innerText()===title,'读取真实旧牌而非预演牌 '+ti);
     check(await page.locator('.hand-inspection-info').isVisible(),'待出手牌说明仍可见 '+ti);
     assert.deepEqual(await page.evaluate(()=>({view:GuobaoLive.getView(),selected:BattlePreview.getState().selected,picked:BattlePreview.getState().pickedTile,preview:BattlePreview.getState().preview})),before);
     const peek=await page.locator('#field-inspection').boundingBox(),afterBox=await page.locator('.board-frame').boundingBox();
     check(peek.x>=0&&peek.y>=0&&peek.x+peek.width<=viewport.width&&peek.y+peek.height<=viewport.height,'浮层不超出屏幕 '+ti);
     assert.deepEqual(afterBox,boardBox);
     if(engine==='chromium'&&ti===5)await page.screenshot({path:path.join(__dirname,'../screenshots/long-press-'+viewport.width+'.png')});
     await up();await page.clock.runFor(30);
     check(await page.locator('#field-inspection').isHidden(),'松手立即消失 '+ti);
     assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView()),before.view);
    }
    const start=await point('[data-ti="6"]');await down(start);await page.clock.runFor(100);await move({x:start.x+16,y:start.y});await page.clock.runFor(400);await up();
    check(await page.locator('#field-inspection').isHidden(),'移动/拖动取消长按');assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView()),before.view);
    await down(start);await page.clock.runFor(450);await move({x:start.x+16,y:start.y});await page.clock.runFor(800);await up();
    check(await page.locator('#field-inspection').isHidden(),'长按后移动并继续按住，松手也不落牌');assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView()),before.view);
    await page.locator('.placement-ghost>.card-face').tap();
    check((await page.evaluate(()=>GuobaoLive.getView())).revision===before.view.revision+1,'长按后下一次短点仍可正常确认一次');
    check(await page.locator('#field-inspection').isHidden(),'确认落牌不会打开详情');
    await page.evaluate(()=>{GuobaoLive.start({mode:'pvp',seed:11});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();});
    const placed=[];
    for(let n=0;n<2;n++){
     const ti=await page.evaluate(()=>{const v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,v.seat,v.hand[hi],ti)){GuobaoLive.act({type:'place',hi,ti});return ti;}});
     placed.push(ti);await page.clock.runFor(1400);await page.evaluate(()=>GuobaoLive.reveal());
    }
    await page.locator('#ability-toggle').tap();const abilityBefore=await page.evaluate(()=>GuobaoLive.getView());
    const enemy=await point('[data-ti="'+placed[1]+'"]');await down(enemy);await page.clock.runFor(450);
    check(await page.locator('.field-inspection-owner').innerText()==='敌方','可长按敌方牌');await up();
    assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView()),abilityBefore);
    check(await page.evaluate(()=>BattlePreview.getState().abilityPicking),'长按不消耗或取消待发动绝技');
    assert.deepEqual(errors,[]);results.push({engine,viewport,input:cdp?'native-touch':'native-pointer',checks,errors});console.log(engine+' '+viewport.width+': '+checks.length+' checks passed');
   }finally{await context.close();}
  }}finally{await browser.close();}
 }}finally{await app.close();}
 fs.writeFileSync(path.join(__dirname,'long-press-browser-results.json'),JSON.stringify({passed:true,results},null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1;});
