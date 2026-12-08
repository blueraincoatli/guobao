'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const E=require('../game/engine.js'),{createServer}=require('../server.cjs'),workspace=path.resolve(__dirname,'../../..');
const P=require(process.env.PLAYWRIGHT_MODULE||path.join(workspace,'.cache/mobile-qa/node_modules/playwright'));
const sequence=[['c01',0],['c01',4],['c01',1],['c09',3],['c06',2]];
function findSeed(){for(let seed=0;seed<2000;seed++){
  const m=E.create({seed});m.act(0,{type:'ready'});m.act(1,{type:'ready'});let ok=true;
  for(const [cid,ti] of sequence){const v=m.view(m.view(-1).turn),hi=v.hand.indexOf(cid);if(hi<0||!m.act(v.seat,{type:'place',hi,ti}).ok){ok=false;break;}m.finish();}
  if(ok)return seed;
}throw Error('没有找到实战牌序');}
(async()=>{
  const seed=findSeed(),app=createServer({port:0}),a=await app.listen(),results=[];
  try{for(const engine of ['chromium','webkit']){
    const browser=await P[engine].launch({headless:true,...(engine==='chromium'?{executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe'}:{})});
    try{
      const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
      await page.goto('http://127.0.0.1:'+a.port+'/battle/index.html');await page.waitForFunction(()=>window.GuobaoLive?.getView());await page.clock.install();
      await page.evaluate(seed=>{GuobaoLive.start({mode:'pvp',seed});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();GuobaoLive.act({type:'ready'});GuobaoLive.reveal();},seed);
      for(const [cid,ti] of sequence.slice(0,4)){
        assert(await page.evaluate(({cid,ti})=>GuobaoLive.act({type:'place',hi:GuobaoLive.getView().hand.indexOf(cid),ti}),{cid,ti}));
        await page.clock.runFor(1400);await page.evaluate(()=>GuobaoLive.reveal());
      }
      const before=await page.evaluate(()=>GuobaoLive.getView().board[3]);assert.equal(before.owner,1);assert.equal(before.card.owner,1);
      const hi=await page.evaluate(()=>GuobaoLive.getView().hand.indexOf('c06'));await page.locator('[data-hand-index="'+hi+'"]').click();
      if(await page.evaluate(()=>BattlePreview.getState().pickedTile)!==2)await page.locator('[data-ti="2"]').click();
      const preview=await page.evaluate(()=>BattlePreview.getState().preview);assert.equal(preview.board[3].card,null);assert.equal(preview.board[3].owner,-1);assert(!preview.expanded.includes(3));
      assert.equal(await page.locator('[data-ti="3"]').evaluate(el=>el.classList.contains('is-expanded')),false);
      await page.locator('.placement-ghost>.card-face').click();await page.clock.runFor(3000);
      const after=await page.evaluate(()=>GuobaoLive.getView().board[3]);assert.equal(after.card,null);assert.equal(after.owner,-1);assert.equal(after.pawns,0);
      assert((await page.locator('[data-ti="3"]').getAttribute('class')).includes('ground--1'));assert.equal(await page.locator('[data-ti="3"] .field-card').count(),0);
      assert.deepEqual(errors,[]);await page.screenshot({path:path.join(__dirname,'../screenshots/occupied-territory-'+engine+'.png'),fullPage:true});
      results.push({engine,checks:['有敌牌格不预演为夺地','干扰击破后留下中立零级空格','动画结束旧布线不会补做夺地','棋盘颜色/牌移除与规则一致'],errors});console.log(engine+' passed');
    }finally{await browser.close();}
  }}finally{await app.close();}
  const report={passed:true,seed,results};fs.writeFileSync(path.join(__dirname,'occupied-territory-browser-results.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
})().catch(e=>{console.error(e);process.exitCode=1;});
