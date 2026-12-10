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
      assert.deepEqual(errors, []);
      console.log(width + 'px · 绝技与应急接入验证通过');
      await page.close();
    }
  } finally { await browser.close(); await app.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
