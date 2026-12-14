'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.resolve(__dirname,'../../../.cache/mobile-qa/node_modules/playwright'));
const engine=require('../game/engine.js');
const entry=process.argv[2]?new URL('/battle/index.html?mode=ai',process.argv[2]).href:pathToFileURL(path.join(__dirname,'../battle/index.html')).href+'?mode=ai';

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(entry);
    assert.equal(await page.locator('#windup-toggle,.windup-line').count(),0);
    const open=()=>page.evaluate(()=>{
      GuobaoLive.start({seed:731,mode:'ai'});GuobaoLive.act({type:'ready'});GuobaoLive.act({type:'pass'});
    });
    await open();
    const floating=page.locator('.ai-card');
    await floating.waitFor();
    const aim=await floating.evaluate(card=>{
      const flight=card.getAnimations()[0],tile=document.querySelector('.ai-target');
      flight.pause();
      function center(node){const r=node.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];}
      const destination=center(tile);
      function distance(t){flight.currentTime=t;const c=center(card);return Math.hypot(c[0]-destination[0],c[1]-destination[1]);}
      return {ti:Number(tile.dataset.ti),cid:card.querySelector('[data-cid]').dataset.cid,hover:distance(720),landing:distance(1648)};
    });
    assert(aim.hover>90&&aim.landing<3);
    assert.equal(await page.evaluate(()=>GuobaoLive.getView().board.every(t=>!t.card)),true);
    await floating.evaluate(card=>card.getAnimations()[0].play());
    await page.waitForFunction(()=>GuobaoLive.getView().phase==='animating');
    assert.equal(await page.evaluate(ti=>GuobaoLive.getView().board[ti].card.cid,aim.ti),aim.cid);
    await open();await floating.waitFor();
    await page.evaluate(()=>GuobaoLive.start({mode:'pvp'}));
    await page.waitForTimeout(1800);
    assert.equal(await page.locator('.ai-showing,.ai-card,.ai-target').count(),0);
    assert.equal(await page.evaluate(()=>GuobaoLive.getView().revision),0);

    // 双方用同一副固定牌序逐步实战，核对每次亮牌前后的盘面与次数。
    const phone=await browser.newPage({viewport:{width:320,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    phone.on('pageerror',e=>errors.push(e.message));
    await phone.goto(entry);
    await phone.clock.install({time:new Date('2026-12-01T00:00:00Z')});
    await phone.clock.pauseAt(new Date('2026-12-01T00:00:10Z'));
    const config={mode:'ai',seed:0,matchId:'gb-ai-showcase'};
    await phone.evaluate(config=>{GuobaoLive.start(config);GuobaoLive.act({type:'ready'});},config);
    const shadow=engine.create(config),seen=new Set();
    shadow.act(1,{type:'ready'});shadow.act(0,{type:'ready'});
    const view=()=>phone.evaluate(()=>GuobaoLive.getView());
    for(let i=0;i<60&&shadow.view(0).phase==='playing';i++){
      const before=shadow.view(0),side=before.turn,move=shadow.chooseAction(side);
      if(side===0)assert(await phone.evaluate(move=>GuobaoLive.act(move),move));
      else{
        await phone.clock.fastForward(650);
        assert.deepEqual(await view(),before);
        const callout=phone.locator('.ai-call');
        assert(await callout.isVisible());
        assert(await callout.evaluate(n=>n.scrollWidth<=n.clientWidth&&n.scrollHeight<=n.clientHeight));
        assert.equal(await phone.locator('.ai-card.in-flight').count(),0);
        if(move.type!=='pass')assert.equal(await phone.locator('.ai-target').getAttribute('data-ti'),String(move.ti));
        if(move.type==='place')assert.equal(await phone.locator('.ai-card [data-cid]').getAttribute('data-cid'),move.cid);
        const label=move.type==='place'?engine.cards[move.cid].name:({ability:'绝技',reconnect:'应急接入',pass:'轮空'})[move.type];
        assert((await callout.textContent()).includes(label));
        seen.add(move.wire?'wire':move.type);
        await phone.clock.fastForward(1000);
      }
      const result=shadow.act(side,move);assert(result.ok);
      if(result.motion){shadow.finish();await phone.clock.fastForward(1350);}
      assert.deepEqual(await view(),shadow.view(0));
    }
    for(const action of ['place','ability','wire','reconnect'])assert(seen.has(action),action);
    assert.equal(shadow.view(0).phase,'ended');
    assert.deepEqual(errors,[]);
    console.log('2D 电脑亮牌、落点、重开、手机减少动态及完整对局已通过',Array.from(seen));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
