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
  async function checkTurn(page){
    // 重连时先恢复房间快照，再挂载 3D 棋盘。
    await page.waitForFunction(()=>window.ThreeLab?.ready);
    await page.locator('#lab-phase').waitFor({state:'visible'});
    const v=await view(page),side=v.turn?'right':'left';
    assert.equal(v.phase,'playing');
    assert.equal(await page.locator('#lab').getAttribute('data-turn'),String(v.turn));
    assert.equal(await page.locator('#lab-phase').innerText(),v.seat===v.turn?'你的回合':'对手回合');
    assert.equal(await page.locator('.fighter-name.acting-seat').count(),1);
    assert(await page.locator('.fighter-name-'+side+'.acting-seat').isVisible());
    assert(await page.locator('#lab-phase').evaluate(el=>{
      const box=el.getBoundingClientRect();
      return el.scrollWidth<=el.clientWidth && box.left>=document.querySelector('.wordmark').getBoundingClientRect().right &&
        box.right<=document.querySelector('#quick-settings').getBoundingClientRect().left;
    }),'回合提示不能遮住标题或设置');
  }
  const pass = async page => {
    await page.locator('#pass').click();
    await page.getByRole('button',{name:'直接轮空',exact:true}).click();
  };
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
    // A stalled full-size CDN response must not hide the actual cards on mobile.
    let release;
    const gate=new Promise(resolve=>{release=resolve;});
    if(race && !ranked) await right.route('**/cards-v3/*.webp',async route=>{
      await gate;
      await route.continue();
    });
    await left.goto(origin + '/');
    await menu(left).getByRole('link', {name:'在线双人对战'}).click();
    const creation = left.waitForResponse(response =>
      new URL(response.url()).pathname === '/api/rooms');
    await menu(left).getByRole('button', {name:'创建双人房间'}).click();
    assert.equal((await creation).status(), 201, '浏览器应成功创建房间');
    await left.waitForURL('**/three-lab/index.html?*');
    const link=left.url(),roomId=new URL(link).searchParams.get('room');
    assert.equal(new URL(link).pathname, '/three-lab/index.html');
    await menu(left).locator('[data-action="start"]:visible').first().waitFor();
    const number = roomId.split('-')[0];
    assert.match(number,/^[1-9]\d{5}$/);
    assert((await menu(left).locator('.page-title').textContent()).includes(number));
    if(ranked) {
      const oldInvite = new URL(link);
      oldInvite.pathname = '/index.html';
      oldInvite.hash = 'setup';
      await right.goto(oldInvite.href);
    } else {
      await right.goto(origin+'/online.html');
      await right.screenshot({path:path.join(root,'.cache/number-join.png')});
      await right.locator('#number').fill(number);
      await right.getByRole('button',{name:'加入房间'}).click();
      await right.waitForURL('**/three-lab/index.html?*',{waitUntil:'domcontentloaded'});
    }
    assert.equal(new URL(right.url()).pathname, '/three-lab/index.html');
    await menu(right).locator('[data-action="start"]:visible').first().waitFor();
    await right.screenshot({path:path.join(root,'.cache/number-setup.png')});
    for (const [seat, page] of (race?[...pages.entries()].reverse():pages.entries())) {
      const choice=menu(page).getByRole('checkbox',{name:'参加天梯'});
      assert(await choice.isVisible() && !await choice.isChecked(),'默认友谊赛，天梯必须主动勾选');
      assert(await choice.evaluate(box=>{
        const starts=[...document.querySelectorAll('[data-action=start]')].filter(b=>b.getClientRects().length);
        return starts.length===1 && starts[0].previousElementSibling===box.closest('label') &&
          box.labels[0].textContent.includes('公开昵称');
      }),'天梯和公开昵称说明应紧邻唯一可见的就绪按钮');
      if(!ranked && race && seat===0)await choice.check(); // 仅一人报名仍是友谊赛。
      if(ranked){
        await menu(page).locator('[data-rename]').click();
        await menu(page).locator('#nickname').fill(names[seat]);
        await menu(page).getByRole('button',{name:'保存昵称'}).click();
        await menu(page).locator('.setup-ranked strong').click();
        if(seat===1 && race){
          await page.setViewportSize({width:844,height:390});
          await menu(page).locator('.setup-mobile-bar [data-ranked]').waitFor();
          await page.setViewportSize({width:1280,height:720});
          await menu(page).locator('.setup-equipped-footer [data-ranked]').waitFor();
          await page.setViewportSize({width:390,height:844});
          await menu(page).locator('.setup-mobile-bar [data-ranked]').waitFor();
          await menu(page).locator('[data-view=deck]').click();
        }
        assert(await choice.isChecked(),'转屏、切换牌组视图后保留选择');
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
      const opening=await view(page);
      assert.deepEqual(opening.initiative,{first:opening.turn,rotated:false});
      assert.equal(await page.locator('#room-panel .initiative').getAttribute('data-first'),String(opening.turn));
      assert.match(await page.locator('#room-panel .initiative strong').innerText(),opening.seat===opening.turn?/^你先手/:/^对手先手/);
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
      await checkTurn(page);
      assert.equal((await view(page)).hand.length, 5);
      assert(!Object.hasOwn(await page.evaluate(() => ThreeLab.getPublicView()), 'hand'));
      assert(await page.locator('#viewport canvas').count() > 0, '应渲染真实 3D 棋盘');
      assert.equal(await page.locator('.battle-route iframe').count(), 0);
    }
    if(race && !ranked){
      const hand=await right.evaluate(async()=>{
        const tray=document.getElementById('hand');
        const cards=[];
        for(const x of [0,tray.scrollWidth,0]){
          tray.scrollLeft=x;
          await new Promise(resolve=>setTimeout(resolve,250));
          cards.push(...ThreeLab.consoleAudit().deviceModels.map(c=>[c.cardId,c.artHash]));
        }
        return {packed:performance.getEntriesByName('guobao-hand-previews').length,cards};
      });
      assert.equal(hand.packed,1);
      assert.deepEqual(new Set(hand.cards.map(c=>c[0])),new Set((await view(right)).hand));
      assert.equal(new Set(hand.cards.map(c=>c[0])).size,new Set(hand.cards.map(c=>c[1])).size,
        '高清卡图挂起时每一种手牌仍有不同的真实插画');
    }
    await right.screenshot({path:path.join(root,'.cache/number-hand.png')});
    release();
    const actor = (await view(left)).turn;
    for(const p of pages)assert.equal((await view(p)).initiative.first,actor);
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
    await checkTurn(active);
    assert.equal(await active.locator('#lab-phase').getAttribute('data-context'),'预演');
    await active.locator('#confirm').click();
    for (const page of pages) {
      await page.waitForFunction(({actor, ti}) => {
        const v = ThreeLab.getView();
        return v.phase === 'playing' && v.turn !== actor && v.board[ti].card;
      }, {actor, ti:move.ti});
    }
    const before = await view(active);
    if(race){
      // 保留原标签页凭证。在恢复连接前检查另一席，避免短暂的离线状态被漏测。
      const waiting=pages[1-actor],url=active.url();
      await active.goto('about:blank');
      await waiting.waitForFunction(()=>ThreeLab.getView().paused);
      assert.equal(await waiting.locator('#lab-phase').textContent(),'等待重连');
      assert.equal(await waiting.locator('#lab').getAttribute('data-turn'),null);
      assert.equal(await waiting.locator('.acting-seat').count(),0);
      await active.goto(url);
    }else await active.reload();
    await Promise.all(pages.map(playing));
    const after = await view(active);
    for(const p of pages) await checkTurn(p);
    for (const key of ['id','seat','revision','hand','board','turn','initiative']) {
      assert.deepEqual(after[key], before[key], '刷新应恢复 ' + key);
    }
    if(!ranked)for(const p of pages){
      await p.emulateMedia({reducedMotion:'no-preference'});
      await p.evaluate(()=>{
        window.films=[];
        for(const video of document.querySelectorAll('#knockout video')){
          video.addEventListener('timeupdate',()=>{
            if(video.currentTime>.65 && video.videoWidth && video.getBoundingClientRect().width && !video.hidden){
              const src=new URL(video.currentSrc).pathname.split('/').at(-1);
              if(!window.films.includes(src))window.films.push(src);
            }
          });
        }
      });
    }
    if(race && !ranked)await pages[1-actor].evaluate(()=>{
      // 仅在第一局败方计分阶段拦下动画帧，模拟手机功耗限制。
      const request=window.requestAnimationFrame.bind(window);
      window.stalledFrames=0;
      window.requestAnimationFrame=callback=>request(time=>{
        if(!document.querySelector('#knockout[open][data-phase="scores"]'))return callback(time);
        window.stalledFrames++;
        const resume=()=>{
          if(document.querySelector('#knockout[open][data-phase="scores"]'))setTimeout(resume,100);
          else request(callback);
        };
        resume();
      });
      window.restoreFrames=()=>{window.requestAnimationFrame=request;};
    });
    await pass(pages[after.turn]);
    await active.waitForFunction(actor => ThreeLab.getView().turn === actor, actor);
    await pass(active);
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
      if(race){
        await left.locator('#ending-again').click();
        await right.getByRole('button',{name:'接受再战'}).click();
        for(const p of pages){
          await p.waitForFunction(()=>ThreeLab.getView().phase==='swap');
          const fresh=await view(p);
          assert(fresh.ranked && !fresh.ladder && fresh.id!==after.id);
          assert.deepEqual(fresh.initiative,{first:1-actor,rotated:true});
          await p.locator('#room-action').click();
        }
        await Promise.all(pages.map(playing));
        assert.equal((await view(left)).turn,1-actor);
        await pass(pages[1-actor]);
        await active.waitForFunction(p=>ThreeLab.getView().turn===p,actor);
        await pass(active);
        for(const p of pages){
          await p.waitForFunction(()=>ThreeLab.getView().ladder?.ranks);
          assert.equal((await view(p)).result.winner,-1);
        }
      }
      await right.goto(origin+'/three-lab/index.html?ladder=1');
      await menu(right).locator('.ladder .mine').waitFor();
      assert.match(await menu(right).locator('.ladder strong').innerText(),race?/2 局/:/1 局/);
      assert.equal(await menu(right).locator('[data-player]').innerText(),names[1]);
      await right.screenshot({path:path.join(root,'.cache/rank-board.png')});
      await menu(right).locator('#dialog-close').click();
      await right.screenshot({path:path.join(root,'.cache/rank-home.png')});
      assert.deepEqual(errors,[]);
      console.log('在线双人天梯、昵称、重连、积分与榜单通过');
      return;
    }
    const verifyFilms=async winner=>{
      for(const [i,p] of pages.entries()){
        await p.locator('#ending').waitFor({timeout:24000});
        const v=await view(p);
        assert.equal(await p.locator('#lab').getAttribute('data-turn'),null,'终局不应再点亮行动方');
        assert.equal(v.result.winner,winner);
        assert.deepEqual(await p.evaluate(()=>window.films.splice(0)),[
          v.fighters[1-winner]+'-defeat.mp4',v.fighters[winner]+'-victory.mp4'
        ],'两端均需解码并显示完整演出');
        assert.equal(await p.locator('#ending-title').innerText(),i===winner?'你赢了':'惜败');
      }
    };
    await verifyFilms(actor);
    if(race)assert(await pages[1-actor].evaluate(()=>{window.restoreFrames();return window.stalledFrames>0;}));
    const urls=pages.map(p=>p.url());
    await right.locator('#ending-again').click();
    await left.getByRole('button',{name:'接受再战'}).waitFor();
    await right.screenshot({path:path.join(root,'.cache/rematch-phone.png')});
    await right.getByRole('button',{name:'取消等待'}).click();
    await left.getByRole('button',{name:'再来一局'}).click();
    await right.getByRole('button',{name:'接受再战'}).click();
    // 双方确认后服务器直接换局，无需重新装配。
    for(const [i,p] of pages.entries()){
      await p.waitForFunction(id=>ThreeLab.getView().phase==='swap' && ThreeLab.getView().id!==id,after.id);
      const v=await view(p);
      assert.equal(p.url(),urls[i]);
      assert.deepEqual(v.fighters,after.fighters);
      assert.deepEqual(v.initiative,{first:1-actor,rotated:true});
      assert.match(await p.locator('#room-panel .initiative').innerText(),/再战轮换/);
      assert.equal(v.hand.length,5);
      assert.equal(v.seat,i);
      assert(v.board.every(cell=>!cell.card));
      assert(!('hand' in await p.evaluate(()=>ThreeLab.getPublicView())));
      assert(await p.locator('#ending').isHidden());
      await p.locator('#room-action').click();
    }
    await Promise.all(pages.map(playing));
    const nextActor=pages[1-actor];
    for(const p of pages) await checkTurn(p);
    assert.equal((await view(nextActor)).turn,1-actor);
    const next=await nextActor.evaluate(()=>{
      const v=ThreeLab.getView();
      for(const [hi,cid] of v.hand.entries()){
        if(GuobaoEngine.cards[cid].type==='spell')continue;
        const ti=v.board.findIndex((_,i)=>GuobaoEngine.legal(v,v.seat,cid,i));
        if(ti>=0)return {hi,ti};
      }
    });
    assert(next);
    await nextActor.locator('[data-hi="'+next.hi+'"]').click();
    await nextActor.evaluate(ti=>ThreeLab.pick(ti),next.ti);
    await nextActor.locator('#confirm').click();
    await active.waitForFunction(p=>{const v=ThreeLab.getView();return v.phase==='playing' && v.turn===p && v.board.some(t=>t.card);},actor);
    await pass(active);
    await nextActor.waitForFunction(p=>ThreeLab.getView().turn===p,1-actor);
    await pass(nextActor);
    if(race){
      await Promise.all(pages.map(async (p,i)=>{
        await p.locator('.ko-stage[data-role="defeat"] .ko-caption').waitFor({timeout:13000});
        await p.screenshot({path:path.join(root,'.cache/rematch-defeat-'+i+'.png')});
      }));
    }
    await verifyFilms(1-actor);
    console.log('双方交换胜负后均看到了受击与胜利画面，原房间邀请、取消和再战通过。');
    await active.locator('#ending-edit').click();
    await active.getByRole('button', {name:'创建双人房间'}).waitFor();
    assert.equal(new URL(active.url()).pathname, '/online.html');
    assert.deepEqual(errors, []);
    console.log('3D 公网房间通过：首页、房间邀请、双方组牌与私牌、3D 落牌同步、刷新恢复、结算和返回房间。');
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
