'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'../../..');
const {chromium}=require(path.join(root,'.cache/mobile-qa/node_modules/playwright'));
const E=require('../game/engine.js'),C=require('../game/campaign.js');

async function verify(browser,origin){
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  const entry=origin+'/three-lab/index.html',ui=page.frameLocator('#setup iframe');
  const state=()=>ui.locator('body').evaluate(()=>({cards:Flow.state.cards.slice(),fighter:Flow.state.fighter,opponent:Flow.state.soloOpponent,slot:GuobaoProfile.campaign().slot,query:document.querySelector('#setup-search').value,filter:document.querySelector('#setup-filter').value}));
  const shop=()=>ui.locator('.setup-locked-note [data-action=shop]');
  async function selectLocked(){
    await ui.locator('#setup-filter').selectOption(E.cards.c30.type);
    await ui.locator('#setup-search').fill(E.cards.c30.name);
    await ui.locator('[data-focus=pool-inspect-c30]').click();
    assert(await ui.locator('.setup-locked-note').isVisible());
    assert(await ui.locator('[data-focus=pool-add-c30]').isDisabled());
  }
  try{
    await page.goto(entry+'?menu=home');await ui.locator('[data-eh-route=setup]').click();await ui.locator('#setup-opponent').waitFor();
    assert(await ui.locator('body').evaluate(()=>Flow.state.campaign));
    assert.equal(await page.evaluate(()=>GuobaoCampaign.owned(GuobaoProfile.campaign()).length),new Set(C.starter).size);
    assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),0);
    assert(await ui.locator('body').evaluate(async()=>{
      const previous=Flow.state.cards.slice();Flow.update({cards:previous.slice(1).concat('c30')});
      try{await Flow.confirmSetup();return false;}catch(error){return error.message.includes('已解锁');}
      finally{Flow.update({cards:previous});}
    }),'不能通过开赛接口绕过未解锁卡牌限制');
    const freeCards=await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')).cards);
    await ui.locator('#setup-saved-deck').selectOption('2');
    await ui.locator('[data-focus=pool-add-c01]').click();await ui.locator('[data-focus=pool-add-c02]').click();
    await ui.locator('[data-action=fighter][data-id=lishan]').click();
    await ui.locator('#setup-opponent').selectOption('youzhun');
    await selectLocked();const draft=await state();assert.equal(draft.cards.length,2);
    await shop().click();await ui.locator('[data-buy=c30]').waitFor();
    await ui.locator('body').evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    assert(await ui.locator('[data-card=c30]').evaluate(node=>{const r=node.getBoundingClientRect();return r.top+r.height/2>0&&r.top+r.height/2<innerHeight;}),'商店应直接定位到点选的未解锁卡牌');
    assert(await ui.locator('[data-buy=c30]').isDisabled());
    assert.equal(await ui.locator('[data-card=c30]').getAttribute('open'),'');
    assert(await ui.locator('[data-return-setup]').isVisible());
    await page.reload();await ui.locator('[data-return-setup]').waitFor();
    assert.equal(await ui.locator('[data-card=c30]').getAttribute('open'),'');
    await ui.locator('[data-return-setup]').click();await ui.locator('#setup-search').waitFor();
    assert.deepEqual(await state(),draft,'未保存且不足15张的草稿、角色、对手、槽位、搜索筛选必须恢复');
    assert(await ui.locator('.setup-locked-note').isVisible());
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')).cards),freeCards,'收藏编辑不能覆盖全卡试打存档');

    await ui.locator('#setup-search').fill('');await ui.locator('#setup-filter').selectOption('all');
    await ui.locator('#setup-saved-deck').selectOption('0');
    await ui.locator('#setup-opponent').selectOption('linjin');
    await page.evaluate(()=>{
      const create=GuobaoEngine.create,random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=array=>{if(array instanceof Uint32Array&&array.length===1){array[0]=2;return array;}return random(array);};
      GuobaoEngine.create=config=>{const match=create(config);window.qaMatch=match;return match;};
    });
    await ui.locator('[data-action=start]:visible').first().click();
    await page.locator('#local-opening[open]').waitFor();await page.getByRole('button',{name:'确认出阵',exact:true}).click();
    await page.waitForFunction(()=>window.ThreeLab?.ready&&ThreeLab.getView().phase==='playing');
    const matchId=await page.evaluate(()=>ThreeLab.getView().id);
    for(let i=0;i<80;i++){
      await page.waitForFunction(()=>ThreeLab.getView().phase==='ended'||ThreeLab.getView().phase==='playing'&&ThreeLab.getView().turn===0);
      if(await page.evaluate(()=>ThreeLab.getView().phase==='ended'))break;
      const move=await page.evaluate(()=>qaMatch.chooseAction(0));
      if(move.type==='pass')await page.locator('#pass').click();
      else if(move.type==='place')assert(await page.evaluate(move=>{
        ThreeLab.select(move.hi);
        if(move.wire){const select=document.querySelector('#wire');select.value=move.wire;select.dispatchEvent(new Event('change'));}
        return ThreeLab.pick(move.ti)&&ThreeLab.commit();
      },move));
      else{await page.locator('#'+move.type).click();assert(await page.evaluate(ti=>ThreeLab.pick(ti)&&ThreeLab.commit(),move.ti));}
    }
    await page.locator('#ending:visible').waitFor();
    assert.equal(await page.evaluate(()=>ThreeLab.getView().result.winner),0);
    assert.match(await page.locator('#ending-record').innerText(),/单人 黑铁 25 分（\+25） · 信用点 \+80/);
    assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),80);
    assert.equal(await page.evaluate(id=>GuobaoProfile.campaign().transactions.filter(t=>t.id==='reward:'+id).length,matchId),1);
    assert(await page.evaluate(()=>GuobaoCampaign.owned(GuobaoProfile.campaign()).includes('c09')));
    await page.goto(entry+'?menu=home');await ui.locator('[data-eh-mode=ai]').click();await ui.locator('#setup-opponent').waitFor();
    assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),80,'重新进入不能重复领取奖励');
    await ui.locator('#setup-saved-deck').selectOption('2');assert.equal((await state()).cards.length,2,'实战后仍保留未完成的另一槽草稿');
    await selectLocked();const beforePurchase=await state();
    await shop().click();await ui.locator('[data-buy=c30]').click();
    assert(await ui.locator('[data-buy=c30]').isDisabled());
    assert.equal(await page.evaluate(()=>GuobaoCampaign.balance(GuobaoProfile.campaign())),0);
    assert(await page.evaluate(()=>GuobaoCampaign.owned(GuobaoProfile.campaign()).includes('c30')));
    await ui.locator('[data-return-setup]').click();await ui.locator('#setup-search').waitFor();
    assert.deepEqual(await state(),beforePurchase,'成功购买后也必须保留原牌组，不自动替换卡牌');
    assert.equal(await ui.locator('.setup-locked-note').count(),0);
    assert(await ui.locator('[data-focus=pool-add-c30]').isEnabled());
    await ui.locator('[data-focus=pool-add-c30]').click();
    await page.reload();await ui.locator('#setup-saved-deck').waitFor();
    assert.equal(await ui.locator('#setup-saved-deck').inputValue(),'2');
    assert((await state()).cards.includes('c30'));assert.equal((await state()).cards.length,3);
    assert.deepEqual(errors,[]);
    console.log('普通单人收藏限制、未解锁购牌提示、未保存草稿往返与刷新、真实胜利奖励、购买解锁、编入牌组及旧存档隔离：通过');
  }finally{await page.close();}
}
module.exports={verify};
async function verifyDraftReturn(browser,origin,mobile){
  const page=await browser.newPage({viewport:mobile?{width:320,height:760}:{width:1440,height:900},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(origin+(mobile?'/three-lab/index.html?menu=setup':'/index.html?mode=ai#setup'));
    const ui=mobile?page.frameLocator('#setup iframe'):page;
    await ui.locator('#setup-opponent').waitFor();
    assert(await ui.locator('body').evaluate(()=>Flow.state.campaign));
    await ui.locator('[data-focus=pool-remove-c01]').click();
    await ui.locator('#setup-search').fill(E.cards.c30.name);
    await ui.locator('[data-focus=pool-inspect-c30]').click();
    const cards=await ui.locator('body').evaluate(()=>Flow.state.cards.slice());
    await ui.locator('.setup-locked-note [data-action=shop]').click();
    await ui.locator('[data-return-setup]').waitFor();
    const position=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('guobao_setup_shop_return_v1')).editor.pageScroll);
    await page.reload();await ui.locator('[data-return-setup]').click();await ui.locator('#setup-search').waitFor();
    await ui.locator('body').evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)));
    assert.deepEqual(await ui.locator('body').evaluate(()=>Flow.state.cards),cards);
    assert.equal(await ui.locator('#setup-search').inputValue(),E.cards.c30.name);
    assert(Math.abs(await ui.locator('body').evaluate(()=>scrollY)-position)<2);
    assert(await ui.locator('.setup-locked-note').isVisible());
    if(!mobile){
      await ui.locator('body').evaluate(()=>{localStorage.setItem('guobao_campaign_v1','{broken-audit');Flow.go('home');});
      await ui.locator('[data-eh-mode=ai]').click();await ui.locator('[data-recovery-message]').waitFor();
      assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_campaign_v1')),'{broken-audit');
      await ui.locator('[data-recovery-free]').click();await ui.locator('.setup-page').waitFor();
      assert.equal(await ui.locator('body').evaluate(()=>Flow.state.campaign),false);
      assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_campaign_v1')),'{broken-audit');
    }
    assert.deepEqual(errors,[]);
    console.log((mobile?'320px 手机':'旧版2D')+'：购买提示、商店刷新、未保存草稿及页面位置恢复通过');
  }finally{await page.close();}
}
if(require.main===module)(async()=>{
  const app=require('../../three-lab/tools/serve-lab.cjs').createLabServer({port:0});const a=await app.listen();
  const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  const local='http://127.0.0.1:'+a.port;
  try{await verify(browser,process.argv[2]||local);await verifyDraftReturn(browser,process.argv[2]||local,true);await verifyDraftReturn(browser,local,false);}finally{await browser.close();await app.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
