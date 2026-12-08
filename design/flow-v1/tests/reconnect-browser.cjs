'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('../server.cjs'),E=require('../game/engine.js'),baseline=require('./reconnect-fixture.json');
const workspace=path.resolve(__dirname,'../../..'),P=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
async function local(){
  const app=createServer({port:0}),a=await app.listen(),results=[];
  try{
    for(const engine of ['chromium','webkit']){
      const browser=await P[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
      try{
        const page=await browser.newPage({viewport:{width:320,height:780}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
        await page.goto('http://127.0.0.1:'+a.port+'/battle/index.html');await page.waitForFunction(()=>window.GuobaoLive?.getView());await page.clock.install();
        await page.evaluate(b=>{GuobaoLive.start({seed:b.seed,mode:'pvp',fighters:b.fighters,decks:b.deckIds.map(i=>GuobaoEngine.decks[i].cards)});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();},baseline);
        for(const action of baseline.history){assert(await page.evaluate(action=>GuobaoLive.act(action),action));await page.clock.runFor(1400);await page.evaluate(()=>GuobaoLive.reveal());}
        assert.equal(await page.evaluate(()=>GuobaoLive.getView().turn),0);assert(await page.locator('#reconnect-toggle').isEnabled());
        const before=await page.evaluate(()=>GuobaoLive.getView());await page.locator('#reconnect-toggle').click();await page.locator('[data-ti="1"]').click();
        assert.equal(await page.evaluate(()=>BattlePreview.getState().preview.board[1].owner),0);assert.equal(await page.evaluate(()=>BattlePreview.getState().preview.board[1].pawns),2);assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView().board),before.board);
        await page.locator('[data-live-action="cancel-ability"]').click();assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView().reconnectSpent),[0,0]);
        await page.locator('#reconnect-toggle').click();await page.locator('[data-ti="1"]').click();await page.locator('[data-ti="1"]').click();
        assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView().reconnectSpent),[1,0]);assert.equal(await page.evaluate(()=>GuobaoLive.getView().board[1].pawns),2);assert.deepEqual(await page.evaluate(()=>GuobaoLive.getView().hand),before.hand);
        await page.clock.runFor(1400);await page.locator('.live-reveal').click();
        async function deploy(cid,ti){
          const hi=await page.evaluate(cid=>GuobaoLive.getView().hand.indexOf(cid),cid);assert(hi>=0);await page.locator('[data-hand-index="'+hi+'"]').click();
          if(await page.evaluate(()=>BattlePreview.getState().pickedTile)!==ti)await page.locator('[data-ti="'+ti+'"]').click();await page.locator('.placement-ghost>.card-face').click();await page.clock.runFor(1400);await page.locator('.live-reveal').click();
        }
        await deploy('c13',2);assert.equal(await page.evaluate(()=>GuobaoLive.getView().board[1].owner),0);assert.equal(await page.locator('[data-ti="1"] .reconnect-protection').innerText(),'护');
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(__dirname,'../screenshots/reconnect-'+engine+'-320.png'),fullPage:true});
        assert(await page.evaluate(()=>!GuobaoEngine.legal(GuobaoLive.getView(),0,'c18',1)));
        await deploy('c15',1);assert.equal(await page.evaluate(()=>GuobaoLive.getView().board[1].card.cid),'c15');assert.equal(await page.locator('[data-ti="1"] .reconnect-protection').count(),0);
        assert.deepEqual(errors,[]);results.push({engine,checks:['复现封锁牌序','保留被封玩家回合','两次点按接入/取消不扣次数','回合消耗且不抽牌','敌方立即抢地被挡','二级接口可部署二级牌且禁止三级牌','保护按期结束','320px完整布局'],errors});console.log(engine+' local passed');
      }finally{await browser.close();}
    }
  }finally{await app.close();}
  return results;
}
async function lan(){
  const engine=Object.assign({},E,{create:()=>E.create({seed:baseline.seed,decks:baseline.deckIds.map(i=>E.decks[i].cards),fighters:baseline.fighters})});
  const app=createServer({port:0,animationMs:20,engine}),a=await app.listen(),browser=await P.chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}),errors=[];
  try{
    const pages=[];for(let i=0;i<3;i++){const context=await browser.newContext(),page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));await page.goto('http://127.0.0.1:'+a.port+'/room.html');pages.push(page);}
    const [host,left,right]=pages,room=await host.evaluate(async()=>await(await fetch('/api/rooms',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json());
    for(const [i,page] of pages.entries()){
      await page.evaluate(o=>{window.testClient=GuobaoRoom.connect(o);window.testErrors=[];testClient.onerror(e=>testErrors.push(e));},i?{roomId:room.roomId,role:'player',joinCode:room.joinCode}:{roomId:room.roomId,role:'host',token:room.hostToken});
      await page.waitForFunction(()=>testClient.joined);
    }
    async function send(page,message){await page.evaluate(m=>testClient.send(m),message);}
    for(const [seat,page] of [left,right].entries())await send(page,{type:'configure',fighter:baseline.fighters[seat],cards:E.decks[baseline.deckIds[seat]].cards,name:'玩家'+seat});
    await host.waitForFunction(()=>testClient.latest?.view.canStart);await send(host,{type:'start'});await host.waitForFunction(()=>testClient.latest?.view.phase==='swap');
    const view=page=>page.evaluate(()=>testClient.latest.view);
    async function action(seat,action,id){
      const page=seat?right:left,before=await view(page);await send(page,{type:'action',action,revision:before.revision,matchId:before.id,actionId:id});
      await host.waitForFunction(rev=>testClient.latest.view.revision>rev&&testClient.latest.view.phase!=='animating',before.revision);
      const revision=(await view(host)).revision;for(const phone of [left,right])await phone.waitForFunction(rev=>testClient.latest.view.revision>=rev,revision);
    }
    await action(0,{type:'ready'},'ready0');await action(1,{type:'ready'},'ready1');
    for(const [i,m] of baseline.history.entries())await action(m.seat,m,'base-'+i);
    assert.equal((await view(left)).turn,0);await action(0,{type:'reconnect',ti:1},'reconnect');
    for(const page of pages){const v=await view(page);assert.equal(v.board[1].owner,0);assert.equal(v.board[1].pawns,2);assert.equal(v.board[1].reconnectGuard,0);assert.deepEqual(v.reconnectSpent,[1,0]);assert(!Object.hasOwn(v,'hands'));assert(!Object.hasOwn(v,'decks'));}
    assert(!Object.hasOwn(await view(host),'hand'));assert.deepEqual((await view(left)).hand,baseline.hand);
    const enemy=await view(right);await action(1,{type:'place',hi:enemy.hand.indexOf('c13'),ti:2},'attack');assert.equal((await view(host)).board[1].owner,0);
    const own=await view(left);assert(!E.legal(own,0,'c18',1));await action(0,{type:'place',hi:own.hand.indexOf('c15'),ti:1},'deploy');
    for(const page of pages){const v=await view(page);assert.equal(v.board[1].card.cid,'c15');assert.equal(v.board[1].reconnectGuard,undefined);assert.deepEqual(await page.evaluate(()=>testErrors),[]);}
    assert.deepEqual(errors,[]);return {passed:true,checks:['三端允许新动作且由服务端裁决','原封锁牌序保留回合','公开保护/次数三端一致','无私牌泄漏','敌方抢地无效','重新部署后三端解除保护'],errors};
  }finally{await browser.close();await app.close();}
}
(async()=>{const report={passed:true,local:await local(),lan:await lan()};fs.writeFileSync(path.join(__dirname,'reconnect-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));})().catch(e=>{console.error(e);process.exitCode=1;});
