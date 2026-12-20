'use strict';
const assert = require('node:assert/strict');
const engine = require('../game/engine.js');
const roster = require('../game/challenges.js');
const campaign = require('../game/campaign.js');

async function verifyProgression(browser, origin) {
  const context = await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('dialog', d => d.accept());
  const editor = page.frameLocator('#setup iframe');
  const entry = origin + '/three-lab/index.html';
  const pass=async()=>{await page.locator('#pass').click();await page.locator('.regroup-confirm').click();};
  try {
    await context.addInitScript(starter => {
      if(!localStorage.getItem('guobao_three_lineup_0') && window===window.top){
        starter[0]='c09';
        localStorage.setItem('guobao_three_lineup_0',JSON.stringify({fighter:'linjin',cards:starter,setupCustom:true}));
      }
    },campaign.starter);
    await page.goto(entry);
    await editor.locator('[data-eh-route="challenge"]').click();
    await editor.locator('[data-street-free]').click();
    await editor.locator('[data-challenge="0"]').click();
    await editor.locator('[data-action="view"][data-view="deck"]').click();
    await editor.locator('[data-save-deck]').click();
    await editor.locator('[name=name]').fill('街区测试');
    await editor.getByRole('button',{name:'保存并使用'}).click();
    await page.reload();
    assert.equal(await editor.locator('.setup-equipped-heading h2').textContent(), '街区测试');
    assert(await editor.locator('#setup-pool .setup-device').first().isVisible());
    // Fix the shuffle only. Both players still use the production rules, and all actions enter the live board.
    const seed=9;
    await page.evaluate(seed => {
      const create = GuobaoEngine.create;
      GuobaoEngine.create = config => create({...config,seed});
    },seed);
    const shadow = engine.create({seed,fighters:['linjin',roster[0].fighter],decks:[campaign.starter,roster[0].deck]});
    shadow.act(0,{type:'ready'}); shadow.act(1,{type:'ready'});
    await editor.locator('[data-action="start"]:visible').first().click();
    await page.waitForFunction(() => window.ThreeLab?.ready);
    await page.getByRole('button',{name:'确认出阵',exact:true}).click();
    for(let n=0;n<100 && shadow.view(0).phase!=='ended';n++){
      const v=shadow.view(0);
      if(v.phase==='animating'){shadow.finish();continue;}
      if(v.turn===1){assert(shadow.act(1,shadow.chooseAction(1)).ok);continue;}
      await page.waitForFunction(rev=>ThreeLab.getView().revision===rev,v.revision);
      const move=shadow.choose(0);
      if(move){
        assert(await page.evaluate(m=>{
          ThreeLab.select(m.hi);
          if(m.wire){const wire=document.querySelector('#wire');wire.value=m.wire;wire.dispatchEvent(new Event('change'));}
          return ThreeLab.pick(m.ti)&&ThreeLab.commit();
        },move));
      }else await pass();
      assert(shadow.act(0,move?{...move,type:'place'}:{type:'pass'}).ok);
    }
    await page.locator('#ending:visible').waitFor();
    assert.match(await page.locator('#ending-record').innerText(), /信用点 \+80/);
    assert.equal(shadow.view(0).result.winner,0);
    const ledger=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_campaign_v1')).transactions);
    const [win]=await ledger();
    assert.equal(win.reward,true);assert.deepEqual(win.cards,[campaign.rewards[0]]);
    assert.deepEqual(win.match.total,shadow.view(0).result.total);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')).cards[0]),'c09');
    await page.locator('#ending-edit').click();
    await editor.locator('[data-collection]').click();
    await editor.locator('.collection-grid').waitFor();
    assert.equal(await editor.locator('.collection-grid .campaign-card img').count(),Object.keys(engine.cards).length);
    const firstDetails=editor.locator('.collection-grid details').first();
    assert.equal(await firstDetails.getAttribute('open'),null);
    await firstDetails.locator('summary').click();
    assert(await firstDetails.locator('a').isVisible());
    await firstDetails.locator('summary').click();
    assert(await editor.locator('[data-buy="'+campaign.rewards[0]+'"]').isDisabled());
    await editor.locator('[data-challenges]').click();
    await editor.locator('[data-street-free]').click();
    await editor.locator('[data-borrow="3"]').click();
    await editor.locator('[data-action="start"]:visible').first().click();
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    await page.getByRole('button',{name:'确认出阵',exact:true}).click();
    assert.equal(await page.evaluate(()=>ThreeLab.getView().fighters[1]),roster[3].fighter);
    // Pass each local turn to verify a full unrewarded street match.
    for(let i=0;i<34;i++){
      await page.waitForFunction(()=>['playing','ended'].includes(ThreeLab.getView().phase) &&
        (ThreeLab.getView().phase==='ended'||ThreeLab.getView().turn===0));
      if(await page.evaluate(()=>ThreeLab.getView().phase==='ended'))break;
      await pass();
    }
    await page.locator('#ending:visible').waitFor();
    const entries=await ledger();
    assert.equal(entries.length,2);assert.equal(entries[1].npc,3);assert.equal(entries[1].dust,0);
    assert.equal(await page.evaluate(()=>localStorage.getItem('guobao_three_lineup_0')!==null),true);
    await page.goto(entry);
    await editor.locator('[data-eh-rules]').click();
    await editor.locator('[data-review-lessons]').click();
    for(const id of ['wiring','counter','recycle']){
      assert.equal(await editor.locator('.campaign-card .primary').getAttribute('data-lesson'),id);
      await editor.locator('[data-lesson="'+id+'"]').click();
      await page.waitForFunction(()=>window.ThreeLab?.ready);
      const lesson=engine.create({practice:id}).view(0);
      let solved;
      for(const [hi,cid] of lesson.hand.entries())for(let ti=0;ti<15;ti++){
        if(!engine.legal(lesson,0,cid,ti))continue;
        const m=engine.create({practice:id});m.act(0,{type:'place',hi,ti});m.finish();
        if(m.view(0).lesson.success)solved={hi,ti};
      }
      assert(solved);
      await page.evaluate(({hi,ti})=>{ThreeLab.select(hi);ThreeLab.pick(ti);ThreeLab.commit();},solved);
      await page.locator('#ending:visible').waitFor();
      assert.match(await page.locator('#ending-title').innerText(),/练习完成/);
      await page.locator('#ending-again').click();
      assert.equal(await page.evaluate(()=>ThreeLab.getView().lesson.id),id);
      await page.evaluate(({hi,ti})=>{ThreeLab.select(hi);ThreeLab.pick(ti);ThreeLab.commit();},solved);
      await page.locator('#ending-edit:visible').click();
    }
    await editor.locator('[data-lesson="recycle"]').waitFor();
    assert.equal(await editor.getByRole('button',{name:'已掌握 · 重练'}).count(),3);
    assert.deepEqual(await ledger(),entries);
    await editor.locator('[data-practice-home]').click();
    await editor.locator('[data-record-book]').click();
    assert.match(await editor.locator('#flow-dialog').innerText(),/砾山/);
    assert.deepEqual(errors,[]);
    console.log('3D 征战首胜、解锁、借牌战绩、三项练习、重试与返回通过');
  } finally {await context.close();}
}
module.exports={verifyProgression};
