'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { createLabServer } = require('../../three-lab/tools/serve-lab.cjs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || path.resolve(__dirname, '../../../.cache/mobile-qa/node_modules/playwright'));

(async () => {
  const app = createLabServer({port: 0});
  const address = await app.listen();
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_EXECUTABLE || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader']});
  try {
    for (const [width, height] of [[1440, 960], [390, 844], [320, 760]]) {
      const page = await browser.newPage({viewport: {width, height}, isMobile: width < 600, hasTouch: width < 600});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://127.0.0.1:' + address.port + '/three-lab/index.html?scenario=ai');
      await page.waitForFunction(() => window.ThreeLab?.ready);
      const ability = page.locator('#ability'), reconnect = page.locator('#reconnect');
      const start = name => page.evaluate(name => ThreeLab.start(name), name);
      const view = () => page.evaluate(() => ThreeLab.getView());
      assert(await ability.isVisible() && await reconnect.isVisible() && await reconnect.isDisabled());
      const bank = await page.locator('#tactical-actions').boundingBox();
      const hand = await page.locator('#hand').boundingBox();
      const screen = await page.locator('.command-screen').boundingBox();
      const buttons = await page.locator('.tactical-button').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
      assert(buttons.every(b => b.width >= 44 && b.height >= 44));
      if (width > height) {
        assert(hand.x + hand.width <= bank.x && bank.x + bank.width <= screen.x);
        assert(buttons[0].bottom <= buttons[1].top && buttons[1].bottom <= buttons[2].top);
      } else {
        assert(hand.y + hand.height <= bank.y && bank.y + bank.height <= screen.y);
        assert(buttons[0].right <= buttons[1].left && buttons[1].right <= buttons[2].left);
        await page.locator('#hand').evaluate(strip => { strip.scrollLeft = strip.scrollWidth; });
        assert.deepEqual(await page.locator('#tactical-actions').boundingBox(), bank);
      }
      await start('recycle');
      assert(await ability.isHidden() && await reconnect.isHidden());
      await start('reconnect');
      const before = await view();
      const [abilityTarget, reconnectTarget] = await page.evaluate(() => {
        const v = ThreeLab.getView();
        return [GuobaoEngine.abilityOptions(v, 0)[0], GuobaoEngine.reconnectOptions(v, 0)[0]];
      });
      assert(Number.isInteger(abilityTarget) && Number.isInteger(reconnectTarget));
      assert(await reconnect.isEnabled());
      for (const button of [ability, reconnect]) {
        const b = await button.boundingBox();
        assert(b && b.x >= 0 && b.x+b.width <= width && b.y+b.height <= height, '技能超出首屏 '+width+': '+JSON.stringify(b));
      }
      assert.deepEqual(await page.locator('.tactical-button').allInnerTexts(), ['焚线', '应急接入', '轮空']);
      assert.match(await ability.getAttribute('title'), /1\/1/);
      await ability.click();
      await page.evaluate(ti => ThreeLab.pick(ti), abilityTarget);
      assert.deepEqual(await page.evaluate(() => ThreeLab.getPreview()), await page.evaluate(ti => GuobaoEngine.previewAbility(ThreeLab.getView(), 0, ti), abilityTarget));
      await ability.click();
      assert.equal(await page.evaluate(() => ThreeLab.getPreview()), null);
      await reconnect.click();
      await page.evaluate(ti => ThreeLab.pick(ti), reconnectTarget);
      const preview = await page.evaluate(() => ThreeLab.getPreview());
      assert.deepEqual(preview, await page.evaluate(ti => GuobaoEngine.previewReconnect(ThreeLab.getView(), 0, ti), reconnectTarget));
      assert.deepEqual(await view(), before);
      assert(await page.locator('.interface-guard').isVisible());
      await page.locator('#cancel').click();
      assert.equal(await page.locator('.interface-guard').count(), 0);
      await reconnect.click();
      await page.evaluate(ti => ThreeLab.pick(ti), reconnectTarget);
      await page.locator('#confirm').click();
      const applied = await view();
      assert.deepEqual(applied.board, preview.board);
      assert.deepEqual(applied.reconnectSpent, preview.reconnectSpent);
      assert.deepEqual(applied.hand, before.hand);
      assert.deepEqual(applied.deckCounts, before.deckCounts);
      assert.equal(applied.board[reconnectTarget].reconnectGuard, 0);
      assert.match(await reconnect.getAttribute('title'), /1\/2/);
      await start('reconnect');
      await ability.click();
      await page.evaluate(ti => ThreeLab.pick(ti), abilityTarget);
      await page.evaluate(ti => ThreeLab.pick(ti), abilityTarget);
      assert((await view()).abilitySpent[0]);
      assert.match(await ability.getAttribute('title'), /0\/1/);
      if(width===1440){
        const fixture=await page.evaluate(()=>{
          const E=GuobaoEngine;
          for(let seed=1;seed<=16;seed++){
            const m=E.create({seed,decks:[E.decks[seed%3].cards,E.decks[(seed+1)%3].cards]});
            m.act(0,{type:'ready'});m.act(1,{type:'ready'});
            for(let turn=0;turn<90&&m.view(-1).phase==='playing';turn++){
              const p=m.view(-1).turn,v=m.view(p),ports=v.board.filter(t=>!t.card&&t.owner===p&&t.pawns>0);
              const options=E.reconnectOptions(v,p);
              if(p===0&&ports.length&&options.length){
                const create=E.create;try{E.create=()=>m;ThreeLab.start('ai');}finally{E.create=create;}
                return {seed,ports:ports.map(t=>t.pawns),hand:v.hand,target:options.find(ti=>v.board[ti].owner===1)??options[0]};
              }
              const result=m.act(p,m.chooseAction(p,{depth:1}));if(!result.ok)throw Error(result.error);if(result.motion)m.finish();
            }
          }
          throw Error('未找到只剩低等级空接口的真实局面');
        });
        assert(fixture.ports.length>0);assert(await reconnect.isEnabled());
        await reconnect.click();await page.evaluate(ti=>ThreeLab.pick(ti),fixture.target);
        assert.equal(await page.evaluate(()=>ThreeLab.getPreview().board[ThreeLab.getPreview().expanded[0]].pawns),2);
        await page.locator('#cancel').click();assert.deepEqual((await view()).hand,fixture.hand);
        assert(await reconnect.isEnabled());
        console.log('真实低等级空位局面 · 接入按钮可用，预演与取消保留手牌');
      }
      assert.deepEqual(errors, []);
      console.log(width + 'px · 绝技与应急接入验证通过');
      await page.close();
    }
  } finally { await browser.close(); await app.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
