'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createServer}=require('../server.cjs');
const workspace=path.resolve(__dirname,'../../..');
const playwright=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
async function run(){
  const app=createServer({port:0}),address=await app.listen(),base='http://127.0.0.1:'+address.port;
  const report={passed:false,results:[]};
  try{
    for(const engine of ['chromium','webkit']){
      const browser=await playwright[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
      const page=await browser.newPage({viewport:engine==='webkit'?{width:390,height:844}:{width:1440,height:900}}),errors=[];
      page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',dialog=>dialog.accept());page.setDefaultTimeout(15000);
      try{
        await page.goto(base+'/index.html#home');await page.clock.install();
        await page.locator('[data-eh-mode="pvp"]').click();await page.locator('[data-action="start"]:visible').first().click();
        await page.waitForFunction(()=>Flow.state.setupSeat===1);await page.locator('[data-action="start"]:visible').first().click();
        let frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
        await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.GuobaoLive?.getView()?.phase==='swap');
        frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
        const matchId=await frame.evaluate(()=>GuobaoLive.getView().id);
        await page.evaluate(()=>window.dispatchEvent(new HashChangeEvent('hashchange')));
        assert.equal(await frame.evaluate(()=>GuobaoLive.getView().id),matchId,'重复路由事件不能重开正在进行的对局');
        await frame.evaluate(()=>parent.postMessage({type:'guobao-live-result',matchId:'old-match',result:{lanes:[[0,0],[0,0],[0,0]],total:[0,0],winner:-1}},'*'));
        await page.clock.runFor(50);assert.equal(await page.evaluate(()=>Flow.getRoute()),'battle','旧对局消息不能打开结算页');
        await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="ready"]').click();
        await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="ready"]').click();await frame.locator('.live-reveal').click();
        const move=await frame.evaluate(()=>{
          const v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.cards[v.hand[hi]].type!=='spell'&&GuobaoEngine.legal(v,0,v.hand[hi],ti))return {hi,ti};
        });
        await frame.locator('[data-hand-index="'+move.hi+'"]').click();
        if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==move.ti)await frame.locator('[data-ti="'+move.ti+'"]').click();
        const expected=await frame.evaluate(()=>BattlePreview.getState().preview.lanes);
        await frame.locator('.placement-ghost>.card-face').click();
        assert.deepEqual(await frame.evaluate(()=>GuobaoLive.getView().lanes),expected);
        await page.clock.runFor(1400);
        await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="pass"]').click();
        await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="pass"]').click();await page.clock.runFor(1300);
        await page.locator('.result-scoreboard').waitFor();
        const result=await page.evaluate(()=>Flow.state.result);assert(result);assert(result.total[0]>0);assert.equal(result.total[1],0);
        await page.clock.runFor(5000);assert.deepEqual(await page.evaluate(()=>Flow.state.result),result);
        await page.reload();await page.locator('.result-scoreboard').waitFor();assert.deepEqual(await page.evaluate(()=>Flow.state.result),result,'刷新后保留真实结果');
        await page.screenshot({path:path.join(__dirname,'../screenshots/scoring-'+engine+'-result.png'),fullPage:true});
        await page.locator('[data-result-route="battle"]').click();
        await page.waitForFunction(()=>document.querySelector('iframe')?.contentWindow.GuobaoLive?.getView()?.phase==='swap');
        assert.equal(await page.evaluate(()=>Flow.state.result),null);
        assert.equal(await page.evaluate(()=>sessionStorage.getItem('guobao_last_result_v1')),null);
        frame=page.frames().find(f=>f.url().includes('/battle/index.html'));
        assert.notEqual(await frame.evaluate(()=>GuobaoLive.getView().id),matchId);
        // 注入确定的公开棋盘以核对显示；真实提交路径已在上面的玩家操作中验证。
        await frame.evaluate(()=>{
          GuobaoLive.reveal();
          const v=GuobaoEngine.create({seed:7}).view(0);v.phase='playing';v.board.forEach(t=>{t.owner=0;t.pawns=3;});
          v.board[0].card={cid:'c25',owner:0,power:2,instance:'core'};v.board[14].card={cid:'c01',owner:0,power:4,instance:'far'};
          v.hand=['c03','c09','r01'];v.handCounts=[3,0];
          BattlePreview.setLiveView(v,{control:()=>true,showHand:()=>true,controls:()=>{}});
        });
        await frame.locator('[data-hand-index="0"]').click();await frame.locator('[data-ti="7"]').click();
        assert.equal(await frame.locator('[data-effect-tile="0"]').count(),0);
        assert.equal(await frame.evaluate(()=>BattlePreview.getState().preview.board[0].card.power),2);
        await frame.locator('[data-hand-index="2"]').click();await frame.locator('[data-ti="14"]').click();
        assert.equal(await frame.locator('[data-effect-tile="0"]').innerText(),'成长 +1');
        assert.equal(await frame.evaluate(()=>BattlePreview.getState().preview.board[14].card.power),4);
        await frame.locator('[data-hand-index="1"]').click();
        assert((await frame.locator('.inspector-effect').innerText()).includes('不增加牌的威力'));
        await page.setViewportSize({width:320,height:780});await page.clock.runFor(400);
        assert(await frame.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
        assert(await frame.locator('.inspection-copy').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'手机能力说明完整换行');
        assert.equal(await frame.locator('.board-plane').evaluate(el=>getComputedStyle(el).transform),'none','竖屏棋盘取消透视');
        assert(await frame.evaluate(()=>{
          const slots=Array.from(document.querySelectorAll('#board [data-ti]'),el=>el.getBoundingClientRect());
          return slots.every((box,i)=>Math.abs(box.width-slots[0].width)<1&&Math.abs(box.left-slots[i%5].left)<1&&Math.abs(box.top-slots[Math.floor(i/5)*5].top)<1);
        }),'竖屏15格等宽且各行各列正交对齐');
        await page.screenshot({path:path.join(__dirname,'../screenshots/scoring-'+engine+'-preview-320.png'),fullPage:true});
        await page.setViewportSize({width:1440,height:900});await page.clock.runFor(400);
        assert.notEqual(await frame.locator('.board-plane').evaluate(el=>getComputedStyle(el).transform),'none','桌面保留透视');
        await page.goto(base+'/index.html#result');await page.locator('.result-empty').waitFor();
        await page.evaluate(()=>sessionStorage.setItem('guobao_last_result_v1','{broken'));await page.reload();await page.locator('.result-empty').waitFor();
        assert.deepEqual(errors,[]);
        report.results.push({engine,checks:['同屏配置与真实预演/落牌','重复路由不重开','旧局消息忽略','终局演出后结果保持','刷新恢复真实结算','再来一局清除旧结果','全场成长来源标注','接口等级说明','320px完整说明与正交网格','桌面透视保留','损坏结果缓存可恢复'],errors});
        console.log(engine+' passed');
      }finally{await browser.close();}
    }
    report.passed=true;fs.writeFileSync(path.join(__dirname,'scoring-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
  }finally{await app.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
