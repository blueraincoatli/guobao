'use strict';

const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '../../..');

async function playtest(browser, origin, ranked=false) {
  const names=['后巷九号','冬夜'];
  const contexts = [];
  const errors = [];
  async function device(viewport) {
    const context = await browser.newContext({
      viewport, isMobile: viewport.width < 500, hasTouch: viewport.width < 500,
      reducedMotion: 'reduce'
    });
    contexts.push(context);
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('favicon.ico')) {
        errors.push(response.status() + ' ' + new URL(response.url()).pathname);
      }
    });
    page.on('dialog', dialog => dialog.accept());
    page.on('websocket', socket => socket.on('framereceived', frame => {
      try {
        const message = JSON.parse(frame.payload);
        if (message.type === 'error') console.error('房间操作被拒绝', message.message);
      } catch {}
    }));
    return page;
  }
  const view = page => page.evaluate(() => ThreeLab.getView());
  const menu = page => page.frameLocator('#setup iframe');
  const playing = page => page.waitForFunction(() =>
    window.ThreeLab?.getView()?.phase === 'playing' && !ThreeLab.getView().paused);
  try {
    const left = await device({width:1440, height:1000});
    const right = await device({width:390, height:844});
    const pages = [left, right];
    // 在本机测试时暂扣右席提交，模拟双方同时提交后先收到对手已就绪的大厅快照。
    const race = ['localhost','127.0.0.1'].includes(new URL(origin).hostname);
    if(race)await right.addInitScript(()=>{
      const send=WebSocket.prototype.send;
      WebSocket.prototype.send=function(data){
        if(typeof data==='string' && JSON.parse(data).type==='configure'){
          window.flushSetup=()=>send.call(this,data);
          return;
        }
        return send.call(this,data);
      };
    });
    await left.goto(origin + '/');
    await menu(left).getByRole('link', {name:'在线双人对战'}).click();
    const creation = left.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/rooms');
    await left.getByRole('button', {name:'创建双人房间'}).click();
    assert.equal((await creation).status(), 201, '浏览器应成功创建房间');
    const invite = left.getByRole('link', {name:'进入我的席位'});
    await invite.waitFor();
    const link = await invite.getAttribute('href');
    assert.equal(new URL(link).pathname, '/three-lab/index.html');
    // A previously shared 2D invitation must retain the same room and open 3D.
    const oldInvite = new URL(link);
    oldInvite.pathname = '/index.html';
    oldInvite.hash = 'setup';
    await invite.click();
    await menu(left).locator('[data-action="start"]:visible').first().waitFor();
    await right.goto(oldInvite.href);
    assert.equal(new URL(right.url()).pathname, '/three-lab/index.html');
    for (const [seat, page] of (race?[...pages.entries()].reverse():pages.entries())) {
      if(ranked){
        await menu(page).locator('[data-rename]').click();
        await menu(page).locator('#nickname').fill(names[seat]);
        await menu(page).getByRole('button',{name:'保存昵称'}).click();
        await menu(page).locator('[data-ranked]').check();
        await page.screenshot({path:path.join(root,'.cache/rank-setup-'+seat+'.png')});
      }
      await menu(page).locator('[data-action="start"]:visible').first().click();
      await page.waitForFunction(() => !document.querySelector('#setup').open);
      assert.equal((await view(page)).seat, seat);
    }
    if(race){
      await right.waitForFunction(()=>window.flushSetup && ThreeLab.getView().players[0].configured);
      assert.equal(await right.locator('#setup').isVisible(),false,'旧快照不应重新打开右席装配');
      await right.evaluate(()=>window.flushSetup());
    }
    for (const page of pages) {
      await page.waitForFunction(() => window.ThreeLab?.getView()?.phase === 'swap' &&
        !ThreeLab.getView().paused);
      assert.equal(await page.locator('#setup').isVisible(),false,'确认出阵时不应残留装配窗口');
      assert.equal(!!(await view(page)).ranked,ranked);
      if(ranked){
        const v=await view(page);
        assert.deepEqual(v.names,names);
        assert(v.players.every(p=>!('rankId' in p) && !('playerId' in p)));
      }
      await page.locator('#room-action').click();
    }
    console.log('双方已确认出阵');
    await Promise.all(pages.map(playing));
    for (const [seat, page] of pages.entries()) {
      await page.waitForFunction(() => ThreeLab.ready);
      assert.equal((await view(page)).seat, seat);
      assert.equal((await view(page)).hand.length, 5);
      assert(!Object.hasOwn(await page.evaluate(() => ThreeLab.getPublicView()), 'hand'));
      assert(await page.locator('#viewport canvas').count() > 0, '应渲染真实 3D 棋盘');
      assert.equal(await page.locator('.battle-route iframe').count(), 0);
    }
    const actor = (await view(left)).turn;
    const active = pages[actor];
    const move = await active.evaluate(() => {
      const v = ThreeLab.getView();
      for (let hi = 0; hi < v.hand.length; hi++) {
        for (let ti = 0; ti < v.board.length; ti++) {
          if (GuobaoEngine.legal(v, v.seat, v.hand[hi], ti)) {
            return {hi, ti, point:ThreeLab.tileScreen(ti)};
          }
        }
      }
    });
    assert(move, '起手应有可部署卡牌');
    await active.locator('[data-hi="' + move.hi + '"]').click();
    await active.mouse.click(move.point.x, move.point.y);
    assert(await active.locator('#confirm').isEnabled());
    await active.locator('#confirm').click();
    for (const page of pages) {
      await page.waitForFunction(({actor, ti}) => {
        const v = ThreeLab.getView();
        return v.phase === 'playing' && v.turn !== actor && v.board[ti].card;
      }, {actor, ti:move.ti});
    }
    const before = await view(active);
    await active.reload();
    await Promise.all(pages.map(playing));
    const after = await view(active);
    for (const key of ['id','seat','revision','hand','board','turn']) {
      assert.deepEqual(after[key], before[key], '刷新应恢复 ' + key);
    }
    await pages[after.turn].locator('#pass').click();
    await active.waitForFunction(actor => ThreeLab.getView().turn === actor, actor);
    await active.locator('#pass').click();
    for (const page of pages) {
      await page.locator('#ending').waitFor();
      assert.equal((await view(page)).phase, 'ended');
      assert.deepEqual((await view(page)).result, (await view(left)).result);
      assert.equal(await page.locator('#ending-edit').innerText(), '返回双人房间');
    }
    if(ranked){
      for(const [seat,page] of pages.entries()){
        await page.waitForFunction(()=>ThreeLab.getView().ladder?.ranks);
        const v=await view(page);
        assert.equal(v.ladder.ranks[seat].score,v.result.winner===seat?1016:984);
        assert.match(await page.locator('#ending-record').innerText(),/在线天梯/);
      }
      await right.reload();
      await right.locator('#ending:visible').waitFor();
      await right.goto(origin+'/three-lab/index.html?ladder=1');
      await menu(right).locator('.ladder .mine').waitFor();
      assert.match(await menu(right).locator('.ladder strong').innerText(),/1 局/);
      assert.equal(await menu(right).locator('[data-player]').innerText(),names[1]);
      await right.screenshot({path:path.join(root,'.cache/rank-board.png')});
      await menu(right).locator('#dialog-close').click();
      await right.screenshot({path:path.join(root,'.cache/rank-home.png')});
      assert.deepEqual(errors,[]);
      console.log('在线双人天梯、昵称、重连、积分与榜单通过');
      return;
    }
    await active.locator('#ending-edit').click();
    await active.getByRole('button', {name:'创建双人房间'}).waitFor();
    assert.equal(new URL(active.url()).pathname, '/online.html');
    assert.deepEqual(errors, []);
    console.log('3D 公网房间通过：首页、邀请、旧链接升级、双方组牌与私牌、3D 落牌同步、刷新恢复、结算和返回房间。');
  } catch (error) {
    for (const context of contexts) {
      for (const page of context.pages()) {
        console.error(await page.evaluate(() => {
          const v = window.ThreeLab?.getView();
          return {
            path: location.pathname, phase:v?.phase, seat:v?.seat,
            swapDone:v?.swapDone, paused:v?.paused,
            room:document.querySelector('#room-info')?.textContent,
            status:document.querySelector('#status')?.textContent,
            notice:document.querySelector('#notice')?.textContent,
            fallback:document.querySelector('#fallback-message')?.textContent
          };
        }).catch(() => ({})));
      }
    }
    console.error('页面异常', errors);
    throw error;
  } finally {
    for (const context of contexts) await context.close();
  }
}

module.exports = {playtest};
if (require.main === module) (async () => {
  const {chromium} = require(process.env.PLAYWRIGHT_MODULE ||
    path.join(root, '.cache/mobile-qa/node_modules/playwright'));
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_EXECUTABLE ||
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args:['--enable-unsafe-swiftshader']
  });
  try { await playtest(browser, new URL(process.argv[2] || 'http://127.0.0.1:18975').origin,process.argv.includes('--ranked')); }
  finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode = 1;});
