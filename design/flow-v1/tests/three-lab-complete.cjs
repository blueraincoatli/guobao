'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname,'../../..');
const shots = path.join(root,'.cache','three-complete-qa');

async function playtest(browser, origin) {
  fs.mkdirSync(shots,{recursive:true});
  const contexts = [], errors = [];
  const entry = origin + '/three-lab/index.html';
  async function device(width, height) {
    const context = await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:width < 500,hasTouch:width < 500});
    contexts.push(context);
    const page = await context.newPage();
    page.on('pageerror',e => errors.push(e.message));
    page.on('response',r => { if(r.status()>=400 && !r.url().endsWith('favicon.ico')) errors.push(r.status()+' '+r.url()); });
    page.on('dialog',d => d.accept());
    return page;
  }
  const flow = p => p.frameLocator('#setup iframe');
  const confirm = p => flow(p).locator('[data-action="start"]:visible').first().click();
  const view = p => p.evaluate(() => ThreeLab.getView());
  const playing = p => p.waitForFunction(() => window.ThreeLab?.getView()?.phase === 'playing');
  async function pass(p) {
    await p.locator('#pass').click();
    const dialog = p.getByRole('dialog', {name:'轮空与战术重组'});
    assert.equal(await dialog.locator('[aria-pressed="true"]').count(), 0);
    await dialog.getByRole('button', {name:'直接轮空'}).click();
    await dialog.waitFor({state:'detached'});
  }
  async function deploy(p) {
    await p.waitForFunction(()=>ThreeLab.ready);
    const move = await p.evaluate(() => {
      const v=ThreeLab.getView();
      for(let hi=0;hi<v.hand.length;hi++) for(let ti=0;ti<15;ti++) if(GuobaoEngine.legal(v,v.seat,v.hand[hi],ti)) return {hi,ti,point:ThreeLab.tileScreen(ti)};
      throw Error('没有首回合部署位置');
    });
    await p.locator('[data-hi="'+move.hi+'"]').click();
    await p.mouse.click(move.point.x,move.point.y);
    assert(await p.locator('#confirm').isEnabled(),'点格应显示可确认的预演');
    await p.mouse.click(move.point.x,move.point.y);
  }
  try {
    const local = await device(320,640);
    await local.goto(entry);
    const editor=flow(local);
    await editor.locator('[data-eh-mode="pvp"]').click();
    const first='c01', next='c09';
    const pool=id=>editor.locator('[data-focus="pool-inspect-'+id+'"]');
    const library = editor.locator('#setup-pool img.setup-device');
    await library.first().waitFor();
    const renderedIds = await library.evaluateAll(async images => {
      await Promise.all(images.map(image => {
        image.loading = 'eager';
        return image.decode();
      }));
      return images.map(image => image.dataset.cid).sort();
    });
    assert.deepEqual(renderedIds, Object.keys(require('../game/engine.js').cards).sort());
    await pool(first).click();
    assert(await editor.locator('.setup-inspector img.setup-device[data-cid="c01"]').isVisible());
    await editor.locator('[data-action="pin"]').click();
    await pool('c02').click();
    assert(await editor.locator('[data-compare-swap]').isDisabled(),'同名卡满额时应阻止替换');
    await local.keyboard.press('Escape');
    await editor.locator('.deck-comparison').waitFor({state:'detached'});
    await pool(next).click();
    assert.equal(await editor.locator('.compare-cards article').count(),2);
    const compared = await editor.locator('.compare-cards img.setup-device').evaluateAll(async images => {
      await Promise.all(images.map(image => image.decode()));
      return images.map(image => {
        const box = image.getBoundingClientRect();
        return {id:image.dataset.cid, width:box.width, height:box.height};
      });
    });
    assert.deepEqual(compared.map(image => image.id), [first, next]);
    assert(compared.every(image => image.width > 0 && Math.abs(image.height - image.width * 1.4) < 1));
    assert.deepEqual(await editor.locator('.compare-values tbody th').allTextContents(),['接口需求','基础威力','布线','作用范围','功能']);
    await editor.locator('[data-compare-swap]').click();
    await local.reload();
    await editor.locator('.setup-page').waitFor();
    const saved=await local.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')));
    assert(saved.cards.includes(next) && saved.cards.length===15);
    await editor.locator('[data-action="view"][data-view="deck"]').click();
    assert(await editor.locator('#setup-equipped img.setup-device[data-cid="c09"]').isVisible());
    await editor.locator('[data-action="reset"]').click();
    assert.deepEqual(await local.evaluate(()=>JSON.parse(localStorage.getItem('guobao_three_lineup_0')).cards),await local.evaluate(()=>GuobaoCampaign.starter));
    await editor.locator('body').evaluate(()=>Flow.startMode('ai'));
    await editor.locator('#setup-opponent').waitFor();
    await confirm(local);
    await local.locator('#local-opening .opening-card').first().click();
    await local.locator('#local-opening .opening-swap').click();
    await local.getByRole('button',{name:'确认出阵'}).click();
    await playing(local);
    assert.equal((await view(local)).hand.length,5);
    for(const [width,height] of [[390,844],[430,932],[768,1024],[320,640]]){
      await local.setViewportSize({width,height});
      await local.waitForFunction(() => {
        const points = Array.from({length:15},(_,i)=>ThreeLab.tileCorners(i)).flat();
        const left=Math.min(...points.map(p=>p.x)),right=Math.max(...points.map(p=>p.x));
        const margin = parseFloat(getComputedStyle(document.querySelector('.lab-score')).getPropertyValue('--gauge-width')) + 3;
        return Math.abs(left-margin)<0.6 && Math.abs(innerWidth-right-margin)<0.6;
      });
      const bounds=await local.evaluate(()=> {
        const left=ThreeLab.tileCorners(0)[0].x, right=ThreeLab.tileCorners(4)[1].x;
        return {left,right,width:right-left};
      });
      const top=await local.locator('.lab-left').boundingBox();
      const first=await local.evaluate(()=>ThreeLab.tileCorners(0)[0].y);
      if(width===390)assert(Math.abs(bounds.width-320)<1,'390px 竖屏棋盘应保留 320px 宽度');
      assert(top && top.y+top.height<=first && top.height>=70 && await local.locator('.hand-bay').evaluate(n=>n.getBoundingClientRect().top)>first);
      console.log(width+'px 竖屏五列棋格',bounds);
      await local.screenshot({path:path.join(shots,'portrait-'+width+'.png')});
    }
    const strip=local.locator('#hand');
    const tray=await strip.boundingBox();
    assert(await strip.evaluate(n=>n.scrollWidth>n.clientWidth && n.scrollHeight<=n.clientHeight+1));
    const cards=await local.locator('[data-hi]').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()));
    assert(cards.every(r=>Math.abs(r.top-cards[0].top)<1 && r.top>=tray.y && r.bottom<=tray.y+tray.height));
    await strip.evaluate(n=>{n.scrollLeft=n.scrollWidth;});
    await local.locator('[data-hi="4"]').click();
    assert.equal(await local.locator('.hand-bay .dock-caption,#hand-count').count(),0);
    const toggle=local.getByRole('button',{name:'手牌功能说明'});
    assert.equal(await toggle.textContent(),'');
    await toggle.click();assert(await local.locator('#card-effect').isVisible());
    assert.equal(await local.locator('#card-effect').textContent(),await local.evaluate(()=>CardCopy.text(GuobaoEngine.cards[ThreeLab.getView().hand[4]])));
    await toggle.click();assert(await local.locator('#card-effect').isHidden());
    const last=await local.locator('[data-hi="4"]').boundingBox();
    assert(last.x>=tray.x && last.x+last.width<=tray.x+tray.width+1);
    await local.locator('#cancel').click();
    await strip.evaluate(n=>{n.scrollLeft=0;});
    assert.equal(await local.locator('#windup,#windup-help,#ai-lock').count(),0);
    for(const selector of ['#pass','#hand']){
      const box = await local.locator(selector).boundingBox();
      assert(box && box.y+box.height<=640 && box.x>=0 && box.x+box.width<=320,'手机首屏 '+selector+' '+JSON.stringify(box));
    }
    await local.screenshot({path:path.join(shots,'phone.png')});
    await deploy(local);
    await local.waitForFunction(()=>ThreeLab.getView().revision>3 && ThreeLab.getView().turn===0 && ThreeLab.getView().phase==='playing');
    const previous=await view(local);
    await local.reload();await editor.getByRole('button',{name:'继续上局'}).click();await playing(local);
    const resumed=await view(local);
    assert.deepEqual([resumed.id,resumed.board,resumed.hand,resumed.turn],[previous.id,previous.board,previous.hand,previous.turn]);
    await local.goto(entry);
    await editor.locator('[data-eh-mode="pvp"]').click();
    await confirm(local);
    await editor.locator('[data-action="fighter"][data-id="lishan"]').click();
    await confirm(local);
    await local.locator('#handover[open]').waitFor();assert.equal(await local.locator('[data-hi]').count(),0);
    const openingSeat=(await view(local)).initiative.first;
    assert.equal(await local.locator('#handover .initiative').getAttribute('data-first'),String(openingSeat));
    await local.locator('#take-seat').click();await local.getByRole('button',{name:'确认出阵'}).click();
    await local.locator('#take-seat').click();await local.getByRole('button',{name:'确认出阵'}).click();await local.locator('#take-seat').click();await playing(local);
    assert.equal((await view(local)).turn,openingSeat);
    await deploy(local); await local.locator('#handover[open]').waitFor();
    assert.equal(await local.locator('[data-hi]').count(),0);
    await local.locator('#take-seat').click();
    assert.equal((await view(local)).seat,1-openingSeat);
    assert.match(await local.locator('#tactical-owner').innerText(),openingSeat===0?/砾山/:/林烬/);
    await pass(local); await local.locator('#take-seat').click();
    await pass(local);
    await local.locator('#ending').waitFor();
    const result=(await view(local)).result;
    assert.equal(await local.locator('#ending-score').innerText(),result.total.join(' : '));
    await local.locator('#ending-again').click();await local.locator('#take-seat').click();await local.getByRole('button',{name:'确认出阵'}).click();await local.locator('#take-seat').click();await local.getByRole('button',{name:'确认出阵'}).click();await local.locator('#take-seat').click();await playing(local);
    assert.equal((await view(local)).fighters[1],'lishan');
    assert.deepEqual((await view(local)).initiative,{first:1-openingSeat,rotated:true});
    assert.equal((await view(local)).turn,1-openingSeat);
    await local.close();
    console.log('配置保存、恢复、320px 首屏、单人实局、双人交接、逐路统计和原模式再战通过');
    const host=await device(1280,800);
    await host.goto(entry);
    await flow(host).locator('.eh-fight-button').click();
    await host.waitForFunction(()=>document.querySelector('#room-invite').value.includes('code='));
    const invite=new URL(await host.locator('#room-invite').inputValue());
    assert(!invite.searchParams.has('token'));
    const players=[];
    for(const [i,fighter] of ['linjin','youzhun'].entries()){
      const p=await device(390,844); players.push(p);
      await p.goto(origin+invite.pathname+invite.search);
      await flow(p).locator('[data-action="fighter"][data-id="'+fighter+'"]').click();
      await confirm(p);
      await p.waitForFunction(()=>!document.querySelector('#setup').open && document.querySelector('#room-info').textContent.includes('已就绪'));
      assert.equal((await view(p)).seat,i);
    }
    await host.locator('#room-action').click();
    await players[0].locator('#room-panel .opening-card').first().click();
    await players[0].locator('#room-panel .opening-swap').click();
    assert.equal(await host.locator('#room-panel input[type=checkbox]').count(),0);
    assert.equal(await host.locator('#invite-qr svg').count(),1);
    for(const p of players) await p.locator('#room-action').click();
    await Promise.all([host,...players].map(playing));
    assert.equal(await host.locator('[data-hi]').count(),0);
    assert(await host.locator('#spectator-skills').isVisible());
    for(const [i,p] of players.entries()){
      assert.equal((await view(p)).seat,i);assert.equal((await view(p)).hand.length,5);
      assert(!('hand' in await p.evaluate(()=>ThreeLab.getPublicView())));
    }
    const actor=(await view(host)).turn,other=1-actor;
    for(const page of [host,...players])assert.deepEqual((await view(page)).initiative,{first:actor,rotated:false});
    assert(await players[other].locator('#pass').isDisabled());
    await pass(players[actor]);
    await players[other].waitForFunction(p=>ThreeLab.getView().turn===p,other);
    await players[other].reload();await playing(players[other]);
    assert.equal((await view(players[other])).seat,other);
    assert.equal((await view(players[other])).initiative.first,actor);
    await deploy(players[other]);
    await players[actor].waitForFunction(p=>ThreeLab.getView().phase==='playing' && ThreeLab.getView().turn===p,actor);
    assert((await view(host)).board.some(cell=>cell.card?.owner===other));
    await pass(players[actor]);
    await pass(players[other]);
    for(const p of [host,...players]) await p.locator('#ending').waitFor();
    await host.locator('#ending-again').click();await host.locator('#room-panel[open]').waitFor();
    assert.equal((await view(host)).phase,'swap');
    assert.deepEqual((await view(host)).initiative,{first:other,rotated:true});
    assert.deepEqual(errors,[]);
    console.log('三个独立浏览器会话通过客厅建房、配置、开局、手牌隔离、右席恢复、终局及再战');
  } finally { for (const context of contexts) await context.close(); }
}

module.exports={playtest};
if(require.main===module)(async()=>{
  const {chromium}=require(process.env.PLAYWRIGHT_MODULE||path.join(root,'.cache/mobile-qa/node_modules/playwright'));
  const app=require('../../three-lab/tools/serve-lab.cjs').createLabServer({port:0});
  const address=await app.listen(),browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']});
  try {await playtest(browser,'http://127.0.0.1:'+address.port);}
  finally {await browser.close();await app.close();}
})().catch(error=>{console.error(error);process.exitCode=1});

