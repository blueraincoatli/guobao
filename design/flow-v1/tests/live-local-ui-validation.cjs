'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),{pathToFileURL}=require('node:url');
async function run(){
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
  const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{})});
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],results=[];
  page.setDefaultTimeout(6000);page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
  function check(ok,name,detail){results.push({ok:!!ok,name,detail});if(!ok)throw Error(name+JSON.stringify(detail));}
  const entry=pathToFileURL(path.resolve(__dirname,'../index.html')).href;
  try{
    await page.goto(entry+'#home');console.log('首页');
    await page.locator('[data-eh-mode="pvp"]').click();
    await page.locator('[data-action="fighter"][data-id="youzhun"]').click();
    await page.locator('.setup-start').click();console.log('玩家一配置提交');
    await page.waitForFunction(()=>Flow.state.setupSeat===1);
    await page.locator('[data-action="fighter"][data-id="lishan"]').click();
    await page.locator('.setup-start').click();console.log('玩家二配置提交');
    await page.locator('iframe').waitFor();let frame=await (await page.locator('iframe').elementHandle()).contentFrame();
    await frame.waitForURL(/battle\/index.html/);await frame.waitForFunction(()=>window.GuobaoLive&&GuobaoLive.getView());
    check(await frame.evaluate(()=>GuobaoLive.getView().fighters.join(',')==='youzhun,lishan'),'两位配置拳手进入真实对局');
    await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="ready"]').click();
    await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="ready"]').click();
    await frame.locator('.live-reveal').click();console.log('双方出阵');
    let move=await frame.evaluate(()=>{let v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,v.seat,v.hand[hi],ti))return{hi,ti};});
    await frame.locator('[data-hand-index="'+move.hi+'"]').click();
    check(await frame.evaluate(()=>BattlePreview.getState().preview!==null),'真实手牌可预演');
    check(await frame.evaluate(()=>GuobaoLive.getView().board.every(t=>!t.card)),'预演不改真实开局棋盘');
    if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==move.ti)await frame.locator('[data-ti="'+move.ti+'"]').click();
    await frame.locator('.placement-ghost > .card-face').click();
    check(await frame.evaluate(()=>GuobaoLive.getView().phase==='animating'&&document.querySelectorAll('#hand .hand-card').length===0),'真实落牌后动画锁定并隐藏手牌');
    await frame.waitForURL(/battle\/index.html/);await frame.waitForFunction(()=>GuobaoLive.getView().phase==='playing'&&GuobaoLive.getView().turn===1);
    check(await frame.locator('.live-reveal').isVisible(),'换手必须交接才显示另一位手牌');
    await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="pass"]').click();
    await frame.locator('.live-reveal').click();await frame.locator('[data-live-action="pass"]').click();
    await page.waitForFunction(()=>Flow.getRoute()==='result');console.log('真实结果');
    const r=await page.evaluate(()=>Flow.state.result);
    check(r&&r.winner===0&&r.total[0]>0&&r.total[1]===0,'真实盘面结算而非示例15:6',r);
    check(await page.locator('.result-winner-name').innerText().then(s=>s.includes('游隼')),'结算展示实际胜者角色');
    await page.goto(entry+'#home');await page.locator('[data-eh-mode="ai"]').click();await page.locator('.setup-start').click();
    await page.locator('iframe').waitFor();frame=await (await page.locator('iframe').elementHandle()).contentFrame();
    await frame.waitForURL(/battle\/index.html/);await frame.waitForFunction(()=>window.GuobaoLive&&GuobaoLive.getView()?.phase==='swap');
    await frame.locator('[data-live-action="ready"]').click();
    move=await frame.evaluate(()=>{let v=GuobaoLive.getView();for(let hi=0;hi<v.hand.length;hi++)for(let ti=0;ti<15;ti++)if(GuobaoEngine.legal(v,0,v.hand[hi],ti))return{hi,ti};});
    await frame.locator('[data-hand-index="'+move.hi+'"]').click();if(await frame.evaluate(()=>BattlePreview.getState().pickedTile)!==move.ti)await frame.locator('[data-ti="'+move.ti+'"]').click();await frame.locator('.placement-ghost > .card-face').click();
    await frame.waitForURL(/battle\/index.html/);await frame.waitForFunction(()=>GuobaoLive.getView().phase==='playing'&&GuobaoLive.getView().turn===0&&GuobaoLive.getView().board.some(t=>t.card?.owner===1),null,{timeout:8000});
    check(true,'新画面AI实际抽牌落牌后交还玩家');check(!errors.length,'浏览器无错误',errors);
    const report={date:'2026-12-05',passed:true,results,errors};await fs.writeFile(path.join(__dirname,'live-local-ui-results.json'),JSON.stringify(report,null,2));return report;
  }finally{await browser.close();}
}
module.exports=run;
if(require.main===module)run().then(r=>console.log(JSON.stringify({passed:r.passed,checks:r.results.length}))).catch(e=>{console.error(e);process.exitCode=1;});
